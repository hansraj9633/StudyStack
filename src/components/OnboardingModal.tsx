import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { StudySchedulePreference } from '../types/study';

const INTEREST_OPTIONS = [
  'Civil Engineering',
  'Structural Analysis',
  'RCC Design',
  'AutoCAD',
  'Programming',
  'Artificial Intelligence',
  'Machine Learning',
  'Competitive Exams',
  'Mathematics',
  'Product Design',
];

export const OnboardingModal: React.FC = () => {
  const { workspace, completeOnboarding } = useWorkspace();
  const profile = workspace?.profile;

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(profile?.dailyTargetMinutes || 60);
  const [preferredSchedule, setPreferredSchedule] = useState<StudySchedulePreference>(
    profile?.preferredSchedule || 'evening'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setInterests(profile.interests ?? []);
    setDailyTargetMinutes(profile.dailyTargetMinutes || 60);
    setPreferredSchedule(profile.preferredSchedule || 'evening');
  }, [profile?.uid, profile?.updatedAt]);

  if (!profile || profile.onboardingCompleted) return null;

  const toggleInterest = (topic: string) => {
    setInterests((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : prev.length < 10 ? [...prev, topic] : prev
    );
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await completeOnboarding({
        displayName: displayName.trim() || profile.displayName || 'Student',
        interests,
        dailyTargetMinutes,
        preferredSchedule,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-[#50E79A]">
            First-time setup
          </p>
          <h2 id="onboarding-title" className="text-xl font-semibold text-slate-900 dark:text-[#F0F5F7] mt-1">
            Personalize your StudyStack
          </h2>
          <p className="text-sm text-slate-600 dark:text-[#91A0B2] mt-1">
            Set your subjects, daily study target, and preferred routine. You can change these anytime in Settings.
          </p>
        </div>

        <form onSubmit={(e) => void handleFinish(e)} className="space-y-5">
          <div>
            <label htmlFor="onboard-name" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Your Name
            </label>
            <input
              id="onboard-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-2">
              Academic Interests & Subjects ({interests.length}/10)
            </span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((topic) => {
                const selected = interests.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleInterest(topic)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'border-emerald-600 dark:border-[#50E79A] bg-emerald-50 dark:bg-[#172231] text-emerald-800 dark:text-[#50E79A]'
                        : 'border-slate-200 dark:border-[#253241] text-slate-600 dark:text-[#91A0B2] hover:bg-slate-100 dark:hover:bg-[#172231]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{topic}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="onboard-target" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
                Daily Study Target (minutes)
              </label>
              <select
                id="onboard-target"
                value={dailyTargetMinutes}
                onChange={(e) => setDailyTargetMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              >
                <option value={30}>30 minutes / day</option>
                <option value={45}>45 minutes / day</option>
                <option value={60}>60 minutes / day</option>
                <option value={90}>90 minutes / day</option>
                <option value={120}>120 minutes / day</option>
              </select>
            </div>

            <div>
              <label htmlFor="onboard-schedule" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
                Preferred Study Window
              </label>
              <select
                id="onboard-schedule"
                value={preferredSchedule}
                onChange={(e) => setPreferredSchedule(e.target.value as StudySchedulePreference)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              >
                <option value="morning">Morning (06:00 - 12:00)</option>
                <option value="afternoon">Afternoon (12:00 - 17:00)</option>
                <option value="evening">Evening (17:00 - 22:00)</option>
                <option value="flexible">Flexible Schedule</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving preferences...' : 'Enter Dashboard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
