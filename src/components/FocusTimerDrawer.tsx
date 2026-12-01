import React, { useState } from 'react';
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TIMER_PRESETS, useWorkspace } from '../context/WorkspaceContext';
import type { TimerPresetId } from '../types/study';
import { formatTimestamp } from '../utils/youtube';

interface FocusTimerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FocusTimerDrawer: React.FC<FocusTimerDrawerProps> = ({ isOpen, onClose }) => {
  const {
    workspace,
    timer,
    setTimerPreset,
    startPauseTimer,
    resetTimer,
    setTimerFocusMode,
    setTimerSound,
    setTimerLinkedCourse,
    logCompletedStudySession,
  } = useWorkspace();

  const [customStudy, setCustomStudy] = useState(String(timer.studyMinutes));
  const [customBreak, setCustomBreak] = useState(String(timer.breakMinutes));
  const [loggedFeedback, setLoggedFeedback] = useState(false);

  const courses = workspace?.courses.filter((c) => !c.isArchived) ?? [];
  const recentSessions = workspace?.studySessions.slice(0, 6) ?? [];

  if (!isOpen && !timer.focusMode) return null;

  const totalPhaseSeconds =
    (timer.phase === 'study' ? timer.studyMinutes : timer.breakMinutes) * 60;
  const elapsedMinutes = Math.max(
    1,
    Math.round((totalPhaseSeconds - timer.secondsLeft) / 60) || timer.studyMinutes
  );

  const handleLogNow = async () => {
    await logCompletedStudySession(elapsedMinutes);
    setLoggedFeedback(true);
    window.setTimeout(() => setLoggedFeedback(false), 2500);
  };

  if (timer.focusMode) {
    const activeCourse = courses.find((c) => c.id === timer.linkedCourseId) ?? courses[0];
    return (
      <div className="fixed inset-0 z-50 bg-[#070D15] text-[#F0F5F7] flex flex-col items-center justify-center p-6">
        <button
          type="button"
          onClick={() => setTimerFocusMode(false)}
          className="absolute top-6 right-6 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#253241] bg-[#111B28] text-xs font-medium text-[#91A0B2] hover:text-[#F0F5F7] transition-colors"
        >
          <Minimize2 className="w-4 h-4" />
          <span>Exit Focus Mode</span>
        </button>

        <div className="max-w-md w-full text-center space-y-6">
          <p className="text-xs font-medium text-[#50E79A]">
            {timer.phase === 'study' ? 'Focus Study Session' : 'Break Interval'}
            {activeCourse ? ` · ${activeCourse.title}` : ''}
          </p>
          <div className="text-6xl sm:text-7xl font-mono font-semibold tracking-tight tabular-nums text-[#F0F5F7]">
            {formatTimestamp(timer.secondsLeft)}
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={startPauseTimer}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] transition-colors"
            >
              {timer.isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timer.isRunning ? 'Pause' : 'Start Focus'}</span>
            </button>
            <button
              type="button"
              onClick={resetTimer}
              aria-label="Reset focus timer"
              className="p-3 rounded-xl border border-[#253241] bg-[#111B28] text-[#91A0B2] hover:text-[#F0F5F7] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" role="dialog" aria-modal="true" aria-labelledby="focus-timer-heading">
      <div className="w-full max-w-md bg-white dark:bg-[#0A121D] border-l border-slate-200 dark:border-[#253241] h-full overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="focus-timer-heading" className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
              Focus & Study Timer
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-0.5">
              Track deliberate study blocks against your daily target.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-[#91A0B2] dark:hover:text-[#F0F5F7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#111B28] p-6 text-center space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#91A0B2]">
            <span className="font-medium text-emerald-700 dark:text-[#50E79A]">
              {timer.phase === 'study' ? 'Study Block' : 'Break Time'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerSound(!timer.soundEnabled)}
                aria-label={timer.soundEnabled ? 'Mute timer alert' : 'Enable timer alert'}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-[#172231]"
              >
                {timer.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setTimerFocusMode(true)}
                aria-label="Enter distraction-free focus mode"
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-[#172231]"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-5xl font-mono font-semibold tabular-nums text-slate-900 dark:text-[#F0F5F7]">
            {formatTimestamp(timer.secondsLeft)}
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={startPauseTimer}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] transition-colors"
            >
              {timer.isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timer.isRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#172231] text-sm font-medium text-slate-700 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#1e2c3f]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleLogNow()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-[#50E79A] hover:underline pt-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {loggedFeedback
                ? 'Session logged to daily activity'
                : `Log completed session (${timer.studyMinutes} min)`}
            </span>
          </button>
        </div>

        <div className="space-y-3">
          <span className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7]">
            Study Presets
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(TIMER_PRESETS) as TimerPresetId[]).map((presetKey) => {
              const info = TIMER_PRESETS[presetKey];
              const active = timer.preset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() =>
                    presetKey === 'custom'
                      ? setTimerPreset('custom', Number(customStudy) || 40, Number(customBreak) || 10)
                      : setTimerPreset(presetKey)
                  }
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    active
                      ? 'border-emerald-600 dark:border-[#50E79A] bg-emerald-50 dark:bg-[#172231]'
                      : 'border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] hover:bg-slate-50 dark:hover:bg-[#172231]'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-[#F0F5F7]">
                    {info.label}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-[#91A0B2] mt-0.5">
                    {presetKey === 'custom'
                      ? `${customStudy}m / ${customBreak}m`
                      : `${info.studyMinutes}m study · ${info.breakMinutes}m break`}
                  </div>
                </button>
              );
            })}
          </div>

