import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Course } from '../types/study';

const COVER_OPTIONS = [
  {
    label: 'Machine Learning',
    url: '/src/assets/images/course_cover_ml_1796113351155.jpg',
  },
  {
    label: 'Civil & RCC',
    url: '/src/assets/images/course_cover_rcc_1796113350997.jpg',
  },
  {
    label: 'CAD & Structural',
    url: '/src/assets/images/course_cover_cad_1796113351846.jpg',
  },
];

interface CreateCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCourse?: Course | null;
  onCreated?: (courseId: string) => void;
}

export const CreateCourseModal: React.FC<CreateCourseModalProps> = ({
  isOpen,
  onClose,
  editingCourse,
  onCreated,
}) => {
  const { createCourse, updateCourse } = useWorkspace();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Civil Engineering');
  const [description, setDescription] = useState('');
  const [studyGoal, setStudyGoal] = useState('');
  const [coverImage, setCoverImage] = useState(COVER_OPTIONS[0].url);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingCourse) {
      setTitle(editingCourse.title);
      setCategory(editingCourse.category);
      setDescription(editingCourse.description);
      setStudyGoal(editingCourse.studyGoal);
      setCoverImage(editingCourse.coverImage || COVER_OPTIONS[0].url);
    } else {
      setTitle('');
      setCategory('Civil Engineering');
      setDescription('');
      setStudyGoal('');
      setCoverImage(COVER_OPTIONS[0].url);
    }
  }, [isOpen, editingCourse]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Course title is required.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.id, {
          title: title.trim(),
          category: category.trim() || 'General',
          description: description.trim(),
          studyGoal: studyGoal.trim(),
          coverImage,
        });
        onClose();
      } else {
        const newId = await createCourse({
          title: title.trim(),
          category: category.trim() || 'General',
          description: description.trim(),
          studyGoal: studyGoal.trim(),
          coverImage,
        });
        onClose();
        if (newId && onCreated) onCreated(newId);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true" aria-labelledby="course-modal-title">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 id="course-modal-title" className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
            {editingCourse ? 'Edit Course' : 'Create Personal Course'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-[#91A0B2] dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="course-title-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Course Name
            </label>
            <input
              id="course-title-input"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Structural Analysis"
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          <div>
            <label htmlFor="course-category-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Subject / Category
            </label>
            <input
              id="course-category-input"
              type="text"
              maxLength={80}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Civil Engineering, Programming, Exam Prep..."
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          <div>
            <label htmlFor="course-desc-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Description
            </label>
            <textarea
              id="course-desc-input"
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What skills or syllabus topics does this course cover?"
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          <div>
            <label htmlFor="course-goal-input" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1.5">
              Course Study Goal
            </label>
            <input
              id="course-goal-input"
              type="text"
              maxLength={300}
              value={studyGoal}
              onChange={(e) => setStudyGoal(e.target.value)}
              placeholder="e.g., Complete 2 lessons daily before Friday"
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2.5 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-2">
              Cover Artwork
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {COVER_OPTIONS.map((opt) => (
                <button
                  key={opt.url}
                  type="button"
                  onClick={() => setCoverImage(opt.url)}
                  className={`rounded-xl overflow-hidden border text-left transition-colors ${
                    coverImage === opt.url
                      ? 'border-emerald-600 dark:border-[#50E79A]'
                      : 'border-slate-200 dark:border-[#253241]'
                  }`}
                >
                  <img
                    src={opt.url}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-14 object-cover"
                  />
                  <span className="block px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-[#F0F5F7] truncate">
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-500">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-sm font-medium text-slate-700 dark:text-[#91A0B2] hover:bg-slate-100 dark:hover:bg-[#172231]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Saving...' : editingCourse ? 'Update Course' : 'Create Course'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
