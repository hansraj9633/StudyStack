export type StudySchedulePreference = 'morning' | 'afternoon' | 'evening' | 'flexible';
export type ThemePreference = 'dark' | 'light';
export type TimerPresetId = 'quick' | 'deep' | 'long' | 'custom';
export type PlannerStatus = 'planned' | 'completed' | 'missed';
export type NotificationCategory = 'reminder' | 'goal' | 'milestone' | 'planner';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  onboardingCompleted: boolean;
  interests: string[];
  dailyTargetMinutes: number;
  preferredSchedule: StudySchedulePreference;
  language: string;
  timezone: string;
  theme: ThemePreference;
  notificationsEnabled: boolean;
  dailyReminderTime: string;
  weeklySummaryEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Course {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  coverImage: string;
  accentColor: string;
  studyGoal: string;
  isPinned: boolean;
  isArchived: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Module {
  id: string;
  userId: string;
  courseId: string;
  title: string;
  order: number;
  isCompleted: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Lesson {
  id: string;
  userId: string;
  courseId: string;
  moduleId: string;
  title: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  durationSeconds: number;
  lastPositionSeconds: number;
  isCompleted: boolean;
  isFavorite: boolean;
  isWatchLater: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Note {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  title: string;
  content: string;
  tags: string[];
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Bookmark {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  label: string;
  note: string;
  timestampSeconds: number;
  createdAt: number;
  updatedAt: number;
}

export interface StudySession {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  preset: TimerPresetId;
  durationMinutes: number;
  dateKey: string;
  completed: boolean;
  createdAt: number;
}

export interface PlannerItem {
  id: string;
  userId: string;
  courseId: string;
  title: string;
  dateKey: string;
  timeLabel: string;
  durationMinutes: number;
  status: PlannerStatus;
  createdAt: number;
  updatedAt: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt: number;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  progressLabel: string;
  unlocked: boolean;
  progressPercent: number;
}

export interface WorkspaceSnapshot {
  profile: UserProfile;
  courses: Course[];
  modules: Module[];
  lessons: Lesson[];
  notes: Note[];
  bookmarks: Bookmark[];
  studySessions: StudySession[];
  planner: PlannerItem[];
  notifications: NotificationItem[];
  lastLessonId?: string;
}
