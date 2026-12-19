import { useEffect, useRef } from 'react';
import {
  Bold,
  Eraser,
  Italic,
  List,
  ListOrdered,
  Quote,
  Underline,
} from 'lucide-react';
import { sanitizeRichHtml, stripHtml } from '../lib/format';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Tulis spesifikasi atau deskripsi lengkap...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtmlRef = useRef<string>(value);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastHtmlRef.current) {
      const sanitized = sanitizeRichHtml(value);
      if (el.innerHTML !== sanitized) {
        el.innerHTML = sanitized;
      }
      lastHtmlRef.current = value;
    }
  }, [value]);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = sanitizeRichHtml(value);
    // Only initialize on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    const clean = stripHtml(html) ? html : '';
    lastHtmlRef.current = clean;
    onChange(clean);
  };

  const exec = (command: string, commandValue?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const toggleBlockquote = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const insideQuote =
      anchor instanceof Element
        ? anchor.closest('blockquote')
        : anchor?.parentElement?.closest('blockquote');
    document.execCommand('formatBlock', false, insideQuote ? 'p' : 'blockquote');
    emitChange();
  };

  const isEmpty = !stripHtml(value);

  const buttons = [
    { icon: Bold, label: 'Tebal (Bold)', action: () => exec('bold') },
    { icon: Italic, label: 'Miring (Italic)', action: () => exec('italic') },
    { icon: Underline, label: 'Garis Bawah (Underline)', action: () => exec('underline') },
    { icon: List, label: 'Bullet List', action: () => exec('insertUnorderedList') },
    { icon: ListOrdered, label: 'Numbering List', action: () => exec('insertOrderedList') },
    { icon: Quote, label: 'Kutipan (Quote)', action: toggleBlockquote },
    { icon: Eraser, label: 'Hapus Format', action: () => exec('removeFormat') },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800">
      {/* Word-like Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
        {buttons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              title={btn.label}
              aria-label={btn.label}
              onMouseDown={(e) => {
                e.preventDefault();
                btn.action();
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-sky-50 hover:text-[#1C8BE3] active:scale-95 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-400"
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>

      {/* Editable Rich Area */}
      <div className="relative">
        {isEmpty && (
          <div className="pointer-events-none absolute left-3.5 top-2.5 text-sm text-slate-400">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          className="rich-content min-h-[120px] max-h-64 overflow-y-auto px-3.5 py-2.5 text-sm text-slate-900 outline-none dark:text-white"
        />
      </div>
    </div>
  );
}
