import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Play,
  Plus,
  Star,
  Trash2,
  Watch,
} from 'lucide-react';
import { AddVideoModal } from '../components/AddVideoModal';
import { AppShell } from '../components/AppShell';
import { RichTextEditor } from '../components/RichTextEditor';
import { YouTubePlayer, type YouTubePlayerHandle } from '../components/YouTubePlayer';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  calculateStudyStreak,
  getCourseCompletion,
  getModuleCompletion,
} from '../utils/analytics';
import { formatTimestamp, parseTimestampToSeconds } from '../utils/youtube';

export const LearningRoomPage: React.FC = () => {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const navigate = useNavigate();
  const {
    workspace,
    setLastOpenedLesson,
    updateLesson,
    createNote,
    updateNote,
    createBookmark,
    deleteBookmark,
    setTimerLinkedCourse,
    startPauseTimer,
    timer,
  } = useWorkspace();

  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const [activeTab, setActiveTab] = useState<'notes' | 'bookmarks' | 'curriculum'>('notes');
  const [showAddVideo, setShowAddVideo] = useState(false);

  // Bookmark form state
  const [bmLabel, setBmLabel] = useState('');
  const [bmNote, setBmNote] = useState('');
  const [bmTimeInput, setBmTimeInput] = useState('00:00');
  const [bmError, setBmError] = useState<string | null>(null);

  // Note autosave state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  const courses = workspace?.courses ?? [];
  const modules = workspace?.modules ?? [];
  const lessons = workspace?.lessons ?? [];
  const notes = workspace?.notes ?? [];
  const bookmarks = workspace?.bookmarks ?? [];
  const sessions = workspace?.studySessions ?? [];

  const activeCourse =
    courses.find((c) => c.id === courseId) || courses.find((c) => !c.isArchived) || courses[0];

  const courseModules = useMemo(
    () =>
      activeCourse
        ? modules.filter((m) => m.courseId === activeCourse.id).sort((a, b) => a.order - b.order)
        : [],
    [activeCourse, modules]
  );

  const orderedCourseLessons = useMemo(() => {
    if (!activeCourse) return [];
    const out: typeof lessons = [];
    for (const mod of courseModules) {
      const modLes = lessons
        .filter((l) => l.moduleId === mod.id)
        .sort((a, b) => a.order - b.order);
      out.push(...modLes);
    }
    return out;
  }, [activeCourse, courseModules, lessons]);

  const activeLesson =
    orderedCourseLessons.find((l) => l.id === lessonId) || orderedCourseLessons[0] || null;

  const activeLessonIndex = activeLesson
    ? orderedCourseLessons.findIndex((l) => l.id === activeLesson.id)
    : -1;
  const prevLesson = activeLessonIndex > 0 ? orderedCourseLessons[activeLessonIndex - 1] : null;
  const nextLesson =
    activeLessonIndex >= 0 && activeLessonIndex < orderedCourseLessons.length - 1
      ? orderedCourseLessons[activeLessonIndex + 1]
      : null;

  const lessonBookmarks = useMemo(
    () =>
      activeLesson
        ? bookmarks
            .filter((b) => b.lessonId === activeLesson.id)
            .sort((a, b) => a.timestampSeconds - b.timestampSeconds)
        : [],
    [bookmarks, activeLesson]
  );

  const lessonNote = useMemo(
    () => (activeLesson ? notes.find((n) => n.lessonId === activeLesson.id) ?? null : null),
    [notes, activeLesson]
  );

  useEffect(() => {
    if (activeLesson) {
      setLastOpenedLesson(activeLesson.id);
      setTimerLinkedCourse(activeLesson.courseId, activeLesson.id);
    }
  }, [activeLesson?.id]);

  // Sync note editor state when lesson changes
  useEffect(() => {
    if (!activeLesson) return;
    if (lessonNote) {
      setNoteTitle(lessonNote.title);
      setNoteContent(lessonNote.content);
    } else {
      setNoteTitle(`${activeLesson.title} — Study Notes`);
      setNoteContent('');
    }
    setSaveState('saved');
  }, [activeLesson?.id, lessonNote?.id]);

  // Autosave note edits
  const autosaveTimerRef = useRef<number | null>(null);
  const handleNoteChange = (nextTitle: string, nextContent: string) => {
    setNoteTitle(nextTitle);
    setNoteContent(nextContent);
    if (!activeLesson || !activeCourse) return;
    setSaveState('saving');
    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(async () => {
      if (lessonNote) {
        await updateNote(lessonNote.id, {
          title: nextTitle.trim() || `${activeLesson.title} — Study Notes`,
          content: nextContent,
        });
      } else if (nextContent.trim()) {
        await createNote({
          courseId: activeCourse.id,
          lessonId: activeLesson.id,
          title: nextTitle.trim() || `${activeLesson.title} — Study Notes`,
          content: nextContent,
          tags: [activeCourse.category],
        });
      }
      setSaveState('saved');
    }, 650);
  };

  const handleCaptureTimestamp = () => {
    const sec = playerRef.current?.getCurrentTime() ?? activeLesson?.lastPositionSeconds ?? 0;
    setBmTimeInput(formatTimestamp(sec));
  };

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    setBmError(null);
    if (!activeLesson || !activeCourse) return;
    const seconds = parseTimestampToSeconds(bmTimeInput);
    if (seconds === null) {
      setBmError('Enter timestamp as MM:SS or HH:MM:SS (e.g., 04:32).');
      return;
    }
    if (!bmLabel.trim()) {
      setBmError('Please enter a bookmark label.');
      return;
    }
    await createBookmark({
      courseId: activeCourse.id,
      lessonId: activeLesson.id,
      label: bmLabel.trim(),
      note: bmNote.trim(),
      timestampSeconds: seconds,
    });
    setBmLabel('');
    setBmNote('');
  };

  const courseProgress = activeCourse
    ? getCourseCompletion(activeCourse.id, lessons)
    : { completed: 0, total: 0, percent: 0 };
  const streak = calculateStudyStreak(sessions);

  const renderCurriculumPanel = () => (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Course progress
          </span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-[#50E79A]">
            {courseProgress.percent}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#50E79A]"
            style={{ width: `${courseProgress.percent}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="rounded-xl bg-slate-50 dark:bg-[#172231] p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-[#91A0B2]">Lessons done</div>
            <div className="font-mono font-semibold text-slate-900 dark:text-[#F0F5F7] mt-0.5">
              {courseProgress.completed}/{courseProgress.total}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-[#172231] p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-[#91A0B2]">Study streak</div>
            <div className="font-mono font-semibold text-emerald-700 dark:text-[#50E79A] mt-0.5">
              {streak} days
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7]">
            Curriculum
          </h3>
          {activeCourse && (
            <button
              type="button"
              onClick={() => setShowAddVideo(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-[#50E79A] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add lesson</span>
            </button>
          )}
        </div>

        {courseModules.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
            {activeCourse
              ? 'No chapters added to this course yet.'
              : 'No courses yet. Click Add Video to create your first lesson.'}
          </p>
        ) : (
          <div className="space-y-3">
            {courseModules.map((mod) => {
              const modLessons = lessons
                .filter((l) => l.moduleId === mod.id)
                .sort((a, b) => a.order - b.order);
              const stats = getModuleCompletion(mod.id, lessons);
              return (
                <div key={mod.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="font-semibold text-slate-900 dark:text-[#F0F5F7] truncate">
                      {mod.title}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-[#91A0B2] shrink-0 ml-2">
                      {stats.completed}/{stats.total}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {modLessons.map((les) => {
                      const isCurrent = les.id === activeLesson?.id;
                      return (
                        <li key={les.id}>
                          <button
                            type="button"
                            onClick={() => navigate(`/learn/${activeCourse.id}/${les.id}`)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors ${
                              isCurrent
                                ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-800 dark:text-[#50E79A] border border-emerald-600/30 dark:border-[#50E79A]/30'
                                : 'text-slate-700 dark:text-[#91A0B2] hover:bg-slate-100 dark:hover:bg-[#172231]'
                            }`}
                          >
                            {les.isCompleted ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#50E79A] shrink-0" />
                            ) : isCurrent ? (
                              <Play className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 shrink-0 opacity-60" />
                            )}
                            <span className="truncate flex-1">{les.title}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AppShell
      title={activeCourse?.title || 'Learning Room'}
      subtitle={activeLesson?.title || 'Select or add a video lesson'}
      onOpenAddVideo={() => setShowAddVideo(true)}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Center: Video Player + Lesson Workspace */}
        <div className="xl:col-span-8 space-y-5">
          {activeLesson && activeCourse ? (
            <>
              <YouTubePlayer
                ref={playerRef}
                videoId={activeLesson.youtubeVideoId}
                title={activeLesson.title}
                initialSeconds={activeLesson.lastPositionSeconds}
                onPositionUpdate={(pos, dur) => {
                  void updateLesson(activeCourse.id, activeLesson.moduleId, activeLesson.id, {
                    lastPositionSeconds: pos,
                    ...(dur > 0 ? { durationSeconds: dur } : {}),
                  });
                }}
              />

              {/* Lesson Controls Bar (strictly outside the YouTube player) */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
                      {activeCourse.title} ·{' '}
                      {courseModules.find((m) => m.id === activeLesson.moduleId)?.title || 'Module'}
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7] mt-0.5">
                      {activeLesson.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void updateLesson(activeCourse.id, activeLesson.moduleId, activeLesson.id, {
                          isCompleted: !activeLesson.isCompleted,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        activeLesson.isCompleted
                          ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A] border border-emerald-600/30 dark:border-[#50E79A]/30'
                          : 'bg-[#50E79A] text-[#070D15] hover:bg-[#35D9B9]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{activeLesson.isCompleted ? 'Completed' : 'Mark Completed'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void updateLesson(activeCourse.id, activeLesson.moduleId, activeLesson.id, {
                          isFavorite: !activeLesson.isFavorite,
                        })
                      }
                      aria-label={activeLesson.isFavorite ? 'Remove favorite' : 'Favorite lesson'}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#253241] transition-colors ${
                        activeLesson.isFavorite
                          ? 'text-amber-500 bg-amber-50 dark:bg-[#172231]'
                          : 'text-slate-500 dark:text-[#91A0B2]'
                      }`}
                    >
                      <Star className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void updateLesson(activeCourse.id, activeLesson.moduleId, activeLesson.id, {
                          isWatchLater: !activeLesson.isWatchLater,
                        })
                      }
                      aria-label={activeLesson.isWatchLater ? 'Remove from watch later' : 'Save to watch later'}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#253241] transition-colors ${
                        activeLesson.isWatchLater
                          ? 'text-emerald-600 dark:text-[#50E79A] bg-emerald-50 dark:bg-[#172231]'
                          : 'text-slate-500 dark:text-[#91A0B2]'
                      }`}
                    >
                      <Watch className="w-4 h-4" />
                    </button>

                    {!timer.isRunning && (
                      <button
                        type="button"
                        onClick={startPauseTimer}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#172231] text-xs font-medium text-slate-700 dark:text-[#F0F5F7] hover:border-emerald-600/40"
                      >
                        <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-[#50E79A]" />
                        <span>Start Focus</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-[#253241] text-xs">
                  <button
                    type="button"
                    disabled={!prevLesson}
                    onClick={() =>
                      prevLesson && navigate(`/learn/${activeCourse.id}/${prevLesson.id}`)
                    }
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous lesson</span>
                  </button>

                  <button
                    type="button"
                    disabled={!nextLesson}
                    onClick={() =>
                      nextLesson && navigate(`/learn/${activeCourse.id}/${nextLesson.id}`)
                    }
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] disabled:opacity-40"
                  >
                    <span>Next lesson</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Workspace Tabs: Notes / Bookmarks / Mobile Curriculum */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-[#253241] pb-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('notes')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        activeTab === 'notes'
                          ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A]'
                          : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7]'
                      }`}
                    >
                      My Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookmarks')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        activeTab === 'bookmarks'
                          ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A]'
                          : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7]'
                      }`}
                    >
                      Timestamps ({lessonBookmarks.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('curriculum')}
                      className={`xl:hidden px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        activeTab === 'curriculum'
                          ? 'bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A]'
                          : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7]'
                      }`}
                    >
                      Curriculum
                    </button>
                  </div>

                  {activeTab === 'notes' && (
                    <span className="text-[11px] font-mono text-slate-500 dark:text-[#91A0B2]">
                      {saveState === 'saving' ? 'Saving...' : 'Autosaved'}
                    </span>
                  )}
                </div>

                {activeTab === 'notes' && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={noteTitle}
                      onChange={(e) => handleNoteChange(e.target.value, noteContent)}
                      placeholder="Note title"
                      aria-label="Lesson note title"
                      className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm font-medium text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
                    />
                    <RichTextEditor
                      value={noteContent}
                      onChange={(html) => handleNoteChange(noteTitle, html)}
                    />
                  </div>
                )}

                {activeTab === 'bookmarks' && (
                  <div className="space-y-4">
                    <form onSubmit={(e) => void handleAddBookmark(e)} className="rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#172231] p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-4">
                          <label htmlFor="bm-time" className="block text-[11px] font-medium text-slate-600 dark:text-[#91A0B2] mb-1">
                            Timestamp (MM:SS)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              id="bm-time"
                              type="text"
                              value={bmTimeInput}
                              onChange={(e) => setBmTimeInput(e.target.value)}
                              className="w-full rounded-lg border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#070D15] px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-[#F0F5F7]"
                            />
                            <button
                              type="button"
                              onClick={handleCaptureTimestamp}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] text-[11px] font-medium text-emerald-700 dark:text-[#50E79A] whitespace-nowrap"
                            >
                              Current
                            </button>
                          </div>
                        </div>
                        <div className="sm:col-span-8">
                          <label htmlFor="bm-label" className="block text-[11px] font-medium text-slate-600 dark:text-[#91A0B2] mb-1">
                            Bookmark Label
                          </label>
                          <input
                            id="bm-label"
                            type="text"
                            value={bmLabel}
                            onChange={(e) => setBmLabel(e.target.value)}
                            placeholder="e.g., Partial safety factor derivation"
                            className="w-full rounded-lg border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#070D15] px-3 py-1.5 text-xs text-slate-900 dark:text-[#F0F5F7]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={bmNote}
                          onChange={(e) => setBmNote(e.target.value)}
                          placeholder="Optional revision note..."
                          aria-label="Bookmark revision note"
                          className="flex-1 rounded-lg border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#070D15] px-3 py-1.5 text-xs text-slate-900 dark:text-[#F0F5F7]"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] whitespace-nowrap"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>Save Timestamp</span>
                        </button>
                      </div>
                      {bmError && <p className="text-xs text-rose-500">{bmError}</p>}
                    </form>

                    {lessonBookmarks.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
                        No timestamped bookmarks yet for this lesson.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-[#253241] rounded-xl border border-slate-200 dark:border-[#253241]">
                        {lessonBookmarks.map((bm) => (
                          <div
                            key={bm.id}
                            className="p-3.5 flex items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-[#172231]/60 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => playerRef.current?.seekTo(bm.timestampSeconds)}
                              className="flex items-start gap-3 text-left flex-1 min-w-0"
                            >
                              <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-[#50E79A] bg-emerald-50 dark:bg-[#172231] px-2 py-1 rounded-lg shrink-0">
                                {formatTimestamp(bm.timestampSeconds)}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900 dark:text-[#F0F5F7]">
                                  {bm.label}
                                </div>
                                {bm.note && (
                                  <div className="text-[11px] text-slate-500 dark:text-[#91A0B2] mt-0.5">
                                    {bm.note}
                                  </div>
                                )}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteBookmark(bm.id)}
                              aria-label={`Delete bookmark ${bm.label}`}
                              className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'curriculum' && (
                  <div className="xl:hidden">{renderCurriculumPanel()}</div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-8 text-center space-y-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
                No video lesson in this course yet
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#91A0B2]">
                Paste a YouTube video link to start studying inside the Learning Room.
              </p>
              <button
                type="button"
                onClick={() => setShowAddVideo(true)}
                className="px-5 py-2.5 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9]"
              >
                Add YouTube Video
              </button>
            </div>
          )}
        </div>

        {/* Right: Course Curriculum & Chapter List (Desktop) */}
        <aside className="hidden xl:block xl:col-span-4 sticky top-22">
          {renderCurriculumPanel()}
        </aside>
      </div>

      <AddVideoModal
        isOpen={showAddVideo}
        onClose={() => setShowAddVideo(false)}
        defaultCourseId={activeCourse?.id}
        defaultModuleId={activeLesson?.moduleId || courseModules[0]?.id}
        onSuccess={(cId, lId) => navigate(`/learn/${cId}/${lId}`)}
      />
    </AppShell>
  );
};
