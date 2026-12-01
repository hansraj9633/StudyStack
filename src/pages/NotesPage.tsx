import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Plus, Search, Star, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { RichTextEditor } from '../components/RichTextEditor';
import { useWorkspace } from '../context/WorkspaceContext';
import { htmlToMarkdown, stripHtmlToText } from '../utils/richText';

export const NotesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { workspace, createNote, updateNote, deleteNote } = useWorkspace();

  const notes = workspace?.notes ?? [];
  const courses = workspace?.courses ?? [];

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    searchParams.get('note') || notes[0]?.id || null
  );
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (favoritesOnly && !n.isFavorite) return false;
      if (courseFilter !== 'all' && n.courseId !== courseFilter) return false;
      if (q) {
        const text = stripHtmlToText(n.content).toLowerCase();
        const tagMatch = n.tags.some((t) => t.toLowerCase().includes(q));
        if (!n.title.toLowerCase().includes(q) && !text.includes(q) && !tagMatch) return false;
      }
      return true;
    });
  }, [notes, search, courseFilter, favoritesOnly]);

  const activeNote =
    filteredNotes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || null;

  const [title, setTitle] = useState(activeNote?.title || '');
  const [content, setContent] = useState(activeNote?.content || '');
  const [tagsInput, setTagsInput] = useState(activeNote?.tags.join(', ') || '');
  const [courseId, setCourseId] = useState(activeNote?.courseId || courses[0]?.id || 'general');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  useEffect(() => {
    if (!activeNote) return;
    setTitle(activeNote.title);
    setContent(activeNote.content);
    setTagsInput(activeNote.tags.join(', '));
    setCourseId(activeNote.courseId);
    setSaveState('saved');
  }, [activeNote?.id]);

  const autosaveRef = useRef<number | null>(null);
  const scheduleSave = (
    nextTitle: string,
    nextContent: string,
    nextTagsStr: string,
    nextCourseId: string
  ) => {
    if (!activeNote) return;
    setSaveState('saving');
    if (autosaveRef.current) window.clearTimeout(autosaveRef.current);
    autosaveRef.current = window.setTimeout(async () => {
      const tags = nextTagsStr
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await updateNote(activeNote.id, {
        title: nextTitle.trim() || 'Untitled Study Note',
        content: nextContent,
        tags,
        courseId: nextCourseId,
      });
      setSaveState('saved');
    }, 600);
  };

  const handleCreateNew = async () => {
    const newId = await createNote({
      courseId: courses[0]?.id || 'general',
      lessonId: '',
      title: 'Untitled Study Note',
      content: '<p></p>',
      tags: ['Study'],
    });
    if (newId) setSelectedNoteId(newId);
  };

  const handleExportMarkdown = () => {
    if (!activeNote) return;
    const md = htmlToMarkdown(title, content);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'study-note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Smart Notes"
      subtitle="Rich-text study notes organized by course, tags, and favorites"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Notes Sidebar List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 dark:text-[#91A0B2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes or tags..."
                aria-label="Search notes"
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleCreateNew()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Note</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter notes by course"
              className="flex-1 rounded-xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] px-3 py-1.5 text-xs text-slate-900 dark:text-[#F0F5F7]"
            >
              <option value="all">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-medium ${
                favoritesOnly
                  ? 'border-amber-500/50 bg-amber-50 dark:bg-[#172231] text-amber-600 dark:text-amber-400'
                  : 'border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] text-slate-600 dark:text-[#91A0B2]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Favorites</span>
            </button>
          </div>

          <div className="space-y-2">
            {filteredNotes.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-5 text-center text-xs text-slate-500 dark:text-[#91A0B2]">
                No notes match your search.
              </div>
            ) : (
              filteredNotes.map((note) => {
                const c = courses.find((course) => course.id === note.courseId);
                const selected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNoteId(note.id)}
                    className={`w-full text-left rounded-2xl border p-4 transition-colors ${
                      selected
                        ? 'border-emerald-600 dark:border-[#50E79A] bg-white dark:bg-[#111B28]'
                        : 'border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] hover:border-slate-300 dark:hover:border-[#34465b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[#91A0B2]">
                      <span className="truncate">{c?.title || 'General'}</span>
                      {note.isFavorite && <Star className="w-3 h-3 text-amber-500 shrink-0" />}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F0F5F7] mt-1 truncate">
                      {note.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-1 line-clamp-2">
                      {stripHtmlToText(note.content) || 'Empty note'}
                    </p>
                    {note.tags.length > 0 && (
                      <p className="text-[11px] text-emerald-700 dark:text-[#50E79A] mt-2 truncate">
                        {note.tags.join(' · ')}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Note Editor */}
        <div className="lg:col-span-8">
          {activeNote ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-slate-500 dark:text-[#91A0B2]">
                  {saveState === 'saving' ? 'Saving changes...' : 'All edits autosaved'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void updateNote(activeNote.id, { isFavorite: !activeNote.isFavorite })
                    }
                    aria-label="Toggle favorite note"
                    className={`p-2 rounded-xl border border-slate-200 dark:border-[#253241] ${
                      activeNote.isFavorite ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#253241] text-xs font-medium text-slate-700 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Markdown</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteNote(activeNote.id)}
                    aria-label={`Delete note ${activeNote.title}`}
                    className="p-2 rounded-xl border border-slate-200 dark:border-[#253241] text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  scheduleSave(e.target.value, content, tagsInput, courseId);
                }}
                aria-label="Note title"
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3.5 py-2.5 text-base font-semibold text-slate-900 dark:text-[#F0F5F7]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="note-course" className="block text-[11px] font-medium text-slate-500 dark:text-[#91A0B2] mb-1">
                    Course Subject
                  </label>
                  <select
                    id="note-course"
                    value={courseId}
                    onChange={(e) => {
                      setCourseId(e.target.value);
                      scheduleSave(title, content, tagsInput, e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
                  >
                    <option value="general">General Study</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="note-tags" className="block text-[11px] font-medium text-slate-500 dark:text-[#91A0B2] mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    id="note-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => {
                      setTagsInput(e.target.value);
                      scheduleSave(title, content, e.target.value, courseId);
                    }}
                    placeholder="IS456, Revision, Formulas"
                    className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-xs text-slate-900 dark:text-[#F0F5F7]"
                  />
                </div>
              </div>

              <RichTextEditor
                value={content}
                minHeightClass="min-h-[320px]"
                onChange={(html) => {
                  setContent(html);
                  scheduleSave(title, html, tagsInput, courseId);
                }}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28] p-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-[#F0F5F7]">
                Select a note or create a new one
              </p>
              <button
                type="button"
                onClick={() => void handleCreateNew()}
                className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold"
              >
                Create Study Note
              </button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
};
