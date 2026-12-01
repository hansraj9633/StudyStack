import React, { useEffect, useState } from 'react';
import { Link2, Plus, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { buildYouTubeThumbnailUrl, extractYouTubeVideoId } from '../utils/youtube';

interface AddVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCourseId?: string;
  defaultModuleId?: string;
  onSuccess?: (courseId: string, lessonId: string) => void;
}

export const AddVideoModal: React.FC<AddVideoModalProps> = ({
  isOpen,
  onClose,
  defaultCourseId,
  defaultModuleId,
  onSuccess,
}) => {
  const { workspace, createCourse, createModule, createLesson } = useWorkspace();
  const courses = workspace?.courses.filter((c) => !c.isArchived) ?? [];

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(defaultCourseId || courses[0]?.id || '');
  const [moduleId, setModuleId] = useState(defaultModuleId || '');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [creatingChapter, setCreatingChapter] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const modules = workspace?.modules.filter((m) => m.courseId === courseId).sort((a, b) => a.order - b.order) ?? [];
  const extractedId = extractYouTubeVideoId(youtubeUrl);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const nextCourse = defaultCourseId || courses[0]?.id || '';
    setCourseId(nextCourse);
    const firstMod =
      defaultModuleId ||
      workspace?.modules.find((m) => m.courseId === nextCourse)?.id ||
      '';
    setModuleId(firstMod);
  }, [isOpen, defaultCourseId, defaultModuleId]);

  useEffect(() => {
    if (!courseId) {
      setModuleId('');
      return;
    }
    const courseMods = workspace?.modules.filter((m) => m.courseId === courseId) ?? [];
    if (!courseMods.some((m) => m.id === moduleId)) {
      setModuleId(courseMods[0]?.id || '');
    }
  }, [courseId, workspace?.modules, moduleId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!extractedId) {
      setError('Enter a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...).');
      return;
    }

    setSubmitting(true);
    try {
      let targetCourseId = courseId;
      if (!targetCourseId) {
        const created = await createCourse({
          title: 'My Video Study Course',
          description: 'Personal video lessons collection.',
          category: 'General',
          coverImage: '/src/assets/images/course_cover_ml_1796113351155.jpg',
          studyGoal: 'Complete saved lessons systematically.',
        });
        if (!created) {
          setError('Could not create a default course.');
          setSubmitting(false);
          return;
        }
        targetCourseId = created;
      }

      let targetModuleId = moduleId;
      if (creatingChapter || !targetModuleId) {
        const chTitle = newChapterTitle.trim() || 'Chapter 1: Core Lessons';
        const createdMod = await createModule(targetCourseId, chTitle);
        if (!createdMod) {
          setError('Please enter a chapter title.');
          setSubmitting(false);
          return;
        }
        targetModuleId = createdMod;
      }

      const mins = Math.max(1, Math.min(480, Number(durationMinutes) || 15));
      const res = await createLesson({
        courseId: targetCourseId,
        moduleId: targetModuleId,
        title: title.trim() || `Lesson (${extractedId})`,
        youtubeUrl,
        durationSeconds: mins * 60,
      });

      if (!res.ok || !res.lessonId) {
        setError(res.error || 'Could not add video lesson.');
        setSubmitting(false);
        return;
      }

      setYoutubeUrl('');
      setTitle('');
      setNewChapterTitle('');
      setCreatingChapter(false);
      onClose();
      if (onSuccess) onSuccess(targetCourseId, res.lessonId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true" aria-labelledby="add-video-title">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="add-video-title" className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
              Add YouTube Video Lesson
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-0.5">
              Paste a YouTube link to embed it into your course curriculum.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Video dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-[#91A0B2] dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="yt-url-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              YouTube Video URL
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 dark:text-[#91A0B2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="yt-url-input"
                type="text"
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] placeholder:text-slate-400 dark:placeholder:text-[#91A0B2]/60 focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              />
            </div>
          </div>

          {extractedId && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#172231] p-2.5">
              <img
                src={buildYouTubeThumbnailUrl(extractedId)}
                alt="YouTube video preview"
                referrerPolicy="no-referrer"
                className="w-24 h-14 rounded-lg object-cover bg-[#070D15] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-emerald-700 dark:text-[#50E79A]">
                  Valid YouTube video detected
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-[#91A0B2] truncate mt-0.5">
                  ID: {extractedId}
                </p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="lesson-title-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Lesson Title
            </label>
            <input
              id="lesson-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Limit State Method — Load Factors"
              maxLength={180}
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] placeholder:text-slate-400 dark:placeholder:text-[#91A0B2]/60 focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lesson-course-select" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
                Course
              </label>
              <select
                id="lesson-course-select"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              >
                {courses.length === 0 ? (
                  <option value="">My Video Study Course (auto-create)</option>
                ) : (
                  courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="lesson-chapter-select" className="text-xs font-medium text-slate-700 dark:text-[#F0F5F7]">
                  Chapter
                </label>
                <button
                  type="button"
                  onClick={() => setCreatingChapter(!creatingChapter)}
                  className="text-xs font-medium text-emerald-700 dark:text-[#50E79A] hover:underline"
                >
                  {creatingChapter ? 'Select existing' : '+ New chapter'}
                </button>
              </div>
              {creatingChapter || modules.length === 0 ? (
                <input
                  id="lesson-chapter-select"
                  type="text"
                  value={newChapterTitle}
                  onChange={(e) => setNewChapterTitle(e.target.value)}
                  placeholder="Chapter 1: Introduction"
                  maxLength={140}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
                />
              ) : (
                <select
                  id="lesson-chapter-select"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
                >
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="lesson-duration-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Estimated Video Length (minutes)
            </label>
            <input
              id="lesson-duration-input"
              type="number"
              min={1}
              max={480}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-32 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm font-mono text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-500">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-sm font-medium text-slate-700 dark:text-[#91A0B2] hover:bg-slate-100 dark:hover:bg-[#172231] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] disabled:opacity-60 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Save Lesson'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
