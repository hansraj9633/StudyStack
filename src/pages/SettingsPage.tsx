import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Moon, Sun, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useWorkspace } from '../context/WorkspaceContext';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    workspace,
    theme,
    setTheme,
    updateProfileSettings,
    exportWorkspaceJson,
    deleteAccountData,
    sendPasswordReset,
    firebaseUser,
  } = useWorkspace();

  const profile = workspace?.profile;
  const [dailyTarget, setDailyTarget] = useState(String(profile?.dailyTargetMinutes || 60));
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notificationsEnabled ?? true
  );
  const [reminderTime, setReminderTime] = useState(profile?.dailyReminderTime || '19:30');
  const [weeklySummary, setWeeklySummary] = useState(profile?.weeklySummaryEnabled ?? true);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDailyTarget(String(profile.dailyTargetMinutes || 60));
    setNotificationsEnabled(profile.notificationsEnabled ?? true);
    setReminderTime(profile.dailyReminderTime || '19:30');
    setWeeklySummary(profile.weeklySummaryEnabled ?? true);
  }, [profile?.uid, profile?.updatedAt]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({
      dailyTargetMinutes: Math.max(10, Math.min(720, Number(dailyTarget) || 60)),
      notificationsEnabled,
      dailyReminderTime: reminderTime,
      weeklySummaryEnabled: weeklySummary,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const handleExport = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    await deleteAccountData();
    navigate('/');
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Appearance, daily study goals, notifications, data export, and account privacy"
    >
      <div className="max-w-3xl space-y-6">
        {/* Theme & Appearance */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
                Workspace Theme
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-0.5">
                Dark mode is default. Switch between dark slate and crisp light surfaces anytime.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#172231] border border-slate-200 dark:border-[#253241]">
              <button
                type="button"
                onClick={() => void setTheme('dark')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#070D15] text-[#50E79A]'
                    : 'text-slate-600 dark:text-[#91A0B2]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => void setTheme('light')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-[#91A0B2]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
            </div>
          </div>
          <div className="pt-2">
            <PWAInstallButton variant="compact" />
          </div>
        </section>

        {/* Daily Goal & Notification Preferences */}
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Daily Goal &amp; Reminders
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-daily-target" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Daily Study Target (minutes)
              </label>
              <input
                id="set-daily-target"
                type="number"
                min={10}
                max={720}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm font-mono text-slate-900 dark:text-[#F0F5F7]"
              />
            </div>

            <div>
              <label htmlFor="set-reminder-time" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Daily Reminder Time
              </label>
              <input
                id="set-reminder-time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm font-mono text-slate-900 dark:text-[#F0F5F7]"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-[#F0F5F7] cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="rounded border-slate-300 dark:border-[#253241] accent-[#50E79A]"
              />
              <span>Enable daily study &amp; goal reminder notifications</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-[#F0F5F7] cursor-pointer">
              <input
                type="checkbox"
                checked={weeklySummary}
                onChange={(e) => setWeeklySummary(e.target.checked)}
                className="rounded border-slate-300 dark:border-[#253241] accent-[#50E79A]"
              />
              <span>Enable weekly progress summary</span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="text-xs font-medium text-emerald-700 dark:text-[#50E79A]">
                Preferences saved
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9]"
            >
              Save Settings
            </button>
          </div>
        </form>

        {/* Data Export, Password Reset & Account Deletion */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Data Management &amp; Security
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-800 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Personal Data (JSON)</span>
            </button>

            {firebaseUser?.email && (
              <button
                type="button"
                onClick={() => {
                  void sendPasswordReset(firebaseUser.email!).then((res) =>
                    setResetNotice(res.message)
                  );
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-800 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
              >
                Send Password Reset Email
              </button>
            )}
          </div>

          {resetNotice && (
            <p className="text-xs text-emerald-700 dark:text-[#50E79A]">{resetNotice}</p>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-[#253241] space-y-3">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-500 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete account and all personal learning data</span>
              </button>
            ) : (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-3">
                <p className="text-xs text-slate-900 dark:text-[#F0F5F7]">
                  This permanently deletes your courses, notes, bookmarks, planner tasks, and study history. This action cannot be undone.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDeleteAccount()}
                    className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    Confirm Permanent Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-700 dark:text-[#91A0B2]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Legal & YouTube API Disclosure */}
        <section className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-2 text-xs text-slate-600 dark:text-[#91A0B2]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Legal &amp; YouTube Terms
          </h2>
          <p className="leading-relaxed">
            StudyStack embeds user-provided videos using the official YouTube IFrame Player without blocking advertisements or caching audiovisual streams.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-emerald-700 dark:text-[#50E79A]">
            <Link to="/terms" className="hover:underline">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              YouTube Terms of Service
            </a>
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Google Privacy Policy
            </a>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
