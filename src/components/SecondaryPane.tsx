import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Network,
  X,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { saveImageAsset } from '../lib/storage';
import {
  BoardCard,
  GraphSettings,
  Note,
  SplitPaneKind,
  TagColorGroup,
  Task,
  UIDensity,
} from '../types/workspace';
import { useHorizontalWheelScroll } from '../utils/horizontalWheel';
import {
  deriveAutoTitle,
  isDefaultNoteTitle,
  toggleCheckboxAtLine,
} from '../utils/markdown';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MarkdownToolbar } from './MarkdownToolbar';
import { NetworkGraph } from './NetworkGraph';
import { TaskPlannerView } from './TaskPlannerView';

interface SecondaryPaneProps {
  kind: SplitPaneKind;
  onChangeKind: (kind: SplitPaneKind) => void;
  noteId: string | null;
  onSelectNoteId: (noteId: string) => void;
  notes: Note[];
  tasks: Task[];
  boardCards: BoardCard[];
  graphSettings: GraphSettings;
  tagColorGroups: TagColorGroup[];
  density: UIDensity;
  onUpdateGraphSettings: (patch: Partial<GraphSettings>) => void;
  onUpdateNote: (noteId: string, patch: Partial<Note>) => void;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenNotePrimary: (noteId: string) => void;
  onOpenBoard: () => void;
  onNotify?: (message: string) => void;
  onClose: () => void;
}

