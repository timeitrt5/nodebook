import React, { useState } from 'react';
import { CheckSquare, FileText, RotateCcw, Trash2 } from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { TrashItem } from '../types/workspace';

interface TrashViewProps {
  items: TrashItem[];
  onRestoreItem: (trashId: string) => void;
  onDeleteForever: (trashId: string) => void;
  onEmptyTrash: () => void;
}

export const TrashView: React.FC<TrashViewProps> = ({
  items,
  onRestoreItem,
  onDeleteForever,
  onEmptyTrash,
}) => {
  const { t, locale } = useTranslation();
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const sortedItems = [...items].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));

  const formatDeletedDate = (iso: string) => {
    try {
      const date = new Date(iso);
      return date.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  };

  return (
    <div
      className="flex h-full w-full min-w-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <header
        className="flex h-[52px] shrink-0 items-center justify-between gap-4 px-6"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Trash2 className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <h1
            className="text-[15px] font-semibold truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.trash.title}
          </h1>
          <span
            className="text-[12px] tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            {items.length}
          </span>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmEmpty ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onEmptyTrash();
                    setConfirmEmpty(false);
                  }}
                  className="rounded-md px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--danger)' }}
                >
                  {t.trash.confirmEmpty}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmpty(false)}
                  className="rounded-md px-2.5 py-1.5 text-[12px] cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t.common.cancel}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--danger)',
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.trash.emptyTrash}
              </button>
            )}
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-7">
        <div className="mx-auto max-w-[820px] space-y-5">
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            {t.trash.subtitle}
          </p>

          {sortedItems.length === 0 ? (
            <div
              className="flex flex-col items-center rounded-lg px-6 py-16 text-center"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <Trash2 className="h-5 w-5" />
              </div>
              <h2
                className="text-[15px] font-semibold mb-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.trash.emptyTitle}
              </h2>
              <p
                className="text-[13px] max-w-[340px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.trash.emptySubtitle}
              </p>
            </div>
          ) : (
            <div
              className="divide-y rounded-lg overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {sortedItems.map((item) => {
                const title =
                  item.kind === 'note'
                    ? item.note?.title || t.common.untitledNote
                    : item.task?.title || '';
                const preview =
                  item.kind === 'note'
                    ? (item.note?.content || '')
                        .replace(/^#+\s*/gm, '')
                        .replace(/\s+/g, ' ')
                        .trim()
                        .slice(0, 120)
                    : item.task?.dueDate || '';

                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-subtle)',
                          color: item.kind === 'note' ? 'var(--text-secondary)' : 'var(--accent)',
                        }}
                      >
                        {item.kind === 'note' ? (
                          <FileText className="h-3.5 w-3.5" />
                        ) : (
                          <CheckSquare className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-[13.5px] font-semibold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {title}
                          </span>
                          <span
                            className="text-[10.5px] font-medium px-1.5 py-0.5 rounded shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            {item.kind === 'note' ? t.trash.kindNote : t.trash.kindTask}
                          </span>
                        </div>
                        {preview && (
                          <p
                            className="mt-0.5 text-[12px] truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {preview}
                          </p>
                        )}
                        <p
                          className="mt-1 text-[11px] tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {t.trash.deletedAtLabel(formatDeletedDate(item.deletedAt))}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRestoreItem(item.id)}
                        className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t.trash.restore}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteForever(item.id)}
                        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--danger)',
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t.trash.deleteForever}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
