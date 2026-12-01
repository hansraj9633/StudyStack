import assert from 'node:assert/strict';
import test from 'node:test';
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
} from './seedWorkspace.ts';

test('createEmptyWorkspace returns zero preloaded dummy records', () => {
  const ws = createEmptyWorkspace('user_123', 'Sam', 'sam@example.com', '', false);

  assert.equal(ws.profile.uid, 'user_123');
  assert.equal(ws.profile.displayName, 'Sam');
  assert.equal(ws.profile.email, 'sam@example.com');
  assert.equal(ws.profile.onboardingCompleted, false);
  assert.deepEqual(ws.profile.interests, []);

  assert.equal(ws.courses.length, 0);
  assert.equal(ws.modules.length, 0);
  assert.equal(ws.lessons.length, 0);
  assert.equal(ws.notes.length, 0);
  assert.equal(ws.bookmarks.length, 0);
  assert.equal(ws.studySessions.length, 0);
  assert.equal(ws.planner.length, 0);
  assert.equal(ws.notifications.length, 0);
  assert.equal(ws.lastLessonId, '');
});

test('legacy seed ID lists cover all previously seeded dummy IDs', () => {
  assert.deepEqual(LEGACY_SEED_COURSE_IDS, [
    'course_ml_intro',
    'course_rcc_design',
    'course_autocad_truss',
  ]);
  assert.equal(LEGACY_SEED_MODULE_PAIRS.length, 7);
  assert.equal(LEGACY_SEED_LESSON_TUPLES.length, 10);
  assert.equal(LEGACY_SEED_NOTE_IDS.length, 2);
  assert.equal(LEGACY_SEED_BOOKMARK_IDS.length, 4);
  assert.equal(LEGACY_SEED_SESSION_IDS.length, 7);
  assert.equal(LEGACY_SEED_PLANNER_IDS.length, 4);
  assert.equal(LEGACY_SEED_NOTIFICATION_IDS.length, 2);
});
