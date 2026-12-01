import React, { useEffect, useRef } from 'react';
import { Bold, Heading2, Italic, List } from 'lucide-react';
import { sanitizeRichHtml } from '../utils/richText';

interface RichTextEditorProps {
  value: string;
  onChange: (sanitizedHtml: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write structured study notes, formulas, or key takeaways...',
  minHeightClass = 'min-h-[200px]',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastAppliedValue = useRef<string>('');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const clean = sanitizeRichHtml(value);
    if (clean !== lastAppliedValue.current && el.innerHTML !== clean) {
      el.innerHTML = clean;
      lastAppliedValue.current = clean;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const clean = sanitizeRichHtml(el.innerHTML);
    lastAppliedValue.current = clean;
    onChange(clean);
  };

  const applyFormat = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] overflow-hidden">
      <div className="flex items-center gap-1 px-2.5 py-2 border-b border-slate-200 dark:border-[#253241] bg-white dark:bg-[#111B28]">
        <button
          type="button"
          onClick={() => applyFormat('formatBlock', '<h2>')}
          aria-label="Heading"
          title="Heading"
          className="p-1.5 rounded-lg text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231] transition-colors"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => applyFormat('bold')}
          aria-label="Bold"
          title="Bold"
          className="p-1.5 rounded-lg text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231] transition-colors"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => applyFormat('italic')}
          aria-label="Italic"
          title="Italic"
          className="p-1.5 rounded-lg text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231] transition-colors"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => applyFormat('insertUnorderedList')}
          aria-label="Bullet list"
          title="Bullet list"
          className="p-1.5 rounded-lg text-slate-600 dark:text-[#91A0B2] hover:text-slate-900 dark:hover:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#172231] transition-colors"
        >
          <List className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Rich text study notes editor"
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
        className={`${minHeightClass} p-3.5 text-sm text-slate-900 dark:text-[#F0F5F7] leading-relaxed focus:outline-none [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-2 [&_h2]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5 [&_li]:my-0.5`}
      />
    </div>
  );
};
