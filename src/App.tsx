import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Columns2, FileText, Plus, X } from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { GraphBoardView } from './components/GraphBoardView';
import { NotesView } from './components/NotesView';
import { PomodoroPill } from './components/PomodoroPill';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { SecondaryPane } from './components/SecondaryPane';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TaskPlannerView } from './components/TaskPlannerView';
import { TrashView } from './components/TrashView';
import { createEmptyWorkspace, getOffsetDate } from './data/seed';
import { applyThemeToDocument, THEME_PRESETS } from './data/themes';
import { DEFAULT_LOCALE, DICTIONARY, I18nProvider } from './lib/i18n';
import {
  deleteNoteFromStorage,
  loadWorkspace,
  maybeAutoBackup,
  saveWorkspace,
} from './lib/storage';
import {
  AppearanceSettings,
  AppSection,
  BoardCard,
  BoardState,
  GraphBoardMode,
  GraphSettings,
  Locale,
  Note,
  SplitPaneKind,
  TagColorGroup,
  Task,
  ThemePresetId,
  TrashItem,
  WorkspaceData,
} from './types/workspace';
import { useHorizontalWheelScroll } from './utils/horizontalWheel';
import { buildTagTree } from './utils/markdown';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [activeSection, setActiveSection] = useState<AppSection>('notes');
  const [graphMode, setGraphMode] = useState<GraphBoardMode>('graph');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [openNoteIds, setOpenNoteIds] = useState<string[]>([]);
  const [splitViewOpen, setSplitViewOpen] = useState(false);
  const [splitPaneKind, setSplitPaneKind] = useState<SplitPaneKind>('graph');
  const [splitNoteId, setSplitNoteId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [focusGraphNodeId, setFocusGraphNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const tabsScrollRef = useHorizontalWheelScroll<HTMLDivElement>();

  const locale: Locale = workspace?.appearance.language === 'en' ? 'en' : DEFAULT_LOCALE;
  const t = DICTIONARY[locale];

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Load workspace from IndexedDB / localStorage / Tauri FS on mount
  useEffect(() => {
    let active = true;
    loadWorkspace().then((data) => {
      if (!active) return;
      const normalized: WorkspaceData = {
        ...data,
        trash: Array.isArray(data.trash) ? data.trash : [],
        appearance: {
          ...data.appearance,
          language: data.appearance.language || DEFAULT_LOCALE,
        },
        tagColorGroups: Array.isArray(data.tagColorGroups) ? data.tagColorGroups : [],
      };
      setWorkspace(normalized);
      const firstId = normalized.notes[0]?.id || null;
      setSelectedNoteId(firstId);
      setOpenNoteIds(firstId ? [firstId] : []);
      setSplitNoteId(normalized.notes[1]?.id || firstId);
      applyThemeToDocument(normalized.appearance);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync theme variables and HTML lang/title whenever appearance changes
  useEffect(() => {
    if (!workspace) return;
    applyThemeToDocument(workspace.appearance);
    const activeLocale: Locale = workspace.appearance.language === 'en' ? 'en' : 'ru';
    document.documentElement.lang = activeLocale;
    document.title =
      activeLocale === 'ru'
        ? 'Nodebook — Заметки, граф и доска'
        : 'Nodebook — Local-First Notes, Graph & Board';
  }, [workspace?.appearance]);

  // Debounced auto-save + silent 5-snapshot auto-backup
  useEffect(() => {
    if (!workspace) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void saveWorkspace(workspace).then(() => maybeAutoBackup(workspace));
    }, 260);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [workspace]);

  // Global desktop keyboard shortcuts (Ctrl+K, Ctrl+Shift+F, Ctrl+Shift+Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setActiveSection('notes');
        setFocusMode((prev) => !prev);
      } else if (mod && e.shiftKey && e.code === 'Space') {
        e.preventDefault();
        setQuickCaptureOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const tagTree = useMemo(
    () => (workspace ? buildTagTree(workspace.notes) : []),
    [workspace?.notes]
  );

  const selectNote = useCallback((noteId: string) => {
    setSelectedNoteId(noteId);
    setOpenNoteIds((prev) => (prev.includes(noteId) ? prev : [...prev, noteId]));
  }, []);

  const closeTab = useCallback((noteId: string) => {
    setOpenNoteIds((prev) => {
      const idx = prev.indexOf(noteId);
      const next = prev.filter((id) => id !== noteId);
      setSelectedNoteId((cur) => {
        if (cur !== noteId) return cur;
        return next[Math.max(0, idx - 1)] || null;
      });
      return next;
    });
  }, []);

  const createNote = useCallback(
    (title?: string, initialContent?: string): Note => {
      const now = new Date().toISOString();
      const noteTitle = title?.trim() || t.common.untitledNote;
      const note: Note = {
        id: `note-${Date.now()}`,
        title: noteTitle,
        content: initialContent ?? '',
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      setWorkspace((prev) =>
        prev ? { ...prev, notes: [note, ...prev.notes] } : prev
      );
      setSelectedNoteId(note.id);
      setOpenNoteIds((prev) => (prev.includes(note.id) ? prev : [...prev, note.id]));
      setActiveSection('notes');
      setSelectedTag(null);
      setShowPinnedOnly(false);
      return note;
    },
    [t.common.untitledNote]
  );

  const openOrCreateDailyNote = useCallback(
    (dateStr?: string) => {
      const targetDate = dateStr || getOffsetDate(0);
      const existing = workspace?.notes.find((n) => n.title.trim() === targetDate);
      if (existing) {
        selectNote(existing.id);
        setActiveSection('notes');
        setSelectedTag(null);
        setShowPinnedOnly(false);
        return;
      }
      const created = createNote(targetDate, t.daily.template(targetDate));
      selectNote(created.id);
    },
    [workspace?.notes, createNote, selectNote, t.daily]
  );

  const updateNote = useCallback((noteId: string, patch: Partial<Note>) => {
    setWorkspace((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? { ...n, ...patch, updatedAt: new Date().toISOString() }
            : n
        ),
      };
    });
  }, []);

  const deleteNote = useCallback(
    (noteId: string) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const target = prev.notes.find((n) => n.id === noteId);
        if (!target) return prev;
        const remaining = prev.notes.filter((n) => n.id !== noteId);
        const trashItem: TrashItem = {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'note',
          deletedAt: new Date().toISOString(),
          note: target,
        };
        setSelectedNoteId((cur) => (cur === noteId ? remaining[0]?.id || null : cur));
        setOpenNoteIds((cur) => cur.filter((id) => id !== noteId));
        return {
          ...prev,
          notes: remaining,
          trash: [trashItem, ...(prev.trash || [])],
          tasks: prev.tasks.map((tk) =>
            tk.linkedNoteId === noteId ? { ...tk, linkedNoteId: undefined } : tk
          ),
        };
      });
      showToast(t.trash.movedToTrashToast);
    },
    [showToast, t.trash.movedToTrashToast]
  );

  const addTask = useCallback(
    (taskInput: Omit<Task, 'id' | 'createdAt'>) => {
      const task: Task = {
        ...taskInput,
        id: `task-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setWorkspace((prev) =>
        prev ? { ...prev, tasks: [task, ...prev.tasks] } : prev
      );
      showToast(t.tasks.taskAddedToast);
    },
    [showToast, t.tasks.taskAddedToast]
  );

  const updateTask = useCallback((taskId: string, patch: Partial<Task>) => {
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((tk) =>
              tk.id === taskId ? { ...tk, ...patch } : tk
            ),
          }
        : prev
    );
  }, []);

  const toggleTask = useCallback((taskId: string) => {
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((tk) =>
              tk.id === taskId ? { ...tk, completed: !tk.completed } : tk
            ),
          }
        : prev
    );
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const target = prev.tasks.find((tk) => tk.id === taskId);
        if (!target) return prev;
        const trashItem: TrashItem = {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'task',
          deletedAt: new Date().toISOString(),
          task: target,
        };
        return {
          ...prev,
          tasks: prev.tasks.filter((tk) => tk.id !== taskId),
          trash: [trashItem, ...(prev.trash || [])],
        };
      });
      showToast(t.trash.movedToTrashToast);
    },
    [showToast, t.trash.movedToTrashToast]
  );

  const restoreTrashItem = useCallback(
    (trashId: string) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const item = (prev.trash || []).find((x) => x.id === trashId);
        if (!item) return prev;
        const nextTrash = (prev.trash || []).filter((x) => x.id !== trashId);
        if (item.kind === 'note' && item.note) {
          return {
            ...prev,
            notes: [item.note, ...prev.notes],
            trash: nextTrash,
          };
        }
        if (item.kind === 'task' && item.task) {
          return {
            ...prev,
            tasks: [item.task, ...prev.tasks],
            trash: nextTrash,
          };
        }
        return { ...prev, trash: nextTrash };
      });
      showToast(t.trash.restoredToast);
    },
    [showToast, t.trash.restoredToast]
  );

  const deleteTrashItemForever = useCallback(
    (trashId: string) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const item = (prev.trash || []).find((x) => x.id === trashId);
        if (item?.kind === 'note' && item.note) {
          void deleteNoteFromStorage(item.note.id);
        }
        return {
          ...prev,
          trash: (prev.trash || []).filter((x) => x.id !== trashId),
        };
      });
      showToast(t.trash.deletedForeverToast);
    },
    [showToast, t.trash.deletedForeverToast]
  );

  const emptyTrash = useCallback(() => {
    setWorkspace((prev) => {
      if (!prev) return prev;
      for (const item of prev.trash || []) {
        if (item.kind === 'note' && item.note) {
          void deleteNoteFromStorage(item.note.id);
        }
      }
      return { ...prev, trash: [] };
    });
    showToast(t.trash.emptiedToast);
  }, [showToast, t.trash.emptiedToast]);

  const changeBoard = useCallback((updater: (prev: BoardState) => BoardState) => {
    setWorkspace((prev) =>
      prev ? { ...prev, board: updater(prev.board) } : prev
    );
  }, []);

  const openOrCreateNoteFromBoardCard = useCallback(
    (card: BoardCard) => {
      const existing = card.linkedNoteId
        ? workspace?.notes.find((n) => n.id === card.linkedNoteId)
        : undefined;
      if (existing) {
        selectNote(existing.id);
        setActiveSection('notes');
        showToast(t.board.openedNoteToast(existing.title || t.common.untitledNote));
        return;
      }

      const title = card.title.trim() || t.common.untitledNote;
      let body = '';
      if (card.kind === 'checklist') {
        body = (card.checklist || [])
          .map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`)
          .join('\n');
      } else if (card.kind === 'image' && card.imageSrc) {
        body = `![${title}](${card.imageSrc})`;
      } else {
        body = card.body;
      }

      const content = `# ${title}\n\n${body}\n`;
      const created = createNote(title, content);
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              board: {
                ...prev.board,
                cards: prev.board.cards.map((c) =>
                  c.id === card.id ? { ...c, linkedNoteId: created.id } : c
                ),
              },
            }
          : prev
      );
      showToast(t.board.createdNoteFromCardToast(title));
    },
    [
      createNote,
      selectNote,
      showToast,
      t.board.createdNoteFromCardToast,
      t.board.openedNoteToast,
      t.common.untitledNote,
      workspace?.notes,
    ]
  );

  const updateGraphSettings = useCallback((patch: Partial<GraphSettings>) => {
    setWorkspace((prev) =>
      prev
        ? { ...prev, graphSettings: { ...prev.graphSettings, ...patch } }
        : prev
    );
  }, []);

  const updateTagColorGroups = useCallback((groups: TagColorGroup[]) => {
    setWorkspace((prev) => (prev ? { ...prev, tagColorGroups: groups } : prev));
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setWorkspace((prev) =>
      prev ? { ...prev, appearance: { ...prev.appearance, ...patch } } : prev
    );
  }, []);

  const handleChangeLanguage = useCallback(
    (nextLocale: Locale) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        const next: WorkspaceData = {
          ...prev,
          appearance: { ...prev.appearance, language: nextLocale },
        };
        void saveWorkspace(next);
        return next;
      });
      showToast(DICTIONARY[nextLocale].settings.languageChangedToast);
    },
    [showToast]
  );

  const applyThemePreset = useCallback(
    (presetId: ThemePresetId) => {
      const preset = THEME_PRESETS[presetId];
      if (!preset) return;
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              appearance: {
                ...prev.appearance,
                themePreset: presetId,
                accentColor: preset.defaultAccent,
              },
            }
          : prev
      );
      showToast(t.settings.themeChangedToast(t.themes[presetId].name));
    },
    [showToast, t]
  );

  if (!workspace) {
    return (
      <div
        className="flex h-full w-full items-center justify-center text-[13.5px]"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-muted)' }}
      >
        {DICTIONARY[DEFAULT_LOCALE].common.loading}
      </div>
    );
  }

  const openTaskCount = workspace.tasks.filter((tk) => !tk.completed).length;
  const pinnedCount = workspace.notes.filter((n) => n.pinned).length;
  const trashCount = (workspace.trash || []).length;
  const openTabs = openNoteIds
    .map((id) => workspace.notes.find((n) => n.id === id))
    .filter((n): n is Note => Boolean(n));

  return (
    <I18nProvider locale={locale}>
      <div
        className="flex h-screen w-screen overflow-hidden"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        {/* Left Sidebar (hidden during Editor Focus Mode) */}
        {!(focusMode && activeSection === 'notes') && (
          <Sidebar
            activeSection={activeSection}
            onSelectSection={(sec) => {
              setActiveSection(sec);
              if (sec !== 'notes') setFocusMode(false);
            }}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            tagTree={tagTree}
            selectedTag={selectedTag}
            onSelectTag={(tag) => setSelectedTag(tag)}
            showPinnedOnly={showPinnedOnly}
            onTogglePinnedOnly={() => setShowPinnedOnly((p) => !p)}
            noteCount={workspace.notes.length}
            pinnedCount={pinnedCount}
            openTaskCount={openTaskCount}
            trashCount={trashCount}
            density={workspace.appearance.density}
            onOpenCommandPalette={() => setPaletteOpen(true)}
            onCreateNote={() => createNote()}
            notes={workspace.notes}
            tasks={workspace.tasks}
            onOpenDailyNote={openOrCreateDailyNote}
          />
        )}

        {/* Active Workspace Column */}
        <div className="min-w-0 flex-1 h-full flex flex-col overflow-hidden">
          {!(focusMode && activeSection === 'notes') && (
            <div
              className="flex h-[38px] min-w-0 shrink-0 items-center justify-between gap-2 overflow-hidden px-2.5"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              {/* Multi-note Tabs Strip */}
              <div
                ref={tabsScrollRef}
                className="flex min-w-0 flex-1 items-center gap-1 scroll-x-thin"
              >
                {openTabs.map((tabNote) => {
                  const isActive =
                    activeSection === 'notes' && selectedNoteId === tabNote.id;
                  return (
                    <div
                      key={tabNote.id}
                      onClick={() => {
                        selectNote(tabNote.id);
                        setActiveSection('notes');
                      }}
                      className="group flex h-[26px] max-w-[clamp(108px,14vw,175px)] shrink-0 items-center gap-1.5 rounded-md px-2 text-[11.5px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                        border: isActive
                          ? '1px solid var(--border-strong)'
                          : '1px solid transparent',
                        color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      <FileText
                        className="h-3 w-3 shrink-0"
                        style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}
                      />
                      <span className="truncate">{tabNote.title || t.common.untitledNote}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(tabNote.id);
                        }}
                        className="ml-0.5 flex h-3.5 w-3.5 items-center justify-center rounded opacity-55 hover:opacity-100 cursor-pointer"
                        title={t.tabs.closeTab}
                        aria-label={t.tabs.closeTab}
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => createNote()}
                  className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                  title={t.tabs.newTab}
                  aria-label={t.tabs.newTab}
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              {/* Right utility controls: Split View, Pomodoro, Quick Capture */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSplitViewOpen((prev) => {
                      const next = !prev;
                      if (next && !splitNoteId) {
                        const alt = workspace.notes.find((n) => n.id !== selectedNoteId);
                        setSplitNoteId(alt?.id || workspace.notes[0]?.id || null);
                      }
                      return next;
                    });
                  }}
                  className="flex h-[26px] w-[26px] items-center justify-center rounded-md transition-colors cursor-pointer"
                  style={{
                    backgroundColor: splitViewOpen ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border: splitViewOpen
                      ? '1px solid var(--accent)'
                      : '1px solid var(--border-subtle)',
                    color: splitViewOpen ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                  title={
                    splitViewOpen ? t.splitView.toggleClose : t.splitView.toggleOpen
                  }
                  aria-label={
                    splitViewOpen ? t.splitView.toggleClose : t.splitView.toggleOpen
                  }
                >
                  <Columns2 className="h-3.5 w-3.5" />
                </button>

                <PomodoroPill tasks={workspace.tasks} onNotify={showToast} />

                <button
                  type="button"
                  onClick={() => setQuickCaptureOpen(true)}
                  className="flex h-[26px] w-[26px] items-center justify-center rounded-md transition-colors hover:opacity-100 opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  title={t.quickCapture.buttonTitle}
                  aria-label={t.quickCapture.buttonTitle}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Dual-pane container */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
          {activeSection === 'notes' && (
            <NotesView
              notes={workspace.notes}
              tasks={workspace.tasks}
              selectedNoteId={selectedNoteId}
              onSelectNote={selectNote}
              onCreateNote={createNote}
              onUpdateNote={updateNote}
              onDeleteNote={deleteNote}
              onToggleTask={toggleTask}
              selectedTag={selectedTag}
              onSelectTag={setSelectedTag}
              showPinnedOnly={showPinnedOnly}
              focusMode={focusMode}
              onToggleFocusMode={() => setFocusMode((f) => !f)}
              splitViewOpen={splitViewOpen}
              density={workspace.appearance.density}
              tagColorGroups={workspace.tagColorGroups || []}
              onJumpToGraph={(noteId) => {
                setFocusGraphNodeId(noteId);
                setGraphMode('graph');
                setFocusMode(false);
                setActiveSection('graph-board');
              }}
              onNotify={showToast}
            />
          )}

          {activeSection === 'graph-board' && (
            <GraphBoardView
              mode={graphMode}
              onChangeMode={setGraphMode}
              notes={workspace.notes}
              tasks={workspace.tasks}
              board={workspace.board}
              graphSettings={workspace.graphSettings}
              tagColorGroups={workspace.tagColorGroups || []}
              boardBackground={workspace.appearance.boardBackground}
              focusNodeId={focusGraphNodeId}
              onClearFocusNode={() => setFocusGraphNodeId(null)}
              onUpdateGraphSettings={updateGraphSettings}
              onChangeBoard={changeBoard}
              onUpdateNote={updateNote}
              onUpdateTask={updateTask}
              onToggleTask={toggleTask}
              onOpenNoteInEditor={(noteId) => {
                selectNote(noteId);
                setActiveSection('notes');
              }}
              onOpenOrCreateNoteFromCard={openOrCreateNoteFromBoardCard}
              onCreateFirstNote={() => createNote()}
              onNotify={showToast}
            />
          )}

          {activeSection === 'tasks' && (
            <TaskPlannerView
              tasks={workspace.tasks}
              notes={workspace.notes}
              boardCards={workspace.board.cards}
              density={workspace.appearance.density}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onToggleTask={toggleTask}
              onDeleteTask={deleteTask}
              onOpenNote={(noteId) => {
                selectNote(noteId);
                setActiveSection('notes');
              }}
              onOpenBoard={() => {
                setGraphMode('board');
                setActiveSection('graph-board');
              }}
            />
          )}

          {activeSection === 'trash' && (
            <TrashView
              items={workspace.trash || []}
              onRestoreItem={restoreTrashItem}
              onDeleteForever={deleteTrashItemForever}
              onEmptyTrash={emptyTrash}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              workspace={workspace}
              onUpdateAppearance={updateAppearance}
              onChangeLanguage={handleChangeLanguage}
              onApplyThemePreset={applyThemePreset}
              onUpdateGraphSettings={updateGraphSettings}
              onUpdateTagColorGroups={updateTagColorGroups}
              onOpenTrash={() => setActiveSection('trash')}
              onImportWorkspace={(data) => {
                const normalized: WorkspaceData = {
                  ...data,
                  trash: Array.isArray(data.trash) ? data.trash : [],
                  appearance: {
                    ...data.appearance,
                    language: data.appearance.language || DEFAULT_LOCALE,
                  },
                  tagColorGroups: Array.isArray(data.tagColorGroups)
                    ? data.tagColorGroups
                    : [],
                };
                setWorkspace(normalized);
                const firstId = normalized.notes[0]?.id || null;
                setSelectedNoteId(firstId);
                setOpenNoteIds(firstId ? [firstId] : []);
                void saveWorkspace(normalized);
              }}
              onResetWorkspace={() => {
                const empty = createEmptyWorkspace(locale);
                setWorkspace(empty);
                setSelectedNoteId(null);
                setOpenNoteIds([]);
                setSplitNoteId(null);
                setSelectedTag(null);
                void saveWorkspace(empty);
                showToast(t.settings.resetDoneToast);
              }}
              onNotify={showToast}
            />
          )}
          </div>

          {splitViewOpen && !(focusMode && activeSection === 'notes') && (
            <SecondaryPane
              kind={splitPaneKind}
              onChangeKind={setSplitPaneKind}
              noteId={splitNoteId}
              onSelectNoteId={setSplitNoteId}
              notes={workspace.notes}
              tasks={workspace.tasks}
              boardCards={workspace.board.cards}
              graphSettings={workspace.graphSettings}
              tagColorGroups={workspace.tagColorGroups || []}
              density={workspace.appearance.density}
              onUpdateGraphSettings={updateGraphSettings}
              onUpdateNote={updateNote}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onToggleTask={toggleTask}
              onDeleteTask={deleteTask}
              onOpenNotePrimary={(noteId) => {
                selectNote(noteId);
                setActiveSection('notes');
              }}
              onOpenBoard={() => {
                setGraphMode('board');
                setActiveSection('graph-board');
              }}
              onNotify={showToast}
              onClose={() => setSplitViewOpen(false)}
            />
          )}
          </div>
        </div>

        {/* Global Ctrl+Shift+Space Quick Capture Modal */}
        <QuickCaptureModal
          open={quickCaptureOpen}
          onClose={() => setQuickCaptureOpen(false)}
          onCaptureTask={(title) => {
            addTask({
              title,
              completed: false,
              dueDate: getOffsetDate(0),
              priority: 'medium',
            });
            showToast(t.quickCapture.capturedTaskToast);
          }}
          onCaptureNote={(title) => {
            createNote(title, `# ${title}\n\n`);
            showToast(t.quickCapture.capturedNoteToast);
          }}
        />

        {/* Global Ctrl+K Command Palette */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          notes={workspace.notes}
          tasks={workspace.tasks}
          boardCards={workspace.board.cards}
          onSelectNote={(noteId) => {
            selectNote(noteId);
            setActiveSection('notes');
          }}
          onCreateNote={(title) => createNote(title)}
          onNavigate={(section, mode) => {
            setActiveSection(section);
            if (mode) setGraphMode(mode);
            if (section !== 'notes') setFocusMode(false);
          }}
          onToggleTask={toggleTask}
          onToggleFocusMode={() => {
            setActiveSection('notes');
            setFocusMode((f) => !f);
          }}
          onApplyThemePreset={applyThemePreset}
        />

        {/* Quiet bottom-right transient toast */}
        {toast && (
          <div
            className="fixed bottom-4 right-4 z-50 rounded-md px-3.5 py-2 text-[12.5px] font-medium shadow-xl animate-toast-in"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {toast}
          </div>
        )}
      </div>
    </I18nProvider>
  );
}
