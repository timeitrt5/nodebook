import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  HelpCircle,
  Network,
  RotateCcw,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import { GraphMode, GraphSettings, Note, TagColorGroup, Task } from '../types/workspace';
import { createGraphBackgroundRenderer } from '../utils/graphBackground';
import { useHorizontalWheelScroll } from '../utils/horizontalWheel';
import { extractTags, extractWikiLinks, findNoteByTitle } from '../utils/markdown';
import { getColorForNoteTags, getColorForTag } from '../utils/tagColors';

type GraphNodeKind = 'hub' | 'note' | 'task';

interface GraphNode {
  id: string;
  label: string;
  kind: GraphNodeKind;
  refId?: string;
  customColor?: string | null;
  completed?: boolean;
  degree: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
}

interface ProjectedNode {
  node: GraphNode;
  sx: number;
  sy: number;
  rz: number;
  scale: number;
  depthT: number; // 0 (far) .. 1 (close)
  sr: number;
}

interface GraphEdge {
  source: string;
  target: string;
  kind: 'link' | 'tag' | 'task';
}

function projectPoint3D(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  zoom: number,
  cx: number,
  cy: number
) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const fov = 620;
  const camDist = 520 / zoom;
  const depth = camDist + z2;
  const scale = fov / Math.max(95, depth);
  const depthT = Math.max(0, Math.min(1, 1 - (z2 + 260) / 520));

  return {
    sx: cx + x1 * scale,
    sy: cy + y2 * scale,
    rz: z2,
    scale,
    depthT,
  };
}

function screenDeltaToWorld3D(
  dsx: number,
  dsy: number,
  scale: number,
  yaw: number,
  pitch: number
) {
  const x1 = dsx / Math.max(0.25, scale);
  const y2 = dsy / Math.max(0.25, scale);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const y = y2 * cosP;
  const z1 = -y2 * sinP;
  return {
    x: x1 * cosY + z1 * sinY,
    y,
    z: -x1 * sinY + z1 * cosY,
  };
}

interface NetworkGraphProps {
  notes: Note[];
  tasks: Task[];
  graphSettings: GraphSettings;
  tagColorGroups: TagColorGroup[];
  onUpdateGraphSettings: (patch: Partial<GraphSettings>) => void;
  focusNodeId?: string | null;
  onClearFocusNode?: () => void;
  onUpdateNote: (noteId: string, patch: Partial<Note>) => void;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onToggleTask: (taskId: string) => void;
  onOpenNoteInEditor: (noteId: string) => void;
  onCreateFirstNote?: () => void;
  onCreateNoteFromTag?: (tag: string) => void;
}

