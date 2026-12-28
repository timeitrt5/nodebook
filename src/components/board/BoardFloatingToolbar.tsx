import React from 'react';
import { Copy, FileOutput, Trash2 } from 'lucide-react';
import { useTranslation } from '../../lib/i18n';
import { BoardCardColor } from '../../types/workspace';

export const BOARD_COLOR_OPTIONS: {
  id: BoardCardColor;
  swatch: string;
  bg: string;
  border: string;
  frameBg: string;
  frameBorder: string;
}[] = [
  {
    id: 'default',
    swatch: '#71717a',
    bg: 'var(--bg-surface)',
    border: 'var(--border-strong)',
    frameBg: 'rgba(113, 113, 122, 0.06)',
    frameBorder: 'rgba(113, 113, 122, 0.34)',
  },
  {
    id: 'green',
    swatch: '#22c55e',
    bg: 'rgba(34, 197, 94, 0.13)',
    border: 'rgba(34, 197, 94, 0.38)',
    frameBg: 'rgba(34, 197, 94, 0.06)',
    frameBorder: 'rgba(34, 197, 94, 0.36)',
  },
  {
    id: 'blue',
    swatch: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.13)',
    border: 'rgba(56, 189, 248, 0.38)',
    frameBg: 'rgba(56, 189, 248, 0.06)',
    frameBorder: 'rgba(56, 189, 248, 0.36)',
  },
  {
    id: 'amber',
    swatch: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.40)',
    frameBg: 'rgba(245, 158, 11, 0.06)',
    frameBorder: 'rgba(245, 158, 11, 0.36)',
  },
  {
    id: 'red',
    swatch: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.13)',
    border: 'rgba(244, 63, 94, 0.38)',
    frameBg: 'rgba(244, 63, 94, 0.06)',
    frameBorder: 'rgba(244, 63, 94, 0.36)',
  },
];

export function resolveCardColor(
  cardColor?: BoardCardColor,
  legacyTone?: 'amber' | 'sage' | 'slate' | 'rose'
): BoardCardColor {
  if (cardColor) return cardColor;
  if (legacyTone === 'amber') return 'amber';
  if (legacyTone === 'sage') return 'green';
  if (legacyTone === 'slate') return 'blue';
  if (legacyTone === 'rose') return 'red';
  return 'default';
}

export function getCardColorStyle(colorId: BoardCardColor) {
  return (
    BOARD_COLOR_OPTIONS.find((opt) => opt.id === colorId) || BOARD_COLOR_OPTIONS[0]
  );
}

interface BoardFloatingToolbarProps {
  activeColor: BoardCardColor;
  showOpenAsNote: boolean;
  hasLinkedNote: boolean;
  onSelectColor: (color: BoardCardColor) => void;
  onDuplicate: () => void;
  onOpenAsNote: () => void;
  onDelete: () => void;
}

export const BoardFloatingToolbar: React.FC<BoardFloatingToolbarProps> = ({
  activeColor,
  showOpenAsNote,
  hasLinkedNote,
  onSelectColor,
  onDuplicate,
  onOpenAsNote,
  onDelete,
}) => {
  const { t } = useTranslation();

  return (
    <div
      className="pointer-events-auto absolute left-0 flex items-center gap-1 rounded-lg px-2 py-1 shadow-xl animate-fade-scale"
      style={{
        bottom: 'calc(100% + 8px)',
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-strong)',
        zIndex: 40,
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {/* 5 Muted Color Swatches */}
      <div className="flex items-center gap-1.5 pr-1">
        {BOARD_COLOR_OPTIONS.map((opt) => {
          const isCurrent = activeColor === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectColor(opt.id)}
              className="h-3.5 w-3.5 rounded-full transition-transform hover:scale-110 cursor-pointer"
              style={{
                backgroundColor: opt.swatch,
                outline: isCurrent ? '2px solid var(--text-primary)' : 'none',
                outlineOffset: 1.5,
              }}
              title={t.board.setTone(t.board.colors[opt.id])}
              aria-label={t.board.setTone(t.board.colors[opt.id])}
            />
          );
        })}
      </div>

      <div className="h-4 w-px mx-0.5" style={{ backgroundColor: 'var(--border-subtle)' }} />

      {/* Duplicate */}
      <button
        type="button"
        onClick={onDuplicate}
        className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
        style={{ color: 'var(--text-secondary)' }}
        title={t.board.duplicate}
        aria-label={t.board.duplicate}
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      {/* Open as Note */}
      {showOpenAsNote && (
        <button
          type="button"
          onClick={onOpenAsNote}
          className="flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: hasLinkedNote ? 'var(--accent)' : 'var(--text-secondary)' }}
          title={hasLinkedNote ? t.board.openLinkedNote : t.board.openAsNote}
          aria-label={hasLinkedNote ? t.board.openLinkedNote : t.board.openAsNote}
        >
          <FileOutput className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Delete */}
      <button
        type="button"
        onClick={onDelete}
        className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
        style={{ color: 'var(--danger)' }}
        title={t.board.deleteCard}
        aria-label={t.board.deleteCard}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