export const SecondaryPane: React.FC<SecondaryPaneProps> = ({
  kind,
  onChangeKind,
  noteId,
  onSelectNoteId,
  notes,
  tasks,
  boardCards,
  graphSettings,
  tagColorGroups,
  density,
  onUpdateGraphSettings,
  onUpdateNote,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onOpenNotePrimary,
  onOpenBoard,
  onNotify,
  onClose,
}) => {
  const { t } = useTranslation();
  const [notePreview, setNotePreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoTitleMapRef = useRef<Map<string, string>>(new Map());
  const headerScrollRef = useHorizontalWheelScroll<HTMLDivElement>();

  const activeNote = useMemo(
    () => notes.find((n) => n.id === noteId) || notes[0] || null,
    [notes, noteId]
  );

  const existingTitles = useMemo(
    () => new Set(notes.map((n) => n.title.trim().toLowerCase())),
    [notes]
  );

  const handleContentChange = (value: string) => {
    if (!activeNote) return;
    const patch: Partial<Note> = { content: value };
    const lastAuto = autoTitleMapRef.current.get(activeNote.id);
    if (isDefaultNoteTitle(activeNote.title) || (lastAuto && activeNote.title === lastAuto)) {
      const derived = deriveAutoTitle(value);
      if (derived && !isDefaultNoteTitle(derived)) {
        patch.title = derived;
        autoTitleMapRef.current.set(activeNote.id, derived);
      } else if (!derived && lastAuto) {
        patch.title = t.common.untitledNote;
        autoTitleMapRef.current.delete(activeNote.id);
      }
    }
    onUpdateNote(activeNote.id, patch);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!activeNote) return;
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (!imageItem) return;
    const file = imageItem.getAsFile();
    if (!file) return;

    e.preventDefault();
    const start = e.currentTarget.selectionStart ?? activeNote.content.length;
    const end = e.currentTarget.selectionEnd ?? start;
    const baseContent = activeNote.content;
    try {
      const src = await saveImageAsset(file);
      const snippet = `\n![](${src})\n`;
      const next = baseContent.slice(0, start) + snippet + baseContent.slice(end);
      onUpdateNote(activeNote.id, { content: next });
      onNotify?.(t.images.pastedNoteToast);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          const pos = start + snippet.length;
          textareaRef.current.setSelectionRange(pos, pos);
        }
      });
    } catch {
      onNotify?.(t.images.pasteErrorToast);
    }
  };

  return (
    <aside
      className="flex h-full min-w-0 flex-1 flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderLeft: '1px solid var(--border-strong)',
      }}
    >
      {/* Adaptive Split pane header */}
      <div
        ref={headerScrollRef}
        className="flex min-h-[44px] min-w-0 shrink-0 flex-nowrap items-center justify-between gap-2 px-3 py-1.5 scroll-x-thin"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex flex-nowrap items-center gap-1 shrink-0">
          {(
            [
              { id: 'note', label: t.splitView.paneNote, icon: <FileText className="h-3 w-3" /> },
              { id: 'graph', label: t.splitView.paneGraph, icon: <Network className="h-3 w-3" /> },
              { id: 'tasks', label: t.splitView.paneTasks, icon: <CheckSquare className="h-3 w-3" /> },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeKind(opt.id)}
              className="flex items-center gap-1 rounded px-2 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: kind === opt.id ? 'var(--bg-active)' : 'transparent',
                color: kind === opt.id ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          ))}

          {kind === 'note' && notes.length > 0 && (
            <select
              value={activeNote?.id || ''}
              onChange={(e) => onSelectNoteId(e.target.value)}
              className="ml-1 max-w-[160px] rounded px-2 py-0.5 text-[11.5px] outline-none truncate cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              aria-label={t.splitView.selectNote}
            >
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title || t.common.untitledNote}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {kind === 'note' && activeNote && (
            <div
              className="flex items-center rounded-md p-0.5"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setNotePreview(false)}
                className="rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: !notePreview ? 'var(--bg-active)' : 'transparent',
                  color: !notePreview ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {t.notes.modeEdit}
              </button>
              <button
                type="button"
                onClick={() => setNotePreview(true)}
                className="rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: notePreview ? 'var(--bg-active)' : 'transparent',
                  color: notePreview ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {t.notes.modeRead}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--bg-hover)] opacity-75 hover:opacity-100 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title={t.splitView.closePane}
            aria-label={t.splitView.closePane}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Split pane body */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {kind === 'note' && (
          activeNote ? (
            <div className="flex h-full flex-col overflow-hidden">
              <div className="px-5 pt-4 pb-2 shrink-0">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => {
                    autoTitleMapRef.current.delete(activeNote.id);
                    onUpdateNote(activeNote.id, { title: e.target.value });
                  }}
                  placeholder={t.notes.noteTitlePlaceholder}
                  className="w-full bg-transparent text-[19px] font-bold tracking-tight outline-none"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>

              {!notePreview && (
                <MarkdownToolbar
                  content={activeNote.content}
                  textareaRef={textareaRef}
                  onChangeContent={(next) => handleContentChange(next)}
                  onNotify={onNotify}
                  compact
                />
              )}

              {notePreview ? (
                <div className="flex-1 overflow-y-auto px-5 py-3 pb-10">
                  <MarkdownRenderer
                    content={activeNote.content}
                    onToggleCheckbox={(lineIdx) => {
                      const updated = toggleCheckboxAtLine(activeNote.content, lineIdx);
                      onUpdateNote(activeNote.id, { content: updated });
                    }}
                    onClickWikiLink={(title) => {
                      const match = notes.find(
                        (n) => n.title.trim().toLowerCase() === title.trim().toLowerCase()
                      );
                      if (match) onSelectNoteId(match.id);
                    }}
                    onClickTag={() => undefined}
                    existingNoteTitles={existingTitles}
                    tagColorGroups={tagColorGroups}
                    hideLeadingH1Title={activeNote.title}
                  />
                </div>
              ) : (
                <textarea
                  ref={textareaRef}
                  value={activeNote.content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  onPaste={handlePaste}
                  placeholder={t.notes.editorPlaceholder}
                  spellCheck
                  className="flex-1 w-full resize-none bg-transparent px-5 py-3 font-mono text-[13px] leading-[1.65] outline-none"
                  style={{ color: 'var(--text-primary)' }}
                />
              )}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center">
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.splitView.noNoteSelected}
              </p>
            </div>
          )
        )}

        {kind === 'graph' && (
          <NetworkGraph
            notes={notes}
            tasks={tasks}
            graphSettings={graphSettings}
            tagColorGroups={tagColorGroups}
            onUpdateGraphSettings={onUpdateGraphSettings}
            onUpdateNote={onUpdateNote}
            onUpdateTask={onUpdateTask}
            onToggleTask={onToggleTask}
            onOpenNoteInEditor={onOpenNotePrimary}
          />
        )}

        {kind === 'tasks' && (
          <TaskPlannerView
            tasks={tasks}
            notes={notes}
            boardCards={boardCards}
            density={density}
            onAddTask={onAddTask}
            onUpdateTask={onUpdateTask}
            onToggleTask={onToggleTask}
            onDeleteTask={onDeleteTask}
            onOpenNote={onOpenNotePrimary}
            onOpenBoard={onOpenBoard}
          />
        )}
      </div>
    </aside>
  );
};
