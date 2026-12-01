import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Edit3,
  GripVertical,
  Pin,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { AddVideoModal } from '../components/AddVideoModal';
import { AppShell } from '../components/AppShell';
import { CreateCourseModal } from '../components/CreateCourseModal';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Course } from '../types/study';
import { getCourseCompletion, getModuleCompletion } from '../utils/analytics';

export const CoursesPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    workspace,
    updateCourse,
    deleteCourse,
    createModule,
    updateModule,
    deleteModule,
    updateLesson,
    deleteLesson,
    reorderLesson,
  } = useWorkspace();

  const [filter, setFilter] = useState<'active' | 'pinned' | 'archived'>('active');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [addVideoTarget, setAddVideoTarget] = useState<{ courseId: string; moduleId?: string } | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [draggedLesson, setDraggedLesson] = useState<{ moduleId: string; lessonId: string } | null>(null);

  const courses = workspace?.courses ?? [];
  const modules = workspace?.modules ?? [];
  const lessons = workspace?.lessons ?? [];

  const filteredCourses = useMemo(() => {
    const list = courses.filter((c) => {
      if (filter === 'archived') return c.isArchived;
      if (filter === 'pinned') return !c.isArchived && c.isPinned;
      return !c.isArchived;
    });
    return [...list].sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || a.order - b.order);
  }, [courses, filter]);

  const activeCourse =
    filteredCourses.find((c) => c.id === selectedCourseId) || filteredCourses[0] || null;

  const courseModules = useMemo(
    () =>
      activeCourse
        ? modules.filter((m) => m.courseId === activeCourse.id).sort((a, b) => a.order - b.order)
        : [],
    [activeCourse, modules]
  );

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !newChapterTitle.trim()) return;
    await createModule(activeCourse.id, newChapterTitle.trim());
    setNewChapterTitle('');
  };

  return (
    <AppShell
      title="My Courses"
      subtitle="Organize subjects, chapters, and ordered YouTube video lessons"
      onOpenAddVideo={() =>
        setAddVideoTarget({
          courseId: activeCourse?.id || courses[0]?.id || '',
        })
      }
    >
      <div className="space-y-6">
        {/* Filter & Create Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111B28] border border-slate-200 dark:border-[#253241]">
            {(
              [
                { id: 'active', label: 'Active Courses' },
                { id: 'pinned', label: 'Pinned' },
                { id: 'archived', label: 'Archived' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white dark:bg-[#172231] text-slate-900 dark:text-[#F0F5F7] shadow-sm'
                    : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingCourse(null);
              setShowCreateCourse(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Course List Column */}
          <div className="lg:col-span-5 space-y-3">
            {filteredCourses.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 text-center space-y-3">
                <p className="text-sm font-medium text-slate-900 dark:text-[#F0F5F7]">
                  No {filter} courses found
                </p>
                <p className="text-xs text-slate-500 dark:text-[#91A0B2]">
                  Create a new course to structure chapters and YouTube video lessons.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCourse(null);
                    setShowCreateCourse(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold"
                >
                  Create Course
                </button>
              </div>
            ) : (
              filteredCourses.map((course) => {
                const stats = getCourseCompletion(course.id, lessons);
                const selected = activeCourse?.id === course.id;
                return (
                  <div
                    key={course.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      selected
                        ? 'border-emerald-600 dark:border-[#50E79A] bg-white dark:bg-[#111B28]'
                        : 'border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] hover:border-slate-300 dark:hover:border-[#34465b]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedCourseId(course.id)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="text-xs text-slate-500 dark:text-[#91A0B2]">
                          {course.category}
                          {course.isPinned ? ' · Pinned' : ''}
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7] mt-0.5 truncate">
                          {course.title}
                        </h3>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void updateCourse(course.id, { isPinned: !course.isPinned })}
                          aria-label={course.isPinned ? `Unpin ${course.title}` : `Pin ${course.title}`}
                          className={`p-1.5 rounded-lg transition-colors ${
                            course.isPinned
                              ? 'text-emerald-600 dark:text-[#50E79A]'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-[#F0F5F7]'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourse(course);
                            setShowCreateCourse(true);
                          }}
                          aria-label={`Edit ${course.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-[#F0F5F7]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateCourse(course.id, { isArchived: !course.isArchived })}
                          aria-label={course.isArchived ? `Unarchive ${course.title}` : `Archive ${course.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-[#F0F5F7]"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteCourse(course.id)}
                          aria-label={`Delete ${course.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-[#91A0B2]">
                        <span>{stats.completed}/{stats.total} lessons</span>
                        <span className="text-emerald-700 dark:text-[#50E79A]">{stats.percent}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#172231] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#50E79A]"
                          style={{ width: `${stats.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Selected Course Curriculum Builder */}
          <div className="lg:col-span-7">
            {activeCourse ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-[#253241] pb-4">
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-[#91A0B2]">
                      {activeCourse.category} · Course Curriculum
                    </div>
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-[#F0F5F7]">
                      {activeCourse.title}
                    </h2>
                    {activeCourse.description && (
                      <p className="text-xs text-slate-600 dark:text-[#91A0B2] leading-relaxed">
                        {activeCourse.description}
                      </p>
                    )}
                    {activeCourse.studyGoal && (
                      <p className="text-xs font-medium text-emerald-700 dark:text-[#50E79A] pt-1">
                        Goal: {activeCourse.studyGoal}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAddVideoTarget({
                        courseId: activeCourse.id,
                        moduleId: courseModules[0]?.id,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] shrink-0 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Video Lesson</span>
                  </button>
                </div>

                {/* Add Chapter Form */}
                <form onSubmit={(e) => void handleAddChapter(e)} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newChapterTitle}
                    onChange={(e) => setNewChapterTitle(e.target.value)}
                    placeholder="New chapter title (e.g., Chapter 4: Column Design)"
                    aria-label="New chapter title"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-100 dark:bg-[#172231] text-xs font-medium text-slate-800 dark:text-[#F0F5F7] hover:bg-slate-200 dark:hover:bg-[#1f2e42] whitespace-nowrap"
                  >
                    Add Chapter
                  </button>
                </form>

                {/* Chapters & Lessons */}
                <div className="space-y-4">
                  {courseModules.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#91A0B2] py-4">
                      No chapters yet. Add a chapter above, then add YouTube lessons to it.
                    </p>
                  ) : (
                    courseModules.map((mod) => {
                      const modLessons = lessons
                        .filter((l) => l.moduleId === mod.id)
                        .sort((a, b) => a.order - b.order);
                      const modStats = getModuleCompletion(mod.id, lessons);
                      return (
                        <div
                          key={mod.id}
                          className="rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#172231] overflow-hidden"
                        >
                          <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-[#253241]">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  void updateModule(activeCourse.id, mod.id, {
                                    isCompleted: !mod.isCompleted,
                                  })
                                }
                                aria-label={`Mark ${mod.title} completed`}
                                className="text-emerald-600 dark:text-[#50E79A] shrink-0"
                              >
                                {mod.isCompleted || modStats.status === 'completed' ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-400" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7] truncate">
                                  {mod.title}
                                </h3>
                                <p className="text-[11px] font-mono text-slate-500 dark:text-[#91A0B2]">
                                  {modStats.completed}/{modStats.total} completed ·{' '}
                                  {modStats.status === 'completed'
                                    ? 'Completed'
                                    : modStats.status === 'in_progress'
                                      ? 'In progress'
                                      : 'Not started'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setAddVideoTarget({ courseId: activeCourse.id, moduleId: mod.id })
                                }
                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] text-[11px] font-medium text-slate-700 dark:text-[#F0F5F7] hover:border-emerald-600/40"
                              >
                                + Lesson
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteModule(activeCourse.id, mod.id)}
                                aria-label={`Delete ${mod.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {modLessons.length === 0 ? (
                            <div className="px-4 py-3 text-xs text-slate-500 dark:text-[#91A0B2]">
                              No lessons in this chapter yet.
                            </div>
                          ) : (
                            <ul className="divide-y divide-slate-200 dark:divide-[#253241]">
                              {modLessons.map((lesson, idx) => (
                                <li
                                  key={lesson.id}
                                  draggable
                                  onDragStart={() =>
                                    setDraggedLesson({ moduleId: mod.id, lessonId: lesson.id })
                                  }
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={() => {
                                    if (
                                      draggedLesson &&
                                      draggedLesson.moduleId === mod.id &&
                                      draggedLesson.lessonId !== lesson.id
                                    ) {
                                      void reorderLesson(
                                        activeCourse.id,
                                        mod.id,
                                        draggedLesson.lessonId,
                                        idx
                                      );
                                    }
                                    setDraggedLesson(null);
                                  }}
                                  className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white/60 dark:bg-[#111B28]/60 hover:bg-white dark:hover:bg-[#111B28] transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0 cursor-grab" />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void updateLesson(activeCourse.id, mod.id, lesson.id, {
                                          isCompleted: !lesson.isCompleted,
                                        })
                                      }
                                      aria-label={`Toggle completion for ${lesson.title}`}
                                      className="shrink-0"
                                    >
                                      {lesson.isCompleted ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#50E79A]" />
                                      ) : (
                                        <Circle className="w-4 h-4 text-slate-400" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigate(`/learn/${activeCourse.id}/${lesson.id}`)
                                      }
                                      className="text-left min-w-0"
                                    >
                                      <span className="text-xs font-medium text-slate-900 dark:text-[#F0F5F7] hover:text-emerald-700 dark:hover:text-[#50E79A] truncate block">
                                        {lesson.title}
                                      </span>
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() =>
                                        void reorderLesson(activeCourse.id, mod.id, lesson.id, idx - 1)
                                      }
                                      aria-label={`Move ${lesson.title} up`}
                                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-[#F0F5F7] disabled:opacity-30"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === modLessons.length - 1}
                                      onClick={() =>
                                        void reorderLesson(activeCourse.id, mod.id, lesson.id, idx + 1)
                                      }
                                      aria-label={`Move ${lesson.title} down`}
                                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-[#F0F5F7] disabled:opacity-30"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigate(`/learn/${activeCourse.id}/${lesson.id}`)
                                      }
                                      aria-label={`Play ${lesson.title}`}
                                      className="p-1.5 rounded-lg text-emerald-600 dark:text-[#50E79A] hover:bg-emerald-50 dark:hover:bg-[#172231]"
                                    >
                                      <Play className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void deleteLesson(activeCourse.id, mod.id, lesson.id)
                                      }
                                      aria-label={`Delete ${lesson.title}`}
                                      className="p-1 rounded text-slate-400 hover:text-rose-500"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-8 text-center space-y-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7]">
                  Your curriculum builder appears here
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#91A0B2] max-w-md mx-auto">
                  Create your first personal course or paste a YouTube video link to start organizing chapters and lessons.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourse(null);
                      setShowCreateCourse(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9]"
                  >
                    Create Course
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddVideoTarget({ courseId: '' })}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-700 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
                  >
                    Add Video Lesson
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <CreateCourseModal
        isOpen={showCreateCourse}
        onClose={() => setShowCreateCourse(false)}
        editingCourse={editingCourse}
        onCreated={(id) => setSelectedCourseId(id)}
      />
      <AddVideoModal
        isOpen={Boolean(addVideoTarget)}
        onClose={() => setAddVideoTarget(null)}
        defaultCourseId={addVideoTarget?.courseId}
        defaultModuleId={addVideoTarget?.moduleId}
      />
    </AppShell>
  );
};
