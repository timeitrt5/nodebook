import React, { useEffect, useMemo, useRef } from 'react';
import { Network, X } from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { Note, TagColorGroup, Task } from '../types/workspace';
import { extractTags, extractWikiLinks, findNoteByTitle } from '../utils/markdown';
import { getColorForNoteTags, getColorForTag } from '../utils/tagColors';

interface LocalGraphPanelProps {
  activeNote: Note;
  notes: Note[];
  tasks: Task[];
  tagColorGroups: TagColorGroup[];
  onSelectNote: (noteId: string) => void;
  onClose: () => void;
}

type LocalNodeKind = 'center' | 'hub' | 'note' | 'task';

interface LocalNode {
  id: string;
  label: string;
  kind: LocalNodeKind;
  refId?: string;
  customColor?: string | null;
  completed?: boolean;
  hop: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface LocalEdge {
  source: string;
  target: string;
  kind: 'link' | 'tag' | 'task';
}

export const LocalGraphPanel: React.FC<LocalGraphPanelProps> = ({
  activeNote,
  notes,
  tasks,
  tagColorGroups,
  onSelectNote,
  onClose,
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const nodesRef = useRef<LocalNode[]>([]);
  const edgesRef = useRef<LocalEdge[]>([]);
  const hoveredIdRef = useRef<string | null>(null);
  const dragNodeRef = useRef<LocalNode | null>(null);
  const dragMovedRef = useRef(false);
  const alphaRef = useRef(1);
  const tagColorGroupsRef = useRef(tagColorGroups);
  tagColorGroupsRef.current = tagColorGroups;

  const topology = useMemo(() => {
    const allEdges: LocalEdge[] = [];
    const edgeKeys = new Set<string>();
    const adjacency = new Map<string, Set<string>>();

    const addEdge = (source: string, target: string, kind: LocalEdge['kind']) => {
      if (source === target) return;
      const key = source < target ? `${source}|${target}` : `${target}|${source}`;
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      allEdges.push({ source, target, kind });
      if (!adjacency.has(source)) adjacency.set(source, new Set());
      if (!adjacency.has(target)) adjacency.set(target, new Set());
      adjacency.get(source)!.add(target);
      adjacency.get(target)!.add(source);
    };

    const noteTagsMap = new Map<string, string[]>();
    const tagSet = new Set<string>();

    for (const n of notes) {
      const nId = `note:${n.id}`;
      const links = extractWikiLinks(n.content);
      for (const title of links) {
        const target = findNoteByTitle(notes, title);
        if (target) addEdge(nId, `note:${target.id}`, 'link');
      }
      const tags = extractTags(n.content);
      noteTagsMap.set(n.id, tags);
      const rootTags = new Set(tags.map((tg) => tg.split('/')[0]));
      for (const rt of rootTags) {
        tagSet.add(rt);
        addEdge(nId, `tag:${rt}`, 'tag');
      }
    }

    for (const tk of tasks) {
      if (tk.linkedNoteId) {
        addEdge(`task:${tk.id}`, `note:${tk.linkedNoteId}`, 'task');
      }
    }

    // BFS up to 2 hops from active note
    const centerId = `note:${activeNote.id}`;
    const hops = new Map<string, number>([[centerId, 0]]);
    const queue: string[] = [centerId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const curHop = hops.get(current) ?? 0;
      if (curHop >= 2) continue;
      const nbrs = adjacency.get(current);
      if (!nbrs) continue;
      for (const nb of nbrs) {
        if (!hops.has(nb)) {
          hops.set(nb, curHop + 1);
          queue.push(nb);
        }
      }
    }

    const noteMap = new Map(notes.map((n) => [n.id, n]));
    const taskMap = new Map(tasks.map((tk) => [tk.id, tk]));
    const localNodes: Omit<LocalNode, 'x' | 'y' | 'vx' | 'vy'>[] = [];

    for (const [nodeId, hop] of hops.entries()) {
      if (nodeId.startsWith('note:')) {
        const id = nodeId.slice(5);
        const note = noteMap.get(id);
        if (!note) continue;
        const tags = noteTagsMap.get(id) || [];
        localNodes.push({
          id: nodeId,
          label: note.title || t.graph.untitled,
          kind: nodeId === centerId ? 'center' : note.isHub ? 'hub' : 'note',
          refId: id,
          customColor: getColorForNoteTags(tags, tagColorGroups),
          hop,
          radius: nodeId === centerId ? 8.5 : hop === 1 ? 6 : 4.8,
        });
      } else if (nodeId.startsWith('tag:')) {
        const tag = nodeId.slice(4);
        if (!tagSet.has(tag)) continue;
        localNodes.push({
          id: nodeId,
          label: `#${tag}`,
          kind: 'hub',
          refId: tag,
          customColor: getColorForTag(tag, tagColorGroups),
          hop,
          radius: hop === 1 ? 7 : 5.5,
        });
      } else if (nodeId.startsWith('task:')) {
        const id = nodeId.slice(5);
        const task = taskMap.get(id);
        if (!task) continue;
        localNodes.push({
          id: nodeId,
          label: task.title.length > 24 ? task.title.slice(0, 22) + '…' : task.title,
          kind: 'task',
          refId: id,
          completed: task.completed,
          hop,
          radius: 4.8,
        });
      }
    }

    const localEdges = allEdges.filter((e) => hops.has(e.source) && hops.has(e.target));
    return { localNodes, localEdges };
  }, [activeNote.id, notes, tasks, tagColorGroups, t.graph.untitled]);

  useEffect(() => {
    const existing = new Map(nodesRef.current.map((n) => [n.id, n]));
    const count = Math.max(1, topology.localNodes.length - 1);
    let ringIdx = 0;

    nodesRef.current = topology.localNodes.map((ln) => {
      const prev = existing.get(ln.id);
      if (prev) {
        return { ...prev, ...ln };
      }
      if (ln.hop === 0) {
        return { ...ln, x: 0, y: 0, vx: 0, vy: 0 };
      }
      const angle = (ringIdx++ / count) * Math.PI * 2;
      const dist = ln.hop === 1 ? 66 : 112;
      return {
        ...ln,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
      };
    });
    edgesRef.current = topology.localEdges;
    alphaRef.current = 0.95;
  }, [topology]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = container.clientWidth;
    let height = container.clientHeight;

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, width * dpr);
      canvas.height = Math.max(1, height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const readCss = () => {
      const style = getComputedStyle(document.documentElement);
      return {
        bg: style.getPropertyValue('--graph-bg').trim() || '#121214',
        hub: style.getPropertyValue('--graph-hub').trim() || '#F4F4F5',
        node: style.getPropertyValue('--graph-node').trim() || '#787882',
        edge: style.getPropertyValue('--graph-edge').trim() || 'rgba(255,255,255,0.14)',
        accent: style.getPropertyValue('--accent').trim() || '#22C55E',
        textPrimary: style.getPropertyValue('--text-primary').trim() || '#F2F2F4',
        textMuted: style.getPropertyValue('--text-muted').trim() || '#888894',
        isDark: document.documentElement.classList.contains('dark'),
      };
    };

    let colors = readCss();
    const observer = new MutationObserver(() => {
      colors = readCss();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    const tick = () => {
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));
      const alpha = alphaRef.current;

      if (alpha > 0.008 || dragNodeRef.current) {
        const repulsion = 900;
        const springK = 0.035;

        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let distSq = dx * dx + dy * dy;
            if (distSq < 1) {
              dx = (Math.random() - 0.5) * 2;
              dy = (Math.random() - 0.5) * 2;
              distSq = dx * dx + dy * dy;
            }
            const dist = Math.sqrt(distSq);
            const force = repulsion / (distSq + 45);
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            a.vx -= fx * 0.1;
            a.vy -= fy * 0.1;
            b.vx += fx * 0.1;
            b.vy += fy * 0.1;
          }
        }

        for (const e of edges) {
          const s = nodeMap.get(e.source);
          const target = nodeMap.get(e.target);
          if (!s || !target) continue;
          const dx = target.x - s.x;
          const dy = target.y - s.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const targetLen = e.kind === 'task' ? 54 : 68;
          const diff = (dist - targetLen) * springK;
          const fx = (dx / dist) * diff;
          const fy = (dy / dist) * diff;
          s.vx += fx;
          s.vy += fy;
          target.vx -= fx;
          target.vy -= fy;
        }

        for (const n of nodes) {
          if (dragNodeRef.current?.id === n.id) {
            n.vx = 0;
            n.vy = 0;
            continue;
          }
          const gravity = n.hop === 0 ? 0.08 : 0.018;
          n.vx += -n.x * gravity;
          n.vy += -n.y * gravity;
          n.vx *= 0.82;
          n.vy *= 0.82;
          n.x += n.vx * Math.max(alpha, 0.15);
          n.y += n.vy * Math.max(alpha, 0.15);
        }
        alphaRef.current = dragNodeRef.current ? 0.45 : alpha * 0.98;
      }

      const hovered = hoveredIdRef.current;
      const neighbors = new Set<string>();
      if (hovered) {
        neighbors.add(hovered);
        for (const e of edges) {
          if (e.source === hovered) neighbors.add(e.target);
          if (e.target === hovered) neighbors.add(e.source);
        }
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2, height / 2);

      // Edges
      ctx.lineWidth = 1;
      for (const e of edges) {
        const s = nodeMap.get(e.source);
        const target = nodeMap.get(e.target);
        if (!s || !target) continue;
        const active = hovered && (e.source === hovered || e.target === hovered);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(target.x, target.y);
        if (hovered) {
          ctx.strokeStyle = active
            ? e.kind === 'task'
              ? colors.accent
              : colors.isDark
              ? 'rgba(255,255,255,0.48)'
              : 'rgba(28,25,23,0.48)'
            : colors.edge;
          ctx.globalAlpha = active ? 0.9 : 0.2;
        } else {
          ctx.strokeStyle = colors.edge;
          ctx.globalAlpha = 1;
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Nodes
      for (const n of nodes) {
        const isHovered = hovered === n.id;
        const dimmed = hovered && !neighbors.has(n.id);
        ctx.globalAlpha = dimmed ? 0.22 : 1;

        if (n.kind === 'center' || isHovered) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius + 5, 0, Math.PI * 2);
          ctx.fillStyle = n.customColor || colors.accent;
          ctx.globalAlpha = n.kind === 'center' ? 0.2 : 0.14;
          ctx.fill();
          ctx.globalAlpha = dimmed ? 0.22 : 1;
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        if (n.customColor) {
          ctx.fillStyle = n.customColor;
        } else if (n.kind === 'center' || n.kind === 'task') {
          ctx.fillStyle = colors.accent;
        } else if (n.kind === 'hub') {
          ctx.fillStyle = colors.hub;
        } else {
          ctx.fillStyle = colors.node;
        }
        ctx.fill();

        if (n.kind === 'task' && n.completed) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = colors.bg;
          ctx.fill();
        }

        ctx.font =
          n.kind === 'center' || n.kind === 'hub'
            ? '600 10.5px Inter, sans-serif'
            : '500 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle =
          n.kind === 'center' || isHovered ? colors.textPrimary : colors.textMuted;
        ctx.fillText(n.label, n.x, n.y + n.radius + 4);
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      observer.disconnect();
    };
  }, []);

