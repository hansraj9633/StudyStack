import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, BarChart3, CalendarDays, LogOut, Settings } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AuthModal } from '../components/AuthModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useWorkspace } from '../context/WorkspaceContext';
import type { StudySchedulePreference } from '../types/study';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, isDemoMode, updateProfileSettings, logout } = useWorkspace();
  const profile = workspace?.profile;

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [language, setLanguage] = useState(profile?.language || 'English');
  const [timezone, setTimezone] = useState(profile?.timezone || 'UTC');
  const [preferredSchedule, setPreferredSchedule] = useState<StudySchedulePreference>(
    profile?.preferredSchedule || 'evening'
  );
  const [interestsStr, setInterestsStr] = useState(profile?.interests.join(', ') || '');
  const [savedMsg, setSavedMsg] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setLanguage(profile.language || 'English');
    setTimezone(profile.timezone || 'UTC');
    setPreferredSchedule(profile.preferredSchedule || 'evening');
    setInterestsStr((profile.interests ?? []).join(', '));
  }, [profile?.uid, profile?.updatedAt]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const interests = interestsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await updateProfileSettings({
      displayName: displayName.trim() || 'Student',
      language: language.trim() || 'English',
      timezone: timezone.trim() || 'UTC',
      preferredSchedule,
      interests,
    });
    setSavedMsg(true);
    window.setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <AppShell
      title="Profile"
      subtitle="Personal study preferences, language, and account status"
    >
      <div className="max-w-3xl space-y-6">
        {/* Quick mobile/tablet links to secondary workspace sections */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:hidden">
          <Link
            to="/planner"
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-3 text-xs font-medium text-slate-900 dark:text-[#F0F5F7]"
          >
            <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
            <span>Study Planner</span>
          </Link>
          <Link
            to="/progress"
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-3 text-xs font-medium text-slate-900 dark:text-[#F0F5F7]"
          >
            <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
            <span>Progress</span>
          </Link>
          <Link
            to="/achievements"
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-3 text-xs font-medium text-slate-900 dark:text-[#F0F5F7]"
          >
            <Award className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
            <span>Achievements</span>
          </Link>
          <Link
            to="/settings"
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-3 text-xs font-medium text-slate-900 dark:text-[#F0F5F7]"
          >
            <Settings className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
            <span>Settings</span>
          </Link>
        </div>

        {/* Account Banner */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-[#172231] border border-slate-200 dark:border-[#253241] flex items-center justify-center text-xl font-semibold text-emerald-700 dark:text-[#50E79A] overflow-hidden shrink-0">
              {profile?.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                (profile?.displayName?.[0] || 'S').toUpperCase()
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
                {profile?.displayName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
                {profile?.email} · {isDemoMode ? 'Local Workspace' : 'Cloud Firestore Synced'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isDemoMode && (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9]"
              >
                Sign In to Sync Cloud
              </button>
            )}
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => {
                void logout().then(() => navigate('/'));
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-700 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Profile Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Personalization &amp; Locale
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7]"
              />
            </div>
            <div>
              <label htmlFor="prof-schedule" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Preferred Study Window
              </label>
              <select
                id="prof-schedule"
                value={preferredSchedule}
                onChange={(e) => setPreferredSchedule(e.target.value as StudySchedulePreference)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7]"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div>
              <label htmlFor="prof-lang" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Preferred Language
              </label>
              <select
                id="prof-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7]"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
              </select>
            </div>
            <div>
              <label htmlFor="prof-tz" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Time Zone
              </label>
              <input
                id="prof-tz"
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm font-mono text-slate-900 dark:text-[#F0F5F7]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-interests" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
              Academic Subjects (comma separated)
            </label>
            <input
              id="prof-interests"
              type="text"
              value={interestsStr}
              onChange={(e) => setInterestsStr(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedMsg ? (
              <span className="text-xs font-medium text-emerald-700 dark:text-[#50E79A]">
                Profile updated
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9]"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthenticated={() => navigate('/profile')}
      />
    </AppShell>
  );
};
