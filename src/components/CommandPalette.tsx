import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FileText,
  LayoutGrid,
  Maximize2,
  Network,
  Palette,
  Plus,
  Search,
  Settings,
} from 'lucide-react';
import { THEME_PRESETS } from '../data/themes';
import { useTranslation } from '../lib/i18n';
import {
  AppSection,
  BoardCard,
  GraphBoardMode,
  Note,
  Task,
  ThemePresetId,
} from '../types/workspace';
import { extractTags } from '../utils/markdown';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  meta?: string;
  icon: React.ReactNode;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  notes: Note[];
  tasks: Task[];
  boardCards: BoardCard[];
  onSelectNote: (noteId: string) => void;
  onCreateNote: (title?: string) => void;
  onNavigate: (section: AppSection, graphMode?: GraphBoardMode) => void;
  onToggleTask: (taskId: string) => void;
  onToggleFocusMode: () => void;
  onApplyThemePreset: (preset: ThemePresetId) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  notes,
  tasks,
  boardCards,
  onSelectNote,
  onCreateNote,
  onNavigate,
  onToggleTask,
  onToggleFocusMode,
  onApplyThemePreset,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const result: CommandItem[] = [];

    const actions: CommandItem[] = [
      {
        id: 'act-new-note',
        group: t.palette.groupActions,
        label: q ? t.palette.createNoteNamed(query.trim()) : t.palette.createNewNote,
        icon: <Plus className="h-4 w-4" />,
        action: () => {
          onCreateNote(q ? query.trim() : undefined);
          onClose();
        },
      },
      {
        id: 'act-graph',
        group: t.palette.groupActions,
        label: t.palette.openGraph,
        icon: <Network className="h-4 w-4" />,
        action: () => {
          onNavigate('graph-board', 'graph');
          onClose();
        },
      },
      {
        id: 'act-board',
        group: t.palette.groupActions,
        label: t.palette.openBoard,
        icon: <LayoutGrid className="h-4 w-4" />,
        action: () => {
          onNavigate('graph-board', 'board');
          onClose();
        },
      },
      {
        id: 'act-tasks',
        group: t.palette.groupActions,
        label: t.palette.openTasks,
        icon: <CheckSquare className="h-4 w-4" />,
        action: () => {
          onNavigate('tasks');
          onClose();
        },
      },
      {
        id: 'act-focus',
        group: t.palette.groupActions,
        label: t.palette.toggleFocus,
        meta: 'Ctrl+Shift+F',
        icon: <Maximize2 className="h-4 w-4" />,
        action: () => {
          onToggleFocusMode();
          onClose();
        },
      },
      {
        id: 'act-settings',
        group: t.palette.groupActions,
        label: t.palette.openSettings,
        icon: <Settings className="h-4 w-4" />,
        action: () => {
          onNavigate('settings');
          onClose();
        },
      },
    ];

    const matchingActions = actions.filter(
      (a) => !q || a.label.toLowerCase().includes(q)
    );
    result.push(...matchingActions);

    notes
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      )
      .slice(0, 7)
      .forEach((note) => {
        const tags = extractTags(note.content);
        result.push({
          id: `note-${note.id}`,
          group: t.palette.groupNotes,
          label: note.title || t.common.untitledNote,
          meta: tags.length > 0 ? `#${tags[0]}` : undefined,
          icon: <FileText className="h-4 w-4" />,
          action: () => {
            onSelectNote(note.id);
            onClose();
          },
        });
      });

    tasks
      .filter((tk) => !q || tk.title.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((task) => {
        result.push({
          id: `task-${task.id}`,
          group: t.palette.groupTasks,
          label: task.title,
          meta: task.completed ? t.palette.taskDone : task.dueDate,
          icon: <CheckSquare className="h-4 w-4" />,
          action: () => {
            onToggleTask(task.id);
            onClose();
          },
        });
      });

    if (q) {
      boardCards
        .filter(
          (c) =>
            c.title.toLowerCase().includes(q) || c.body.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((card) => {
          result.push({
            id: `card-${card.id}`,
            group: t.palette.groupBoardCards,
            label: card.title,
            meta:
              card.kind === 'note'
                ? t.board.note
                : card.kind === 'checklist'
                ? t.board.checklist
                : t.board.sticky,
            icon: <LayoutGrid className="h-4 w-4" />,
            action: () => {
              onNavigate('graph-board', 'board');
              onClose();
            },
          });
        });
    }

    Object.values(THEME_PRESETS)
      .filter((p) => {
        const name = t.themes[p.id]?.name || p.name;
        return (
          !q ||
          name.toLowerCase().includes(q) ||
          'theme'.includes(q) ||
          'тема'.includes(q) ||
          'тем'.includes(q)
        );
      })
      .forEach((preset) => {
        const localizedName = t.themes[preset.id]?.name || preset.name;
        result.push({
          id: `theme-${preset.id}`,
          group: t.palette.groupThemes,
          label: t.palette.switchThemeTo(localizedName),
          icon: <Palette className="h-4 w-4" />,
          action: () => {
            onApplyThemePreset(preset.id);
            onClose();
          },
        });
      });

    return result;
  }, [
    query,
    notes,
    tasks,
    boardCards,
    t,
    onCreateNote,
    onNavigate,
    onToggleFocusMode,
    onSelectNote,
    onToggleTask,
    onApplyThemePreset,
    onClose,
  ]);

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [items.length, activeIndex]);

  if (!open) return null;

  const grouped = items.reduce<
    { group: string; entries: { item: CommandItem; index: number }[] }[]
  >((acc, item, index) => {
    const existing = acc.find((g) => g.group === item.group);
    if (existing) {
      existing.entries.push({ item, index });
    } else {
      acc.push({ group: item.group, entries: [{ item, index }] });
    }
    return acc;
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, items.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % Math.max(1, items.length));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.52)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[560px] overflow-hidden rounded-lg shadow-2xl animate-fade-scale"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-modal="true"
        aria-label={t.palette.dialogLabel}
      >
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={t.palette.placeholder}
            className="w-full bg-transparent text-[14px] outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <kbd
            className="font-mono text-[10.5px] shrink-0"
            style={{ color: 'var(--text-muted)' }}
          >
            Esc
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {grouped.length === 0 ? (
            <div
              className="px-3 py-8 text-center text-[13px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.palette.noResults}
            </div>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="mb-2 last:mb-0">
                <div
                  className="px-2.5 py-1 text-[11px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {section.group}
                </div>
                {section.entries.map(({ item, index }) => {
                  const selected = index === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={item.action}
                      className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13.5px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: selected ? 'var(--bg-active)' : 'transparent',
                        color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      <span style={{ color: selected ? 'var(--accent)' : 'var(--text-muted)' }}>
                        {item.icon}
                      </span>
                      <span className="truncate flex-1">{item.label}</span>
                      {item.meta && (
                        <span
                          className="text-[11.5px] tabular-nums shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.meta}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
