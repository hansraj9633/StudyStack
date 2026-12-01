import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  FileText,
  FolderKanban,
  Home,
  Moon,
  Plus,
  Settings,
  Sun,
  Timer,
  User,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatTimestamp } from '../utils/youtube';
import { AddVideoModal } from './AddVideoModal';
import { FocusTimerDrawer } from './FocusTimerDrawer';
import { OnboardingModal } from './OnboardingModal';
import { PWAInstallButton } from './PWAInstallButton';

const MAIN_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/courses', label: 'My Courses', icon: BookOpen },
  { to: '/library', label: 'My Library', icon: FolderKanban },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/planner', label: 'Study Planner', icon: CalendarDays },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/achievements', label: 'Achievements', icon: Award },
];

const PERSONAL_NAV = [
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/courses', label: 'Courses', icon: BookOpen },
  { to: '/library', label: 'Library', icon: FolderKanban },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/profile', label: 'Profile', icon: User },
];

interface AppShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onOpenAddVideo?: () => void;
}

export const AppShell: React.FC<AppShellProps> = ({
  title,
  subtitle,
  children,
  onOpenAddVideo,
}) => {
  const navigate = useNavigate();
  const {
    workspace,
    theme,
    toggleTheme,
    timer,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();

  const [showAddVideo, setShowAddVideo] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const notifications = workspace?.notifications ?? [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const profile = workspace?.profile;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#070D15] dark:text-[#F0F5F7]">
      {/* Desktop & Tablet Sidebar */}
      <aside className="hidden md:flex md:w-20 lg:w-64 shrink-0 flex-col border-r border-slate-200 dark:border-[#253241] bg-white dark:bg-[#0A121D] sticky top-0 h-screen">
        <div className="px-4 lg:px-5 h-16 flex items-center border-b border-slate-200 dark:border-[#253241]">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-[#111B28] border border-[#253241] flex items-center justify-center shrink-0">
              <div className="w-2.5 h-2.5 rounded-sm bg-[#50E79A]" />
            </div>
            <div className="hidden lg:block min-w-0">
              <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-[#F0F5F7] truncate">
                StudyStack
              </div>
              <div className="text-[11px] text-slate-500 dark:text-[#91A0B2] truncate">
                Personal learning environment
              </div>
            </div>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Workspace navigation">
          <div>
            <p className="hidden lg:block px-3 text-[11px] font-medium text-slate-400 dark:text-[#91A0B2] mb-2">
              Main navigation
            </p>
            <ul className="space-y-1">
              {MAIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A]'
                            : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#111B28]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="hidden lg:inline">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="hidden lg:block px-3 text-[11px] font-medium text-slate-400 dark:text-[#91A0B2] mb-2">
              Personal
            </p>
            <ul className="space-y-1">
              {PERSONAL_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A]'
                            : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#111B28]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="hidden lg:inline">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-[#253241] space-y-2">
          <div className="hidden lg:block">
            <PWAInstallButton />
          </div>
          <button
            type="button"
            onClick={() => setShowTimer(true)}
            className="w-full flex items-center justify-center lg:justify-between px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-800 dark:text-[#F0F5F7] hover:border-emerald-600/40 dark:hover:border-[#50E79A]/40 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Timer className="w-4 h-4 text-emerald-600 dark:text-[#50E79A] shrink-0" />
              <span className="hidden lg:inline">Focus Timer</span>
            </span>
            <span className="hidden lg:inline font-mono text-emerald-700 dark:text-[#50E79A]">
              {formatTimestamp(timer.secondsLeft)}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-[#253241] bg-white/90 dark:bg-[#070D15]/90 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-[#F0F5F7] truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="hidden sm:block text-xs text-slate-500 dark:text-[#91A0B2] truncate">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTimer(true)}
              className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-100 dark:bg-[#111B28] text-xs font-mono font-medium text-emerald-700 dark:text-[#50E79A]"
              aria-label="Open focus timer"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>{formatTimestamp(timer.secondsLeft)}</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleTheme()}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifs(!showNotifs)}
                aria-label="Notifications"
                className="p-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#50E79A] text-[#070D15] text-[10px] font-mono font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] shadow-xl p-4 space-y-3 z-50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-[#F0F5F7]">
                      Study Reminders
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="text-[11px] font-medium text-emerald-700 dark:text-[#50E79A] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#91A0B2] py-2">
                      You are all caught up.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => void markNotificationRead(n.id)}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                            n.isRead
                              ? 'border-slate-100 dark:border-[#253241]/60 opacity-70'
                              : 'border-emerald-600/30 dark:border-[#50E79A]/30 bg-emerald-50/50 dark:bg-[#172231]'
                          }`}
                        >
                          <div className="text-xs font-medium text-slate-900 dark:text-[#F0F5F7]">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-[#91A0B2] mt-0.5">
                            {n.message}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => (onOpenAddVideo ? onOpenAddVideo() : setShowAddVideo(true))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Video</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              aria-label="Open profile"
              className="hidden sm:flex w-8 h-8 rounded-xl bg-slate-200 dark:bg-[#172231] border border-slate-300 dark:border-[#253241] items-center justify-center text-xs font-semibold text-slate-800 dark:text-[#F0F5F7] overflow-hidden shrink-0"
            >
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
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white dark:bg-[#0A121D] border-t border-slate-200 dark:border-[#253241] grid grid-cols-5"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-emerald-700 dark:text-[#50E79A]'
                    : 'text-slate-500 dark:text-[#91A0B2]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <AddVideoModal
        isOpen={showAddVideo}
        onClose={() => setShowAddVideo(false)}
        onSuccess={(courseId, lessonId) => navigate(`/learn/${courseId}/${lessonId}`)}
      />
      <FocusTimerDrawer isOpen={showTimer} onClose={() => setShowTimer(false)} />
      <OnboardingModal />
    </div>
  );
};
