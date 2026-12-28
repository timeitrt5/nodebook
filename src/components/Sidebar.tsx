import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FileText,
  Hash,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { AppSection, Note, Task, UIDensity } from '../types/workspace';
import { TagTreeNode } from '../utils/markdown';
import { MiniCalendar } from './MiniCalendar';

interface SidebarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  tagTree: TagTreeNode[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  showPinnedOnly: boolean;
  onTogglePinnedOnly: () => void;
  noteCount: number;
  pinnedCount: number;
  openTaskCount: number;
  trashCount: number;
  density: UIDensity;
  onOpenCommandPalette: () => void;
  onCreateNote: () => void;
  notes: Note[];
  tasks: Task[];
  onOpenDailyNote: (dateStr?: string) => void;
}

const TagBranch: React.FC<{
  node: TagTreeNode;
  depth: number;
  selectedTag: string | null;
  onSelectTag: (tag: string) => void;
  expanded: Record<string, boolean>;
  onToggleExpand: (path: string) => void;
  rowPad: string;
}> = ({ node, depth, selectedTag, onSelectTag, expanded, onToggleExpand, rowPad }) => {
  const { t } = useTranslation();
  const hasChildren = node.children.length > 0;
  const isOpen = expanded[node.fullPath] !== false;
  const isSelected = selectedTag?.toLowerCase() === node.fullPath.toLowerCase();

  return (
    <div>
      <div
        className={`flex items-center rounded-md transition-colors group ${rowPad}`}
        style={{
          paddingLeft: `${8 + depth * 14}px`,
          backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
          color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
        }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(node.fullPath);
            }}
            className="mr-1 flex h-4 w-4 shrink-0 items-center justify-center rounded hover:opacity-100 opacity-65 cursor-pointer"
            aria-label={isOpen ? t.sidebar.collapseTag(node.name) : t.sidebar.expandTag(node.name)}
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="mr-1 w-4 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onSelectTag(node.fullPath)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[13px] cursor-pointer"
        >
          <Hash
            className="h-3.5 w-3.5 shrink-0 opacity-65"
            style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }}
          />
          <span className="truncate">{node.name}</span>
          <span
            className="ml-auto text-[11px] tabular-nums pr-1"
            style={{ color: 'var(--text-muted)' }}
          >
            {node.count}
          </span>
        </button>
      </div>
      {hasChildren && isOpen && (
        <div className="mt-0.5 space-y-0.5">
          {node.children.map((child) => (
            <TagBranch
              key={child.fullPath}
              node={child}
              depth={depth + 1}
              selectedTag={selectedTag}
              onSelectTag={onSelectTag}
              expanded={expanded}
              onToggleExpand={onToggleExpand}
              rowPad={rowPad}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  tagTree,
  selectedTag,
  onSelectTag,
  showPinnedOnly,
  onTogglePinnedOnly,
  noteCount,
  pinnedCount,
  openTaskCount,
  trashCount,
  density,
  onOpenCommandPalette,
  onCreateNote,
  notes,
  tasks,
  onOpenDailyNote,
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const rowPad = density === 'compact' ? 'py-1 px-2' : 'py-1.5 px-2.5';

  const activityDates = useMemo(() => {
    const dates = new Set<string>();
    const isoDay = /^\d{4}-\d{2}-\d{2}$/;
    for (const note of notes) {
      const trimmedTitle = note.title.trim();
      if (isoDay.test(trimmedTitle)) {
        dates.add(trimmedTitle);
      }
      if (note.createdAt && note.createdAt.length >= 10) {
        dates.add(note.createdAt.slice(0, 10));
      }
    }
    for (const task of tasks) {
      if (task.dueDate && isoDay.test(task.dueDate)) {
        dates.add(task.dueDate);
      }
    }
    return dates;
  }, [notes, tasks]);

  const navItems: {
    id: AppSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    {
      id: 'notes',
      label: t.sidebar.notes,
      icon: <FileText className="h-4 w-4 shrink-0" />,
      count: noteCount,
    },
    {
      id: 'graph-board',
      label: t.sidebar.graphBoard,
      icon: <Network className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'tasks',
      label: t.sidebar.taskPlanner,
      icon: <CheckSquare className="h-4 w-4 shrink-0" />,
      count: openTaskCount,
    },
    {
      id: 'trash',
      label: t.sidebar.trash,
      icon: <Trash2 className="h-4 w-4 shrink-0" />,
      count: trashCount > 0 ? trashCount : undefined,
    },
    {
      id: 'settings',
      label: t.sidebar.settings,
      icon: <Settings className="h-4 w-4 shrink-0" />,
    },
  ];

  const handleToggleExpand = (path: string) => {
    setExpanded((prev) => ({
      ...prev,
      [path]: prev[path] === false ? true : false,
    }));
  };

  if (collapsed) {
    return (
      <aside
        className="flex h-full w-[52px] shrink-0 flex-col items-center py-3 justify-between select-none"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:opacity-100 opacity-75 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title={t.sidebar.expandSidebar}
            aria-label={t.sidebar.expandSidebar}
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:opacity-100 opacity-75 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title={`${t.sidebar.searchPlaceholder} (Ctrl+K)`}
            aria-label={t.sidebar.searchPlaceholder}
          >
            <Search className="h-4 w-4" />
          </button>
          <div
            className="my-1 h-px w-6"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className="flex h-9 w-9 items-center justify-center rounded-md transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-active)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
                title={item.label}
                aria-label={item.label}
              >
                {item.icon}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onOpenDailyNote()}
            className="flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:opacity-100 opacity-80 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title={t.daily.buttonLabel}
            aria-label={t.daily.buttonLabel}
          >
            <CalendarDays className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={onCreateNote}
          className="flex h-8 w-8 items-center justify-center rounded-md transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
          title={t.sidebar.newNote}
          aria-label={t.sidebar.newNote}
        >
          <Plus className="h-4 w-4" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      className="flex h-full w-[clamp(184px,18vw,240px)] shrink-0 flex-col select-none"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
      }}
    >
      {/* Top bar inside sidebar */}
      <div className="flex items-center justify-between px-3.5 pt-3.5 pb-2.5">
        <span
          className="text-[15px] font-semibold tracking-tight whitespace-nowrap shrink-0"
          style={{ color: 'var(--text-primary)' }}
        >
          Nodebook
        </span>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:opacity-100 opacity-70 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title={t.sidebar.collapseSidebar}
          aria-label={t.sidebar.collapseSidebar}
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Quick search trigger */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t.sidebar.searchPlaceholder}</span>
          <kbd
            className="ml-auto font-mono text-[10px] tracking-tight whitespace-nowrap"
            style={{ color: 'var(--text-muted)' }}
          >
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="px-2.5 space-y-0.5" aria-label={t.sidebar.library}>
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-md text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${rowPad}`}
              style={{
                backgroundColor: active ? 'var(--bg-active)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <span style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}>
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className="ml-auto text-[11.5px] tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div
        className="mx-3 my-3 h-px"
        style={{ backgroundColor: 'var(--border-subtle)' }}
      />

      {/* Library Filters & Nested Tags */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3">
        <div className="mb-1 flex items-center justify-between px-2">
          <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {t.sidebar.library}
          </span>
        </div>
        <div className="space-y-0.5 mb-3">
          <button
            type="button"
            onClick={() => {
              onSelectTag(null);
              if (showPinnedOnly) onTogglePinnedOnly();
              onSelectSection('notes');
            }}
            className={`flex w-full items-center gap-2 rounded-md text-[13px] transition-colors cursor-pointer ${rowPad}`}
            style={{
              backgroundColor:
                activeSection === 'notes' && !selectedTag && !showPinnedOnly
                  ? 'var(--bg-active)'
                  : 'transparent',
              color:
                activeSection === 'notes' && !selectedTag && !showPinnedOnly
                  ? 'var(--text-primary)'
                  : 'var(--text-secondary)',
            }}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 opacity-70" />
            <span className="truncate">{t.sidebar.allNotes}</span>
            <span
              className="ml-auto text-[11px] tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {noteCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTag(null);
              if (!showPinnedOnly) onTogglePinnedOnly();
              onSelectSection('notes');
            }}
            className={`flex w-full items-center gap-2 rounded-md text-[13px] transition-colors cursor-pointer ${rowPad}`}
            style={{
              backgroundColor:
                activeSection === 'notes' && showPinnedOnly ? 'var(--bg-active)' : 'transparent',
              color:
                activeSection === 'notes' && showPinnedOnly
                  ? 'var(--text-primary)'
                  : 'var(--text-secondary)',
            }}
          >
            <Pin className="h-3.5 w-3.5 shrink-0 opacity-70" />
            <span className="truncate">{t.sidebar.pinned}</span>
            <span
              className="ml-auto text-[11px] tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {pinnedCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenDailyNote()}
            className={`flex w-full items-center gap-2 rounded-md text-[13px] transition-colors cursor-pointer ${rowPad}`}
            style={{
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
            }}
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <span className="truncate">{t.daily.buttonLabel}</span>
          </button>
        </div>

        <div className="mb-1 flex items-center justify-between px-2">
          <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {t.sidebar.tags}
          </span>
          {selectedTag && (
            <button
              type="button"
              onClick={() => onSelectTag(null)}
              className="text-[11px] transition-opacity hover:opacity-100 opacity-80 cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              {t.common.clear}
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {tagTree.length === 0 ? (
            <div className="px-2 py-2 space-y-0.5">
              <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.sidebar.addTagsHint}
              </p>
              <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {t.sidebar.addTagsSubHint}
              </p>
            </div>
          ) : (
            tagTree.map((node) => (
              <TagBranch
                key={node.fullPath}
                node={node}
                depth={0}
                selectedTag={selectedTag}
                onSelectTag={(tag) => {
                  if (showPinnedOnly) onTogglePinnedOnly();
                  const norm = tag.toLowerCase();
                  onSelectTag(norm === selectedTag?.toLowerCase() ? null : norm);
                  onSelectSection('notes');
                }}
                expanded={expanded}
                onToggleExpand={handleToggleExpand}
                rowPad={rowPad}
              />
            ))
          )}
        </div>
      </div>

      {/* Mini Calendar */}
      <MiniCalendar activityDates={activityDates} onSelectDate={onOpenDailyNote} />

      {/* Bottom primary create action */}
      <div
        className="p-3"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={onCreateNote}
          className="flex w-full items-center justify-center gap-2 rounded-md py-2 px-3 text-[13px] font-medium transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {t.sidebar.newNote}
        </button>
      </div>
    </aside>
  );
};