          {timer.preset === 'custom' && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="custom-study-min" className="block text-[11px] text-slate-500 dark:text-[#91A0B2] mb-1">
                  Study (min)
                </label>
                <input
                  id="custom-study-min"
                  type="number"
                  min={1}
                  max={240}
                  value={customStudy}
                  onChange={(e) => {
                    setCustomStudy(e.target.value);
                    setTimerPreset('custom', Number(e.target.value) || 25, Number(customBreak) || 5);
                  }}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#111B28] px-3 py-2 text-xs font-mono text-slate-900 dark:text-[#F0F5F7]"
                />
              </div>
              <div>
                <label htmlFor="custom-break-min" className="block text-[11px] text-slate-500 dark:text-[#91A0B2] mb-1">
                  Break (min)
                </label>
                <input
                  id="custom-break-min"
                  type="number"
                  min={1}
                  max={60}
                  value={customBreak}
                  onChange={(e) => {
                    setCustomBreak(e.target.value);
                    setTimerPreset('custom', Number(customStudy) || 25, Number(e.target.value) || 5);
                  }}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#111B28] px-3 py-2 text-xs font-mono text-slate-900 dark:text-[#F0F5F7]"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="timer-course-link" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
            Link Session to Course
          </label>
          <select
            id="timer-course-link"
            value={timer.linkedCourseId || courses[0]?.id || ''}
            onChange={(e) => setTimerLinkedCourse(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#111B28] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7]"
          >
            {courses.length === 0 ? (
              <option value="">General Study (no course linked)</option>
            ) : (
              courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-medium text-slate-700 dark:text-[#F0F5F7]">
            Recent Focus Sessions
          </h3>
          {recentSessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
              No completed study sessions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-[#253241] rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28]">
              {recentSessions.map((ses) => {
                const c = workspace?.courses.find((course) => course.id === ses.courseId);
                return (
                  <div key={ses.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-[#F0F5F7] truncate">
                        {c?.title || 'General Study'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#91A0B2] font-mono">
                        {ses.dateKey} · {TIMER_PRESETS[ses.preset]?.label || 'Study'}
                      </p>
                    </div>
                    <span className="font-mono font-medium text-emerald-700 dark:text-[#50E79A] shrink-0 ml-2">
                      {ses.durationMinutes} min
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
