import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ExternalLink,
  FileText,
  Frame,
  GitBranch,
  Image as ImageIcon,
  ImageOff,
  LayoutGrid,
  Magnet,
  Maximize,
  MousePointer2,
  Plus,
  Redo2,
  StickyNote,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { saveImageAsset } from '../lib/storage';
import {
  BoardBackground,
  BoardCard,
  BoardCardColor,
  BoardCardKind,
  BoardEdge,
  BoardState,
  Note,
} from '../types/workspace';
import { useHorizontalWheelScroll } from '../utils/horizontalWheel';
import { BoardCardContent } from './board/BoardCardContent';
import {
  BoardFloatingToolbar,
  getCardColorStyle,
  resolveCardColor,
} from './board/BoardFloatingToolbar';

interface InfiniteBoardProps {
  board: BoardState;
  notes: Note[];
  boardBackground: BoardBackground;
  onChangeBoard: (updater: (prev: BoardState) => BoardState) => void;
  onOpenNoteInEditor: (noteId: string) => void;
  onOpenOrCreateNoteFromCard: (card: BoardCard) => void;
  onNotify: (message: string) => void;
}

interface BoardSnapshot {
  cards: BoardCard[];
  edges: BoardEdge[];
}

const GRID_STEP = 24;
const MAX_HISTORY = 40;
const FRAME_PADDING = 20;

function snapVal(value: number, enabled: boolean): number {
  return enabled ? Math.round(value / GRID_STEP) * GRID_STEP : Math.round(value);
}

function findTargetFrameId(card: BoardCard, cards: BoardCard[]): string | null {
  if (card.kind === 'frame') return null;
  const cx = card.x + card.width / 2;
  const cy = card.y + card.height / 2;

  let bestFrame: BoardCard | null = null;
  let bestArea = Infinity;

  for (const candidate of cards) {
    if (candidate.kind !== 'frame' || candidate.id === card.id) continue;
    const inside =
      cx >= candidate.x &&
      cx <= candidate.x + candidate.width &&
      cy >= candidate.y &&
      cy <= candidate.y + candidate.height;
    if (!inside) continue;
    const area = candidate.width * candidate.height;
    if (area < bestArea) {
      bestArea = area;
      bestFrame = candidate;
    }
  }

  return bestFrame ? bestFrame.id : null;
}

const BoardImageBody: React.FC<{ src?: string; alt: string; fallbackLabel: string }> = ({
  src,
  alt,
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[11.5px]"
        style={{ color: 'var(--text-muted)' }}
      >
        <ImageOff className="h-5 w-5 opacity-60" />
        <span>{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setFailed(true)}
      className="h-full w-full rounded object-contain select-none pointer-events-none"
    />
  );
};

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const html = el as HTMLElement;
  return (
    html.tagName === 'INPUT' ||
    html.tagName === 'TEXTAREA' ||
    html.tagName === 'SELECT' ||
    html.isContentEditable
  );
}

function getEdgeGeometry(from: BoardCard, to: BoardCard) {
  const x1 = from.x + from.width / 2;
  const y1 = from.y + from.height / 2;
  const x2 = to.x + to.width / 2;
  const y2 = to.y + to.height / 2;

  const fromRight = x2 >= x1;
  const sx = fromRight ? from.x + from.width : from.x;
  const sy = y1;
  const tx = fromRight ? to.x : to.x + to.width;
  const ty = y2;
  const bend = Math.max(48, Math.abs(tx - sx) * 0.45);
  const c1x = sx + (fromRight ? bend : -bend);
  const c1y = sy;
  const c2x = tx + (fromRight ? -bend : bend);
  const c2y = ty;
  const d = `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`;

  // Cubic Bezier midpoint at t = 0.5
  const mx = 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * tx;
  const my = 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ty;

  return { d, mx, my };
}