export const NetworkGraph: React.FC<NetworkGraphProps> = ({
  notes,
  tasks,
  graphSettings,
  tagColorGroups,
  onUpdateGraphSettings,
  focusNodeId,
  onClearFocusNode,
  onUpdateNote,
  onUpdateTask,
  onToggleTask,
  onOpenNoteInEditor,
  onCreateFirstNote,
}) => {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsScrollRef = useHorizontalWheelScroll<HTMLDivElement>();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);

  // Physics refs to avoid React re-renders at 60fps
  const nodesRef = useRef<GraphNode[]>([]);
  const edgesRef = useRef<GraphEdge[]>([]);
  const settingsRef = useRef(graphSettings);
  const selectedIdRef = useRef<string | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const dragNodeRef = useRef<GraphNode | null>(null);
  const dragMovedRef = useRef(false);
  const panRef = useRef<{ x: number; y: number; zoom: number }>({
    x: 0,
    y: 0,
    zoom: 1,
  });
  const orbitRef = useRef<{ yaw: number; pitch: number; zoom: number }>({
    yaw: 0.35,
    pitch: 0.22,
    zoom: 1,
  });
  const orbitVelRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const projectedRef = useRef<ProjectedNode[]>([]);
  const drag3DLastRef = useRef<{ mx: number; my: number; scale: number }>({
    mx: 0,
    my: 0,
    scale: 1,
  });
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{
    mx: number;
    my: number;
    px: number;
    py: number;
    yaw: number;
    pitch: number;
  }>({
    mx: 0,
    my: 0,
    px: 0,
    py: 0,
    yaw: 0,
    pitch: 0,
  });
  const alphaRef = useRef(1);
  const bgRendererRef = useRef(createGraphBackgroundRenderer());
  const mode: GraphMode = graphSettings.mode === '3d' ? '3d' : '2d';

  settingsRef.current = graphSettings;
  selectedIdRef.current = selectedNodeId;

  // Build graph topology from notes, tags, wiki-links, and tasks
  const topology = useMemo(() => {
    const rawNodes: Omit<GraphNode, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'degree'>[] = [];
    const rawEdges: GraphEdge[] = [];
    const edgeKeys = new Set<string>();
    const addEdge = (source: string, target: string, kind: GraphEdge['kind']) => {
      if (source === target) return;
      const key = source < target ? `${source}|${target}` : `${target}|${source}`;
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      rawEdges.push({ source, target, kind });
    };

    const tagSet = new Set<string>();

    // Note nodes
    for (const note of notes) {
      const noteTags = extractTags(note.content);
      rawNodes.push({
        id: `note:${note.id}`,
        label: note.title || t.graph.untitled,
        kind: note.isHub ? 'hub' : 'note',
        refId: note.id,
        customColor: getColorForNoteTags(noteTags, tagColorGroups),
        radius: note.isHub ? 9.5 : 6.2,
      });
    }

    // Wiki-link edges & tag hub edges
    for (const note of notes) {
      const sourceId = `note:${note.id}`;
      const wikiLinks = extractWikiLinks(note.content);
      for (const title of wikiLinks) {
        const target = findNoteByTitle(notes, title);
        if (target) {
          addEdge(sourceId, `note:${target.id}`, 'link');
        }
      }

      if (graphSettings.showTagHubs) {
        const tags = extractTags(note.content);
        // Use root tag as major hub so graph stays uncluttered like reference
        const rootTags = new Set(tags.map((t) => t.split('/')[0]));
        for (const tag of rootTags) {
          tagSet.add(tag);
          addEdge(sourceId, `tag:${tag}`, 'tag');
        }
      }
    }

    if (graphSettings.showTagHubs) {
      for (const tag of tagSet) {
        rawNodes.push({
          id: `tag:${tag}`,
          label: `#${tag}`,
          kind: 'hub',
          refId: tag,
          customColor: getColorForTag(tag, tagColorGroups),
          radius: 10.5,
        });
      }
    }

    // Task nodes (respect incomplete filter)
    const visibleTasks = graphSettings.incompleteTasksOnly
      ? tasks.filter((t) => !t.completed)
      : tasks;

    for (const task of visibleTasks) {
      const taskId = `task:${task.id}`;
      rawNodes.push({
        id: taskId,
        label: task.title.length > 34 ? task.title.slice(0, 32) + '…' : task.title,
        kind: 'task',
        refId: task.id,
        completed: task.completed,
        radius: 5.4,
      });
      if (task.linkedNoteId) {
        addEdge(taskId, `note:${task.linkedNoteId}`, 'task');
      }
    }

    // Compute degree for subtle size boost
    const degreeMap = new Map<string, number>();
    for (const edge of rawEdges) {
      degreeMap.set(edge.source, (degreeMap.get(edge.source) || 0) + 1);
      degreeMap.set(edge.target, (degreeMap.get(edge.target) || 0) + 1);
    }

    return { rawNodes, rawEdges, degreeMap };
  }, [notes, tasks, graphSettings.showTagHubs, graphSettings.incompleteTasksOnly, tagColorGroups, t.graph.untitled]);

  // Sync nodes preserving existing positions
  useEffect(() => {
    const existing = new Map(nodesRef.current.map((n) => [n.id, n]));
    const count = topology.rawNodes.length;
    const nextNodes: GraphNode[] = topology.rawNodes.map((rn, idx) => {
      const prev = existing.get(rn.id);
      const degree = topology.degreeMap.get(rn.id) || 0;
      const baseRadius = rn.kind === 'hub' ? 8.5 + Math.min(degree, 8) * 0.65 : rn.radius + Math.min(degree, 5) * 0.25;
      if (prev) {
        return {
          ...prev,
          ...rn,
          degree,
          radius: baseRadius,
        };
      }
      const angle = (idx / Math.max(1, count)) * Math.PI * 2;
      const dist = rn.kind === 'hub' ? 80 + (idx % 3) * 40 : 150 + (idx % 5) * 35;
      // Golden-angle spherical seed for balanced 3D layout
      const golden = Math.PI * (3 - Math.sqrt(5));
      const yNorm = count > 1 ? 1 - (idx / (count - 1)) * 2 : 0;
      const rSphere = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = golden * idx;
      const sphereDist = rn.kind === 'hub' ? 75 + (idx % 3) * 28 : 135 + (idx % 4) * 28;
      const use3D = settingsRef.current.mode === '3d';
      return {
        ...rn,
        degree,
        radius: baseRadius,
        x: use3D ? Math.cos(theta) * rSphere * sphereDist : Math.cos(angle) * dist,
        y: use3D ? yNorm * sphereDist * 0.85 : Math.sin(angle) * dist,
        z: Math.sin(theta) * rSphere * sphereDist,
        vx: 0,
        vy: 0,
        vz: 0,
      };
    });

    nodesRef.current = nextNodes;
    edgesRef.current = topology.rawEdges;
    alphaRef.current = 0.9;
  }, [topology]);

  // Expand nodes cleanly onto a 3D sphere when switching into 3D mode
  useEffect(() => {
    const nodes = nodesRef.current;
    if (mode === '3d' && nodes.length > 0) {
      const hasDepth = nodes.some((n) => Math.abs(n.z) > 8);
      if (!hasDepth) {
        const golden = Math.PI * (3 - Math.sqrt(5));
        const count = nodes.length;
        nodes.forEach((n, idx) => {
          const yNorm = count > 1 ? 1 - (idx / (count - 1)) * 2 : 0;
          const rSphere = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
          const theta = golden * idx;
          const sphereDist = n.kind === 'hub' ? 80 + (idx % 3) * 28 : 135 + (idx % 4) * 28;
          n.z = Math.sin(theta) * rSphere * sphereDist;
        });
      }
      alphaRef.current = Math.max(alphaRef.current, 0.92);
    } else if (mode === '2d') {
      alphaRef.current = Math.max(alphaRef.current, 0.75);
    }
  }, [mode]);

  // Handle jumping to a specific note from editor
  useEffect(() => {
    if (!focusNodeId) return;
    const targetId = `note:${focusNodeId}`;
    const node = nodesRef.current.find((n) => n.id === targetId);
    if (node) {
      setSelectedNodeId(targetId);
      if (settingsRef.current.mode === '3d') {
        orbitRef.current = {
          ...orbitRef.current,
          zoom: Math.max(1, orbitRef.current.zoom),
        };
      } else {
        panRef.current = {
          x: -node.x * panRef.current.zoom,
          y: -node.y * panRef.current.zoom,
          zoom: Math.max(1, panRef.current.zoom),
        };
      }
      alphaRef.current = Math.max(alphaRef.current, 0.4);
    }
    onClearFocusNode?.();
  }, [focusNodeId, onClearFocusNode]);

  // Re-heat simulation when sliders change
  useEffect(() => {
    alphaRef.current = Math.max(alphaRef.current, 0.85);
  }, [graphSettings.gravity, graphSettings.linkDistance]);

  // Main Canvas physics + render loop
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
        edge: style.getPropertyValue('--graph-edge').trim() || 'rgba(255,255,255,0.12)',
        accent: style.getPropertyValue('--accent').trim() || '#22C55E',
        textPrimary: style.getPropertyValue('--text-primary').trim() || '#F2F2F4',
        textMuted: style.getPropertyValue('--text-muted').trim() || '#888894',
        isDark: document.documentElement.classList.contains('dark'),
      };
    };

    let colors = readCss();
    const themeObserver = new MutationObserver(() => {
      colors = readCss();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    const tick = (nowMs: number) => {
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const settings = settingsRef.current;
      const is3D = settings.mode === '3d';
      const bgPreset = settings.background || 'solid';
      const alpha = alphaRef.current;
      const timeSec = nowMs * 0.001;
      const nodeMap = new Map<string, GraphNode>();
      for (const n of nodes) nodeMap.set(n.id, n);

      // Gentle orbit inertia damping in 3D mode
      if (is3D && !isPanningRef.current) {
        orbitRef.current.yaw += orbitVelRef.current.yaw;
        orbitRef.current.pitch = Math.max(
          -1.35,
          Math.min(1.35, orbitRef.current.pitch + orbitVelRef.current.pitch)
        );
        orbitVelRef.current.yaw *= 0.9;
        orbitVelRef.current.pitch *= 0.9;
      }

      // Physics forces (2D planar or 3D spherical)
      if (alpha > 0.008 || dragNodeRef.current) {
        const repulsion = (is3D ? 2500 : 2100) * (settings.linkDistance / 135);
        const gravity = 0.014 * settings.gravity;
        const springK = 0.028;

        // Pairwise repulsion
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dz = is3D ? b.z - a.z : 0;
            let distSq = dx * dx + dy * dy + dz * dz;
            if (distSq < 1) {
              dx = (Math.random() - 0.5) * 2;
              dy = (Math.random() - 0.5) * 2;
              dz = is3D ? (Math.random() - 0.5) * 2 : 0;
              distSq = dx * dx + dy * dy + dz * dz;
            }
            const dist = Math.sqrt(distSq);
            const force = repulsion / (distSq + 60);
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            const fz = is3D ? (dz / dist) * force : 0;
            a.vx -= fx * 0.08;
            a.vy -= fy * 0.08;
            b.vx += fx * 0.08;
            b.vy += fy * 0.08;
            if (is3D) {
              a.vz -= fz * 0.08;
              b.vz += fz * 0.08;
            }
          }
        }

        // Link springs
        for (const e of edges) {
          const s = nodeMap.get(e.source);
          const t = nodeMap.get(e.target);
          if (!s || !t) continue;
          const dx = t.x - s.x;
          const dy = t.y - s.y;
          const dz = is3D ? t.z - s.z : 0;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
          const targetLen =
            e.kind === 'task'
              ? settings.linkDistance * 0.72
              : e.kind === 'tag'
              ? settings.linkDistance * 1.05
              : settings.linkDistance;
          const diff = (dist - targetLen) * springK;
          const fx = (dx / dist) * diff;
          const fy = (dy / dist) * diff;
          const fz = is3D ? (dz / dist) * diff : 0;
          s.vx += fx;
          s.vy += fy;
          t.vx -= fx;
          t.vy -= fy;
          if (is3D) {
            s.vz += fz;
            t.vz -= fz;
          }
        }

        // Center gravity + integrate
        for (const n of nodes) {
          if (dragNodeRef.current?.id === n.id) {
            n.vx = 0;
            n.vy = 0;
            n.vz = 0;
            continue;
          }
          n.vx += -n.x * gravity;
          n.vy += -n.y * gravity;
          n.vx *= 0.84;
          n.vy *= 0.84;
          n.x += n.vx * Math.max(alpha, 0.16);
          n.y += n.vy * Math.max(alpha, 0.16);
          if (is3D) {
            n.vz += -n.z * gravity;
            n.vz *= 0.84;
            n.z += n.vz * Math.max(alpha, 0.16);
          }
        }

        alphaRef.current = dragNodeRef.current ? 0.5 : alpha * 0.985;
      }

      // Compute active neighborhood for hover dimming
      const focusId = hoveredIdRef.current || selectedIdRef.current;
      const neighbors = new Set<string>();
      if (focusId) {
        neighbors.add(focusId);
        for (const e of edges) {
          if (e.source === focusId) neighbors.add(e.target);
          if (e.target === focusId) neighbors.add(e.source);
        }
      }

      // Draw selectable background preset
      const parallaxX = is3D ? orbitRef.current.yaw * 220 : -panRef.current.x;
      const parallaxY = is3D ? orbitRef.current.pitch * 220 : -panRef.current.y;
      bgRendererRef.current.draw(
        ctx,
        bgPreset,
        width,
        height,
        { bg: colors.bg, accent: colors.accent, isDark: colors.isDark },
        timeSec,
        parallaxX,
        parallaxY
      );

      const scaleMul = settings.nodeSize;

      if (is3D) {
        const { yaw, pitch, zoom } = orbitRef.current;
        const cx = width / 2;
        const cy = height / 2;
        const projectedMap = new Map<string, ProjectedNode>();
        const projectedList: ProjectedNode[] = [];

        for (const n of nodes) {
          const p = projectPoint3D(n.x, n.y, n.z, yaw, pitch, zoom, cx, cy);
          const item: ProjectedNode = {
            node: n,
            sx: p.sx,
            sy: p.sy,
            rz: p.rz,
            scale: p.scale,
            depthT: p.depthT,
            sr: Math.max(2.2, n.radius * scaleMul * p.scale),
          };
          projectedMap.set(n.id, item);
          projectedList.push(item);
        }

        // Back-to-front painter's sort (farther nodes first)
        projectedList.sort((a, b) => b.rz - a.rz);
        projectedRef.current = projectedList;

        // 3D Edges with depth fade & connected glow
        for (const e of edges) {
          const sp = projectedMap.get(e.source);
          const tp = projectedMap.get(e.target);
          if (!sp || !tp) continue;
          const isConnected = focusId && (e.source === focusId || e.target === focusId);
          const avgDepth = (sp.depthT + tp.depthT) * 0.5;

          ctx.beginPath();
          ctx.moveTo(sp.sx, sp.sy);
          ctx.lineTo(tp.sx, tp.sy);
          ctx.lineWidth = isConnected
            ? Math.max(1.1, 1.5 * avgDepth + 0.5)
            : Math.max(0.55, 0.5 + avgDepth * 0.65);

          if (focusId) {
            if (isConnected) {
              ctx.strokeStyle =
                e.kind === 'task'
                  ? colors.accent
                  : colors.isDark
                  ? 'rgba(255, 255, 255, 0.55)'
                  : 'rgba(28, 25, 23, 0.5)';
              ctx.globalAlpha = 0.45 + avgDepth * 0.5;
            } else {
              ctx.strokeStyle = colors.edge;
              ctx.globalAlpha = 0.14 * (0.4 + avgDepth * 0.6);
            }
          } else {
            ctx.strokeStyle = colors.edge;
            ctx.globalAlpha = 0.35 + avgDepth * 0.65;
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // 3D Nodes & depth-scaled labels
        for (const item of projectedList) {
          const n = item.node;
          const isSelected = selectedIdRef.current === n.id;
          const isHovered = hoveredIdRef.current === n.id;
          const dimmed = focusId && !neighbors.has(n.id);
          const depthAlpha = 0.38 + item.depthT * 0.62;
          const nodeAlpha = dimmed ? depthAlpha * 0.22 : depthAlpha;

          // Subtle depth glow / hover halo
          if (isSelected || isHovered) {
            ctx.beginPath();
            ctx.arc(item.sx, item.sy, item.sr + 6.5, 0, Math.PI * 2);
            ctx.fillStyle = isSelected ? colors.accent : n.customColor || colors.hub;
            ctx.globalAlpha = isSelected ? 0.28 : 0.18;
            ctx.fill();
          } else if (n.kind === 'hub' && !dimmed && item.depthT > 0.45) {
            ctx.beginPath();
            ctx.arc(item.sx, item.sy, item.sr + 3.5, 0, Math.PI * 2);
            ctx.fillStyle = n.customColor || colors.hub;
            ctx.globalAlpha = (item.depthT - 0.35) * 0.14;
            ctx.fill();
          }

          ctx.globalAlpha = nodeAlpha;
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, item.sr, 0, Math.PI * 2);
          if (isSelected) {
            ctx.fillStyle = n.customColor || colors.accent;
          } else if (n.kind === 'task') {
            ctx.fillStyle = colors.accent;
          } else if (n.customColor) {
            ctx.fillStyle = n.customColor;
          } else if (n.kind === 'hub') {
            ctx.fillStyle = colors.hub;
          } else {
            ctx.fillStyle = colors.node;
          }
          ctx.fill();

          if (n.kind === 'task' && n.completed) {
            ctx.beginPath();
            ctx.arc(item.sx, item.sy, item.sr * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = colors.bg;
            ctx.fill();
          }

          const showLabel =
            (settings.showLabels && (item.depthT > 0.28 || n.kind === 'hub')) ||
            isHovered ||
            isSelected ||
            (focusId && neighbors.has(n.id));

          if (showLabel) {
            const baseFont = n.kind === 'hub' ? 12.2 : 10.8;
            const fontSize = Math.round(
              Math.max(8.5, Math.min(15, baseFont * (0.72 + item.depthT * 0.38)))
            );
            ctx.font = `${n.kind === 'hub' ? 600 : 500} ${fontSize}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle =
              n.kind === 'hub' || isHovered || isSelected
                ? colors.textPrimary
                : colors.textMuted;
            ctx.globalAlpha =
              isHovered || isSelected
                ? 1
                : dimmed
                ? 0.14
                : Math.min(1, 0.22 + item.depthT * 0.85);
            ctx.fillText(n.label, item.sx, item.sy + item.sr + 4);
          }
        }
        ctx.globalAlpha = 1;
      } else {
        // 2D Planar Mode (default)
        const { x: panX, y: panY, zoom } = panRef.current;
        ctx.save();
        ctx.translate(width / 2 + panX, height / 2 + panY);
        ctx.scale(zoom, zoom);

        // Edges
        ctx.lineWidth = Math.max(0.7, 1.0 / zoom);
        for (const e of edges) {
          const s = nodeMap.get(e.source);
          const t = nodeMap.get(e.target);
          if (!s || !t) continue;
          const isConnected = focusId && (e.source === focusId || e.target === focusId);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(t.x, t.y);
          if (focusId) {
            if (isConnected) {
              ctx.strokeStyle =
                e.kind === 'task'
                  ? colors.accent
                  : colors.isDark
                  ? 'rgba(255, 255, 255, 0.42)'
                  : 'rgba(28, 25, 23, 0.42)';
              ctx.globalAlpha = 0.85;
            } else {
              ctx.strokeStyle = colors.edge;
              ctx.globalAlpha = 0.22;
            }
          } else {
            ctx.strokeStyle = colors.edge;
            ctx.globalAlpha = 1;
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Nodes
        for (const n of nodes) {
          const isSelected = selectedIdRef.current === n.id;
          const isHovered = hoveredIdRef.current === n.id;
          const dimmed = focusId && !neighbors.has(n.id);
          const r = n.radius * scaleMul;

          ctx.globalAlpha = dimmed ? 0.18 : 1;

          if (isSelected || isHovered) {
            ctx.beginPath();
            ctx.arc(n.x, n.y, r + 6, 0, Math.PI * 2);
            ctx.fillStyle = isSelected ? colors.accent : colors.hub;
            ctx.globalAlpha = isSelected ? 0.22 : 0.12;
            ctx.fill();
            ctx.globalAlpha = 1;
          }

          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          if (isSelected) {
            ctx.fillStyle = n.customColor || colors.accent;
          } else if (n.kind === 'task') {
            ctx.fillStyle = colors.accent;
          } else if (n.customColor) {
            ctx.fillStyle = n.customColor;
          } else if (n.kind === 'hub') {
            ctx.fillStyle = colors.hub;
          } else {
            ctx.fillStyle = colors.node;
          }
          ctx.fill();

          if (n.kind === 'task' && n.completed) {
            ctx.beginPath();
            ctx.arc(n.x, n.y, r * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = colors.bg;
            ctx.fill();
          }

          const showLabel =
            (settings.showLabels && (zoom > 0.6 || n.kind === 'hub')) ||
            isHovered ||
            isSelected ||
            (focusId && neighbors.has(n.id));

          if (showLabel) {
            ctx.font =
              n.kind === 'hub'
                ? `600 ${Math.round(12 / Math.max(0.75, zoom * 0.9))}px Inter, sans-serif`
                : `500 ${Math.round(10.8 / Math.max(0.75, zoom * 0.9))}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle =
              n.kind === 'hub' || isHovered || isSelected
                ? colors.textPrimary
                : colors.textMuted;
            ctx.fillText(n.label, n.x, n.y + r + 5);
          }
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      themeObserver.disconnect();
    };
  }, []);

  // Coordinate helper: screen -> graph world space
  const screenToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { x: panX, y: panY, zoom } = panRef.current;
    return {
      x: (sx - rect.width / 2 - panX) / zoom,
      y: (sy - rect.height / 2 - panY) / zoom,
    };
  };

  const findNodeAt = (wx: number, wy: number): GraphNode | null => {
    const mul = settingsRef.current.nodeSize;
    for (let i = nodesRef.current.length - 1; i >= 0; i--) {
      const n = nodesRef.current[i];
      const hitR = n.radius * mul + 7;
      const dx = wx - n.x;
      const dy = wy - n.y;
      if (dx * dx + dy * dy <= hitR * hitR) return n;
    }
    return null;
  };

  const findNodeAt3D = (clientX: number, clientY: number): ProjectedNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const list = projectedRef.current;
    // Iterate front-to-back (closest node drawn last)
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      const hitR = p.sr + 8;
      const dx = sx - p.sx;
      const dy = sy - p.sy;
      if (dx * dx + dy * dy <= hitR * hitR) return p;
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragMovedRef.current = false;

    if (settingsRef.current.mode === '3d') {
      const hit3D = findNodeAt3D(e.clientX, e.clientY);
      if (hit3D) {
        dragNodeRef.current = hit3D.node;
        drag3DLastRef.current = { mx: e.clientX, my: e.clientY, scale: hit3D.scale };
        alphaRef.current = Math.max(alphaRef.current, 0.5);
      } else {
        isPanningRef.current = true;
        orbitVelRef.current = { yaw: 0, pitch: 0 };
        panStartRef.current = {
          mx: e.clientX,
          my: e.clientY,
          px: panRef.current.x,
          py: panRef.current.y,
          yaw: orbitRef.current.yaw,
          pitch: orbitRef.current.pitch,
        };
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = findNodeAt(world.x, world.y);

    if (hit) {
      dragNodeRef.current = hit;
      alphaRef.current = Math.max(alphaRef.current, 0.5);
    } else {
      isPanningRef.current = true;
      panStartRef.current = {
        mx: e.clientX,
        my: e.clientY,
        px: panRef.current.x,
        py: panRef.current.y,
        yaw: orbitRef.current.yaw,
        pitch: orbitRef.current.pitch,
      };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (settingsRef.current.mode === '3d') {
      if (dragNodeRef.current) {
        const dsx = e.clientX - drag3DLastRef.current.mx;
        const dsy = e.clientY - drag3DLastRef.current.my;
        if (Math.abs(dsx) > 1 || Math.abs(dsy) > 1) dragMovedRef.current = true;
        const delta = screenDeltaToWorld3D(
          dsx,
          dsy,
          drag3DLastRef.current.scale,
          orbitRef.current.yaw,
          orbitRef.current.pitch
        );
        dragNodeRef.current.x += delta.x;
        dragNodeRef.current.y += delta.y;
        dragNodeRef.current.z += delta.z;
        drag3DLastRef.current.mx = e.clientX;
        drag3DLastRef.current.my = e.clientY;
        alphaRef.current = Math.max(alphaRef.current, 0.4);
        return;
      }

      if (isPanningRef.current) {
        const dx = e.clientX - panStartRef.current.mx;
        const dy = e.clientY - panStartRef.current.my;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMovedRef.current = true;
        const nextYaw = panStartRef.current.yaw + dx * 0.0075;
        const nextPitch = Math.max(
          -1.35,
          Math.min(1.35, panStartRef.current.pitch + dy * 0.0075)
        );
        orbitVelRef.current = {
          yaw: (nextYaw - orbitRef.current.yaw) * 0.35,
          pitch: (nextPitch - orbitRef.current.pitch) * 0.35,
        };
        orbitRef.current.yaw = nextYaw;
        orbitRef.current.pitch = nextPitch;
        return;
      }

      const hit3D = findNodeAt3D(e.clientX, e.clientY);
      hoveredIdRef.current = hit3D ? hit3D.node.id : null;
      e.currentTarget.style.cursor = hit3D ? 'pointer' : 'grab';
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);

    if (dragNodeRef.current) {
      dragMovedRef.current = true;
      dragNodeRef.current.x = world.x;
      dragNodeRef.current.y = world.y;
      alphaRef.current = Math.max(alphaRef.current, 0.4);
      return;
    }

    if (isPanningRef.current) {
      dragMovedRef.current = true;
      panRef.current = {
        ...panRef.current,
        x: panStartRef.current.px + (e.clientX - panStartRef.current.mx),
        y: panStartRef.current.py + (e.clientY - panStartRef.current.my),
      };
      return;
    }

    const hit = findNodeAt(world.x, world.y);
    hoveredIdRef.current = hit ? hit.id : null;
    e.currentTarget.style.cursor = hit ? 'pointer' : 'grab';
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const dragged = dragNodeRef.current;
    const moved = dragMovedRef.current;

    if (dragged && !moved) {
      setSelectedNodeId(dragged.id);
    } else if (!dragged && !moved) {
      setSelectedNodeId(null);
    }

    dragNodeRef.current = null;
    isPanningRef.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;

    if (settingsRef.current.mode === '3d') {
      orbitRef.current.zoom = Math.min(2.6, Math.max(0.4, orbitRef.current.zoom * factor));
      return;
    }

    const prevZoom = panRef.current.zoom;
    const nextZoom = Math.min(2.8, Math.max(0.32, prevZoom * factor));
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    const ratio = nextZoom / prevZoom;
    panRef.current = {
      x: cx - (cx - panRef.current.x) * ratio,
      y: cy - (cy - panRef.current.y) * ratio,
      zoom: nextZoom,
    };
  };

  const resetView = () => {
    panRef.current = { x: 0, y: 0, zoom: 1 };
    orbitRef.current = { yaw: 0.35, pitch: 0.22, zoom: 1 };
    orbitVelRef.current = { yaw: 0, pitch: 0 };
    alphaRef.current = 1;
  };

  // Selected entity for slide-over drawer
  const selectedNote =
    selectedNodeId?.startsWith('note:')
      ? notes.find((n) => `note:${n.id}` === selectedNodeId) || null
      : null;
  const selectedTask =
    selectedNodeId?.startsWith('task:')
      ? tasks.find((t) => `task:${t.id}` === selectedNodeId) || null
      : null;
  const selectedTag =
    selectedNodeId?.startsWith('tag:') ? selectedNodeId.slice(4) : null;

  const tagNotes = useMemo(() => {
    if (!selectedTag) return [];
    const norm = selectedTag.trim().replace(/^#+/, '').toLowerCase();
    return notes.filter((n) =>
      extractTags(n.content).some(
        (t) => t.toLowerCase() === norm || t.toLowerCase().startsWith(norm + '/')
      )
    );
  }, [selectedTag, notes]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          hoveredIdRef.current = null;
        }}
        onWheel={handleWheel}
      />

      {/* Centered empty state when no notes or tasks exist */}
      {notes.length === 0 && tasks.length === 0 && (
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
              <Network className="h-5 w-5" />
            </div>
            <h3
              className="text-[16px] font-semibold mb-1.5"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.graph.emptyTitle}
            </h3>
            <p
              className="text-[13.5px] leading-relaxed mb-5"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.graph.emptySubtitle}
            </p>
            {onCreateFirstNote && (
              <button
                type="button"
                onClick={onCreateFirstNote}
                className="rounded-md px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                {t.graph.createFirstNote}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Minimal Bottom-Left Legend */}
      <div
        className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-4 rounded-md px-3 py-2 text-[11.5px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <span className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: 'var(--graph-hub)' }}
          />
          {t.graph.legendHub}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--graph-node)' }}
          />
          {t.graph.legendNote}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
          {t.graph.legendTask}
        </span>
      </div>

      {/* Top-Left Floating Controls Button & Popover */}
      <div className="absolute top-4 left-4 right-4 z-10 flex flex-col gap-2 pointer-events-none">
        <div className="flex max-w-full items-center gap-1.5 pointer-events-auto">
          <div
            ref={controlsScrollRef}
            className="flex min-w-0 items-center gap-1.5 flex-nowrap scroll-x-thin"
          >
          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            className="flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors cursor-pointer"
            style={{
              backgroundColor: controlsOpen ? 'var(--bg-elevated)' : 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            {t.graph.controls}
          </button>

          {/* Compact 2D | 3D toggle pill */}
          <div
            className="inline-flex h-8 shrink-0 items-center rounded-md p-0.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            role="group"
            aria-label={t.graph.modeToggleLabel}
          >
            {(['2d', '3d'] as GraphMode[]).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateGraphSettings({ mode: m })}
                  className="h-full rounded px-2.5 text-[11.5px] font-semibold tracking-wide transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                  aria-pressed={active}
                >
                  {m === '2d' ? t.graph.mode2d : t.graph.mode3d}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (settingsRef.current.mode === '3d') {
                orbitRef.current.zoom = Math.min(2.6, orbitRef.current.zoom * 1.2);
              } else {
                panRef.current = {
                  ...panRef.current,
                  zoom: Math.min(2.8, panRef.current.zoom * 1.2),
                };
              }
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title={t.common.zoomIn}
            aria-label={t.common.zoomIn}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (settingsRef.current.mode === '3d') {
                orbitRef.current.zoom = Math.max(0.4, orbitRef.current.zoom * 0.82);
              } else {
                panRef.current = {
                  ...panRef.current,
                  zoom: Math.max(0.32, panRef.current.zoom * 0.82),
                };
              }
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title={t.common.zoomOut}
            aria-label={t.common.zoomOut}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title={t.common.resetView}
            aria-label={t.common.resetView}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          </div>

          {/* Subtle quick navigation controls hint (kept outside scroll container so tooltip never clips) */}
          <div className="relative group shrink-0">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-md opacity-70 hover:opacity-100 transition-opacity cursor-help"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
              title={mode === '3d' ? t.graph.controlsHint3D : t.graph.controlsHint}
              aria-label={mode === '3d' ? t.graph.controlsHint3D : t.graph.controlsHint}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
            <div
              className="pointer-events-none absolute top-full right-0 sm:left-0 sm:right-auto mt-1.5 w-max max-w-[min(320px,calc(100vw-3rem))] rounded-md px-2.5 py-1.5 text-[11.5px] leading-snug opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 z-20"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              {mode === '3d' ? t.graph.controlsHint3D : t.graph.controlsHint}
            </div>
          </div>
        </div>

        {controlsOpen && (
          <div
            className="pointer-events-auto w-[min(268px,calc(100%-0.5rem))] rounded-md p-3.5 space-y-3.5 shadow-xl animate-fade-scale"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div>
              <div className="mb-1 flex justify-between text-[12px]">
                <span style={{ color: 'var(--text-secondary)' }}>{t.graph.gravity}</span>
                <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {graphSettings.gravity.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.4}
                step={0.05}
                value={graphSettings.gravity}
                onChange={(e) =>
                  onUpdateGraphSettings({ gravity: parseFloat(e.target.value) })
                }
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[12px]">
                <span style={{ color: 'var(--text-secondary)' }}>{t.graph.linkDistance}</span>
                <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {Math.round(graphSettings.linkDistance)}px
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={240}
                step={5}
                value={graphSettings.linkDistance}
                onChange={(e) =>
                  onUpdateGraphSettings({ linkDistance: parseFloat(e.target.value) })
                }
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[12px]">
                <span style={{ color: 'var(--text-secondary)' }}>{t.graph.nodeSize}</span>
                <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {graphSettings.nodeSize.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.1}
                value={graphSettings.nodeSize}
                onChange={(e) =>
                  onUpdateGraphSettings({ nodeSize: parseFloat(e.target.value) })
                }
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>

            <div
              className="pt-2 space-y-2"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <label className="flex items-center justify-between text-[12.5px] cursor-pointer">
                <span style={{ color: 'var(--text-secondary)' }}>{t.graph.showLabels}</span>
                <input
                  type="checkbox"
                  checked={graphSettings.showLabels}
                  onChange={(e) =>
                    onUpdateGraphSettings({ showLabels: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between text-[12.5px] cursor-pointer">
                <span style={{ color: 'var(--text-secondary)' }}>{t.graph.showTagHubs}</span>
                <input
                  type="checkbox"
                  checked={graphSettings.showTagHubs}
                  onChange={(e) =>
                    onUpdateGraphSettings({ showTagHubs: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between text-[12.5px] cursor-pointer">
                <span style={{ color: 'var(--text-secondary)' }}>{t.graph.incompleteTasksOnly}</span>
                <input
                  type="checkbox"
                  checked={graphSettings.incompleteTasksOnly}
                  onChange={(e) =>
                    onUpdateGraphSettings({ incompleteTasksOnly: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Slide-over Side Drawer when any Node is clicked */}
      {(selectedNote || selectedTask || selectedTag) && (
        <aside
          className="absolute top-0 right-0 z-20 flex h-full w-[360px] max-w-[92%] flex-col shadow-2xl animate-drawer-in"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderLeft: '1px solid var(--border-strong)',
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {selectedNote
                ? selectedNote.isHub
                  ? t.graph.drawerHubNote
                  : t.graph.drawerNote
                : selectedTask
                ? t.graph.drawerTask
                : t.graph.drawerTagHub}
            </span>
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              className="flex h-7 w-7 items-center justify-center rounded-md hover:opacity-100 opacity-70 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              aria-label={t.graph.closeDrawer}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {selectedNote && (
            <div className="flex flex-1 flex-col min-h-0 p-4 gap-3">
              <input
                type="text"
                value={selectedNote.title}
                onChange={(e) =>
                  onUpdateNote(selectedNote.id, { title: e.target.value })
                }
                className="w-full bg-transparent text-[17px] font-semibold outline-none"
                style={{ color: 'var(--text-primary)' }}
                placeholder={t.notes.noteTitlePlaceholder}
              />
              <textarea
                value={selectedNote.content}
                onChange={(e) =>
                  onUpdateNote(selectedNote.id, { content: e.target.value })
                }
                className="flex-1 w-full resize-none rounded-md p-3 font-mono text-[12.5px] leading-[1.6] outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-[12.5px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedNote.isHub)}
                    onChange={(e) =>
                      onUpdateNote(selectedNote.id, { isHub: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  <span style={{ color: 'var(--text-secondary)' }}>{t.graph.majorHubNode}</span>
                </label>
                <button
                  type="button"
                  onClick={() => onOpenNoteInEditor(selectedNote.id)}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-text)',
                  }}
                >
                  {t.graph.openEditor}
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {selectedTask && (
            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleTask(selectedTask.id)}
                  className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] cursor-pointer"
                  style={{
                    backgroundColor: selectedTask.completed
                      ? 'var(--accent)'
                      : 'transparent',
                    border: selectedTask.completed
                      ? '1px solid var(--accent)'
                      : '1.5px solid var(--border-strong)',
                    color: 'var(--accent-text)',
                  }}
                >
                  {selectedTask.completed && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                </button>
                <input
                  type="text"
                  value={selectedTask.title}
                  onChange={(e) =>
                    onUpdateTask(selectedTask.id, { title: e.target.value })
                  }
                  className="w-full bg-transparent text-[15px] font-semibold outline-none"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <label
                    className="mb-1 block text-[11.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.graph.dueDate}
                  </label>
                  <input
                    type="date"
                    value={selectedTask.dueDate}
                    onChange={(e) =>
                      onUpdateTask(selectedTask.id, { dueDate: e.target.value })
                    }
                    className="w-full rounded-md px-2.5 py-1.5 text-[13px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="mb-1 block text-[11.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.graph.priority}
                  </label>
                  <select
                    value={selectedTask.priority}
                    onChange={(e) =>
                      onUpdateTask(selectedTask.id, {
                        priority: e.target.value as Task['priority'],
                      })
                    }
                    className="w-full rounded-md px-2.5 py-1.5 text-[13px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="low">{t.graph.priorityLow}</option>
                    <option value="medium">{t.graph.priorityMedium}</option>
                    <option value="high">{t.graph.priorityHigh}</option>
                  </select>
                </div>
                {selectedTask.linkedNoteId && (
                  <button
                    type="button"
                    onClick={() => onOpenNoteInEditor(selectedTask.linkedNoteId!)}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-[13px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--accent)',
                    }}
                  >
                    <span className="truncate">
                      {notes.find((n) => n.id === selectedTask.linkedNoteId)?.title ||
                        t.graph.openLinkedNote}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          )}

          {selectedTag && (
            <div className="flex-1 p-4 overflow-y-auto">
              <h3
                className="text-[18px] font-semibold mb-1"
                style={{ color: 'var(--text-primary)' }}
              >
                #{selectedTag}
              </h3>
              <p className="text-[12.5px] mb-4" style={{ color: 'var(--text-muted)' }}>
                {t.graph.connectedNotesCount(tagNotes.length)}
              </p>
              <div className="space-y-1.5">
                {tagNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNodeId(`note:${note.id}`)}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition-colors hover:opacity-90 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="truncate">{note.title}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0 opacity-60"
                      style={{ color: 'var(--text-muted)' }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
};
