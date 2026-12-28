import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Link2,
  Maximize2,
  Minimize2,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { exportNoteAsMarkdown, saveImageAsset } from '../lib/storage';
import { EditorMode, Note, TagColorGroup, Task, UIDensity } from '../types/workspace';
import {
  countChecklistStats,
  deriveAutoTitle,
  extractTags,
  extractWikiLinks,
  formatRelativeDate,
  getBacklinks,
  getNoteExcerpt,
  getWordCount,
  isDefaultNoteTitle,
  noteMatchesTag,
  toggleCheckboxAtLine,
} from '../utils/markdown';
import { useHorizontalWheelScroll } from '../utils/horizontalWheel';
import { LocalGraphPanel } from './LocalGraphPanel';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MarkdownToolbar } from './MarkdownToolbar';

interface NotesViewProps {
  notes: Note[];
  tasks: Task[];
  selectedNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  onCreateNote: (title?: string, initialContent?: string) => Note;
  onUpdateNote: (noteId: string, patch: Partial<Note>) => void;
  onDeleteNote: (noteId: string) => void;
  onToggleTask: (taskId: string) => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  showPinnedOnly: boolean;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  splitViewOpen?: boolean;
  density: UIDensity;
  tagColorGroups: TagColorGroup[];
  onJumpToGraph: (noteId: string) => void;
  onNotify: (message: string) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  tasks,
  selectedNoteId,
  onSelectNote,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onToggleTask,
  selectedTag,
  onSelectTag,
  showPinnedOnly,
  focusMode,
  onToggleFocusMode,
  splitViewOpen = false,
  density,
  tagColorGroups,
  onJumpToGraph,
  onNotify,
}) => {
  const { t, locale } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [editorMode, setEditorMode] = useState<EditorMode>('split');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [wikiQuery, setWikiQuery] = useState<{ start: number; query: string } | null>(null);
  const [showLocalGraph, setShowLocalGraph] = useState(false);
  const [listCollapsed, setListCollapsed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoTitleMapRef = useRef<Map<string, string>>(new Map());
  const prevSplitRef = useRef(splitViewOpen);
  const editorHeaderScrollRef = useHorizontalWheelScroll<HTMLElement>();

  // Auto-collapse the Notes list column when global Split View opens so both panes stay roomy
  useEffect(() => {
    if (splitViewOpen && !prevSplitRef.current) {
      setListCollapsed(true);
    }
    prevSplitRef.current = splitViewOpen;
  }, [splitViewOpen]);

  const relLabels = t.common;
  const showNotesList = !focusMode && !listCollapsed;

  const existingNoteTitles = useMemo(
    () => new Set(notes.map((n) => n.title.trim().toLowerCase())),
    [notes]
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((note) => {
        if (showPinnedOnly && !note.pinned) return false;
        if (selectedTag && !noteMatchesTag(note, selectedTag)) return false;
        if (!q) return true;
        return (
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [notes, searchQuery, selectedTag, showPinnedOnly]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || null,
    [notes, selectedNoteId, filteredNotes]
  );

  const backlinks = useMemo(
    () => (activeNote ? getBacklinks(notes, activeNote) : []),
    [notes, activeNote]
  );

  const linkedTasks = useMemo(
    () => (activeNote ? tasks.filter((tk) => tk.linkedNoteId === activeNote.id) : []),
    [tasks, activeNote]
  );

  const wikiSuggestions = useMemo(() => {
    if (!wikiQuery || !activeNote) return [];
    const q = wikiQuery.query.toLowerCase();
    return notes
      .filter((n) => n.id !== activeNote.id && n.title.toLowerCase().includes(q))
      .slice(0, 6);
  }, [wikiQuery, notes, activeNote]);

  const handleOpenWikiLink = (title: string) => {
    const existing = notes.find(
      (n) => n.title.trim().toLowerCase() === title.trim().toLowerCase()
    );
    if (existing) {
      onSelectNote(existing.id);
    } else {
      const origin = activeNote?.title || t.common.untitledNote;
      const stub =
        locale === 'ru'
          ? `# ${title.trim()}\n\nСвязано с [[${origin}]].\n\n#идеи`
          : `# ${title.trim()}\n\nConnected from [[${origin}]].\n\n#ideas`;
      const created = onCreateNote(title.trim(), stub);
      onSelectNote(created.id);
      onNotify(t.notes.noteCreatedToast(created.title));
    }
  };

  const handleContentChange = (value: string, cursorPos: number) => {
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

    const beforeCursor = value.slice(0, cursorPos);
    const match = /\[\[([^\[\]\n]*)$/.exec(beforeCursor);
    if (match) {
      setWikiQuery({ start: match.index, query: match[1] });
    } else {
      setWikiQuery(null);
    }
  };

  const insertWikiSuggestion = (title: string) => {
    if (!activeNote || !wikiQuery || !textareaRef.current) return;
    const el = textareaRef.current;
    const cursor = el.selectionStart;
    const before = activeNote.content.slice(0, wikiQuery.start);
    const after = activeNote.content.slice(cursor);
    const insertion = `[[${title}]]`;
    const next = before + insertion + after;
    onUpdateNote(activeNote.id, { content: next });
    setWikiQuery(null);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + insertion.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleEditorPaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!activeNote) return;
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (!imageItem) return;

    const file = imageItem.getAsFile();
    if (!file) return;

    e.preventDefault();
    const targetEl = e.currentTarget;
    const start = targetEl.selectionStart ?? activeNote.content.length;
    const end = targetEl.selectionEnd ?? start;
    const noteId = activeNote.id;
    const baseContent = activeNote.content;

    try {
      const src = await saveImageAsset(file);
      const snippet = `\n![](${src})\n`;
      const next = baseContent.slice(0, start) + snippet + baseContent.slice(end);
      onUpdateNote(noteId, { content: next });
      onNotify(t.images.pastedNoteToast);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          const pos = start + snippet.length;
          textareaRef.current.setSelectionRange(pos, pos);
        }
      });
    } catch {
      onNotify(t.images.pasteErrorToast);
    }
  };

  const handleDuplicateNote = (note: Note) => {
    const baseTitle = note.title.trim() || t.common.untitledNote;
    const copyTitle = `${baseTitle} (${locale === 'ru' ? 'копия' : 'copy'})`;
    onCreateNote(copyTitle, note.content);
    onNotify(t.notes.noteDuplicatedToast);
  };

  const listPad = density === 'compact' ? 'px-3 py-2.5' : 'px-3.5 py-3.5';

  const modeLabels: Record<EditorMode, string> = {
    edit: t.notes.modeEdit,
    split: t.notes.modeSplit,
    preview: t.notes.modeRead,
  };

  return (
    <div className="flex h-full w-full min-w-0">
      {/* Middle Column: Note List */}
      {showNotesList && (
        <section
          className="flex h-full w-[clamp(192px,21vw,268px)] shrink-0 flex-col"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderRight: '1px solid var(--border-subtle)',
          }}
        >
          {/* List Header */}
          <div
            className="flex items-center justify-between px-3.5 pt-3.5 pb-2.5"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <div className="min-w-0">
              <h2
                className="text-[14px] font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {selectedTag
                  ? `#${selectedTag}`
                  : showPinnedOnly
                  ? t.notes.pinnedTitle
                  : t.notes.allNotesTitle}
              </h2>
              <p
                className="text-[11.5px] tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.notes.noteCount(filteredNotes.length)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCreateNote()}
              className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:opacity-100 opacity-80 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              title={t.sidebar.newNote}
              aria-label={t.sidebar.newNote}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search input */}
          <div className="px-3 py-2.5">
            <div
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.notes.filterPlaceholder}
                className="w-full bg-transparent text-[13px] outline-none placeholder:opacity-60"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          {/* Scrollable note list */}
          <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
            {filteredNotes.length === 0 ? (
              <div className="px-3 py-10 text-center">
                <p
                  className={`text-[13px] ${notes.length === 0 ? '' : 'mb-3'}`}
                  style={{ color: 'var(--text-muted)' }}
                >
                  {notes.length === 0 ? t.notes.noNotesYet : t.notes.noNotesMatch}
                </p>
                {notes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      onSelectTag(null);
                    }}
                    className="rounded-md px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t.notes.clearFilter}
                  </button>
                )}
              </div>
            ) : (
              filteredNotes.map((note) => {
                const selected = activeNote?.id === note.id;
                const tags = extractTags(note.content);
                const linksCount = extractWikiLinks(note.content).length;
                const chk = countChecklistStats(note.content);

                return (
                  <div
                    key={note.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onSelectNote(note.id);
                      setConfirmDeleteId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectNote(note.id);
                        setConfirmDeleteId(null);
                      }
                    }}
                    className={`group relative w-full rounded-md text-left transition-colors cursor-pointer ${listPad}`}
                    style={{
                      backgroundColor: selected ? 'var(--bg-surface)' : 'transparent',
                      border: selected
                        ? '1px solid var(--border-strong)'
                        : '1px solid transparent',
                    }}
                  >
                    {/* Hover Quick Actions */}
                    <div
                      className="absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5 rounded-md p-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 shadow-sm"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-strong)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                        className="flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                        style={{
                          color: note.pinned ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                        title={note.pinned ? t.notes.unpinNote : t.notes.pinNote}
                        aria-label={note.pinned ? t.notes.unpinNote : t.notes.pinNote}
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateNote(note)}
                        className="flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        title={t.notes.duplicateNote}
                        aria-label={t.notes.duplicateNote}
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        className="flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                        title={t.notes.moveToTrash}
                        aria-label={t.notes.moveToTrash}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex items-start justify-between gap-2 mb-1 pr-2">
                      <span
                        className="text-[13.5px] font-semibold leading-snug line-clamp-1"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {note.title || t.common.untitledNote}
                      </span>
                      {note.pinned && (
                        <Pin
                          className="h-3 w-3 shrink-0 mt-0.5 transition-opacity group-hover:opacity-0"
                          style={{ color: 'var(--accent)' }}
                        />
                      )}
                    </div>
                    <p
                      className="text-[12.5px] leading-[1.45] line-clamp-2 mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {getNoteExcerpt(note.content) || t.notes.emptyNote}
                    </p>
                    <div
                      className="flex flex-wrap items-center gap-x-1.5 text-[11px] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span>{formatRelativeDate(note.updatedAt, relLabels, locale)}</span>
                      {tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[110px]">#{tags[0]}</span>
                        </>
                      )}
                      {linksCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.notes.linksCount(linksCount)}</span>
                        </>
                      )}
                      {chk.total > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.notes.doneRatio(chk.done, chk.total)}</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Right Column: Bear-style Markdown Editor */}
      <main
        className="flex h-full min-w-0 flex-1 flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        {!activeNote ? (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div
              className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <FileText className="h-5 w-5" />
            </div>
            <h3
              className="text-[16px] font-semibold mb-1.5"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.notes.noNotesYet}
            </h3>
            <p
              className="text-[13.5px] mb-5 max-w-[340px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.notes.emptyStatePrompt}
            </p>
            <button
              type="button"
              onClick={() => onCreateNote()}
              className="rounded-md px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {t.notes.createFirstNote}
            </button>
          </div>
        ) : (
          <>
            {/* Adaptive Editor Header Toolbar (wheel-scrollable, zero clipping on narrow panes) */}
            <header
              ref={editorHeaderScrollRef}
              className="flex min-h-[44px] min-w-0 shrink-0 flex-nowrap items-center justify-between gap-2 px-3 py-1.5 scroll-x-thin"
              style={{
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {!focusMode && (
                  <button
                    type="button"
                    onClick={() => setListCollapsed((c) => !c)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{
                      color: listCollapsed ? 'var(--accent)' : 'var(--text-secondary)',
                      backgroundColor: listCollapsed ? 'var(--accent-soft)' : 'transparent',
                    }}
                    title={listCollapsed ? t.notes.expandList : t.notes.collapseList}
                    aria-label={listCollapsed ? t.notes.expandList : t.notes.collapseList}
                  >
                    {listCollapsed ? (
                      <PanelLeftOpen className="h-3.5 w-3.5" />
                    ) : (
                      <PanelLeftClose className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                <div
                  className="flex items-center rounded-md p-0.5 shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {(['edit', 'split', 'preview'] as EditorMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setEditorMode(mode)}
                      className="rounded px-2 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        backgroundColor:
                          editorMode === mode ? 'var(--bg-active)' : 'transparent',
                        color:
                          editorMode === mode ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      {modeLabels[mode]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-nowrap items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateNote(activeNote.id, { pinned: !activeNote.pinned })}
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{
                    color: activeNote.pinned ? 'var(--accent)' : 'var(--text-secondary)',
                    backgroundColor: activeNote.pinned ? 'var(--accent-soft)' : 'transparent',
                  }}
                  title={activeNote.pinned ? t.notes.unpinNote : t.notes.pinNote}
                  aria-label={activeNote.pinned ? t.notes.unpinNote : t.notes.pinNote}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateNote(activeNote.id, { isHub: !activeNote.isHub })}
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{
                    color: activeNote.isHub ? 'var(--text-primary)' : 'var(--text-muted)',
                    backgroundColor: activeNote.isHub ? 'var(--bg-active)' : 'transparent',
                  }}
                  title={activeNote.isHub ? t.notes.toggleHubOn : t.notes.toggleHubOff}
                  aria-label={activeNote.isHub ? t.notes.toggleHubOn : t.notes.toggleHubOff}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowLocalGraph((prev) => !prev)}
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{
                    color: showLocalGraph ? 'var(--accent)' : 'var(--text-secondary)',
                    backgroundColor: showLocalGraph ? 'var(--accent-soft)' : 'transparent',
                  }}
                  title={t.localGraph.buttonTitle}
                  aria-label={t.localGraph.buttonTitle}
                >
                  <Network className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToGraph(activeNote.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                  title={t.notes.graphButtonTitle}
                  aria-label={t.notes.graphButtonTitle}
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await exportNoteAsMarkdown(activeNote);
                    onNotify(t.notes.noteExportedToast(activeNote.title));
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                  title={t.notes.exportMd}
                  aria-label={t.notes.exportMd}
                >
                  <Download className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onToggleFocusMode}
                  className="flex h-7 items-center gap-1 rounded-md px-2 transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{
                    color: focusMode ? 'var(--accent)' : 'var(--text-secondary)',
                    backgroundColor: focusMode ? 'var(--accent-soft)' : 'transparent',
                  }}
                  title={focusMode ? t.notes.focusExit : t.notes.focusEnter}
                  aria-label={focusMode ? t.notes.focusExit : t.notes.focusEnter}
                >
                  {focusMode ? (
                    <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="hidden 2xl:inline text-[11.5px] font-medium whitespace-nowrap">
                    {t.notes.focusModeShort}
                  </span>
                </button>

                {confirmDeleteId === activeNote.id ? (
                  <div className="flex items-center gap-1 pl-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteNote(activeNote.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded px-2 py-1 text-[11px] font-medium text-white whitespace-nowrap cursor-pointer"
                      style={{ backgroundColor: 'var(--danger)' }}
                    >
                      {t.common.delete}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded px-1.5 py-1 text-[11px] whitespace-nowrap cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeNote.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    title={t.notes.deleteNote}
                    aria-label={t.notes.deleteNote}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </header>

            {/* Title line + meta */}
            <div
              className={`shrink-0 px-6 pt-5 pb-3 ${
                focusMode ? 'mx-auto w-full max-w-[780px]' : ''
              }`}
            >
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => {
                  autoTitleMapRef.current.delete(activeNote.id);
                  onUpdateNote(activeNote.id, { title: e.target.value });
                }}
                placeholder={t.notes.noteTitlePlaceholder}
                className="w-full bg-transparent text-[22px] font-bold tracking-tight outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
              <div
                className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12px] tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>
                  {t.notes.updatedLabel(
                    formatRelativeDate(activeNote.updatedAt, relLabels, locale)
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t.notes.wordsCount(getWordCount(activeNote.content))}</span>
                {activeNote.isHub && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {t.notes.graphHubBadge}
                    </span>
                  </>
                )}
                {extractTags(activeNote.content).length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {extractTags(activeNote.content)
                        .map((tag) => `#${tag}`)
                        .join('  ')}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Dedicated Slim Markdown Formatting Toolbar (Edit / Split mode) */}
            {editorMode !== 'preview' && (
              <div className={focusMode ? 'mx-auto w-full max-w-[780px]' : 'w-full'}>
                <MarkdownToolbar
                  content={activeNote.content}
                  textareaRef={textareaRef}
                  onChangeContent={handleContentChange}
                  onNotify={onNotify}
                />
              </div>
            )}

            {/* Editor / Split / Read Body */}
            <div
              className={`flex min-h-0 flex-1 overflow-hidden ${
                focusMode ? 'mx-auto w-full max-w-[780px]' : ''
              }`}
            >
              {editorMode !== 'preview' && (
                <div
                  className={`relative flex min-h-0 min-w-0 flex-col ${
                    editorMode === 'split' ? 'w-1/2' : 'w-full'
                  }`}
                  style={{
                    borderRight:
                      editorMode === 'split' ? '1px solid var(--border-subtle)' : 'none',
                  }}
                >
                  <textarea
                    ref={textareaRef}
                    value={activeNote.content}
                    onChange={(e) =>
                      handleContentChange(e.target.value, e.target.selectionStart)
                    }
                    onPaste={handleEditorPaste}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && wikiQuery) {
                        setWikiQuery(null);
                      }
                    }}
                    placeholder={t.notes.editorPlaceholder}
                    spellCheck
                    className="h-full w-full resize-none bg-transparent px-6 py-3 font-mono leading-[1.7] outline-none"
                    style={{
                      color: 'var(--text-primary)',
                      fontSize: 'max(13px, calc(var(--editor-font-size) - 1px))',
                    }}
                  />

                  {wikiQuery && wikiSuggestions.length > 0 && (
                    <div
                      className="absolute left-6 bottom-4 z-20 w-[260px] rounded-md py-1 shadow-lg animate-fade-scale"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      <div
                        className="px-3 py-1 text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {t.notes.linkToNote}
                      </div>
                      {wikiSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => insertWikiSuggestion(item.title)}
                          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <Link2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                          <span className="truncate">{item.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {editorMode !== 'edit' && (
                <div
                  className={`h-full min-w-0 overflow-y-auto px-6 py-3 pb-12 ${
                    editorMode === 'split' ? 'w-1/2' : 'w-full'
                  }`}
                >
                  <div className="max-w-[70ch]">
                    <MarkdownRenderer
                      content={activeNote.content}
                      onToggleCheckbox={(lineIdx) => {
                        const updated = toggleCheckboxAtLine(activeNote.content, lineIdx);
                        onUpdateNote(activeNote.id, { content: updated });
                      }}
                      onClickWikiLink={handleOpenWikiLink}
                      onClickTag={(tag) => onSelectTag(tag)}
                      existingNoteTitles={existingNoteTitles}
                      tagColorGroups={tagColorGroups}
                      hideLeadingH1Title={activeNote.title}
                    />

                    {(backlinks.length > 0 || linkedTasks.length > 0) && (
                      <div
                        className="mt-10 pt-5 space-y-5"
                        style={{ borderTop: '1px solid var(--border-subtle)' }}
                      >
                        {linkedTasks.length > 0 && (
                          <div>
                            <h4
                              className="text-[12px] font-medium mb-2.5"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {t.notes.linkedTasks(linkedTasks.length)}
                            </h4>
                            <div className="space-y-1.5">
                              {linkedTasks.map((task) => (
                                <button
                                  key={task.id}
                                  type="button"
                                  onClick={() => onToggleTask(task.id)}
                                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:opacity-90 cursor-pointer"
                                  style={{ backgroundColor: 'var(--bg-surface)' }}
                                >
                                  <span
                                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px]"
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
                                    {task.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                  </span>
                                  <span
                                    className={`truncate ${
                                      task.completed ? 'line-through opacity-55' : ''
                                    }`}
                                    style={{ color: 'var(--text-primary)' }}
                                  >
                                    {task.title}
                                  </span>
                                  <span
                                    className="ml-auto text-[11px] tabular-nums shrink-0"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    {task.dueDate}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {backlinks.length > 0 && (
                          <div>
                            <h4
                              className="text-[12px] font-medium mb-2"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {t.notes.backlinks(backlinks.length)}
                            </h4>
                            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                              {backlinks.map((source) => (
                                <button
                                  key={source.id}
                                  type="button"
                                  onClick={() => onSelectNote(source.id)}
                                  className="flex items-center gap-1.5 text-[13px] font-medium underline underline-offset-[3px] transition-opacity hover:opacity-75 cursor-pointer"
                                  style={{ color: 'var(--accent)' }}
                                >
                                  <Link2 className="h-3 w-3 shrink-0" />
                                  {source.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {showLocalGraph && activeNote && (
                <LocalGraphPanel
                  activeNote={activeNote}
                  notes={notes}
                  tasks={tasks}
                  tagColorGroups={tagColorGroups}
                  onSelectNote={(noteId) => onSelectNote(noteId)}
                  onClose={() => setShowLocalGraph(false)}
                />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
