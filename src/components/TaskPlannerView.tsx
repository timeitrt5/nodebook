import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  FileText,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import { getOffsetDate } from '../data/seed';
import { useTranslation } from '../lib/i18n';
import {
  BoardCard,
  Note,
  Task,
  TaskFilterView,
  TaskPriority,
  UIDensity,
} from '../types/workspace';

interface TaskPlannerViewProps {
  tasks: Task[];
  notes: Note[];
  boardCards: BoardCard[];
  density: UIDensity;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenNote: (noteId: string) => void;
  onOpenBoard: () => void;
}

export const TaskPlannerView: React.FC<TaskPlannerViewProps> = ({
  tasks,
  notes,
  boardCards,
  density,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onOpenNote,
  onOpenBoard,
}) => {
  const { t, locale } = useTranslation();
  const titleInputRef = useRef<HTMLInputElement>(null);
  const today = getOffsetDate(0);
  const tomorrow = getOffsetDate(1);
  const [view, setView] = useState<TaskFilterView>('today');
  const [hideCompleted, setHideCompleted] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');

  const [newTitle, setNewTitle] = useState('');
  const [newDue, setNewDue] = useState(today);
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newNoteId, setNewNoteId] = useState('');
  const [newCardId, setNewCardId] = useState('');

  const priorityMeta: Record<TaskPriority, { label: string; color: string }> = {
    high: { label: t.tasks.priorityHighShort, color: '#EF4444' },
    medium: { label: t.tasks.priorityMediumShort, color: '#F59E0B' },
    low: { label: t.tasks.priorityLowShort, color: 'var(--text-muted)' },
  };

  const noteMap = useMemo(() => new Map(notes.map((n) => [n.id, n])), [notes]);
  const cardMap = useMemo(() => new Map(boardCards.map((c) => [c.id, c])), [boardCards]);

  const counts = useMemo(() => {
    const open = tasks.filter((tk) => !tk.completed);
    return {
      today: open.filter((tk) => tk.dueDate <= today).length,
      upcoming: open.filter((tk) => tk.dueDate > today).length,
      all: open.length,
    };
  }, [tasks, today]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((tk) => {
        if (hideCompleted && tk.completed) return false;
        if (priorityFilter !== 'all' && tk.priority !== priorityFilter) return false;
        if (view === 'today') return tk.dueDate <= today;
        if (view === 'upcoming') return tk.dueDate > today;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        const rank = { high: 0, medium: 1, low: 2 };
        return rank[a.priority] - rank[b.priority];
      });
  }, [tasks, view, hideCompleted, priorityFilter, today]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    onAddTask({
      title,
      completed: false,
      dueDate: newDue || today,
      priority: newPriority,
      linkedNoteId: newNoteId || undefined,
      linkedCardId: newCardId || undefined,
    });
    setNewTitle('');
  };

  const formatDateLabel = (dateStr: string) => {
    if (dateStr === today) return t.tasks.today;
    if (dateStr === getOffsetDate(1)) return t.tasks.tomorrow;
    if (dateStr < today) return t.tasks.overduePrefix(dateStr);
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const rowPad = density === 'compact' ? 'py-2 px-3' : 'py-3 px-3.5';

  return (
    <div
      className="flex h-full w-full min-w-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Header */}
      <header
        className="flex min-h-[52px] shrink-0 flex-wrap items-center justify-between gap-3 px-6 py-2"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-4 min-w-0">
          <h1
            className="text-[15px] font-semibold whitespace-nowrap shrink-0"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.tasks.title}
          </h1>

          <div
            className="flex items-center rounded-md p-0.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {(
              [
                { id: 'today', label: t.tasks.today, count: counts.today },
                { id: 'upcoming', label: t.tasks.upcoming, count: counts.upcoming },
                { id: 'all', label: t.tasks.allTasks, count: counts.all },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setView(tab.id);
                  if (tab.id === 'upcoming') setNewDue(tomorrow);
                  else setNewDue(today);
                }}
                className="flex items-center gap-1.5 rounded px-3 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: view === tab.id ? 'var(--bg-active)' : 'transparent',
                  color: view === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                <span>{tab.label}</span>
                <span className="text-[11px] tabular-nums opacity-75">{tab.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            className="rounded-md px-2 py-1 text-[12px] outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            aria-label={t.tasks.filterPriority}
            title={t.tasks.filterPriority}
          >
            <option value="all">{t.tasks.priorityAll}</option>
            <option value="high">{t.tasks.priorityHighShort}</option>
            <option value="medium">{t.tasks.priorityMediumShort}</option>
            <option value="low">{t.tasks.priorityLowShort}</option>
          </select>

          <label className="flex items-center gap-2 text-[12.5px] cursor-pointer whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={hideCompleted}
              onChange={(e) => setHideCompleted(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent)] cursor-pointer"
            />
            <span style={{ color: 'var(--text-secondary)' }}>{t.tasks.hideCompleted}</span>
          </label>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-[920px] space-y-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-lg p-3.5 space-y-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <input
                ref={titleInputRef}
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t.tasks.addPlaceholder}
                className="flex-1 bg-transparent text-[14px] outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-medium transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                {t.tasks.addButton}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
              <label
                className="flex items-center gap-1.5 rounded-md px-2 py-1"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Calendar className="h-3.5 w-3.5" />
                <input
                  type="date"
                  value={newDue}
                  onChange={(e) => setNewDue(e.target.value)}
                  className="bg-transparent outline-none tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                />
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setNewDue(today)}
                  className="rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      newDue === today ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                    border:
                      newDue === today
                        ? '1px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                    color: newDue === today ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {t.tasks.today}
                </button>
                <button
                  type="button"
                  onClick={() => setNewDue(tomorrow)}
                  className="rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      newDue === tomorrow ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                    border:
                      newDue === tomorrow
                        ? '1px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                    color: newDue === tomorrow ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {t.tasks.tomorrow}
                </button>
              </div>

              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="rounded-md px-2.5 py-1 outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                aria-label={t.graph.priority}
              >
                <option value="high">{t.tasks.priorityHigh}</option>
                <option value="medium">{t.tasks.priorityMedium}</option>
                <option value="low">{t.tasks.priorityLow}</option>
              </select>

              <select
                value={newNoteId}
                onChange={(e) => setNewNoteId(e.target.value)}
                className="max-w-[210px] rounded-md px-2.5 py-1 outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                aria-label={t.tasks.linkNoteOptional}
              >
                <option value="">{t.tasks.linkNoteOptional}</option>
                {notes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>

              <select
                value={newCardId}
                onChange={(e) => setNewCardId(e.target.value)}
                className="max-w-[210px] rounded-md px-2.5 py-1 outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                aria-label={t.tasks.linkCardOptional}
              >
                <option value="">{t.tasks.linkCardOptional}</option>
                {boardCards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </form>

          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {view === 'today'
                  ? t.tasks.subToday
                  : view === 'upcoming'
                  ? t.tasks.subUpcoming
                  : t.tasks.subAll}
              </span>
              <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {t.tasks.doneSummary(
                  filteredTasks.filter((tk) => tk.completed).length,
                  filteredTasks.length
                )}
              </span>
            </div>

            {filteredTasks.length === 0 ? (
              <div
                className="flex flex-col items-center rounded-lg px-6 py-14 text-center"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <CheckSquare className="h-5 w-5" />
                </div>
                <h3
                  className="text-[15px] font-semibold mb-1"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {tasks.length === 0 ? t.tasks.emptyTitle : t.tasks.emptyState}
                </h3>
                {tasks.length === 0 && (
                  <>
                    <p
                      className="text-[13px] mb-5 max-w-[360px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.tasks.emptySubtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => titleInputRef.current?.focus()}
                      className="rounded-md px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      {t.tasks.addFirstTask}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div
                className="divide-y rounded-lg overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {filteredTasks.map((task) => {
                  const linkedNote = task.linkedNoteId
                    ? noteMap.get(task.linkedNoteId)
                    : undefined;
                  const linkedCard = task.linkedCardId
                    ? cardMap.get(task.linkedCardId)
                    : undefined;
                  const prio = priorityMeta[task.priority];
                  const isOverdue = !task.completed && task.dueDate < today;

                  return (
                    <div
                      key={task.id}
                      className={`flex items-start gap-3 transition-colors group ${rowPad}`}
                      style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        onClick={() => onToggleTask(task.id)}
                        className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] transition-all cursor-pointer"
                        style={{
                          backgroundColor: task.completed
                            ? 'var(--accent)'
                            : 'transparent',
                          border: task.completed
                            ? '1px solid var(--accent)'
                            : '1.5px solid var(--border-strong)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        {task.completed && (
                          <Check className="h-3 w-3 stroke-[2.8] animate-check-pop" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <input
                          type="text"
                          value={task.title}
                          onChange={(e) =>
                            onUpdateTask(task.id, { title: e.target.value })
                          }
                          className={`w-full bg-transparent text-[14px] font-medium outline-none ${
                            task.completed ? 'line-through opacity-55' : ''
                          }`}
                          style={{ color: 'var(--text-primary)' }}
                        />

                        <div
                          className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span style={{ color: isOverdue ? 'var(--danger)' : undefined }}>
                            {formatDateLabel(task.dueDate)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: prio.color }}>
                            {t.tasks.priorityLabel(prio.label)}
                          </span>

                          {linkedNote && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => onOpenNote(linkedNote.id)}
                                className="inline-flex items-center gap-1 underline underline-offset-[3px] hover:opacity-80 cursor-pointer"
                                style={{ color: 'var(--accent)' }}
                              >
                                <FileText className="h-3 w-3" />
                                {linkedNote.title}
                              </button>
                            </>
                          )}

                          {linkedCard && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={onOpenBoard}
                                className="inline-flex items-center gap-1 underline underline-offset-[3px] hover:opacity-80 cursor-pointer"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <LayoutGrid className="h-3 w-3" />
                                {linkedCard.title}
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="date"
                          value={task.dueDate}
                          onChange={(e) =>
                            onUpdateTask(task.id, { dueDate: e.target.value })
                          }
                          className="hidden sm:block rounded bg-transparent px-1.5 py-0.5 text-[11.5px] tabular-nums outline-none opacity-65 hover:opacity-100"
                          style={{ color: 'var(--text-secondary)' }}
                          aria-label={t.tasks.editDueDate}
                        />
                        <select
                          value={task.priority}
                          onChange={(e) =>
                            onUpdateTask(task.id, {
                              priority: e.target.value as TaskPriority,
                            })
                          }
                          className="rounded bg-transparent px-1 py-0.5 text-[11.5px] outline-none opacity-70 hover:opacity-100 cursor-pointer"
                          style={{ color: prio.color }}
                          aria-label={t.tasks.editPriority}
                        >
                          <option value="high">{t.tasks.priorityHighShort}</option>
                          <option value="medium">{t.tasks.priorityMediumShort}</option>
                          <option value="low">{t.tasks.priorityLowShort}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="flex h-7 w-7 items-center justify-center rounded opacity-45 hover:opacity-100 transition-opacity cursor-pointer"
                          style={{ color: 'var(--danger)' }}
                          title={t.tasks.deleteTask}
                          aria-label={t.tasks.deleteTask}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
    </div>
  );
};
