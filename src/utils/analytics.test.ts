import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStudyStreak,
  evaluateAchievements,
  formatDateKey,
  getCourseCompletion,
  getDailyGoalProgress,
  getModuleCompletion,
} from './analytics';
import type { Course, Lesson, Module, StudySession } from '../types/study';

const baseCourse: Course = {
  id: 'c1',
  userId: 'u1',
  title: 'RCC Design',
  description: '',
  category: 'Civil Engineering',
  coverImage: '',
  accentColor: '#50E79A',
  studyGoal: '',
  isPinned: true,
  isArchived: false,
  order: 0,
  createdAt: 1,
  updatedAt: 1,
};

const baseModule: Module = {
  id: 'm1',
  userId: 'u1',
  courseId: 'c1',
  title: 'Introduction',
  order: 0,
  isCompleted: false,
  createdAt: 1,
  updatedAt: 1,
};

const makeLesson = (id: string, isCompleted: boolean, lastPositionSeconds = 0): Lesson => ({
  id,
  userId: 'u1',
  courseId: 'c1',
  moduleId: 'm1',
  title: `Lesson ${id}`,
  youtubeUrl: 'https://www.youtube.com/watch?v=rfscVS0vtbw',
  youtubeVideoId: 'rfscVS0vtbw',
  durationSeconds: 600,
  lastPositionSeconds,
  isCompleted,
  isFavorite: false,
  isWatchLater: false,
  order: 0,
  createdAt: 1,
  updatedAt: 1,
});

test('course and module completion calculate accurate percentages and statuses', () => {
  const lessons = [
    makeLesson('l1', true),
    makeLesson('l2', true),
    makeLesson('l3', false, 120),
    makeLesson('l4', false, 0),
  ];

  assert.deepEqual(getCourseCompletion('c1', lessons), {
    completed: 2,
    total: 4,
    percent: 50,
  });

  assert.deepEqual(getModuleCompletion('m1', lessons), {
    completed: 2,
    total: 4,
    percent: 50,
    status: 'in_progress',
  });
});

test('calculateStudyStreak counts consecutive active days up to today or yesterday', () => {
  const today = new Date(2026, 11, 1);
  const mkSession = (offsetDays: number, mins = 25): StudySession => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offsetDays);
    return {
      id: `s_${offsetDays}`,
      userId: 'u1',
      courseId: 'c1',
      lessonId: '',
      preset: 'quick',
      durationMinutes: mins,
      dateKey: formatDateKey(d),
      completed: true,
      createdAt: 1,
    };
  };

  const sessions = [mkSession(0), mkSession(1), mkSession(2), mkSession(4)];
  assert.equal(calculateStudyStreak(sessions, today), 3);

  const yesterdayOnly = [mkSession(1), mkSession(2)];
  assert.equal(calculateStudyStreak(yesterdayOnly, today), 2);
});

test('getDailyGoalProgress and evaluateAchievements reflect real state', () => {
  const today = new Date(2026, 11, 1);
  const todayKey = formatDateKey(today);
  const sessions: StudySession[] = [
    {
      id: 's1',
      userId: 'u1',
      courseId: 'c1',
      lessonId: '',
      preset: 'deep',
      durationMinutes: 45,
      dateKey: todayKey,
      completed: true,
      createdAt: 1,
    },
  ];

  const goal = getDailyGoalProgress(sessions, 60, todayKey);
  assert.equal(goal.minutesLogged, 45);
  assert.equal(goal.percent, 75);

  const lessons = [makeLesson('l1', true), makeLesson('l2', true)];
  const badges = evaluateAchievements({
    courses: [baseCourse],
    modules: [baseModule],
    lessons,
    sessions,
    today,
  });

  const firstCourse = badges.find((b) => b.id === 'first-course');
  const courseDone = badges.find((b) => b.id === 'course-completion');
  const tenLessons = badges.find((b) => b.id === 'ten-lessons');

  assert.equal(firstCourse?.unlocked, true);
  assert.equal(courseDone?.unlocked, true);
  assert.equal(tenLessons?.unlocked, false);
  assert.equal(tenLessons?.progressPercent, 20);
});