export const InfiniteBoard: React.FC<InfiniteBoardProps> = ({
  board,
  notes,
  boardBackground,
  onChangeBoard,
  onOpenNoteInEditor,
  onOpenOrCreateNoteFromCard,
  onNotify,
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomToolbarRef = useHorizontalWheelScroll<HTMLDivElement>();
  const [tool, setTool] = useState<'select' | 'connect'>('select');
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  const [edgeLabelDraft, setEdgeLabelDraft] = useState('');
  const [newItemText, setNewItemText] = useState<Record<string, string>>({});
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [isSmoothViewport, setIsSmoothViewport] = useState(false);
  const [hoveredFrameId, setHoveredFrameId] = useState<string | null>(null);

  // Undo / Redo history stacks
  const pastRef = useRef<BoardSnapshot[]>([]);
  const futureRef = useRef<BoardSnapshot[]>([]);
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });

  const boardRef = useRef(board);
  boardRef.current = board;
  const smoothTimerRef = useRef<number | null>(null);

  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: pastRef.current.length > 0,
      canRedo: futureRef.current.length > 0,
    });
  }, []);

  const pushSnapshot = useCallback(
    (snapshot: BoardSnapshot) => {
      pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), snapshot];
      futureRef.current = [];
      syncHistoryMeta();
    },
    [syncHistoryMeta]
  );

  const makeSnapshot = useCallback((b: BoardState): BoardSnapshot => {
    return {
      cards: b.cards.map((c) => ({
        ...c,
        checklist: c.checklist ? c.checklist.map((it) => ({ ...it })) : undefined,
      })),
      edges: b.edges.map((ed) => ({ ...ed })),
    };
  }, []);

  const commitChange = useCallback(
    (updater: (prev: BoardState) => BoardState) => {
      const current = boardRef.current;
      const snap = makeSnapshot(current);
      const next = updater(current);
      if (next !== current) {
        pushSnapshot(snap);
        onChangeBoard(() => next);
      }
    },
    [makeSnapshot, onChangeBoard, pushSnapshot]
  );

  const handleUndo = useCallback(() => {
    if (pastRef.current.length === 0) return;
    const prevSnap = pastRef.current[pastRef.current.length - 1];
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current.slice(-(MAX_HISTORY - 1)), makeSnapshot(boardRef.current)];
    syncHistoryMeta();
    setEditingCardId(null);
    setEditingEdgeId(null);
    onChangeBoard((prev) => ({
      ...prev,
      cards: prevSnap.cards,
      edges: prevSnap.edges,
    }));
  }, [makeSnapshot, onChangeBoard, syncHistoryMeta]);

  const handleRedo = useCallback(() => {
    if (futureRef.current.length === 0) return;
    const nextSnap = futureRef.current[futureRef.current.length - 1];
    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), makeSnapshot(boardRef.current)];
    syncHistoryMeta();
    setEditingCardId(null);
    setEditingEdgeId(null);
    onChangeBoard((prev) => ({
      ...prev,
      cards: nextSnap.cards,
      edges: nextSnap.edges,
    }));
  }, [makeSnapshot, onChangeBoard, syncHistoryMeta]);

  const dragRef = useRef<{
    type: 'pan' | 'card' | 'resize';
    cardId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW?: number;
    origH?: number;
    startSnapshot?: BoardSnapshot;
    moved: boolean;
    groupedChildren?: { id: string; origX: number; origY: number }[];
  } | null>(null);
  const justDraggedRef = useRef(false);

  const cardMap = useMemo(
    () => new Map(board.cards.map((c) => [c.id, c])),
    [board.cards]
  );

  // Render frames behind regular cards so cards inside frames stay clickable and editable
  const orderedCards = useMemo(() => {
    const frames = board.cards.filter((c) => c.kind === 'frame');
    const regular = board.cards.filter((c) => c.kind !== 'frame');
    return [...frames, ...regular];
  }, [board.cards]);

  // Count attached child cards per frame so empty placeholders hide cleanly
  const frameChildCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of board.cards) {
      if (c.kind !== 'frame' && c.groupId) {
        counts.set(c.groupId, (counts.get(c.groupId) || 0) + 1);
      }
    }
    return counts;
  }, [board.cards]);

  const deleteEdge = useCallback(
    (edgeId: string) => {
      commitChange((prev) => ({
        ...prev,
        edges: prev.edges.filter((ed) => ed.id !== edgeId),
      }));
      setSelectedEdgeId((cur) => (cur === edgeId ? null : cur));
      setEditingEdgeId((cur) => (cur === edgeId ? null : cur));
      onNotify(t.board.connectionRemovedToast);
    },
    [commitChange, onNotify, t.board.connectionRemovedToast]
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      // Deleting a frame keeps child cards intact and detaches their groupId
      commitChange((prev) => ({
        ...prev,
        cards: prev.cards
          .filter((c) => c.id !== cardId)
          .map((c) => (c.groupId === cardId ? { ...c, groupId: null } : c)),
        edges: prev.edges.filter(
          (ed) => ed.fromCardId !== cardId && ed.toCardId !== cardId
        ),
      }));
      setSelectedCardId((cur) => (cur === cardId ? null : cur));
      setEditingCardId((cur) => (cur === cardId ? null : cur));
    },
    [commitChange]
  );

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Delete / Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const editingInput = isEditableElement(document.activeElement);
      const mod = e.ctrlKey || e.metaKey;

      if (e.key === 'Escape') {
        if (editingEdgeId) {
          setEditingEdgeId(null);
          return;
        }
        if (editingCardId) {
          setEditingCardId(null);
          return;
        }
        if (connectFromId) {
          setConnectFromId(null);
          return;
        }
        setSelectedEdgeId(null);
        return;
      }

      if (editingInput) return;

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (mod && e.key.toLowerCase() === 'y') ||
        (mod && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedEdgeId) {
          e.preventDefault();
          deleteEdge(selectedEdgeId);
        } else if (selectedCardId && !editingCardId) {
          e.preventDefault();
          deleteCard(selectedCardId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    connectFromId,
    deleteCard,
    deleteEdge,
    editingCardId,
    editingEdgeId,
    handleRedo,
    handleUndo,
    selectedCardId,
    selectedEdgeId,
  ]);

  // Paste clipboard images directly onto the Infinite Board
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      if (isEditableElement(document.activeElement)) return;

      const items = Array.from(e.clipboardData?.items || []);
      const imageItem = items.find((item) => item.type.startsWith('image/'));
      if (!imageItem) return;

      const file = imageItem.getAsFile();
      if (!file) return;
      e.preventDefault();

      try {
        const src = await saveImageAsset(file);
        const rect = containerRef.current?.getBoundingClientRect();
        const curBoard = boardRef.current;
        const vp = curBoard.viewport;
        const cx = rect ? (rect.width / 2 - vp.x) / vp.zoom - 150 : 120;
        const cy = rect ? (rect.height / 2 - vp.y) / vp.zoom - 110 : 120;
        const jitter = (curBoard.cards.length % 5) * 24;

        const card: BoardCard = {
          id: `card-${Date.now()}`,
          kind: 'image',
          title: t.images.imageCardTitle,
          body: '',
          imageSrc: src,
          x: snapVal(cx + jitter, snapToGrid),
          y: snapVal(cy + jitter, snapToGrid),
          width: 300,
          height: 220,
          updatedAt: new Date().toISOString(),
        };

        commitChange((prev) => ({
          ...prev,
          cards: [...prev.cards, card],
        }));
        setSelectedCardId(card.id);
        setSelectedEdgeId(null);
        setTool('select');
        onNotify(t.images.pastedBoardToast);
      } catch {
        onNotify(t.images.pasteErrorToast);
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [
    commitChange,
    onNotify,
    snapToGrid,
    t.images.imageCardTitle,
    t.images.pastedBoardToast,
    t.images.pasteErrorToast,
  ]);

  useEffect(() => {
    return () => {
      if (smoothTimerRef.current) window.clearTimeout(smoothTimerRef.current);
    };
  }, []);

  const handleViewportWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).tagName === 'TEXTAREA') return;
    e.preventDefault();
    setIsSmoothViewport(false);
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    onChangeBoard((prev) => {
      const nextZoom = Math.min(2.2, Math.max(0.35, prev.viewport.zoom * factor));
      const ratio = nextZoom / prev.viewport.zoom;
      return {
        ...prev,
        viewport: {
          zoom: nextZoom,
          x: mx - (mx - prev.viewport.x) * ratio,
          y: my - (my - prev.viewport.y) * ratio,
        },
      };
    });
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    setSelectedCardId(null);
    setEditingCardId(null);
    setSelectedEdgeId(null);
    setEditingEdgeId(null);
    if (connectFromId) {
      setConnectFromId(null);
    }
    setIsSmoothViewport(false);
    dragRef.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: board.viewport.x,
      origY: board.viewport.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleConnectClick = (card: BoardCard) => {
    if (card.kind === 'frame') return;
    if (!connectFromId) {
      setConnectFromId(card.id);
    } else if (connectFromId === card.id) {
      setConnectFromId(null);
    } else {
      const curBoard = boardRef.current;
      const exists = curBoard.edges.some(
        (ed) =>
          (ed.fromCardId === connectFromId && ed.toCardId === card.id) ||
          (ed.fromCardId === card.id && ed.toCardId === connectFromId)
      );
      if (!exists) {
        commitChange((prev) => ({
          ...prev,
          edges: [
            ...prev.edges,
            {
              id: `edge-${Date.now()}`,
              fromCardId: connectFromId,
              toCardId: card.id,
            },
          ],
        }));
        onNotify(t.board.cardsConnectedToast);
      }
      setConnectFromId(null);
    }
  };

  const handleCardHeaderPointerDown = (e: React.PointerEvent, card: BoardCard) => {
    // Never capture drag when interacting with inputs, buttons, or selects inside the header
    if (isEditableElement(e.target as Element) || (e.target as Element).closest('button')) {
      return;
    }
    if (editingCardId === card.id) return;

    e.stopPropagation();
    if (tool === 'connect') {
      handleConnectClick(card);
      return;
    }

    setSelectedCardId(card.id);
    setSelectedEdgeId(null);
    setEditingEdgeId(null);
    setEditingCardId((cur) => (cur && cur !== card.id ? null : cur));
    setIsSmoothViewport(false);

    // If dragging a frame, capture all child cards explicitly attached via groupId === frame.id
    let groupedChildren: { id: string; origX: number; origY: number }[] | undefined;
    if (card.kind === 'frame') {
      groupedChildren = boardRef.current.cards
        .filter(
          (other) =>
            other.id !== card.id &&
            other.kind !== 'frame' &&
            other.groupId === card.id
        )
        .map((other) => ({ id: other.id, origX: other.x, origY: other.y }));
    }

    dragRef.current = {
      type: 'card',
      cardId: card.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: card.x,
      origY: card.y,
      startSnapshot: makeSnapshot(boardRef.current),
      moved: false,
      groupedChildren,
    };
    containerRef.current?.setPointerCapture(e.pointerId);
  };

  const handleResizePointerDown = (e: React.PointerEvent, card: BoardCard) => {
    e.stopPropagation();
    setSelectedCardId(card.id);
    setSelectedEdgeId(null);
    setIsSmoothViewport(false);
    dragRef.current = {
      type: 'resize',
      cardId: card.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: card.x,
      origY: card.y,
      origW: card.width,
      origH: card.height,
      startSnapshot: makeSnapshot(boardRef.current),
      moved: false,
    };
    containerRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      drag.moved = true;
    }

    if (drag.type === 'pan') {
      onChangeBoard((prev) => ({
        ...prev,
        viewport: {
          ...prev.viewport,
          x: drag.origX + dx,
          y: drag.origY + dy,
        },
      }));
    } else if (drag.type === 'card' && drag.cardId) {
      const zoom = boardRef.current.viewport.zoom;
      const nextX = snapVal(drag.origX + dx / zoom, snapToGrid);
      const nextY = snapVal(drag.origY + dy / zoom, snapToGrid);
      const appliedDx = nextX - drag.origX;
      const appliedDy = nextY - drag.origY;
      const childMap = drag.groupedChildren
        ? new Map(drag.groupedChildren.map((ch) => [ch.id, ch]))
        : null;

      const draggedCard = boardRef.current.cards.find((c) => c.id === drag.cardId);
      if (draggedCard && draggedCard.kind !== 'frame') {
        const probe: BoardCard = { ...draggedCard, x: nextX, y: nextY };
        const targetFrameId = findTargetFrameId(probe, boardRef.current.cards);
        setHoveredFrameId((cur) => (cur === targetFrameId ? cur : targetFrameId));
      } else {
        setHoveredFrameId((cur) => (cur === null ? cur : null));
      }

      onChangeBoard((prev) => ({
        ...prev,
        cards: prev.cards.map((c) => {
          if (c.id === drag.cardId) {
            return {
              ...c,
              x: nextX,
              y: nextY,
              updatedAt: new Date().toISOString(),
            };
          }
          const ch = childMap?.get(c.id);
          if (ch) {
            return {
              ...c,
              x: Math.round(ch.origX + appliedDx),
              y: Math.round(ch.origY + appliedDy),
              updatedAt: new Date().toISOString(),
            };
          }
          return c;
        }),
      }));
    } else if (drag.type === 'resize' && drag.cardId) {
      const zoom = boardRef.current.viewport.zoom;
      const target = cardMap.get(drag.cardId);
      const minW = target?.kind === 'frame' ? 240 : 190;
      const minH = target?.kind === 'frame' ? 160 : 120;
      const nextW = Math.max(minW, snapVal((drag.origW || 240) + dx / zoom, snapToGrid));
      const nextH = Math.max(minH, snapVal((drag.origH || 150) + dy / zoom, snapToGrid));

      onChangeBoard((prev) => ({
        ...prev,
        cards: prev.cards.map((c) =>
          c.id === drag.cardId
            ? {
                ...c,
                width: nextW,
                height: nextH,
                updatedAt: new Date().toISOString(),
              }
            : c
        ),
      }));
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    setHoveredFrameId(null);

    if (drag && (drag.type === 'card' || drag.type === 'resize') && drag.moved && drag.startSnapshot) {
      if (drag.type === 'card' && drag.cardId) {
        const droppedId = drag.cardId;
        const now = new Date().toISOString();

        onChangeBoard((prev) => {
          const droppedCard = prev.cards.find((c) => c.id === droppedId);
          if (!droppedCard || droppedCard.kind === 'frame') return prev;

          const targetFrameId = findTargetFrameId(droppedCard, prev.cards);
          const nextGroupId = targetFrameId ?? null;

          return {
            ...prev,
            cards: prev.cards.map((c) => {
              if (c.id === droppedId) {
                return {
                  ...c,
                  groupId: nextGroupId,
                  updatedAt: now,
                };
              }
              if (targetFrameId && c.id === targetFrameId) {
                const neededW = droppedCard.x + droppedCard.width - c.x + FRAME_PADDING;
                const neededH = droppedCard.y + droppedCard.height - c.y + FRAME_PADDING;
                const expandedW =
                  neededW > c.width
                    ? snapVal(neededW + (snapToGrid ? GRID_STEP / 2 : 0), snapToGrid)
                    : c.width;
                const expandedH =
                  neededH > c.height
                    ? snapVal(neededH + (snapToGrid ? GRID_STEP / 2 : 0), snapToGrid)
                    : c.height;
                if (expandedW !== c.width || expandedH !== c.height) {
                  return {
                    ...c,
                    width: Math.max(c.width, expandedW),
                    height: Math.max(c.height, expandedH),
                    updatedAt: now,
                  };
                }
              }
              return c;
            }),
          };
        });
      }

      pushSnapshot(drag.startSnapshot);
      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 0);
    }
    dragRef.current = null;
  };

  const addCard = (kind: BoardCardKind) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const width =
      kind === 'frame' ? 440 : kind === 'sticky' ? 235 : 265;
    const height =
      kind === 'frame' ? 300 : kind === 'checklist' ? 180 : 156;
    const cx = rect
      ? (rect.width / 2 - board.viewport.x) / board.viewport.zoom - width / 2
      : 120;
    const cy = rect
      ? (rect.height / 2 - board.viewport.y) / board.viewport.zoom - height / 2
      : 120;
    const jitter = (board.cards.length % 5) * 24;

    const card: BoardCard = {
      id: `card-${Date.now()}`,
      kind,
      title:
        kind === 'note'
          ? t.board.newNoteCard
          : kind === 'checklist'
          ? t.board.newChecklistCard
          : kind === 'frame'
          ? t.board.newFrameTitle
          : t.board.newStickyCard,
      body: '',
      x: snapVal(cx + jitter, snapToGrid),
      y: snapVal(cy + jitter, snapToGrid),
      width,
      height,
      cardColor: kind === 'sticky' ? 'amber' : 'default',
      checklist:
        kind === 'checklist'
          ? [{ id: `cl-${Date.now()}`, text: t.board.firstActionItem, checked: false }]
          : undefined,
      updatedAt: new Date().toISOString(),
    };

    commitChange((prev) => ({
      ...prev,
      cards: [...prev.cards, card],
    }));
    setSelectedCardId(card.id);
    setSelectedEdgeId(null);
    setEditingEdgeId(null);
    setEditingCardId(kind === 'image' ? null : card.id);
    setTool('select');
  };

  const updateCard = (cardId: string, patch: Partial<BoardCard>, recordUndo = false) => {
    const fn = (prev: BoardState) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === cardId ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      ),
    });
    if (recordUndo) {
      commitChange(fn);
    } else {
      onChangeBoard(fn);
    }
  };

  const toggleBodyCheckbox = (card: BoardCard, lineIndex: number) => {
    const lines = card.body.split('\n');
    const line = lines[lineIndex];
    if (line === undefined) return;
    lines[lineIndex] = line.replace(/^(\s*[-*]\s+)\[([ xX])\]/, (_, prefix, state) =>
      `${prefix}[${state.toLowerCase() === 'x' ? ' ' : 'x'}]`
    );
    updateCard(card.id, { body: lines.join('\n') }, true);
  };

  const duplicateCard = (card: BoardCard) => {
    const nextX = snapVal(card.x + 24, snapToGrid);
    const nextY = snapVal(card.y + 24, snapToGrid);
    const copy: BoardCard = {
      ...card,
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      x: nextX,
      y: nextY,
      linkedNoteId: undefined,
      checklist: card.checklist
        ? card.checklist.map((it, i) => ({ ...it, id: `cl-${Date.now()}-${i}` }))
        : undefined,
      updatedAt: new Date().toISOString(),
    };
    if (copy.kind !== 'frame') {
      copy.groupId = findTargetFrameId(copy, boardRef.current.cards);
    } else {
      copy.groupId = null;
    }
    commitChange((prev) => ({
      ...prev,
      cards: [...prev.cards, copy],
    }));
    setSelectedCardId(copy.id);
    setEditingCardId(null);
    onNotify(t.board.cardDuplicatedToast);
  };

  const setCardColor = (cardId: string, color: BoardCardColor) => {
    updateCard(cardId, { cardColor: color, tone: undefined }, true);
  };

  const startEditEdgeLabel = (edge: BoardEdge) => {
    setSelectedEdgeId(edge.id);
    setSelectedCardId(null);
    setEditingCardId(null);
    setEdgeLabelDraft(edge.label || '');
    setEditingEdgeId(edge.id);
  };

  const saveEdgeLabel = (edgeId: string) => {
    const trimmed = edgeLabelDraft.trim();
    const existing = boardRef.current.edges.find((ed) => ed.id === edgeId);
    setEditingEdgeId(null);
    if (!existing || (existing.label || '') === trimmed) return;
    commitChange((prev) => ({
      ...prev,
      edges: prev.edges.map((ed) =>
        ed.id === edgeId ? { ...ed, label: trimmed || undefined } : ed
      ),
    }));
  };

  const triggerSmoothViewport = () => {
    setIsSmoothViewport(true);
    if (smoothTimerRef.current) window.clearTimeout(smoothTimerRef.current);
    smoothTimerRef.current = window.setTimeout(() => setIsSmoothViewport(false), 360);
  };

  const fitToView = () => {
    if (!containerRef.current) return;
    triggerSmoothViewport();
    if (board.cards.length === 0) {
      onChangeBoard((prev) => ({ ...prev, viewport: { x: 0, y: 0, zoom: 1 } }));
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of board.cards) {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + c.width);
      maxY = Math.max(maxY, c.y + c.height);
    }
    const contentW = Math.max(240, maxX - minX + 140);
    const contentH = Math.max(200, maxY - minY + 140);
    const zoom = Math.min(
      1.25,
      Math.max(0.4, Math.min(rect.width / contentW, rect.height / contentH))
    );
    const x = (rect.width - (minX + maxX) * zoom) / 2;
    const y = (rect.height - (minY + maxY) * zoom) / 2;
    onChangeBoard((prev) => ({ ...prev, viewport: { x, y, zoom } }));
  };

  const gridStep = GRID_STEP * board.viewport.zoom;
  const gridBgStyle: React.CSSProperties =
    boardBackground === 'dots'
      ? {
          backgroundImage: `radial-gradient(circle, var(--board-grid) 1.25px, transparent 1.25px)`,
          backgroundSize: `${gridStep}px ${gridStep}px`,
          backgroundPosition: `${board.viewport.x % gridStep}px ${board.viewport.y % gridStep}px`,
        }
      : boardBackground === 'lines'
      ? {
          backgroundImage: `linear-gradient(to right, var(--board-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--board-grid) 1px, transparent 1px)`,
          backgroundSize: `${gridStep}px ${gridStep}px`,
          backgroundPosition: `${board.viewport.x % gridStep}px ${board.viewport.y % gridStep}px`,
        }
      : {};

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none touch-none"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        cursor: tool === 'connect' ? 'crosshair' : 'default',
        ...gridBgStyle,
      }}
      onWheel={handleViewportWheel}
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate(${board.viewport.x}px, ${board.viewport.y}px) scale(${board.viewport.zoom})`,
          transition: isSmoothViewport
            ? 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)'
            : undefined,
        }}
      >
        {/* SVG Connections Layer */}
        <svg
          className="overflow-visible"
          style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, zIndex: 5 }}
        >
          <defs>
            <marker
              id="board-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="var(--text-muted)" />
            </marker>
            <marker
              id="board-arrow-active"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="var(--accent)" />
            </marker>
          </defs>
          {board.edges.map((edge) => {
            const from = cardMap.get(edge.fromCardId);
            const to = cardMap.get(edge.toCardId);
            if (!from || !to) return null;

            const { d } = getEdgeGeometry(from, to);
            const isSelected = selectedEdgeId === edge.id;

            return (
              <g key={edge.id} className="pointer-events-auto cursor-pointer group">
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={16}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEdgeId(edge.id);
                    setSelectedCardId(null);
                    setEditingCardId(null);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startEditEdgeLabel(edge);
                  }}
                >
                  <title>{t.board.removeConnectionTitle}</title>
                </path>
                <path
                  d={d}
                  fill="none"
                  stroke={isSelected ? 'var(--accent)' : 'var(--border-strong)'}
                  strokeWidth={isSelected ? 2.5 : 1.75}
                  markerEnd={
                    isSelected ? 'url(#board-arrow-active)' : 'url(#board-arrow)'
                  }
                  className="pointer-events-none transition-colors group-hover:stroke-[var(--accent)]"
                />
              </g>
            );
          })}
        </svg>

        {/* Edge Labels & Floating Midpoint Controls */}
        {board.edges.map((edge) => {
          const from = cardMap.get(edge.fromCardId);
          const to = cardMap.get(edge.toCardId);
          if (!from || !to) return null;

          const { mx, my } = getEdgeGeometry(from, to);
          const isSelected = selectedEdgeId === edge.id;
          const isEditingLabel = editingEdgeId === edge.id;
          if (!edge.label && !isSelected && !isEditingLabel) return null;

          return (
            <div
              key={`edge-ui-${edge.id}`}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
              style={{ left: mx, top: my, zIndex: 35 }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              {isEditingLabel ? (
                <input
                  type="text"
                  autoFocus
                  value={edgeLabelDraft}
                  onChange={(e) => setEdgeLabelDraft(e.target.value)}
                  onBlur={() => saveEdgeLabel(edge.id)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      saveEdgeLabel(edge.id);
                    } else if (e.key === 'Escape') {
                      setEditingEdgeId(null);
                    }
                  }}
                  placeholder={t.board.edgeLabelPlaceholder}
                  className="w-[140px] rounded-md px-2 py-0.5 text-[11.5px] outline-none shadow-lg select-text"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--accent)',
                    color: 'var(--text-primary)',
                  }}
                />
              ) : (
                <>
                  {edge.label && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEdgeId(edge.id);
                        setSelectedCardId(null);
                      }}
                      onDoubleClick={() => startEditEdgeLabel(edge)}
                      className="rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shadow-sm cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: isSelected
                          ? '1px solid var(--accent)'
                          : '1px solid var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                      title={t.board.editEdgeLabel}
                    >
                      {edge.label}
                    </button>
                  )}
                  {isSelected && (
                    <div
                      className="flex items-center gap-0.5 rounded-md p-0.5 shadow-lg animate-fade-scale"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      {!edge.label && (
                        <button
                          type="button"
                          onClick={() => startEditEdgeLabel(edge)}
                          className="rounded px-1.5 py-0.5 text-[10.5px] font-medium hover:bg-[var(--bg-hover)] whitespace-nowrap cursor-pointer"
                          style={{ color: 'var(--text-secondary)' }}
                          title={t.board.editEdgeLabel}
                        >
                          {t.board.edgeLabelPlaceholder}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteEdge(edge.id)}
                        className="flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                        title={t.board.deleteEdge}
                        aria-label={t.board.deleteEdge}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}

        {/* Frames (behind) & Cards (front) */}
        {orderedCards.map((card) => {
          const isFrame = card.kind === 'frame';
          const isSelected = selectedCardId === card.id;
          const isEditing = editingCardId === card.id;
          const isConnectSource = connectFromId === card.id;
          const isDropTarget = isFrame && hoveredFrameId === card.id;
          const childCount = isFrame ? frameChildCountMap.get(card.id) || 0 : 0;
          const colorId = resolveCardColor(card.cardColor, card.tone);
          const colorStyle = getCardColorStyle(colorId);
          const isColored = colorId !== 'default';

          return (
            <div
              key={card.id}
              onPointerDown={(e) => {
                // Card root NEVER calls setPointerCapture — dragging is strictly on header!
                e.stopPropagation();
                if (tool === 'connect' && !isFrame) {
                  handleConnectClick(card);
                  return;
                }
                if (selectedCardId !== card.id) {
                  setSelectedCardId(card.id);
                  setSelectedEdgeId(null);
                  setEditingEdgeId(null);
                  setEditingCardId(null);
                }
              }}
              className="pointer-events-auto absolute flex flex-col overflow-visible"
              style={{
                left: card.x,
                top: card.y,
                width: card.width,
                height: card.height,
                zIndex: isFrame
                  ? isDropTarget
                    ? 3
                    : isSelected
                    ? 2
                    : 1
                  : isEditing
                  ? 30
                  : isSelected
                  ? 20
                  : 10,
              }}
            >
              {/* Floating Quick Toolbar right above the selected card */}
              {isSelected && tool !== 'connect' && (
                <BoardFloatingToolbar
                  activeColor={colorId}
                  showOpenAsNote={!isFrame}
                  hasLinkedNote={Boolean(
                    card.linkedNoteId && notes.some((n) => n.id === card.linkedNoteId)
                  )}
                  onSelectColor={(c) => setCardColor(card.id, c)}
                  onDuplicate={() => duplicateCard(card)}
                  onOpenAsNote={() => onOpenOrCreateNoteFromCard(card)}
                  onDelete={() => deleteCard(card.id)}
                />
              )}

              {/* Visual card shell */}
              <div
                className={`flex h-full w-full flex-col overflow-hidden ${
                  isFrame ? 'rounded-xl' : 'rounded-lg shadow-lg'
                }`}
                style={{
                  backgroundColor: isDropTarget
                    ? 'var(--accent-soft)'
                    : isFrame
                    ? colorStyle.frameBg
                    : colorStyle.bg,
                  border: isConnectSource || isDropTarget
                    ? '2px solid var(--accent)'
                    : isSelected
                    ? `1.5px ${isFrame ? 'dashed' : 'solid'} var(--accent)`
                    : isFrame
                    ? `1.5px dashed ${colorStyle.frameBorder}`
                    : `1px solid ${colorStyle.border}`,
                  boxShadow: isDropTarget
                    ? '0 0 0 3px var(--accent-soft), 0 0 24px var(--accent-soft)'
                    : undefined,
                  transition: isFrame
                    ? 'background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease'
                    : undefined,
                  backdropFilter: isColored || isFrame ? 'blur(6px)' : undefined,
                }}
              >
                {/* Card Header — EXCLUSIVE drag handle */}
                <div
                  onPointerDown={(e) => handleCardHeaderPointerDown(e, card)}
                  onDoubleClick={(e) => {
                    if (tool === 'connect') return;
                    e.stopPropagation();
                    setSelectedCardId(card.id);
                    setEditingCardId(card.id);
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 shrink-0 ${
                    tool === 'connect' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                  }`}
                  style={{
                    borderBottom: isFrame
                      ? `1px dashed ${colorStyle.frameBorder}`
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    {card.kind === 'note' && (
                      <FileText
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    )}
                    {card.kind === 'checklist' && (
                      <CheckSquare
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                    {card.kind === 'sticky' && (
                      <StickyNote
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--text-secondary)' }}
                      />
                    )}
                    {card.kind === 'image' && (
                      <ImageIcon
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                    {isFrame && (
                      <Frame
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: colorId === 'default' ? 'var(--text-muted)' : colorStyle.swatch }}
                      />
                    )}

                    {isEditing ? (
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => updateCard(card.id, { title: e.target.value })}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Escape' || e.key === 'Enter') {
                            setEditingCardId(null);
                          }
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                        autoFocus={isFrame || card.kind === 'checklist'}
                        className="w-full rounded bg-transparent text-[13px] font-semibold outline-none select-text cursor-text"
                        style={{ color: 'var(--text-primary)' }}
                      />
                    ) : (
                      <span
                        className="truncate text-[13px] font-semibold cursor-grab"
                        style={{
                          color: isFrame ? 'var(--text-secondary)' : 'var(--text-primary)',
                        }}
                        onClick={(e) => {
                          if (tool === 'connect' || justDraggedRef.current) return;
                          e.stopPropagation();
                          setSelectedCardId(card.id);
                          setEditingCardId(card.id);
                        }}
                      >
                        {card.title || (isFrame ? t.board.newFrameTitle : t.common.untitledNote)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isFrame && card.linkedNoteId && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenNoteInEditor(card.linkedNoteId!);
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded hover:opacity-100 opacity-65 cursor-pointer"
                        style={{ color: 'var(--accent)' }}
                        title={t.board.openLinkedNote}
                        aria-label={t.board.openLinkedNote}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                    {isSelected && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCard(card.id);
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded hover:opacity-100 opacity-70 cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                        title={t.board.deleteCard}
                        aria-label={t.board.deleteCard}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div
                  className={`flex-1 min-h-0 ${
                    card.kind === 'image'
                      ? 'p-2 overflow-hidden'
                      : 'overflow-y-auto px-3 py-2.5'
                  }`}
                >
                  {isFrame ? (
                    childCount === 0 ? (
                      <div
                        className="flex h-full w-full items-center justify-center p-2 text-center text-[11.5px] pointer-events-none transition-opacity"
                        style={{
                          color: isDropTarget ? 'var(--accent)' : 'var(--text-muted)',
                          opacity: isDropTarget ? 0.95 : 0.45,
                        }}
                      >
                        {t.board.framePlaceholder}
                      </div>
                    ) : null
                  ) : card.kind === 'image' ? (
                    <BoardImageBody
                      src={card.imageSrc}
                      alt={card.title}
                      fallbackLabel={t.images.fallbackLabel}
                    />
                  ) : card.kind === 'checklist' ? (
                    <div className="space-y-1.5">
                      {(card.checklist || []).map((item) => (
                        <div key={item.id} className="flex items-start gap-2">
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCard(
                                card.id,
                                {
                                  checklist: (card.checklist || []).map((it) =>
                                    it.id === item.id
                                      ? { ...it, checked: !it.checked }
                                      : it
                                  ),
                                },
                                true
                              );
                            }}
                            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] cursor-pointer"
                            style={{
                              backgroundColor: item.checked ? 'var(--accent)' : 'transparent',
                              border: item.checked
                                ? '1px solid var(--accent)'
                                : '1.5px solid var(--border-strong)',
                              color: 'var(--accent-text)',
                            }}
                          >
                            {item.checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </button>
                          {isEditing ? (
                            <input
                              type="text"
                              value={item.text}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  checklist: (card.checklist || []).map((it) =>
                                    it.id === item.id
                                      ? { ...it, text: e.target.value }
                                      : it
                                  ),
                                })
                              }
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === 'Escape') setEditingCardId(null);
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => e.stopPropagation()}
                              className="min-w-0 flex-1 bg-transparent text-[12.5px] leading-snug outline-none select-text cursor-text"
                              style={{ color: 'var(--text-primary)' }}
                            />
                          ) : (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCardId(card.id);
                                setEditingCardId(card.id);
                              }}
                              className={`min-w-0 flex-1 text-[12.5px] leading-snug cursor-text ${
                                item.checked ? 'line-through opacity-55' : ''
                              }`}
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {item.text}
                            </span>
                          )}
                        </div>
                      ))}
                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          value={newItemText[card.id] || ''}
                          onChange={(e) =>
                            setNewItemText((prev) => ({
                              ...prev,
                              [card.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter' && (newItemText[card.id] || '').trim()) {
                              const text = newItemText[card.id].trim();
                              updateCard(
                                card.id,
                                {
                                  checklist: [
                                    ...(card.checklist || []),
                                    { id: `cl-${Date.now()}`, text, checked: false },
                                  ],
                                },
                                true
                              );
                              setNewItemText((prev) => ({ ...prev, [card.id]: '' }));
                            } else if (e.key === 'Escape') {
                              setEditingCardId(null);
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                          placeholder={t.board.addItemPlaceholder}
                          className="w-full bg-transparent text-[12px] outline-none select-text cursor-text"
                          style={{ color: 'var(--text-secondary)' }}
                        />
                      </div>
                    </div>
                  ) : isEditing ? (
                    <textarea
                      autoFocus
                      value={card.body}
                      onChange={(e) => updateCard(card.id, { body: e.target.value })}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Escape') {
                          setEditingCardId(null);
                        }
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      placeholder={t.board.clickToEditHint}
                      className="h-full w-full resize-none bg-transparent text-[12.5px] leading-[1.55] outline-none select-text cursor-text"
                      style={{ color: 'var(--text-primary)' }}
                    />
                  ) : (
                    <BoardCardContent
                      body={card.body}
                      placeholder={t.board.clickToEditHint}
                      onToggleCheckboxLine={(lineIdx) => toggleBodyCheckbox(card, lineIdx)}
                      onEnterEdit={() => {
                        if (tool === 'connect') {
                          handleConnectClick(card);
                          return;
                        }
                        setSelectedCardId(card.id);
                        setSelectedEdgeId(null);
                        setEditingCardId(card.id);
                      }}
                    />
                  )}
                </div>

                {/* Bottom link & Done bar while editing */}
                {isEditing && !isFrame && (
                  <div
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 shrink-0"
                    style={{ borderTop: '1px solid var(--border-subtle)' }}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <select
                      value={card.linkedNoteId || ''}
                      onChange={(e) =>
                        updateCard(
                          card.id,
                          { linkedNoteId: e.target.value || undefined },
                          true
                        )
                      }
                      className="max-w-[165px] rounded bg-transparent text-[11px] outline-none cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <option value="">{t.board.noLinkedNote}</option>
                      {notes.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setEditingCardId(null)}
                      className="text-[11px] font-medium cursor-pointer"
                      style={{ color: 'var(--accent)' }}
                    >
                      {t.common.done}
                    </button>
                  </div>
                )}

                {/* Resize handle */}
                <div
                  onPointerDown={(e) => handleResizePointerDown(e, card)}
                  className="absolute right-0 bottom-0 h-4 w-4 cursor-nwse-resize"
                  title={t.board.resizeHint}
                >
                  <svg
                    className="h-full w-full p-[3px] opacity-40"
                    viewBox="0 0 10 10"
                    fill="none"
                  >
                    <path
                      d="M9 3L3 9M9 6.5L6.5 9"
                      stroke="var(--text-secondary)"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Centered empty state when board has no cards */}
      {board.cards.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
          <div className="pointer-events-auto flex max-w-[380px] flex-col items-center text-center">
            <div
              className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <LayoutGrid className="h-5 w-5" />
            </div>
            <h3
              className="text-[16px] font-semibold mb-1.5"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.board.emptyTitle}
            </h3>
            <p
              className="text-[13.5px] leading-relaxed mb-5"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.board.emptySubtitle}
            </p>
            <button
              type="button"
              onClick={() => addCard('note')}
              className="rounded-md px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              {t.board.addFirstCard}
            </button>
          </div>
        </div>
      )}

      {/* Hint when connecting */}
      {tool === 'connect' && (
        <div
          className="absolute top-4 left-1/2 z-30 -translate-x-1/2 rounded-md px-3.5 py-1.5 text-[12.5px] font-medium shadow-lg"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          {connectFromId
            ? t.board.connectHintTarget
            : t.board.connectHintSource}
        </div>
      )}

      {/* Bottom Floating Canvas Toolbar */}
      <div
        ref={bottomToolbarRef}
        className="absolute bottom-4 left-1/2 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1 scroll-x-thin rounded-lg p-1.5 shadow-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setTool('select');
            setConnectFromId(null);
          }}
          className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: tool === 'select' ? 'var(--bg-active)' : 'transparent',
            color: tool === 'select' ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
          title={t.board.move}
        >
          <MousePointer2 className="h-3.5 w-3.5" />
          {t.board.move}
        </button>
        <button
          type="button"
          onClick={() => setTool((cur) => (cur === 'connect' ? 'select' : 'connect'))}
          className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: tool === 'connect' ? 'var(--accent-soft)' : 'transparent',
            color: tool === 'connect' ? 'var(--accent)' : 'var(--text-secondary)',
          }}
          title={t.board.connect}
        >
          <GitBranch className="h-3.5 w-3.5" />
          {t.board.connect}
        </button>

        <div className="mx-0.5 h-5 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

        <button
          type="button"
          onClick={() => addCard('note')}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium whitespace-nowrap shrink-0 hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
          title={t.board.newNoteCard}
        >
          <Plus className="h-3.5 w-3.5" />
          {t.board.note}
        </button>
        <button
          type="button"
          onClick={() => addCard('checklist')}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium whitespace-nowrap shrink-0 hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
          title={t.board.newChecklistCard}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          {t.board.checklist}
        </button>
        <button
          type="button"
          onClick={() => addCard('sticky')}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium whitespace-nowrap shrink-0 hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
          title={t.board.newStickyCard}
        >
          <StickyNote className="h-3.5 w-3.5" />
          {t.board.sticky}
        </button>
        <button
          type="button"
          onClick={() => addCard('frame')}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium whitespace-nowrap shrink-0 hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
          title={t.board.newFrameTitle}
        >
          <Frame className="h-3.5 w-3.5" />
          {t.board.frame}
        </button>

        <div className="mx-0.5 h-5 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

        {/* Undo / Redo */}
        <button
          type="button"
          onClick={handleUndo}
          disabled={!historyMeta.canUndo}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-opacity hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title={t.board.undo}
          aria-label={t.board.undo}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={!historyMeta.canRedo}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-opacity hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title={t.board.redo}
          aria-label={t.board.redo}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        {/* Snap to Grid */}
        <button
          type="button"
          onClick={() => setSnapToGrid((s) => !s)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors cursor-pointer"
          style={{
            backgroundColor: snapToGrid ? 'var(--accent-soft)' : 'transparent',
            color: snapToGrid ? 'var(--accent)' : 'var(--text-secondary)',
          }}
          title={t.board.snapToGrid}
          aria-label={t.board.snapToGrid}
        >
          <Magnet className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-5 w-px shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} />

        <button
          type="button"
          onClick={() =>
            onChangeBoard((prev) => ({
              ...prev,
              viewport: {
                ...prev.viewport,
                zoom: Math.max(0.35, prev.viewport.zoom * 0.85),
              },
            }))
          }
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label={t.common.zoomOut}
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span
          className="w-[40px] shrink-0 text-center text-[11.5px] tabular-nums"
          style={{ color: 'var(--text-muted)' }}
        >
          {Math.round(board.viewport.zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() =>
            onChangeBoard((prev) => ({
              ...prev,
              viewport: {
                ...prev.viewport,
                zoom: Math.min(2.2, prev.viewport.zoom * 1.15),
              },
            }))
          }
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label={t.common.zoomIn}
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToView}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title={t.common.fitToView}
          aria-label={t.common.fitToView}
        >
          <Maximize className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
