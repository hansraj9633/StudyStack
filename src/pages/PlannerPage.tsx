import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatDateKey } from '../utils/analytics';

export const PlannerPage: React.FC = () => {
  const { workspace, createPlannerItem, updatePlannerStatus, deletePlannerItem } = useWorkspace();

  const courses = workspace?.courses ?? [];
  const planner = workspace?.planner ?? [];
  const todayKey = formatDateKey(new Date());

  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [dateKey, setDateKey] = useState(todayKey);
  const [timeLabel, setTimeLabel] = useState('19:00');
  const [durationMinutes, setDurationMinutes] = useState('45');

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createPlannerItem({
      courseId,
      title: title.trim(),
      dateKey,
      timeLabel,
      durationMinutes: Number(durationMinutes) || 45,
    });
    setTitle('');
  };

  // Next 7-day schedule strip
  const weekDays = useMemo(() => {
    const today = new Date();
    const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric' });
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      return {
        dateKey: formatDateKey(d),
        label: fmt.format(d),
      };
    });
  }, []);

  const normalizedItems = useMemo(
    () =>
      planner.map((item) => {
        const isPast = item.dateKey < todayKey && item.status === 'planned';
        return {
          ...item,
          effectiveStatus: isPast ? ('missed' as const) : item.status,
        };
      }),
    [planner, todayKey]
  );

  return (
    <AppShell
      title="Study Planner"
      subtitle="Schedule daily and weekly study blocks and stay ahead of your targets"
    >
      <div className="space-y-6">
        {/* Add Planned Session Form */}
        <form
          onSubmit={(e) => void handleAddPlan(e)}
          className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-4">
            <label htmlFor="plan-title" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
              Study Task / Session
            </label>
            <input
              id="plan-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Chapter 2 Limit State Numericals"
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="plan-course" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
              Course
            </label>
            <select
              id="plan-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
            >
              <option value="">General Study</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="plan-date" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
              Date
            </label>
            <input
              id="plan-date"
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-[#F0F5F7]"
            />
          </div>

          <div className="md:col-span-1">
            <label htmlFor="plan-time" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
              Time
            </label>
            <input
              id="plan-time"
              type="time"
              value={timeLabel}
              onChange={(e) => setTimeLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-2 py-2 text-xs font-mono text-slate-900 dark:text-[#F0F5F7]"
            />
          </div>

          <div className="md:col-span-2 flex gap-2">
            <div className="w-20">
              <label htmlFor="plan-mins" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Min
              </label>
              <input
                id="plan-mins"
                type="number"
                min={5}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-[#F0F5F7]"
              />
            </div>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] self-end h-[34px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule</span>
            </button>
          </div>
        </form>

        {/* Weekly Calendar Strip */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            7-Day Calendar View
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {weekDays.map((day) => {
              const dayTasks = normalizedItems.filter((i) => i.dateKey === day.dateKey);
              const isToday = day.dateKey === todayKey;
              return (
                <div
                  key={day.dateKey}
                  className={`rounded-xl border p-3 min-h-[110px] space-y-2 ${
                    isToday
                      ? 'border-emerald-600 dark:border-[#50E79A] bg-emerald-50/40 dark:bg-[#172231]'
                      : 'border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#0A121D]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-[#F0F5F7]">
                      {day.label}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-medium text-emerald-700 dark:text-[#50E79A]">
                        Today
                      </span>
                    )}
                  </div>
                  {dayTasks.length === 0 ? (
                    <p className="text-[11px] text-slate-400 dark:text-[#91A0B2]">Open</p>
                  ) : (
                    <div className="space-y-1.5">
                      {dayTasks.map((t) => (
                        <div key={t.id} className="text-[11px] text-slate-700 dark:text-[#F0F5F7] truncate">
                          <span className="font-mono text-emerald-700 dark:text-[#50E79A] mr-1">
                            {t.timeLabel}
                          </span>
                          <span className={t.effectiveStatus === 'completed' ? 'line-through opacity-60' : ''}>
                            {t.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* All Planned Tasks */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Planned &amp; Completed Sessions
          </h2>

          {normalizedItems.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
              No sessions scheduled yet. Add your next study block above.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-[#253241]">
              {normalizedItems.map((item) => {
                const c = courses.find((course) => course.id === item.courseId);
                const nextStatus = item.status === 'completed' ? 'planned' : 'completed';
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void updatePlannerStatus(item.id, nextStatus)}
                        aria-label={`Toggle completion for ${item.title}`}
                        className="mt-0.5 shrink-0"
                      >
                        {item.effectiveStatus === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
                        ) : item.effectiveStatus === 'missed' ? (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium text-slate-900 dark:text-[#F0F5F7] ${
                            item.effectiveStatus === 'completed' ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-0.5 font-mono">
                          {item.dateKey} · {item.timeLabel} · {item.durationMinutes} min
                          {c ? ` · ${c.title}` : ''}
                          {item.effectiveStatus === 'missed' ? ' · Missed' : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deletePlannerItem(item.id)}
                      aria-label={`Delete planned session ${item.title}`}
                      className="p-1.5 text-slate-400 hover:text-rose-500 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
};
