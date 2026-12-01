import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  createEmptyWorkspace,
  LEGACY_SEED_BOOKMARK_IDS,
  LEGACY_SEED_COURSE_IDS,
  LEGACY_SEED_LESSON_TUPLES,
  LEGACY_SEED_MODULE_PAIRS,
  LEGACY_SEED_NOTE_IDS,
  LEGACY_SEED_NOTIFICATION_IDS,
  LEGACY_SEED_PLANNER_IDS,
  LEGACY_SEED_SESSION_IDS,
} from '../data/seedWorkspace';
import type {
  Bookmark,
  Course,
  Lesson,
  Module,
  Note,
  NotificationItem,
  PlannerItem,
  PlannerStatus,
  StudySchedulePreference,
  StudySession,
  ThemePreference,
  TimerPresetId,
  UserProfile,
  WorkspaceSnapshot,
} from '../types/study';
import { formatDateKey } from '../utils/analytics';
import { clampString, FIELD_LIMITS, generateRecordId, sanitizeTags } from '../utils/validation';
import { buildCanonicalYouTubeUrl, extractYouTubeVideoId } from '../utils/youtube';

const DEMO_STORAGE_KEY = 'studystack_local_v1';
const LEGACY_DEMO_STORAGE_KEY = 'study_workspace_demo_v1';
const SEED_CLEANUP_PREFIX = 'studystack_seed_cleaned_v1:';

export interface TimerState {
  preset: TimerPresetId;
  studyMinutes: number;
  breakMinutes: number;
  phase: 'study' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  focusMode: boolean;
  soundEnabled: boolean;
  linkedCourseId: string;
  linkedLessonId: string;
}

export const TIMER_PRESETS: Record<
  TimerPresetId,
  { label: string; studyMinutes: number; breakMinutes: number }
> = {
  quick: { label: 'Quick Study', studyMinutes: 25, breakMinutes: 5 },
  deep: { label: 'Deep Focus', studyMinutes: 50, breakMinutes: 10 },
  long: { label: 'Long Session', studyMinutes: 90, breakMinutes: 15 },
  custom: { label: 'Custom', studyMinutes: 40, breakMinutes: 10 },
};

