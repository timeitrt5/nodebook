import React from 'react';
import { Check } from 'lucide-react';

interface BoardCardContentProps {
  body: string;
  placeholder: string;
  onToggleCheckboxLine: (lineIndex: number) => void;
  onEnterEdit: () => void;
}

const CHECKBOX_RE = /^(\s*[-*]\s+)\[([ xX])\](?:\s+(.*))?$/;
const BULLET_RE = /^(\s*[-*]\s+)(.+)$/;

export const BoardCardContent: React.FC<BoardCardContentProps> = ({
  body,
  placeholder,
  onToggleCheckboxLine,
  onEnterEdit,
}) => {
  if (!body.trim()) {
    return (
      <div
        className="h-full w-full text-[12.5px] leading-[1.55] italic opacity-55 cursor-text"
        style={{ color: 'var(--text-muted)' }}
        onClick={(e) => {
          e.stopPropagation();
          onEnterEdit();
        }}
      >
        {placeholder}
      </div>
    );
  }

  const lines = body.split('\n');

  return (
    <div
      className="min-h-full w-full space-y-1 text-[12.5px] leading-[1.55] cursor-text"
      onClick={(e) => {
        e.stopPropagation();
        onEnterEdit();
      }}
    >
      {lines.map((line, idx) => {
        const checkMatch = CHECKBOX_RE.exec(line);
        if (checkMatch) {
          const checked = checkMatch[2].toLowerCase() === 'x';
          const text = checkMatch[3] || '';
          return (
            <div key={idx} className="flex items-start gap-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCheckboxLine(idx);
                }}
                onDoubleClick={(e) => e.stopPropagation()}
                className="mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] transition-colors cursor-pointer"
                style={{
                  backgroundColor: checked ? 'var(--accent)' : 'transparent',
                  border: checked
                    ? '1px solid var(--accent)'
                    : '1.5px solid var(--border-strong)',
                  color: 'var(--accent-text)',
                }}
                aria-label={checked ? 'Uncheck item' : 'Check item'}
              >
                {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </button>
              <span
                className={`min-w-0 flex-1 break-words ${
                  checked ? 'line-through opacity-55' : ''
                }`}
                style={{ color: 'var(--text-primary)' }}
              >
                {text || '\u00A0'}
              </span>
            </div>
          );
        }

        const bulletMatch = BULLET_RE.exec(line);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full opacity-70"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              <span
                className="min-w-0 flex-1 break-words"
                style={{ color: 'var(--text-secondary)' }}
              >
                {bulletMatch[2]}
              </span>
            </div>
          );
        }

        if (!line.trim()) {
          return <div key={idx} className="h-2" />;
        }

        return (
          <p
            key={idx}
            className="whitespace-pre-wrap break-words"
            style={{ color: 'var(--text-secondary)' }}
          >
            {line}
          </p>
        );
      })}
    </div>
  );
};