  const toLocalCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left - rect.width / 2,
      y: clientY - rect.top - rect.height / 2,
    };
  };

  const findNodeAt = (x: number, y: number): LocalNode | null => {
    for (let i = nodesRef.current.length - 1; i >= 0; i--) {
      const n = nodesRef.current[i];
      const hitR = n.radius + 7;
      if ((x - n.x) ** 2 + (y - n.y) ** 2 <= hitR ** 2) return n;
    }
    return null;
  };

  const isIsolated = topology.localNodes.length <= 1;

  return (
    <aside
      className="flex h-full w-[290px] shrink-0 flex-col animate-drawer-in"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderLeft: '1px solid var(--border-subtle)',
      }}
    >
      <div
        className="flex items-center justify-between px-3 py-2 shrink-0"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            <Network className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span className="truncate">{t.localGraph.panelTitle}</span>
          </div>
          <p className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
            {t.localGraph.hopsCaption}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded hover:opacity-100 opacity-70 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label={t.localGraph.closePanel}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div ref={containerRef} className="relative flex-1 min-h-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
          onPointerDown={(e) => {
            const pt = toLocalCoords(e.clientX, e.clientY);
            const hit = findNodeAt(pt.x, pt.y);
            dragMovedRef.current = false;
            if (hit) {
              dragNodeRef.current = hit;
              alphaRef.current = Math.max(alphaRef.current, 0.45);
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => {
            const pt = toLocalCoords(e.clientX, e.clientY);
            if (dragNodeRef.current) {
              dragMovedRef.current = true;
              dragNodeRef.current.x = pt.x;
              dragNodeRef.current.y = pt.y;
              alphaRef.current = Math.max(alphaRef.current, 0.4);
              return;
            }
            const hit = findNodeAt(pt.x, pt.y);
            hoveredIdRef.current = hit ? hit.id : null;
            e.currentTarget.style.cursor = hit ? 'pointer' : 'default';
          }}
          onPointerUp={(e) => {
            const dragged = dragNodeRef.current;
            const moved = dragMovedRef.current;
            if (dragged && !moved && dragged.refId && (dragged.kind === 'note' || dragged.kind === 'hub') && dragged.id.startsWith('note:')) {
              onSelectNote(dragged.refId);
            }
            if (dragged) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            dragNodeRef.current = null;
          }}
          onPointerLeave={() => {
            hoveredIdRef.current = null;
          }}
        />

        {isIsolated && (
          <div className="pointer-events-none absolute inset-x-4 bottom-6 text-center">
            <p
              className="rounded-md px-3 py-2 text-[11.5px] leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {t.localGraph.emptyHint}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
