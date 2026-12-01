import React, { useMemo } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useWorkspace } from '../context/WorkspaceContext';
import { evaluateAchievements } from '../utils/analytics';

export const AchievementsPage: React.FC = () => {
  const { workspace } = useWorkspace();

  const badges = useMemo(
    () =>
      evaluateAchievements({
        courses: workspace?.courses ?? [],
        modules: workspace?.modules ?? [],
        lessons: workspace?.lessons ?? [],
        sessions: workspace?.studySessions ?? [],
      }),
    [workspace]
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <AppShell
      title="Achievements"
      subtitle={`Private study milestones · ${unlockedCount} of ${badges.length} unlocked`}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((badge) => (
          <div
            key={badge.id}
            className={`rounded-2xl border p-5 space-y-4 ${
              badge.unlocked
                ? 'border-emerald-600/40 dark:border-[#50E79A]/40 bg-white dark:bg-[#111B28]'
                : 'border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  badge.unlocked
                    ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A]'
                    : 'bg-slate-100 dark:bg-[#172231] text-slate-400 dark:text-[#91A0B2]'
                }`}
              >
                {badge.unlocked ? <CheckCircle2 className="w-5 h-5" /> : <Award className="w-5 h-5" />}
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-[#91A0B2]">
                {badge.unlocked ? 'Unlocked' : badge.progressLabel}
              </span>
            </div>

            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7]">
                {badge.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#91A0B2] mt-1 leading-relaxed">
                {badge.description}
              </p>
            </div>

            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#50E79A]"
                style={{ width: `${badge.progressPercent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
};