interface WorkspaceContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  isLoadingData: boolean;
  authError: string | null;
  clearAuthError: () => void;
  workspace: WorkspaceSnapshot | null;
  theme: ThemePreference;
  toggleTheme: () => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  // Auth actions
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>;
  enterDemoWorkspace: () => void;
  logout: () => Promise<void>;
  deleteAccountData: () => Promise<void>;
  // Profile & Onboarding
  completeOnboarding: (data: {
    displayName: string;
    interests: string[];
    dailyTargetMinutes: number;
    preferredSchedule: StudySchedulePreference;
  }) => Promise<void>;
  updateProfileSettings: (updates: Partial<UserProfile>) => Promise<void>;
  // Courses, Modules, Lessons
  createCourse: (input: {
    title: string;
    description: string;
    category: string;
    coverImage: string;
    accentColor?: string;
    studyGoal: string;
  }) => Promise<string | null>;
  updateCourse: (courseId: string, updates: Partial<Course>) => Promise<void>;
  deleteCourse: (courseId: string) => Promise<void>;
  createModule: (courseId: string, title: string) => Promise<string | null>;
  updateModule: (courseId: string, moduleId: string, updates: Partial<Module>) => Promise<void>;
  deleteModule: (courseId: string, moduleId: string) => Promise<void>;
  createLesson: (input: {
    courseId: string;
    moduleId: string;
    title: string;
    youtubeUrl: string;
    durationSeconds?: number;
  }) => Promise<{ ok: boolean; lessonId?: string; error?: string }>;
  updateLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    updates: Partial<Lesson>
  ) => Promise<void>;
  deleteLesson: (courseId: string, moduleId: string, lessonId: string) => Promise<void>;
  reorderLesson: (
    courseId: string,
    moduleId: string,
    lessonId: string,
    targetIndex: number
  ) => Promise<void>;
  setLastOpenedLesson: (lessonId: string) => void;
  // Notes & Bookmarks
  createNote: (input: {
    courseId: string;
    lessonId: string;
    title: string;
    content: string;
    tags: string[];
  }) => Promise<string | null>;
  updateNote: (noteId: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
  createBookmark: (input: {
    courseId: string;
    lessonId: string;
    label: string;
    note: string;
    timestampSeconds: number;
  }) => Promise<string | null>;
  deleteBookmark: (bookmarkId: string) => Promise<void>;
  // Study Sessions & Timer
  timer: TimerState;
  setTimerPreset: (preset: TimerPresetId, customStudy?: number, customBreak?: number) => void;
  startPauseTimer: () => void;
  resetTimer: () => void;
  setTimerFocusMode: (enabled: boolean) => void;
  setTimerSound: (enabled: boolean) => void;
  setTimerLinkedCourse: (courseId: string, lessonId?: string) => void;
  logCompletedStudySession: (minutes?: number) => Promise<void>;
  // Planner & Notifications
  createPlannerItem: (input: {
    courseId: string;
    title: string;
    dateKey: string;
    timeLabel: string;
    durationMinutes: number;
  }) => Promise<string | null>;
  updatePlannerStatus: (itemId: string, status: PlannerStatus) => Promise<void>;
  deletePlannerItem: (itemId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  exportWorkspaceJson: () => string;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

function toMillis(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof (value as { toMillis?: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function playSoftBell() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // ignore audio restrictions
  }
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return localStorage.getItem('study_workspace_mode') === 'demo';
  });
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const shouldDemo =
      params.get('autostart') === '1' || localStorage.getItem('study_workspace_mode') === 'demo';
    if (!shouldDemo) return null;
    try {
      localStorage.removeItem(LEGACY_DEMO_STORAGE_KEY);
      const saved = localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as WorkspaceSnapshot;
    } catch {
      // fall back to fresh empty workspace
    }
    return createEmptyWorkspace('demo_student', 'Student', 'local@studystack.app', '', true);
  });
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [timer, setTimer] = useState<TimerState>({
    preset: 'quick',
    studyMinutes: 25,
    breakMinutes: 5,
    phase: 'study',
    secondsLeft: 25 * 60,
    isRunning: false,
    focusMode: false,
    soundEnabled: true,
    linkedCourseId: '',
    linkedLessonId: '',
  });

  const activeTheme: ThemePreference = workspace?.profile?.theme ?? 'dark';

  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [activeTheme]);

  // Persist demo workspace
  useEffect(() => {
    if (isDemoMode && workspace) {
      try {
        localStorage.setItem('study_workspace_mode', 'demo');
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(workspace));
      } catch {
        // ignore quota issues
      }
    }
  }, [isDemoMode, workspace]);

  // Listen to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setIsDemoMode(false);
        localStorage.removeItem('study_workspace_mode');
      }
    });
    return () => unsub();
  }, []);

  // Create profile doc on first login and purge any legacy pre-seeded sample docs once
  const ensureFirestoreUserDoc = useCallback(async (user: User) => {
    const userRef = doc(db, 'users', user.uid);
    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }

    if (!snap || !snap.exists()) {
      const safeEmail = clampString(user.email || 'student@studystack.app', 254);
      const emptyWorkspace = createEmptyWorkspace(
        user.uid,
        clampString(
          user.displayName || user.email?.split('@')[0] || 'Student',
          FIELD_LIMITS.displayNameMax
        ) || 'Student',
        safeEmail.length >= 3 ? safeEmail : 'student@studystack.app',
        (user.photoURL || '').slice(0, 1024),
        false
      );
      emptyWorkspace.profile.language =
        clampString(emptyWorkspace.profile.language || 'English', 20) || 'English';
      emptyWorkspace.profile.timezone =
        clampString(emptyWorkspace.profile.timezone || 'UTC', 64) || 'UTC';

      try {
        await setDoc(userRef, {
          ...emptyWorkspace.profile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
      try {
        localStorage.setItem(`${SEED_CLEANUP_PREFIX}${user.uid}`, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    // One-time cleanup for accounts created when sample seed data was auto-written
    if (!user.emailVerified) return;
    const cleanupKey = `${SEED_CLEANUP_PREFIX}${user.uid}`;
    try {
      if (localStorage.getItem(cleanupKey) === '1') return;
    } catch {
      // continue cleanup attempt
    }

    const deleteIfExists = async (pathSegments: [string, ...string[]]) => {
      try {
        const ref = doc(db, ...pathSegments);
        const docSnap = await getDoc(ref);
        if (docSnap.exists()) {
          await deleteDoc(ref);
        }
      } catch {
        // ignore missing or inaccessible legacy records
      }
    };

    try {
      for (const l of LEGACY_SEED_LESSON_TUPLES) {
        await deleteIfExists([
          'users',
          user.uid,
          'courses',
          l.courseId,
          'modules',
          l.moduleId,
          'lessons',
          l.id,
        ]);
      }

      for (const m of LEGACY_SEED_MODULE_PAIRS) {
        const modRef = doc(db, 'users', user.uid, 'courses', m.courseId, 'modules', m.id);
        const modSnap = await getDoc(modRef);
        if (modSnap.exists()) {
          const remainingLessons = await getDocs(
            query(
              collection(db, 'users', user.uid, 'courses', m.courseId, 'modules', m.id, 'lessons'),
              where('userId', '==', user.uid)
            )
          );
          if (remainingLessons.empty) {
            await deleteDoc(modRef);
          }
        }
      }

      for (const courseId of LEGACY_SEED_COURSE_IDS) {
        const courseRef = doc(db, 'users', user.uid, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);
        if (courseSnap.exists()) {
          const remainingMods = await getDocs(
            query(
              collection(db, 'users', user.uid, 'courses', courseId, 'modules'),
              where('userId', '==', user.uid)
            )
          );
          if (remainingMods.empty) {
            await deleteDoc(courseRef);
          }
        }
      }

      for (const noteId of LEGACY_SEED_NOTE_IDS) {
        await deleteIfExists(['users', user.uid, 'notes', noteId]);
      }
      for (const bmId of LEGACY_SEED_BOOKMARK_IDS) {
        await deleteIfExists(['users', user.uid, 'bookmarks', bmId]);
      }
      for (const sesId of LEGACY_SEED_SESSION_IDS) {
        await deleteIfExists(['users', user.uid, 'studySessions', sesId]);
      }
      for (const planId of LEGACY_SEED_PLANNER_IDS) {
        await deleteIfExists(['users', user.uid, 'planner', planId]);
      }
      for (const notifId of LEGACY_SEED_NOTIFICATION_IDS) {
        await deleteIfExists(['users', user.uid, 'notifications', notifId]);
      }

      try {
        localStorage.setItem(cleanupKey, '1');
      } catch {
        // ignore storage errors
      }
    } catch {
      // do not block user workspace initialization on legacy cleanup
    }
  }, []);

  // Real-time Firestore listeners when signed in
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    let cancelled = false;
    setIsLoadingData(true);

    const moduleUnsubs = new Map<string, () => void>();
    const lessonUnsubs = new Map<string, () => void>();
    const modulesByCourse = new Map<string, Module[]>();
    const lessonsByModule = new Map<string, Lesson[]>();

    const syncModulesAndLessonsState = () => {
      const allMods = Array.from(modulesByCourse.values()).flat();
      const allLessons = Array.from(lessonsByModule.values()).flat();
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              modules: allMods.sort((a, b) => a.order - b.order),
              lessons: allLessons.sort((a, b) => a.order - b.order),
            }
          : prev
      );
    };

    const init = async () => {
      try {
        await ensureFirestoreUserDoc(firebaseUser);
      } catch (err) {
        console.error(err);
      }
      if (cancelled) return;

      const defaultShell = createEmptyWorkspace(
        uid,
        firebaseUser.displayName || 'Student',
        firebaseUser.email || '',
        firebaseUser.photoURL || '',
        true
      );

      setWorkspace((prev) => prev ?? defaultShell);

      const unsubProfile = onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            const profile: UserProfile = {
              uid: d.uid,
              displayName: d.displayName,
              email: d.email,
              photoURL: d.photoURL || '',
              onboardingCompleted: Boolean(d.onboardingCompleted),
              interests: Array.isArray(d.interests) ? d.interests : [],
              dailyTargetMinutes: Number(d.dailyTargetMinutes) || 60,
              preferredSchedule: d.preferredSchedule || 'evening',
              language: d.language || 'English',
              timezone: d.timezone || 'UTC',
              theme: d.theme === 'light' ? 'light' : 'dark',
              notificationsEnabled: Boolean(d.notificationsEnabled),
              dailyReminderTime: d.dailyReminderTime || '19:30',
              weeklySummaryEnabled: Boolean(d.weeklySummaryEnabled),
              createdAt: toMillis(d.createdAt),
              updatedAt: toMillis(d.updatedAt),
            };
            setWorkspace((prev) => (prev ? { ...prev, profile } : { ...defaultShell, profile }));
          }
          setIsLoadingData(false);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      );

      const coursesQuery = query(collection(db, 'users', uid, 'courses'), where('userId', '==', uid));
      const unsubCourses = onSnapshot(
        coursesQuery,
        (snap) => {
          const courses: Course[] = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: d.id,
                userId: d.userId,
                title: d.title,
                description: d.description || '',
                category: d.category || 'General',
                coverImage: d.coverImage || '',
                accentColor: d.accentColor || '#50E79A',
                studyGoal: d.studyGoal || '',
                isPinned: Boolean(d.isPinned),
                isArchived: Boolean(d.isArchived),
                order: Number(d.order) || 0,
                createdAt: toMillis(d.createdAt),
                updatedAt: toMillis(d.updatedAt),
              };
            })
            .sort((a, b) => a.order - b.order);

          setWorkspace((prev) => (prev ? { ...prev, courses } : { ...defaultShell, courses }));

          const activeCourseIds = new Set(courses.map((c) => c.id));
          for (const [cid, unsub] of moduleUnsubs.entries()) {
            if (!activeCourseIds.has(cid)) {
              unsub();
              moduleUnsubs.delete(cid);
              modulesByCourse.delete(cid);
            }
          }

          for (const course of courses) {
            if (!moduleUnsubs.has(course.id)) {
              const modPath = `users/${uid}/courses/${course.id}/modules`;
              const modQuery = query(collection(db, modPath), where('userId', '==', uid));
              const unsubMod = onSnapshot(
                modQuery,
                (modSnap) => {
                  const mods: Module[] = modSnap.docs.map((mDoc) => {
                    const md = mDoc.data();
                    return {
                      id: md.id,
                      userId: md.userId,
                      courseId: md.courseId,
                      title: md.title,
                      order: Number(md.order) || 0,
                      isCompleted: Boolean(md.isCompleted),
                      createdAt: toMillis(md.createdAt),
                      updatedAt: toMillis(md.updatedAt),
                    };
                  });
                  modulesByCourse.set(course.id, mods);

                  const activeModKeys = new Set(mods.map((m) => `${course.id}:${m.id}`));
                  for (const [mk, lUnsub] of lessonUnsubs.entries()) {
                    if (mk.startsWith(`${course.id}:`) && !activeModKeys.has(mk)) {
                      lUnsub();
                      lessonUnsubs.delete(mk);
                      lessonsByModule.delete(mk);
                    }
                  }

                  for (const mod of mods) {
                    const mKey = `${course.id}:${mod.id}`;
                    if (!lessonUnsubs.has(mKey)) {
                      const lesPath = `users/${uid}/courses/${course.id}/modules/${mod.id}/lessons`;
                      const lesQuery = query(collection(db, lesPath), where('userId', '==', uid));
                      const unsubLes = onSnapshot(
                        lesQuery,
                        (lesSnap) => {
                          const lessons: Lesson[] = lesSnap.docs.map((lDoc) => {
                            const ld = lDoc.data();
                            return {
                              id: ld.id,
                              userId: ld.userId,
                              courseId: ld.courseId,
                              moduleId: ld.moduleId,
                              title: ld.title,
                              youtubeUrl: ld.youtubeUrl,
                              youtubeVideoId: ld.youtubeVideoId,
                              durationSeconds: Number(ld.durationSeconds) || 0,
                              lastPositionSeconds: Number(ld.lastPositionSeconds) || 0,
                              isCompleted: Boolean(ld.isCompleted),
                              isFavorite: Boolean(ld.isFavorite),
                              isWatchLater: Boolean(ld.isWatchLater),
                              order: Number(ld.order) || 0,
                              createdAt: toMillis(ld.createdAt),
                              updatedAt: toMillis(ld.updatedAt),
                            };
                          });
                          lessonsByModule.set(mKey, lessons);
                          syncModulesAndLessonsState();
                        },
                        (err) => handleFirestoreError(err, OperationType.LIST, lesPath)
                      );
                      lessonUnsubs.set(mKey, unsubLes);
                    }
                  }
                  syncModulesAndLessonsState();
                },
                (err) => handleFirestoreError(err, OperationType.LIST, modPath)
              );
              moduleUnsubs.set(course.id, unsubMod);
            }
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/courses`)
      );

      const unsubNotes = onSnapshot(
        query(collection(db, 'users', uid, 'notes'), where('userId', '==', uid)),
        (snap) => {
          const notes: Note[] = snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: v.id,
                userId: v.userId,
                courseId: v.courseId,
                lessonId: v.lessonId || '',
                title: v.title,
                content: v.content || '',
                tags: Array.isArray(v.tags) ? v.tags : [],
                isFavorite: Boolean(v.isFavorite),
                createdAt: toMillis(v.createdAt),
                updatedAt: toMillis(v.updatedAt),
              };
            })
            .sort((a, b) => b.updatedAt - a.updatedAt);
          setWorkspace((prev) => (prev ? { ...prev, notes } : prev));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes`)
      );

      const unsubBookmarks = onSnapshot(
        query(collection(db, 'users', uid, 'bookmarks'), where('userId', '==', uid)),
        (snap) => {
          const bookmarks: Bookmark[] = snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: v.id,
                userId: v.userId,
                courseId: v.courseId,
                lessonId: v.lessonId,
                label: v.label,
                note: v.note || '',
                timestampSeconds: Number(v.timestampSeconds) || 0,
                createdAt: toMillis(v.createdAt),
                updatedAt: toMillis(v.updatedAt),
              };
            })
            .sort((a, b) => a.timestampSeconds - b.timestampSeconds);
          setWorkspace((prev) => (prev ? { ...prev, bookmarks } : prev));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/bookmarks`)
      );

      const unsubSessions = onSnapshot(
        query(collection(db, 'users', uid, 'studySessions'), where('userId', '==', uid)),
        (snap) => {
          const studySessions: StudySession[] = snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: v.id,
                userId: v.userId,
                courseId: v.courseId || '',
                lessonId: v.lessonId || '',
                preset: v.preset || 'quick',
                durationMinutes: Number(v.durationMinutes) || 25,
                dateKey: v.dateKey,
                completed: Boolean(v.completed),
                createdAt: toMillis(v.createdAt),
              };
            })
            .sort((a, b) => b.createdAt - a.createdAt);
          setWorkspace((prev) => (prev ? { ...prev, studySessions } : prev));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/studySessions`)
      );

      const unsubPlanner = onSnapshot(
        query(collection(db, 'users', uid, 'planner'), where('userId', '==', uid)),
        (snap) => {
          const planner: PlannerItem[] = snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: v.id,
                userId: v.userId,
                courseId: v.courseId || '',
                title: v.title,
                dateKey: v.dateKey,
                timeLabel: v.timeLabel || '',
                durationMinutes: Number(v.durationMinutes) || 30,
                status: v.status || 'planned',
                createdAt: toMillis(v.createdAt),
                updatedAt: toMillis(v.updatedAt),
              };
            })
            .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
          setWorkspace((prev) => (prev ? { ...prev, planner } : prev));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/planner`)
      );

      const unsubNotifs = onSnapshot(
        query(collection(db, 'users', uid, 'notifications'), where('userId', '==', uid)),
        (snap) => {
          const notifications: NotificationItem[] = snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: v.id,
                userId: v.userId,
                title: v.title,
                message: v.message || '',
                category: v.category || 'reminder',
                isRead: Boolean(v.isRead),
                createdAt: toMillis(v.createdAt),
              };
            })
            .sort((a, b) => b.createdAt - a.createdAt);
          setWorkspace((prev) => (prev ? { ...prev, notifications } : prev));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
      );

      return () => {
        unsubProfile();
        unsubCourses();
        unsubNotes();
        unsubBookmarks();
        unsubSessions();
        unsubPlanner();
        unsubNotifs();
        for (const u of moduleUnsubs.values()) u();
        for (const u of lessonUnsubs.values()) u();
      };
    };

    let cleanup: (() => void) | undefined;
    void init().then((fn) => {
      cleanup = fn;
    });

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, [authReady, firebaseUser, ensureFirestoreUserDoc]);

  const activeUserId = firebaseUser?.uid || (isDemoMode ? 'demo_student' : '');

  const logCompletedStudySession = useCallback(
    async (overrideMinutes?: number) => {
      if (!activeUserId || !workspace) return;
      const minutes = Math.max(1, Math.min(360, overrideMinutes ?? timer.studyMinutes));
      const sessionId = generateRecordId('ses');
      const now = Date.now();
      const dateKey = formatDateKey(new Date());
      const newSession: StudySession = {
        id: sessionId,
        userId: activeUserId,
        courseId: timer.linkedCourseId || workspace.courses[0]?.id || '',
        lessonId: timer.linkedLessonId || '',
        preset: timer.preset,
        durationMinutes: minutes,
        dateKey,
        completed: true,
        createdAt: now,
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/studySessions/${sessionId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'studySessions', sessionId), {
            ...newSession,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                studySessions: [newSession, ...prev.studySessions],
              }
            : prev
        );
      }
    },
    [activeUserId, workspace, timer.studyMinutes, timer.linkedCourseId, timer.linkedLessonId, timer.preset, firebaseUser]
  );

  const logSessionRef = useRef(logCompletedStudySession);
  logSessionRef.current = logCompletedStudySession;

  // Focus Timer Loop
  useEffect(() => {
    if (!timer.isRunning) return;
    const interval = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.secondsLeft > 1) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        }
        if (prev.soundEnabled) playSoftBell();
        if (prev.phase === 'study') {
          void logSessionRef.current(prev.studyMinutes);
          return {
            ...prev,
            phase: 'break',
            secondsLeft: prev.breakMinutes * 60,
            isRunning: false,
          };
        }
        return {
          ...prev,
          phase: 'study',
          secondsLeft: prev.studyMinutes * 60,
          isRunning: false,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timer.isRunning]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      return false;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setAuthError('Please verify your email address via the link sent to your inbox before syncing.');
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email sign-in failed.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-in is not yet enabled in your Firebase Authentication console. Use Google Sign-In or enable Email/Password under Firebase Console > Authentication > Sign-in method.'
        );
      } else {
        setAuthError(msg);
      }
      return false;
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      await sendEmailVerification(cred.user);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Account creation failed.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Email/Password registration is not enabled in the Firebase Console yet. Please sign in with Google or enable Email/Password in Firebase Console.'
        );
      } else {
        setAuthError(msg);
      }
      return false;
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true, message: 'Password reset link sent to your email.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not send reset email.';
      return { ok: false, message: msg };
    }
  }, []);

  const enterDemoWorkspace = useCallback(() => {
    localStorage.setItem('study_workspace_mode', 'demo');
    localStorage.removeItem(LEGACY_DEMO_STORAGE_KEY);
    setIsDemoMode(true);
    try {
      const saved = localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved) {
        setWorkspace(JSON.parse(saved) as WorkspaceSnapshot);
        return;
      }
    } catch {
      // ignore
    }
    setWorkspace(
      createEmptyWorkspace('demo_student', 'Student', 'local@studystack.app', '', true)
    );
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem('study_workspace_mode');
    setIsDemoMode(false);
    if (firebaseUser) {
      await signOut(auth);
    }
    setWorkspace(null);
  }, [firebaseUser]);

  const deleteAccountData = useCallback(async () => {
    if (isDemoMode) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      localStorage.removeItem(LEGACY_DEMO_STORAGE_KEY);
      localStorage.removeItem('study_workspace_mode');
      setIsDemoMode(false);
      setWorkspace(null);
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      const coursesSnap = await getDocs(collection(db, 'users', uid, 'courses'));
      for (const cDoc of coursesSnap.docs) {
        const modsSnap = await getDocs(collection(db, 'users', uid, 'courses', cDoc.id, 'modules'));
        for (const mDoc of modsSnap.docs) {
          const lesSnap = await getDocs(
            collection(db, 'users', uid, 'courses', cDoc.id, 'modules', mDoc.id, 'lessons')
          );
          for (const lDoc of lesSnap.docs) await deleteDoc(lDoc.ref);
          await deleteDoc(mDoc.ref);
        }
        await deleteDoc(cDoc.ref);
      }
      for (const colName of ['notes', 'bookmarks', 'studySessions', 'planner', 'notifications']) {
        const snap = await getDocs(collection(db, 'users', uid, colName));
        for (const d of snap.docs) await deleteDoc(d.ref);
      }
      await deleteDoc(doc(db, 'users', uid));
      await deleteUser(firebaseUser);
      setWorkspace(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  }, [firebaseUser, isDemoMode]);

  const updateProfileSettings = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!workspace) return;
      const safeTarget = Math.max(
        10,
        Math.min(720, Math.round(Number(updates.dailyTargetMinutes ?? workspace.profile.dailyTargetMinutes) || 60))
      );
      const safeLang = clampString(updates.language ?? workspace.profile.language, 20);
      const safeTz = clampString(updates.timezone ?? workspace.profile.timezone, 64);
      const safeEmail = clampString(
        updates.email ?? workspace.profile.email ?? firebaseUser?.email ?? 'student@studystack.app',
        254
      );
      const merged: UserProfile = {
        ...workspace.profile,
        ...updates,
        displayName:
          clampString(updates.displayName ?? workspace.profile.displayName, FIELD_LIMITS.displayNameMax) ||
          'Student',
        email: safeEmail.length >= 3 ? safeEmail : 'student@studystack.app',
        photoURL: (updates.photoURL ?? workspace.profile.photoURL ?? '').slice(0, 1024),
        interests: sanitizeTags(updates.interests ?? workspace.profile.interests),
        dailyTargetMinutes: safeTarget,
        language: safeLang.length >= 2 ? safeLang : 'English',
        timezone: safeTz.length >= 2 ? safeTz : 'UTC',
        dailyReminderTime: clampString(updates.dailyReminderTime ?? workspace.profile.dailyReminderTime, 10),
        updatedAt: Date.now(),
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const existingSnap = await getDoc(userRef);
          if (!existingSnap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              displayName: merged.displayName,
              email: merged.email,
              photoURL: merged.photoURL,
              onboardingCompleted: merged.onboardingCompleted,
              interests: merged.interests,
              dailyTargetMinutes: merged.dailyTargetMinutes,
              preferredSchedule: merged.preferredSchedule,
              language: merged.language,
              timezone: merged.timezone,
              theme: merged.theme,
              notificationsEnabled: merged.notificationsEnabled,
              dailyReminderTime: merged.dailyReminderTime,
              weeklySummaryEnabled: merged.weeklySummaryEnabled,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              displayName: merged.displayName,
              photoURL: merged.photoURL,
              onboardingCompleted: merged.onboardingCompleted,
              interests: merged.interests,
              dailyTargetMinutes: merged.dailyTargetMinutes,
              preferredSchedule: merged.preferredSchedule,
              language: merged.language,
              timezone: merged.timezone,
              theme: merged.theme,
              notificationsEnabled: merged.notificationsEnabled,
              dailyReminderTime: merged.dailyReminderTime,
              weeklySummaryEnabled: merged.weeklySummaryEnabled,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) => (prev ? { ...prev, profile: merged } : prev));
      }
    },
    [workspace, firebaseUser]
  );

  const setTheme = useCallback(
    async (nextTheme: ThemePreference) => {
      await updateProfileSettings({ theme: nextTheme });
    },
    [updateProfileSettings]
  );

  const toggleTheme = useCallback(async () => {
    await updateProfileSettings({ theme: activeTheme === 'dark' ? 'light' : 'dark' });
  }, [activeTheme, updateProfileSettings]);

  const completeOnboarding = useCallback(
    async (data: {
      displayName: string;
      interests: string[];
      dailyTargetMinutes: number;
      preferredSchedule: StudySchedulePreference;
    }) => {
      await updateProfileSettings({
        ...data,
        onboardingCompleted: true,
      });
    },
    [updateProfileSettings]
  );

  const createCourse = useCallback(
    async (input: {
      title: string;
      description: string;
      category: string;
      coverImage: string;
      accentColor?: string;
      studyGoal: string;
    }) => {
      if (!activeUserId || !workspace) return null;
      const title = clampString(input.title, FIELD_LIMITS.courseTitleMax);
      if (!title) return null;

      const courseId = generateRecordId('course');
      const now = Date.now();
      const newCourse: Course = {
        id: courseId,
        userId: activeUserId,
        title,
        description: clampString(input.description, FIELD_LIMITS.courseDescriptionMax),
        category: clampString(input.category || 'General', FIELD_LIMITS.courseCategoryMax),
        coverImage: input.coverImage.slice(0, 500),
        accentColor: input.accentColor || '#50E79A',
        studyGoal: clampString(input.studyGoal, FIELD_LIMITS.courseGoalMax),
        isPinned: false,
        isArchived: false,
        order: workspace.courses.length,
        createdAt: now,
        updatedAt: now,
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${courseId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'courses', courseId), {
            ...newCourse,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) => (prev ? { ...prev, courses: [...prev.courses, newCourse] } : prev));
      }
      return courseId;
    },
    [activeUserId, workspace, firebaseUser]
  );

  const updateCourse = useCallback(
    async (courseId: string, updates: Partial<Course>) => {
      if (!workspace) return;
      const existing = workspace.courses.find((c) => c.id === courseId);
      if (!existing) return;
      const merged: Course = {
        ...existing,
        ...updates,
        title: clampString(updates.title ?? existing.title, FIELD_LIMITS.courseTitleMax) || existing.title,
        description: clampString(updates.description ?? existing.description, FIELD_LIMITS.courseDescriptionMax),
        category: clampString(updates.category ?? existing.category, FIELD_LIMITS.courseCategoryMax) || 'General',
        studyGoal: clampString(updates.studyGoal ?? existing.studyGoal, FIELD_LIMITS.courseGoalMax),
        updatedAt: Date.now(),
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${courseId}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'courses', courseId), {
            title: merged.title,
            description: merged.description,
            category: merged.category,
            coverImage: merged.coverImage,
            accentColor: merged.accentColor,
            studyGoal: merged.studyGoal,
            isPinned: merged.isPinned,
            isArchived: merged.isArchived,
            order: merged.order,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                courses: prev.courses.map((c) => (c.id === courseId ? merged : c)),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const deleteCourse = useCallback(
    async (courseId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          const modsSnap = await getDocs(collection(db, 'users', uid, 'courses', courseId, 'modules'));
          for (const mDoc of modsSnap.docs) {
            const lesSnap = await getDocs(
              collection(db, 'users', uid, 'courses', courseId, 'modules', mDoc.id, 'lessons')
            );
            for (const lDoc of lesSnap.docs) await deleteDoc(lDoc.ref);
            await deleteDoc(mDoc.ref);
          }
          await deleteDoc(doc(db, 'users', uid, 'courses', courseId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${uid}/courses/${courseId}`);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                courses: prev.courses.filter((c) => c.id !== courseId),
                modules: prev.modules.filter((m) => m.courseId !== courseId),
                lessons: prev.lessons.filter((l) => l.courseId !== courseId),
                bookmarks: prev.bookmarks.filter((b) => b.courseId !== courseId),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const createModule = useCallback(
    async (courseId: string, rawTitle: string) => {
      if (!activeUserId || !workspace) return null;
      const title = clampString(rawTitle, FIELD_LIMITS.moduleTitleMax);
      if (!title) return null;
      const moduleId = generateRecordId('mod');
      const now = Date.now();
      const courseModules = workspace.modules.filter((m) => m.courseId === courseId);
      const newModule: Module = {
        id: moduleId,
        userId: activeUserId,
        courseId,
        title,
        order: courseModules.length,
        isCompleted: false,
        createdAt: now,
        updatedAt: now,
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${courseId}/modules/${moduleId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'courses', courseId, 'modules', moduleId), {
            ...newModule,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) => (prev ? { ...prev, modules: [...prev.modules, newModule] } : prev));
      }
      return moduleId;
    },
    [activeUserId, workspace, firebaseUser]
  );

  const updateModule = useCallback(
    async (courseId: string, moduleId: string, updates: Partial<Module>) => {
      if (!workspace) return;
      const existing = workspace.modules.find((m) => m.id === moduleId);
      if (!existing) return;
      const merged: Module = {
        ...existing,
        ...updates,
        title: clampString(updates.title ?? existing.title, FIELD_LIMITS.moduleTitleMax) || existing.title,
        updatedAt: Date.now(),
      };
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${courseId}/modules/${moduleId}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'courses', courseId, 'modules', moduleId), {
            title: merged.title,
            order: merged.order,
            isCompleted: merged.isCompleted,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev ? { ...prev, modules: prev.modules.map((m) => (m.id === moduleId ? merged : m)) } : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const deleteModule = useCallback(
    async (courseId: string, moduleId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          const lesSnap = await getDocs(
            collection(db, 'users', uid, 'courses', courseId, 'modules', moduleId, 'lessons')
          );
          for (const lDoc of lesSnap.docs) await deleteDoc(lDoc.ref);
          await deleteDoc(doc(db, 'users', uid, 'courses', courseId, 'modules', moduleId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${uid}/courses/${courseId}/modules/${moduleId}`);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                modules: prev.modules.filter((m) => m.id !== moduleId),
                lessons: prev.lessons.filter((l) => l.moduleId !== moduleId),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const createLesson = useCallback(
    async (input: {
      courseId: string;
      moduleId: string;
      title: string;
      youtubeUrl: string;
      durationSeconds?: number;
    }) => {
      if (!activeUserId || !workspace) {
        return { ok: false, error: 'Workspace not initialized.' };
      }
      const videoId = extractYouTubeVideoId(input.youtubeUrl);
      if (!videoId) {
        return {
          ok: false,
          error: 'Please enter a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or 11-char ID).',
        };
      }
      const title =
        clampString(input.title, FIELD_LIMITS.lessonTitleMax) || `Video Lesson (${videoId})`;
      const lessonId = generateRecordId('les');
      const now = Date.now();
      const modLessons = workspace.lessons.filter((l) => l.moduleId === input.moduleId);
      const newLesson: Lesson = {
        id: lessonId,
        userId: activeUserId,
        courseId: input.courseId,
        moduleId: input.moduleId,
        title,
        youtubeUrl: buildCanonicalYouTubeUrl(videoId),
        youtubeVideoId: videoId,
        durationSeconds: Math.max(0, Math.min(86400, input.durationSeconds ?? 900)),
        lastPositionSeconds: 0,
        isCompleted: false,
        isFavorite: false,
        isWatchLater: false,
        order: modLessons.length,
        createdAt: now,
        updatedAt: now,
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${input.courseId}/modules/${input.moduleId}/lessons/${lessonId}`;
        try {
          await setDoc(
            doc(
              db,
              'users',
              firebaseUser.uid,
              'courses',
              input.courseId,
              'modules',
              input.moduleId,
              'lessons',
              lessonId
            ),
            {
              ...newLesson,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev ? { ...prev, lessons: [...prev.lessons, newLesson], lastLessonId: lessonId } : prev
        );
      }
      return { ok: true, lessonId };
    },
    [activeUserId, workspace, firebaseUser]
  );

  const updateLesson = useCallback(
    async (courseId: string, moduleId: string, lessonId: string, updates: Partial<Lesson>) => {
      if (!workspace) return;
      const existing = workspace.lessons.find((l) => l.id === lessonId);
      if (!existing) return;
      const merged: Lesson = {
        ...existing,
        ...updates,
        title: clampString(updates.title ?? existing.title, FIELD_LIMITS.lessonTitleMax) || existing.title,
        updatedAt: Date.now(),
      };

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`;
        try {
          await updateDoc(
            doc(
              db,
              'users',
              firebaseUser.uid,
              'courses',
              courseId,
              'modules',
              moduleId,
              'lessons',
              lessonId
            ),
            {
              title: merged.title,
              youtubeUrl: merged.youtubeUrl,
              youtubeVideoId: merged.youtubeVideoId,
              durationSeconds: merged.durationSeconds,
              lastPositionSeconds: merged.lastPositionSeconds,
              isCompleted: merged.isCompleted,
              isFavorite: merged.isFavorite,
              isWatchLater: merged.isWatchLater,
              order: merged.order,
              updatedAt: serverTimestamp(),
            }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                lessons: prev.lessons.map((l) => (l.id === lessonId ? merged : l)),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const deleteLesson = useCallback(
    async (courseId: string, moduleId: string, lessonId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`;
        try {
          await deleteDoc(
            doc(
              db,
              'users',
              firebaseUser.uid,
              'courses',
              courseId,
              'modules',
              moduleId,
              'lessons',
              lessonId
            )
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                lessons: prev.lessons.filter((l) => l.id !== lessonId),
                bookmarks: prev.bookmarks.filter((b) => b.lessonId !== lessonId),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const reorderLesson = useCallback(
    async (courseId: string, moduleId: string, lessonId: string, targetIndex: number) => {
      if (!workspace) return;
      const modLessons = workspace.lessons
        .filter((l) => l.moduleId === moduleId)
        .sort((a, b) => a.order - b.order);
      const fromIndex = modLessons.findIndex((l) => l.id === lessonId);
      if (fromIndex < 0 || targetIndex < 0 || targetIndex >= modLessons.length || fromIndex === targetIndex) {
        return;
      }
      const reordered = [...modLessons];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(targetIndex, 0, moved);
      const withOrders = reordered.map((l, idx) => ({ ...l, order: idx, updatedAt: Date.now() }));

      if (firebaseUser) {
        const batch = writeBatch(db);
        for (const l of withOrders) {
          batch.update(
            doc(db, 'users', firebaseUser.uid, 'courses', courseId, 'modules', moduleId, 'lessons', l.id),
            { order: l.order, updatedAt: serverTimestamp() }
          );
        }
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${firebaseUser.uid}/courses/${courseId}/modules/${moduleId}/lessons`
          );
        }
      } else {
        const map = new Map(withOrders.map((l) => [l.id, l]));
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                lessons: prev.lessons.map((l) => map.get(l.id) ?? l),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const setLastOpenedLesson = useCallback((lessonId: string) => {
    setWorkspace((prev) => (prev ? { ...prev, lastLessonId: lessonId } : prev));
  }, []);

  const createNote = useCallback(
    async (input: {
      courseId: string;
      lessonId: string;
      title: string;
      content: string;
      tags: string[];
    }) => {
      if (!activeUserId || !workspace) return null;
      const title = clampString(input.title, FIELD_LIMITS.noteTitleMax);
      if (!title) return null;
      const noteId = generateRecordId('note');
      const now = Date.now();
      const newNote: Note = {
        id: noteId,
        userId: activeUserId,
        courseId: input.courseId || workspace.courses[0]?.id || 'general',
        lessonId: input.lessonId || '',
        title,
        content: input.content.slice(0, FIELD_LIMITS.noteContentMax),
        tags: sanitizeTags(input.tags),
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
      };
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notes/${noteId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'notes', noteId), {
            ...newNote,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) => (prev ? { ...prev, notes: [newNote, ...prev.notes] } : prev));
      }
      return noteId;
    },
    [activeUserId, workspace, firebaseUser]
  );

  const updateNote = useCallback(
    async (noteId: string, updates: Partial<Note>) => {
      if (!workspace) return;
      const existing = workspace.notes.find((n) => n.id === noteId);
      if (!existing) return;
      const merged: Note = {
        ...existing,
        ...updates,
        title: clampString(updates.title ?? existing.title, FIELD_LIMITS.noteTitleMax) || existing.title,
        content: (updates.content ?? existing.content).slice(0, FIELD_LIMITS.noteContentMax),
        tags: sanitizeTags(updates.tags ?? existing.tags),
        updatedAt: Date.now(),
      };
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notes/${noteId}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'notes', noteId), {
            courseId: merged.courseId,
            lessonId: merged.lessonId,
            title: merged.title,
            content: merged.content,
            tags: merged.tags,
            isFavorite: merged.isFavorite,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev ? { ...prev, notes: prev.notes.map((n) => (n.id === noteId ? merged : n)) } : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notes/${noteId}`;
        try {
          await deleteDoc(doc(db, 'users', firebaseUser.uid, 'notes', noteId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev ? { ...prev, notes: prev.notes.filter((n) => n.id !== noteId) } : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const createBookmark = useCallback(
    async (input: {
      courseId: string;
      lessonId: string;
      label: string;
      note: string;
      timestampSeconds: number;
    }) => {
      if (!activeUserId || !workspace) return null;
      const label = clampString(input.label, FIELD_LIMITS.bookmarkLabelMax);
      if (!label) return null;
      const bookmarkId = generateRecordId('bm');
      const now = Date.now();
      const newBm: Bookmark = {
        id: bookmarkId,
        userId: activeUserId,
        courseId: input.courseId,
        lessonId: input.lessonId,
        label,
        note: clampString(input.note, FIELD_LIMITS.bookmarkNoteMax),
        timestampSeconds: Math.max(0, Math.min(86400, Math.floor(input.timestampSeconds))),
        createdAt: now,
        updatedAt: now,
      };
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/bookmarks/${bookmarkId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'bookmarks', bookmarkId), {
            ...newBm,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                bookmarks: [...prev.bookmarks, newBm].sort(
                  (a, b) => a.timestampSeconds - b.timestampSeconds
                ),
              }
            : prev
        );
      }
      return bookmarkId;
    },
    [activeUserId, workspace, firebaseUser]
  );

  const deleteBookmark = useCallback(
    async (bookmarkId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/bookmarks/${bookmarkId}`;
        try {
          await deleteDoc(doc(db, 'users', firebaseUser.uid, 'bookmarks', bookmarkId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev ? { ...prev, bookmarks: prev.bookmarks.filter((b) => b.id !== bookmarkId) } : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const setTimerPreset = useCallback(
    (preset: TimerPresetId, customStudy?: number, customBreak?: number) => {
      const defaults = TIMER_PRESETS[preset];
      const studyMinutes = Math.max(1, Math.min(240, customStudy ?? defaults.studyMinutes));
      const breakMinutes = Math.max(1, Math.min(60, customBreak ?? defaults.breakMinutes));
      setTimer((prev) => ({
        ...prev,
        preset,
        studyMinutes,
        breakMinutes,
        phase: 'study',
        secondsLeft: studyMinutes * 60,
        isRunning: false,
      }));
    },
    []
  );

  const startPauseTimer = useCallback(() => {
    setTimer((prev) => ({ ...prev, isRunning: !prev.isRunning }));
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      isRunning: false,
      secondsLeft: (prev.phase === 'study' ? prev.studyMinutes : prev.breakMinutes) * 60,
    }));
  }, []);

  const setTimerFocusMode = useCallback((enabled: boolean) => {
    setTimer((prev) => ({ ...prev, focusMode: enabled }));
  }, []);

  const setTimerSound = useCallback((enabled: boolean) => {
    setTimer((prev) => ({ ...prev, soundEnabled: enabled }));
  }, []);

  const setTimerLinkedCourse = useCallback((courseId: string, lessonId = '') => {
    setTimer((prev) => ({ ...prev, linkedCourseId: courseId, linkedLessonId: lessonId }));
  }, []);

  const createPlannerItem = useCallback(
    async (input: {
      courseId: string;
      title: string;
      dateKey: string;
      timeLabel: string;
      durationMinutes: number;
    }) => {
      if (!activeUserId || !workspace) return null;
      const title = clampString(input.title, FIELD_LIMITS.plannerTitleMax);
      if (!title) return null;
      const itemId = generateRecordId('plan');
      const now = Date.now();
      const item: PlannerItem = {
        id: itemId,
        userId: activeUserId,
        courseId: input.courseId || '',
        title,
        dateKey: input.dateKey,
        timeLabel: input.timeLabel || '18:00',
        durationMinutes: Math.max(5, Math.min(480, input.durationMinutes)),
        status: 'planned',
        createdAt: now,
        updatedAt: now,
      };
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/planner/${itemId}`;
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'planner', itemId), {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                planner: [...prev.planner, item].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
              }
            : prev
        );
      }
      return itemId;
    },
    [activeUserId, workspace, firebaseUser]
  );

  const updatePlannerStatus = useCallback(
    async (itemId: string, status: PlannerStatus) => {
      if (!workspace) return;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/planner/${itemId}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'planner', itemId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                planner: prev.planner.map((p) =>
                  p.id === itemId ? { ...p, status, updatedAt: Date.now() } : p
                ),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const deletePlannerItem = useCallback(
    async (itemId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/planner/${itemId}`;
        try {
          await deleteDoc(doc(db, 'users', firebaseUser.uid, 'planner', itemId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev ? { ...prev, planner: prev.planner.filter((p) => p.id !== itemId) } : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!workspace) return;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notifications/${notificationId}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid, 'notifications', notificationId), {
            isRead: true,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                notifications: prev.notifications.map((n) =>
                  n.id === notificationId ? { ...n, isRead: true } : n
                ),
              }
            : prev
        );
      }
    },
    [workspace, firebaseUser]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!workspace) return;
    if (firebaseUser) {
      const unread = workspace.notifications.filter((n) => !n.isRead);
      for (const n of unread) {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'notifications', n.id), { isRead: true });
      }
    } else {
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
            }
          : prev
      );
    }
  }, [workspace, firebaseUser]);

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(workspace, null, 2);
  }, [workspace]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      authReady,
      firebaseUser,
      isDemoMode,
      isAuthenticated: Boolean(firebaseUser || isDemoMode),
      isLoadingData,
      authError,
      clearAuthError: () => setAuthError(null),
      workspace,
      theme: activeTheme,
      toggleTheme,
      setTheme,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      enterDemoWorkspace,
      logout,
      deleteAccountData,
      completeOnboarding,
      updateProfileSettings,
      createCourse,
      updateCourse,
      deleteCourse,
      createModule,
      updateModule,
      deleteModule,
      createLesson,
      updateLesson,
      deleteLesson,
      reorderLesson,
      setLastOpenedLesson,
      createNote,
      updateNote,
      deleteNote,
      createBookmark,
      deleteBookmark,
      timer,
      setTimerPreset,
      startPauseTimer,
      resetTimer,
      setTimerFocusMode,
      setTimerSound,
      setTimerLinkedCourse,
      logCompletedStudySession,
      createPlannerItem,
      updatePlannerStatus,
      deletePlannerItem,
      markNotificationRead,
      markAllNotificationsRead,
      exportWorkspaceJson,
    }),
    [
      authReady,
      firebaseUser,
      isDemoMode,
      isLoadingData,
      authError,
      workspace,
      activeTheme,
      toggleTheme,
      setTheme,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      enterDemoWorkspace,
      logout,
      deleteAccountData,
      completeOnboarding,
      updateProfileSettings,
      createCourse,
      updateCourse,
      deleteCourse,
      createModule,
      updateModule,
      deleteModule,
      createLesson,
      updateLesson,
      deleteLesson,
      reorderLesson,
      setLastOpenedLesson,
      createNote,
      updateNote,
      deleteNote,
      createBookmark,
      deleteBookmark,
      timer,
      setTimerPreset,
      startPauseTimer,
      resetTimer,
      setTimerFocusMode,
      setTimerSound,
      setTimerLinkedCourse,
      logCompletedStudySession,
      createPlannerItem,
      updatePlannerStatus,
      deletePlannerItem,
      markNotificationRead,
      markAllNotificationsRead,
      exportWorkspaceJson,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
