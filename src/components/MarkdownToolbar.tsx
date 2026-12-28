import React, { useRef } from 'react';
import {
  Bold,
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { saveImageAsset } from '../lib/storage';
import { useHorizontalWheelScroll } from '../utils/horizontalWheel';

interface MarkdownToolbarProps {
  content: string;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onChangeContent: (nextContent: string, nextCursorPos: number) => void;
  onNotify?: (message: string) => void;
  compact?: boolean;
}

export const MarkdownToolbar: React.FC<MarkdownToolbarProps> = ({
  content,
  textareaRef,
  onChangeContent,
  onNotify,
  compact = false,
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toolbarScrollRef = useHorizontalWheelScroll<HTMLDivElement>();

  const applyEdit = (next: string, selStart: number, selEnd: number = selStart) => {
    onChangeContent(next, selEnd);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  };

  const wrapSelection = (prefix: string, suffix = prefix, fallback = 'text') => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? content.length;
    const end = el?.selectionEnd ?? start;
    const selected = content.slice(start, end) || fallback;
    const next = content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    applyEdit(next, start + prefix.length, start + prefix.length + selected.length);
  };

  const insertLinePrefix = (prefix: string) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? content.length;
    const lineStart = content.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const next = content.slice(0, lineStart) + prefix + content.slice(lineStart);
    applyEdit(next, start + prefix.length);
  };

  const insertCodeBlock = () => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? content.length;
    const end = el?.selectionEnd ?? start;
    const selected = content.slice(start, end) || t.notes.codeBlockFallback;
    const needsLeadingNewline = start > 0 && content[start - 1] !== '\n';
    const prefix = `${needsLeadingNewline ? '\n' : ''}\`\`\`\n`;
    const suffix = `\n\`\`\`\n`;
    const next = content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    const selStart = start + prefix.length;
    applyEdit(next, selStart, selStart + selected.length);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const src = await saveImageAsset(file);
      const el = textareaRef.current;
      const start = el?.selectionStart ?? content.length;
      const end = el?.selectionEnd ?? start;
      const snippet = `\n![](${src})\n`;
      const next = content.slice(0, start) + snippet + content.slice(end);
      applyEdit(next, start + snippet.length);
      onNotify?.(t.images.pastedNoteToast);
    } catch {
      onNotify?.(t.images.pasteErrorToast);
    }
  };

  const btnClass =
    'flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors hover:bg-[var(--bg-hover)] opacity-75 hover:opacity-100 cursor-pointer';

  return (
    <div
      ref={toolbarScrollRef}
      className={`flex min-w-0 shrink-0 flex-nowrap items-center gap-0.5 scroll-x-thin ${
        compact ? 'px-3 py-1' : 'px-4 py-1'
      }`}
      style={{
        borderBottom: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-canvas)',
      }}
    >
      <button
        type="button"
        onClick={() => wrapSelection('**', '**', t.notes.boldFallback)}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.bold}
        aria-label={t.notes.bold}
      >
        <Bold className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => wrapSelection('*', '*', t.notes.italicFallback)}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.italic}
        aria-label={t.notes.italic}
      >
        <Italic className="h-3.5 w-3.5" />
      </button>

      <div className="mx-1 h-3.5 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

      <button
        type="button"
        onClick={() => insertLinePrefix('# ')}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.heading1}
        aria-label={t.notes.heading1}
      >
        <Heading1 className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => insertLinePrefix('## ')}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.heading2}
        aria-label={t.notes.heading2}
      >
        <Heading2 className="h-3.5 w-3.5" />
      </button>

      <div className="mx-1 h-3.5 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

      <button
        type="button"
        onClick={() => insertLinePrefix('- ')}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.bulletList}
        aria-label={t.notes.bulletList}
      >
        <List className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => insertLinePrefix('- [ ] ')}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.checkbox}
        aria-label={t.notes.checkbox}
      >
        <CheckSquare className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={insertCodeBlock}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.codeBlock}
        aria-label={t.notes.codeBlock}
      >
        <Code2 className="h-3.5 w-3.5" />
      </button>

      <div className="mx-1 h-3.5 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

      <button
        type="button"
        onClick={() => wrapSelection('[[', ']]', t.notes.wikiFallback)}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.insertWikiLink}
        aria-label={t.notes.insertWikiLink}
      >
        <Link2 className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className={btnClass}
        style={{ color: 'var(--text-secondary)' }}
        title={t.notes.insertImage}
        aria-label={t.notes.insertImage}
      >
        <ImagePlus className="h-3.5 w-3.5" />
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />
    </div>
  );
};
