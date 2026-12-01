import type {
  AchievementBadge,
  Course,
  Lesson,
  Module,
  StudySession,
} from '../types/study';

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCourseCompletion(courseId: string, lessons: Lesson[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const courseLessons = lessons.filter((l) => l.courseId === courseId);
  const total = courseLessons.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };
  const completed = courseLessons.filter((l) => l.isCompleted).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function getModuleCompletion(moduleId: string, lessons: Lesson[]): {
  completed: number;
  total: number;
  percent: number;
  status: 'completed' | 'in_progress' | 'not_started';
} {
  const modLessons = lessons.filter((l) => l.moduleId === moduleId);
  const total = modLessons.length;
  const completed = modLessons.filter((l) => l.isCompleted).length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0, status: 'not_started' };
  }
  const percent = Math.round((completed / total) * 100);
  const status =
    completed === total
      ? 'completed'
      : completed > 0 || modLessons.some((l) => l.lastPositionSeconds > 0)
        ? 'in_progress'
        : 'not_started';
  return { completed, total, percent, status };
}

export function getOverallProgress(lessons: Lesson[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = lessons.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };
  const completed = lessons.filter((l) => l.isCompleted).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function getDailyMinutes(sessions: StudySession[], dateKey: string): number {
  return sessions
    .filter((s) => s.completed && s.dateKey === dateKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function getDailyGoalProgress(
  sessions: StudySession[],
  dailyTargetMinutes: number,
  todayKey: string
): {
  minutesLogged: number;
  targetMinutes: number;
  percent: number;
} {
  const minutesLogged = getDailyMinutes(sessions, todayKey);
  const safeTarget = Math.max(10, dailyTargetMinutes);
  return {
    minutesLogged,
    targetMinutes: safeTarget,
    percent: Math.min(100, Math.round((minutesLogged / safeTarget) * 100)),
  };
}

export function calculateStudyStreak(
  sessions: StudySession[],
  today: Date = new Date()
): number {
  const activeDates = new Set(
    sessions.filter((s) => s.completed && s.durationMinutes > 0).map((s) => s.dateKey)
  );
  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayKey = formatDateKey(cursor);

  // If no session logged today yet, check starting from yesterday so active streaks don't drop prematurely
  if (!activeDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeDates.has(formatDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  minutes: number;
}

export function getWeeklyActivity(
  sessions: StudySession[],
  today: Date = new Date()
): DailyActivityPoint[] {
  const result: DailyActivityPoint[] = [];
  const weekdayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = formatDateKey(d);
    result.push({
      dateKey: key,
      label: weekdayFormatter.format(d),
      minutes: getDailyMinutes(sessions, key),
    });
  }
  return result;
}

export function evaluateAchievements(params: {
  courses: Course[];
  modules: Module[];
  lessons: Lesson[];
  sessions: StudySession[];
  today?: Date;
}): AchievementBadge[] {
  const { courses, lessons, sessions, today = new Date() } = params;
  const completedLessons = lessons.filter((l) => l.isCompleted).length;
  const streak = calculateStudyStreak(sessions, today);
  const totalFocusMinutes = sessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const completedCourses = courses.filter((c) => {
    const stats = getCourseCompletion(c.id, lessons);
    return stats.total > 0 && stats.completed === stats.total;
  }).length;

  const uniqueStudyDays = new Set(
    sessions.filter((s) => s.completed).map((s) => s.dateKey)
  ).size;

  return [
    {
      id: 'first-course',
      title: 'First Course Created',
      description: 'Structure your first subject into a personal video course.',
      progressLabel: `${Math.min(courses.length, 1)} / 1 course`,
      unlocked: courses.length >= 1,
      progressPercent: courses.length >= 1 ? 100 : 0,
    },
    {
      id: 'ten-lessons',
      title: 'First 10 Lessons Completed',
      description: 'Finish 10 video lessons across any of your personal courses.',
      progressLabel: `${Math.min(completedLessons, 10)} / 10 lessons`,
      unlocked: completedLessons >= 10,
      progressPercent: Math.min(100, Math.round((completedLessons / 10) * 100)),
    },
    {
      id: 'seven-day-streak',
      title: 'Seven-Day Study Streak',
      description: 'Log completed focus study sessions for 7 consecutive days.',
      progressLabel: `${Math.min(streak, 7)} / 7 days`,
      unlocked: streak >= 7,
      progressPercent: Math.min(100, Math.round((streak / 7) * 100)),
    },
    {
      id: 'ten-hours-focus',
      title: '10 Hours of Focus Sessions',
      description: 'Accumulate 600 minutes of deliberate focus timer study.',
      progressLabel: `${Math.min(totalFocusMinutes, 600)} / 600 min`,
      unlocked: totalFocusMinutes >= 600,
      progressPercent: Math.min(100, Math.round((totalFocusMinutes / 600) * 100)),
    },
    {
      id: 'course-completion',
      title: 'Course Completion',
      description: 'Complete every video lesson inside one full course.',
      progressLabel: `${Math.min(completedCourses, 1)} / 1 completed`,
      unlocked: completedCourses >= 1,
      progressPercent: completedCourses >= 1 ? 100 : 0,
    },
    {
      id: 'consistent-learner',
      title: 'Consistent Learner',
      description: 'Record study sessions on 14 separate calendar days.',
      progressLabel: `${Math.min(uniqueStudyDays, 14)} / 14 days`,
      unlocked: uniqueStudyDays >= 14,
      progressPercent: Math.min(100, Math.round((uniqueStudyDays / 14) * 100)),
    },
  ];
}
