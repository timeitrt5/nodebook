import React, { useEffect, useRef, useState } from 'react';
import { CheckSquare, CornerDownLeft, FileText, Plus, X } from 'lucide-react';
import { useTranslation } from '../lib/i18n';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCaptureTask: (title: string) => void;
  onCaptureNote: (title: string) => void;
}

export const QuickCaptureModal: React.FC<QuickCaptureModalProps> = ({
  open,
  onClose,
  onCaptureTask,
  onCaptureNote,
}) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'task' | 'note'>('task');
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setValue('');
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (mode === 'task') {
      onCaptureTask(trimmed);
    } else {
      onCaptureNote(trimmed);
    }
    setValue('');
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setMode((prev) => (prev === 'task' ? 'note' : 'task'));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[16vh] px-4 bg-black/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.quickCapture.dialogLabel}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl shadow-2xl overflow-hidden animate-fade-scale">
        <div className="flex items-center gap-2 px-3.5 py-3">
          <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-subtle)] shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('task');
                inputRef.current?.focus();
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                mode === 'task'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <CheckSquare size={13} />
              <span>{t.quickCapture.modeTask}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('note');
                inputRef.current?.focus();
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                mode === 'note'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileText size={13} />
              <span>{t.quickCapture.modeNote}</span>
            </button>
          </div>

          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'task'
                ? t.quickCapture.placeholderTask
                : t.quickCapture.placeholderNote
            }
            className="flex-1 min-w-0 bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />

          <button
            type="button"
            onClick={submit}
            disabled={!value.trim()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-text)] text-[12px] font-medium hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
            title={t.quickCapture.submit}
          >
            <Plus size={13} />
            <span className="hidden sm:inline">{t.quickCapture.submit}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0 cursor-pointer"
            aria-label={t.common.cancel}
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex items-center justify-between px-3.5 py-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <CornerDownLeft size={11} />
            {t.quickCapture.submitHint}
          </span>
          <span className="font-mono text-[10px] tracking-wide opacity-80">Ctrl+Shift+Space</span>
        </div>
      </div>
    </div>
  );
};
