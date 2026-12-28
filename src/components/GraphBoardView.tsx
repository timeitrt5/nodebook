import React from 'react';
import { LayoutGrid, Network } from 'lucide-react';
import {
  BoardBackground,
  BoardCard,
  BoardState,
  GraphBoardMode,
  GraphSettings,
  Note,
  TagColorGroup,
  Task,
} from '../types/workspace';
import { useTranslation } from '../lib/i18n';
import { InfiniteBoard } from './InfiniteBoard';
import { NetworkGraph } from './NetworkGraph';

interface GraphBoardViewProps {
  mode: GraphBoardMode;
  onChangeMode: (mode: GraphBoardMode) => void;
  notes: Note[];
  tasks: Task[];
  board: BoardState;
  graphSettings: GraphSettings;
  tagColorGroups: TagColorGroup[];
  boardBackground: BoardBackground;
  focusNodeId?: string | null;
  onClearFocusNode?: () => void;
  onUpdateGraphSettings: (patch: Partial<GraphSettings>) => void;
  onChangeBoard: (updater: (prev: BoardState) => BoardState) => void;
  onUpdateNote: (noteId: string, patch: Partial<Note>) => void;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onToggleTask: (taskId: string) => void;
  onOpenNoteInEditor: (noteId: string) => void;
  onOpenOrCreateNoteFromCard: (card: BoardCard) => void;
  onCreateFirstNote?: () => void;
  onNotify: (message: string) => void;
}

export const GraphBoardView: React.FC<GraphBoardViewProps> = ({
  mode,
  onChangeMode,
  notes,
  tasks,
  board,
  graphSettings,
  tagColorGroups,
  boardBackground,
  focusNodeId,
  onClearFocusNode,
  onUpdateGraphSettings,
  onChangeBoard,
  onUpdateNote,
  onUpdateTask,
  onToggleTask,
  onOpenNoteInEditor,
  onOpenOrCreateNoteFromCard,
  onCreateFirstNote,
  onNotify,
}) => {
  const { t } = useTranslation();

  return (
    <div
      className="flex h-full w-full min-w-0 flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Clean single-row mode switch toolbar */}
      <header
        className="flex h-[52px] shrink-0 items-center justify-between gap-4 px-5"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <h1
            className="text-[15px] font-semibold whitespace-nowrap shrink-0"
            style={{ color: 'var(--text-primary)' }}
          >
            {mode === 'graph' ? t.graphBoard.networkGraph : t.graphBoard.infiniteBoard}
          </h1>
          <span
            className="hidden sm:inline text-[12px] tabular-nums whitespace-nowrap"
            style={{ color: 'var(--text-muted)' }}
          >
            {mode === 'graph'
              ? t.graphBoard.graphStats(notes.length, tasks.length)
              : t.graphBoard.boardStats(board.cards.length, board.edges.length)}
          </span>
        </div>

        <div
          className="flex items-center rounded-md p-0.5 shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeMode('graph')}
            className="flex items-center gap-1.5 rounded px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: mode === 'graph' ? 'var(--bg-active)' : 'transparent',
              color: mode === 'graph' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Network className="h-3.5 w-3.5" />
            {t.graphBoard.tabGraph}
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('board')}
            className="flex items-center gap-1.5 rounded px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: mode === 'board' ? 'var(--bg-active)' : 'transparent',
              color: mode === 'board' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {t.graphBoard.tabBoard}
          </button>
        </div>
      </header>

      {/* Active Canvas Viewport */}
      <div className="min-h-0 flex-1">
        {mode === 'graph' ? (
          <NetworkGraph
            notes={notes}
            tasks={tasks}
            graphSettings={graphSettings}
            tagColorGroups={tagColorGroups}
            onUpdateGraphSettings={onUpdateGraphSettings}
            focusNodeId={focusNodeId}
            onClearFocusNode={onClearFocusNode}
            onUpdateNote={onUpdateNote}
            onUpdateTask={onUpdateTask}
            onToggleTask={onToggleTask}
            onOpenNoteInEditor={onOpenNoteInEditor}
            onCreateFirstNote={onCreateFirstNote}
          />
        ) : (
          <InfiniteBoard
            board={board}
            notes={notes}
            boardBackground={boardBackground}
            onChangeBoard={onChangeBoard}
            onOpenNoteInEditor={onOpenNoteInEditor}
            onOpenOrCreateNoteFromCard={onOpenOrCreateNoteFromCard}
            onNotify={onNotify}
          />
        )}
      </div>
    </div>
  );
};
