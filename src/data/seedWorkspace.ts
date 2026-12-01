import type { WorkspaceSnapshot } from '../types/study';

export const LEGACY_SEED_COURSE_IDS = [
  'course_ml_intro',
  'course_rcc_design',
  'course_autocad_truss',
] as const;

export const LEGACY_SEED_MODULE_PAIRS = [
  { courseId: 'course_ml_intro', id: 'mod_ml_1' },
  { courseId: 'course_ml_intro', id: 'mod_ml_2' },
  { courseId: 'course_ml_intro', id: 'mod_ml_3' },
  { courseId: 'course_rcc_design', id: 'mod_rcc_1' },
  { courseId: 'course_rcc_design', id: 'mod_rcc_2' },
  { courseId: 'course_rcc_design', id: 'mod_rcc_3' },
  { courseId: 'course_autocad_truss', id: 'mod_cad_1' },
] as const;

export const LEGACY_SEED_LESSON_TUPLES = [
  { courseId: 'course_ml_intro', moduleId: 'mod_ml_1', id: 'les_ml_1' },
  { courseId: 'course_ml_intro', moduleId: 'mod_ml_1', id: 'les_ml_2' },
  { courseId: 'course_ml_intro', moduleId: 'mod_ml_2', id: 'les_ml_3' },
  { courseId: 'course_ml_intro', moduleId: 'mod_ml_3', id: 'les_ml_4' },
  { courseId: 'course_rcc_design', moduleId: 'mod_rcc_1', id: 'les_rcc_1' },
  { courseId: 'course_rcc_design', moduleId: 'mod_rcc_1', id: 'les_rcc_2' },
  { courseId: 'course_rcc_design', moduleId: 'mod_rcc_2', id: 'les_rcc_3' },
  { courseId: 'course_rcc_design', moduleId: 'mod_rcc_2', id: 'les_rcc_4' },
  { courseId: 'course_rcc_design', moduleId: 'mod_rcc_3', id: 'les_rcc_5' },
  { courseId: 'course_autocad_truss', moduleId: 'mod_cad_1', id: 'les_cad_1' },
] as const;

export const LEGACY_SEED_NOTE_IDS = ['note_lsm_1', 'note_ml_1'] as const;
export const LEGACY_SEED_BOOKMARK_IDS = ['bm_rcc_1', 'bm_rcc_2', 'bm_rcc_3', 'bm_ml_1'] as const;
export const LEGACY_SEED_SESSION_IDS = [
  'ses_0',
  'ses_1',
  'ses_2',
  'ses_3',
  'ses_4',
  'ses_5',
  'ses_6',
] as const;
export const LEGACY_SEED_PLANNER_IDS = ['plan_0', 'plan_1', 'plan_2', 'plan_3'] as const;
export const LEGACY_SEED_NOTIFICATION_IDS = ['notif_1', 'notif_2'] as const;

export function createEmptyWorkspace(
  userId: string,
  displayName = 'Student',
  email = 'local@studystack.app',
  photoURL = '',
  onboardingCompleted = true
): WorkspaceSnapshot {
  const now = Date.now();
  const timezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : 'UTC';

  return {
    profile: {
      uid: userId,
      displayName,
      email,
      photoURL,
      onboardingCompleted,
      interests: [],
      dailyTargetMinutes: 60,
      preferredSchedule: 'evening',
      language: 'English',
      timezone,
      theme: 'dark',
      notificationsEnabled: true,
      dailyReminderTime: '19:30',
      weeklySummaryEnabled: true,
      createdAt: now,
      updatedAt: now,
    },
    courses: [],
    modules: [],
    lessons: [],
    notes: [],
    bookmarks: [],
    studySessions: [],
    planner: [],
    notifications: [],
    lastLessonId: '',
  };
}
