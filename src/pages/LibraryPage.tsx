import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Search, Star, Watch } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useWorkspace } from '../context/WorkspaceContext';
import { getCourseCompletion } from '../utils/analytics';
import { buildYouTubeThumbnailUrl, formatTimestamp } from '../utils/youtube';

type LibraryTab = 'videos' | 'watch_later' | 'favorites' | 'courses' | 'archived';

export const LibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, updateLesson, updateCourse } = useWorkspace();
  const [tab, setTab] = useState<LibraryTab>('videos');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'in_progress'>('all');

  const courses = workspace?.courses ?? [];
  const modules = workspace?.modules ?? [];
  const lessons = workspace?.lessons ?? [];

  const subjects = useMemo(
    () => Array.from(new Set(courses.map((c) => c.category).filter(Boolean))),
    [courses]
  );

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons.filter((les) => {
      if (tab === 'watch_later' && !les.isWatchLater) return false;
      if (tab === 'favorites' && !les.isFavorite) return false;
      const course = courses.find((c) => c.id === les.courseId);
      if (subjectFilter !== 'all' && course?.category !== subjectFilter) return false;
      if (statusFilter === 'completed' && !les.isCompleted) return false;
      if (statusFilter === 'in_progress' && les.isCompleted) return false;
      if (q) {
        const mod = modules.find((m) => m.id === les.moduleId);
        const match =
          les.title.toLowerCase().includes(q) ||
          (course?.title.toLowerCase().includes(q) ?? false) ||
          (mod?.title.toLowerCase().includes(q) ?? false);
        if (!match) return false;
      }
      return true;
    });
  }, [lessons, courses, modules, tab, subjectFilter, statusFilter, searchQuery]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (tab === 'archived' && !c.isArchived) return false;
      if (tab === 'courses' && c.isArchived) return false;
      if (subjectFilter !== 'all' && c.category !== subjectFilter) return false;
      if (q && !c.title.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [courses, tab, subjectFilter, searchQuery]);

  return (
    <AppShell
      title="My Library"
      subtitle="Search saved videos, watch-later queue, favorite lessons, and archived courses"
    >
      <div className="space-y-6">
        {/* Tabs & Search Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111B28] border border-slate-200 dark:border-[#253241]">
            {(
              [
                { id: 'videos', label: 'Saved Videos' },
                { id: 'watch_later', label: 'Watch Later' },
                { id: 'favorites', label: 'Favorites' },
                { id: 'courses', label: 'All Courses' },
                { id: 'archived', label: 'Archived' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white dark:bg-[#172231] text-slate-900 dark:text-[#F0F5F7] shadow-sm'
                    : 'text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 dark:text-[#91A0B2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search library..."
                aria-label="Search library"
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
            >
              <option value="all">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            {tab !== 'courses' && tab !== 'archived' && (
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'completed' | 'in_progress')
                }
                aria-label="Filter by completion status"
                className="rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
              >
                <option value="all">All Statuses</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            )}
          </div>
        </div>

        {/* Courses / Archived View */}
        {tab === 'courses' || tab === 'archived' ? (
          filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-[#F0F5F7]">
                No courses match your current filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCourses.map((course) => {
                const stats = getCourseCompletion(course.id, lessons);
                const firstLesson = lessons.find((l) => l.courseId === course.id);
                return (
                  <div
                    key={course.id}
                    className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 space-y-3"
                  >
                    <div className="text-xs text-slate-500 dark:text-[#91A0B2]">
                      {course.category} · {stats.completed}/{stats.total} lessons
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-[#F0F5F7]">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[#91A0B2] line-clamp-2">
                      {course.description || 'Personal video curriculum'}
                    </p>
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          firstLesson
                            ? navigate(`/learn/${course.id}/${firstLesson.id}`)
                            : navigate('/courses')
                        }
                        className="text-xs font-semibold text-emerald-700 dark:text-[#50E79A] hover:underline"
                      >
                        Open Course →
                      </button>
                      {course.isArchived && (
                        <button
                          type="button"
                          onClick={() => void updateCourse(course.id, { isArchived: false })}
                          className="text-xs text-slate-500 hover:text-slate-900 dark:text-[#91A0B2] dark:hover:text-[#F0F5F7]"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredLessons.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-8 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-[#F0F5F7]">
              No lessons in this collection yet.
            </p>
            <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-1">
              Star or mark lessons for Watch Later inside the Learning Room to see them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLessons.map((les) => {
              const course = courses.find((c) => c.id === les.courseId);
              const mod = modules.find((m) => m.id === les.moduleId);
              return (
                <div
                  key={les.id}
                  className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-slate-900 relative">
                    <img
                      src={buildYouTubeThumbnailUrl(les.youtubeVideoId)}
                      alt={les.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono text-white">
                      {formatTimestamp(les.durationSeconds)}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-[#91A0B2] truncate">
                        {course?.title || 'Course'}
                        {mod ? ` · ${mod.title}` : ''}
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7] mt-1 line-clamp-2">
                        {les.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#253241]">
                      <button
                        type="button"
                        onClick={() => navigate(`/learn/${les.courseId}/${les.id}`)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-[#50E79A] hover:underline"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Open Lesson</span>
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void updateLesson(les.courseId, les.moduleId, les.id, {
                              isFavorite: !les.isFavorite,
                            })
                          }
                          aria-label={`Favorite ${les.title}`}
                          className={`p-1 rounded ${
                            les.isFavorite ? 'text-amber-500' : 'text-slate-400'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateLesson(les.courseId, les.moduleId, les.id, {
                              isWatchLater: !les.isWatchLater,
                            })
                          }
                          aria-label={`Watch later ${les.title}`}
                          className={`p-1 rounded ${
                            les.isWatchLater
                              ? 'text-emerald-600 dark:text-[#50E79A]'
                              : 'text-slate-400'
                          }`}
                        >
                          <Watch className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
