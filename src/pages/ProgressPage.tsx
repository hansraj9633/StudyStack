import React, { useMemo, useState } from 'react';
import { Award, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  calculateStudyStreak,
  formatDateKey,
  getCourseCompletion,
  getDailyGoalProgress,
  getDailyMinutes,
  getOverallProgress,
  getWeeklyActivity,
} from '../utils/analytics';

export const ProgressPage: React.FC = () => {
  const { workspace } = useWorkspace();
  const [certCourseId, setCertCourseId] = useState<string | null>(null);

  const profile = workspace?.profile;
  const courses = workspace?.courses ?? [];
  const lessons = workspace?.lessons ?? [];
  const sessions = workspace?.studySessions ?? [];

  const todayKey = formatDateKey(new Date());
  const overall = useMemo(() => getOverallProgress(lessons), [lessons]);
  const streak = useMemo(() => calculateStudyStreak(sessions), [sessions]);
  const dailyGoal = useMemo(
    () => getDailyGoalProgress(sessions, profile?.dailyTargetMinutes || 60, todayKey),
    [sessions, profile?.dailyTargetMinutes, todayKey]
  );
  const weekly = useMemo(() => getWeeklyActivity(sessions), [sessions]);
  const maxWeekly = Math.max(30, ...weekly.map((w) => w.minutes));
  const totalFocusMinutes = sessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  // 28-day monthly activity heatmap
  const monthlyCells = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 28 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (27 - i));
      const key = formatDateKey(d);
      const mins = getDailyMinutes(sessions, key);
      return { key, mins, dayNum: d.getDate() };
    });
  }, [sessions]);

  const certCourse = courses.find((c) => c.id === certCourseId) || null;

  return (
    <AppShell
      title="Learning Progress"
      subtitle="Measured from your completed lessons and recorded focus study sessions"
    >
      <div className="space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Course Completion</div>
            <div className="text-3xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-[#50E79A] mt-1">
              {overall.percent}%
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Lessons Completed</div>
            <div className="text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7] mt-1">
              {overall.completed}/{overall.total}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Daily Goal</div>
            <div className="text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7] mt-1">
              {dailyGoal.percent}%
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5">
            <div className="text-xs text-slate-500 dark:text-[#91A0B2]">Study Streak</div>
            <div className="text-3xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-[#50E79A] mt-1">
              {streak} days
            </div>
          </div>
        </div>

        {/* Weekly Activity + 28-Day Calendar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
                Weekly Focus Activity
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-[#91A0B2]">
                {totalFocusMinutes} total min logged
              </span>
            </div>

            <div className="h-44 flex items-end justify-between gap-3 pt-4">
              {weekly.map((day) => {
                const h = Math.max(8, Math.round((day.minutes / maxWeekly) * 100));
                return (
                  <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-mono text-slate-500 dark:text-[#91A0B2]">
                      {day.minutes > 0 ? `${day.minutes}m` : '0'}
                    </span>
                    <div className="w-full max-w-[36px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg ${
                          day.minutes > 0 ? 'bg-[#50E79A]' : 'bg-slate-200 dark:bg-[#172231]'
                        }`}
                        style={{ height: `${h}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-[#91A0B2]">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
                28-Day Activity Calendar
              </h2>
              <span className="text-xs text-slate-500 dark:text-[#91A0B2]">
                Focus minutes per day
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {monthlyCells.map((cell) => {
                const level =
                  cell.mins >= 50
                    ? 'bg-[#50E79A] text-[#070D15]'
                    : cell.mins >= 25
                      ? 'bg-[#35D9B9]/70 text-[#070D15]'
                      : cell.mins > 0
                        ? 'bg-[#50E79A]/30 text-slate-900 dark:text-[#F0F5F7]'
                        : 'bg-slate-100 dark:bg-[#172231] text-slate-500 dark:text-[#91A0B2]';
                return (
                  <div
                    key={cell.key}
                    title={`${cell.key}: ${cell.mins} min`}
                    className={`h-10 rounded-lg flex items-center justify-center text-xs font-mono font-medium ${level}`}
                  >
                    {cell.dayNum}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Course-Wise Progress & Completion Certificates */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Course-Wise Progress
          </h2>
          {courses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
              No courses yet. Create a course and complete video lessons to track per-course progress and unlock completion records.
            </p>
          ) : (
            <div className="space-y-4">
              {courses.map((course) => {
                const stats = getCourseCompletion(course.id, lessons);
                const isDone = stats.total > 0 && stats.completed === stats.total;
                return (
                  <div key={course.id} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-[#F0F5F7]">
                          {course.title}
                        </span>
                        <span className="text-slate-500 dark:text-[#91A0B2] ml-2">
                          {course.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-slate-600 dark:text-[#91A0B2]">
                          {stats.completed}/{stats.total} lessons · {stats.percent}%
                        </span>
                        {isDone && (
                          <button
                            type="button"
                            onClick={() => setCertCourseId(course.id)}
                            className="inline-flex items-center gap-1 text-emerald-700 dark:text-[#50E79A] font-medium hover:underline"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Certificate</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#50E79A]"
                        style={{ width: `${stats.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Completion Certificate Modal */}
      {certCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl bg-[#0A121D] border border-[#50E79A]/40 p-8 text-center space-y-5 relative text-[#F0F5F7]">
            <button
              type="button"
              onClick={() => setCertCourseId(null)}
              aria-label="Close certificate"
              className="absolute top-4 right-4 p-2 text-[#91A0B2] hover:text-[#F0F5F7]"
            >
              <X className="w-4 h-4" />
            </button>
            <Award className="w-10 h-10 text-[#50E79A] mx-auto" />
            <p className="text-xs font-medium text-[#50E79A]">
              Personal Course Completion Record
            </p>
            <h3 className="text-2xl font-semibold">{certCourse.title}</h3>
            <p className="text-sm text-[#91A0B2]">
              Awarded to <strong className="text-[#F0F5F7]">{profile?.displayName}</strong> for completing every scheduled video lesson in this personal study curriculum.
            </p>
            <p className="text-xs font-mono text-[#91A0B2]">
              Completed on {todayKey} · StudyStack
            </p>
          </div>
        </div>
      )}
    </AppShell>
  );
};
