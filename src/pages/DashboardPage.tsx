import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Plus,
  Video,
} from 'lucide-react';
import { AddVideoModal } from '../components/AddVideoModal';
import { AppShell } from '../components/AppShell';
import { CreateCourseModal } from '../components/CreateCourseModal';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  calculateStudyStreak,
  evaluateAchievements,
  formatDateKey,
  getCourseCompletion,
  getDailyGoalProgress,
  getOverallProgress,
  getWeeklyActivity,
} from '../utils/analytics';
import { stripHtmlToText } from '../utils/richText';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, updatePlannerStatus } = useWorkspace();
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [showCreateCourse, setShowCreateCourse] = useState(false);

  const profile = workspace?.profile;
  const courses = workspace?.courses ?? [];
  const modules = workspace?.modules ?? [];
  const lessons = workspace?.lessons ?? [];
  const notes = workspace?.notes ?? [];
  const sessions = workspace?.studySessions ?? [];
  const planner = workspace?.planner ?? [];

  const todayKey = formatDateKey(new Date());
  const activeCourses = useMemo(() => courses.filter((c) => !c.isArchived), [courses]);

  const continueLesson = useMemo(() => {
    if (workspace?.lastLessonId) {
      const exact = lessons.find((l) => l.id === workspace.lastLessonId);
      if (exact) return exact;
    }
    const inProgress = lessons.find((l) => !l.isCompleted && l.lastPositionSeconds > 0);
    return inProgress || lessons.find((l) => !l.isCompleted) || lessons[0];
  }, [lessons, workspace?.lastLessonId]);

  const continueCourse = activeCourses.find((c) => c.id === continueLesson?.courseId) ?? activeCourses[0];
  const continueModule = modules.find((m) => m.id === continueLesson?.moduleId);
  const continueCourseProgress = continueCourse
    ? getCourseCompletion(continueCourse.id, lessons)
    : { completed: 0, total: 0, percent: 0 };

  const overall = useMemo(() => getOverallProgress(lessons), [lessons]);
  const streak = useMemo(() => calculateStudyStreak(sessions), [sessions]);
  const dailyGoal = useMemo(
    () => getDailyGoalProgress(sessions, profile?.dailyTargetMinutes || 60, todayKey),
    [sessions, profile?.dailyTargetMinutes, todayKey]
  );
  const weeklyActivity = useMemo(() => getWeeklyActivity(sessions), [sessions]);
  const maxWeeklyMinutes = Math.max(30, ...weeklyActivity.map((d) => d.minutes));

  const achievements = useMemo(
    () => evaluateAchievements({ courses, modules, lessons, sessions }),
    [courses, modules, lessons, sessions]
  );
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const upcomingPlan = planner.filter((p) => p.status !== 'completed').slice(0, 4);
  const recentNotes = notes.slice(0, 3);

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <AppShell
      title={`${greeting}, ${profile?.displayName?.split(' ')[0] || 'Student'}`}
      subtitle={`Daily target ${profile?.dailyTargetMinutes || 60} min · ${streak} day study streak`}
      onOpenAddVideo={() => setShowAddVideo(true)}
    >
      <div className="space-y-6">
        {/* Top Row: Continue Learning (Prominent Focal Anchor) + Daily Goal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 flex flex-col justify-between gap-5">
            {continueLesson && continueCourse ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <p className="text-xs font-medium text-emerald-700 dark:text-[#50E79A]">
                      Continue Learning · In progress
                    </p>
                    <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-[#F0F5F7] tracking-tight">
                      {continueCourse.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-[#91A0B2]">
                      {continueModule ? `${continueModule.title} · ` : ''}
                      {continueLesson.title}
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-3xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-[#50E79A]">
                      {continueCourseProgress.percent}%
                    </div>
                    <div className="text-xs text-slate-500 dark:text-[#91A0B2] font-mono">
                      {continueCourseProgress.completed}/{continueCourseProgress.total} lessons
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#50E79A] transition-all duration-300"
                      style={{ width: `${continueCourseProgress.percent}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#91A0B2]">
                      <span>{continueCourse.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{continueCourse.studyGoal || 'Structured video curriculum'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/learn/${continueCourse.id}/${continueLesson.id}`)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] transition-colors whitespace-nowrap"
                    >
                      <span>Resume lesson</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 space-y-3">
                <p className="text-xs font-medium text-emerald-700 dark:text-[#50E79A]">
                  Continue Learning
                </p>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-[#F0F5F7]">
                  Add your first video lesson to start studying
                </h2>
                <p className="text-sm text-slate-600 dark:text-[#91A0B2]">
                  Create a course or paste any YouTube educational video URL to launch the Learning Room.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddVideo(true)}
                    className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9]"
                  >
                    Add Video Lesson
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateCourse(true)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-sm font-medium text-slate-700 dark:text-[#F0F5F7]"
                  >
                    Create Course
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Daily Goal & Quick Add */}
          <section className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-[#91A0B2]">
                  Daily Goal
                </p>
                <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7] mt-1">
                  {dailyGoal.percent}%
                </div>
                <p className="text-xs font-mono text-slate-500 dark:text-[#91A0B2] mt-0.5">
                  {dailyGoal.minutesLogged} / {dailyGoal.targetMinutes} min today
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-emerald-700 dark:text-[#50E79A]">
                <Flame className="w-4 h-4" />
                <span>{streak} days</span>
              </div>
            </div>

            <div className="h-2 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#35D9B9] transition-all duration-300"
                style={{ width: `${dailyGoal.percent}%` }}
              />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-[#253241] space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-[#91A0B2]">
                Quick Add
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddVideo(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#172231] border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-800 dark:text-[#F0F5F7] hover:border-emerald-600/40 dark:hover:border-[#50E79A]/40 transition-colors"
                >
                  <Video className="w-3.5 h-3.5 text-emerald-600 dark:text-[#50E79A]" />
                  <span>Add Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateCourse(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#172231] border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-800 dark:text-[#F0F5F7] hover:border-emerald-600/40 dark:hover:border-[#50E79A]/40 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-[#50E79A]" />
                  <span>New Course</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Learning Progress Summary Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Course Completion</div>
            <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7] mt-1">
              {overall.percent}%
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Lessons Completed</div>
            <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7] mt-1">
              {overall.completed}/{overall.total}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Study Streak</div>
            <div className="text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-[#50E79A] mt-1">
              {streak} days
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Achievements</div>
            <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7] mt-1">
              {unlockedCount}/{achievements.length}
            </div>
          </div>
        </section>

        {/* My Courses */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
              My Courses
            </h2>
            <Link
              to="/courses"
              className="text-xs font-medium text-emerald-700 dark:text-[#50E79A] hover:underline"
            >
              Manage all courses →
            </Link>
          </div>

          {activeCourses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#172231] flex items-center justify-center text-emerald-600 dark:text-[#50E79A] mx-auto">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7]">
                No courses yet
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#91A0B2] max-w-md mx-auto">
                Create a personal course to organize YouTube lectures into chapters, or add a video directly to get started.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreateCourse(true)}
                  className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9]"
                >
                  Create Course
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddVideo(true)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-700 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
                >
                  Add Video Lesson
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeCourses.slice(0, 6).map((course) => {
              const stats = getCourseCompletion(course.id, lessons);
              const firstLesson = lessons
                .filter((l) => l.courseId === course.id)
                .sort((a, b) => a.order - b.order)[0];
              return (
                <div
                  key={course.id}
                  className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] overflow-hidden flex flex-col"
                >
                  <div className="h-32 bg-slate-100 dark:bg-[#172231] relative overflow-hidden">
                    {course.coverImage ? (
                      <img
                        src={course.coverImage}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <BookOpen className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-[#91A0B2]">
                        {course.category}
                        {course.isPinned ? ' · Pinned' : ''}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7] mt-1 line-clamp-1">
                        {course.title}
                      </h3>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-500 dark:text-[#91A0B2]">
                          {stats.completed}/{stats.total} lessons
                        </span>
                        <span className="text-emerald-700 dark:text-[#50E79A] font-medium">
                          {stats.percent}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#50E79A]"
                          style={{ width: `${stats.percent}%` }}
                        />
                      </div>
                      <div className="pt-1 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            firstLesson
                              ? navigate(`/learn/${course.id}/${firstLesson.id}`)
                              : navigate(`/courses?course=${course.id}`)
                          }
                          className="text-xs font-semibold text-emerald-700 dark:text-[#50E79A] hover:underline"
                        >
                          {firstLesson ? 'Open Learning Room →' : 'Add lessons →'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Grid: Study Activity Chart, Recent Notes, Upcoming Plan, Achievements */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Study Activity */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
                  Study Activity (Last 7 Days)
                </h2>
              </div>
              <Link to="/progress" className="text-xs text-emerald-700 dark:text-[#50E79A] hover:underline">
                Details
              </Link>
            </div>

            <div className="h-36 flex items-end justify-between gap-2 pt-4">
              {weeklyActivity.map((day) => {
                const heightPct = Math.max(8, Math.round((day.minutes / maxWeeklyMinutes) * 100));
                return (
                  <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-[#91A0B2]">
                      {day.minutes > 0 ? `${day.minutes}m` : ''}
                    </span>
                    <div className="w-full max-w-[32px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all ${
                          day.minutes > 0
                            ? 'bg-[#50E79A]'
                            : 'bg-slate-200 dark:bg-[#172231]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-[#91A0B2]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Notes */}
          <section className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
                  Recent Notes
                </h2>
              </div>
              <Link to="/notes" className="text-xs text-emerald-700 dark:text-[#50E79A] hover:underline">
                All notes
              </Link>
            </div>

            {recentNotes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#91A0B2] py-4">
                No study notes yet. Create one inside any lesson or the Notes view.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#253241]">
                {recentNotes.map((note) => {
                  const c = courses.find((course) => course.id === note.courseId);
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => navigate(`/notes?note=${note.id}`)}
                      className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:opacity-85 transition-opacity"
                    >
                      <div className="text-xs font-medium text-slate-900 dark:text-[#F0F5F7] truncate">
                        {note.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#91A0B2] mt-0.5 truncate">
                        {c?.title || 'General'} · {stripHtmlToText(note.content).slice(0, 60)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Upcoming Plan & Achievements */}
          <section className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
                  Upcoming Plan
                </h2>
              </div>
              <Link to="/planner" className="text-xs text-emerald-700 dark:text-[#50E79A] hover:underline">
                Planner
              </Link>
            </div>

            {upcomingPlan.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
                No upcoming planned sessions.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingPlan.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 text-xs py-1.5 border-b border-slate-100 dark:border-[#253241] last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-[#F0F5F7] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-[#91A0B2]">
                        {item.dateKey} · {item.timeLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void updatePlannerStatus(item.id, 'completed')}
                      aria-label={`Mark ${item.title} completed`}
                      className="text-slate-400 hover:text-emerald-600 dark:hover:text-[#50E79A] shrink-0 mt-0.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-[#253241] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-[#91A0B2]">
                <Award className="w-3.5 h-3.5 text-[#50E79A]" />
                <span>{unlockedCount} milestones unlocked</span>
              </span>
              <Link to="/achievements" className="text-xs font-medium text-emerald-700 dark:text-[#50E79A] hover:underline">
                View
              </Link>
            </div>
          </section>
        </div>
      </div>

      <AddVideoModal
        isOpen={showAddVideo}
        onClose={() => setShowAddVideo(false)}
        onSuccess={(cId, lId) => navigate(`/learn/${cId}/${lId}`)}
      />
      <CreateCourseModal
        isOpen={showCreateCourse}
        onClose={() => setShowCreateCourse(false)}
      />
    </AppShell>
  );
};
