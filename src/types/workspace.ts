export type AppSection = 'notes' | 'graph-board' | 'tasks' | 'trash' | 'settings';
export type GraphBoardMode = 'graph' | 'board';
export type EditorMode = 'edit' | 'split' | 'preview';
export type TaskFilterView = 'today' | 'upcoming' | 'all';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ThemePresetId = 'obsidian' | 'bear-light' | 'midnight' | 'cyberpunk';
export type UIDensity = 'compact' | 'spacious';
export type BoardBackground = 'dots' | 'lines' | 'blank';
export type GraphMode = '2d' | '3d';
export type GraphBackground = 'solid' | 'starfield' | 'code-rain' | 'grid';
export type BoardCardKind = 'note' | 'checklist' | 'sticky' | 'image' | 'frame';
export type BoardCardColor = 'default' | 'green' | 'blue' | 'amber' | 'red';
export type StickyTone = 'amber' | 'sage' | 'slate' | 'rose';
export type Locale = 'ru' | 'en';
export type SplitPaneKind = 'note' | 'graph' | 'tasks';

export interface Note {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  isHub?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  linkedNoteId?: string;
  linkedCardId?: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface BoardCard {
  id: string;
  kind: BoardCardKind;
  title: string;
  body: string;
  x: number;
  y: number;
  width: number;
  height: number;
  linkedNoteId?: string;
  checklist?: ChecklistItem[];
  tone?: StickyTone;
  cardColor?: BoardCardColor;
  groupId?: string | null;
  imageSrc?: string;
  updatedAt: string;
}

export interface BoardEdge {
  id: string;
  fromCardId: string;
  toCardId: string;
  label?: string;
}

export interface BoardState {
  cards: BoardCard[];
  edges: BoardEdge[];
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };
}

export interface TagColorGroup {
  id: string;
  tag: string; // normalized lowercase without '#'
  color: string; // hex color
}

export interface TrashItem {
  id: string;
  kind: 'note' | 'task';
  deletedAt: string;
  note?: Note;
  task?: Task;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  noteCount: number;
  taskCount: number;
  data: WorkspaceData;
}

export interface GraphSettings {
  gravity: number;       // 0.1 - 1.5
  linkDistance: number;  // 60 - 240
  nodeSize: number;      // 0.6 - 1.8
  showLabels: boolean;
  showTagHubs: boolean;
  incompleteTasksOnly: boolean;
  mode?: GraphMode;
  background?: GraphBackground;
}

export interface AppearanceSettings {
  themePreset: ThemePresetId;
  accentColor: string;
  density: UIDensity;
  editorFontSize: number; // 13 - 20
  boardBackground: BoardBackground;
  language: Locale;
}

export interface WorkspaceData {
  version: number;
  notes: Note[];
  tasks: Task[];
  trash: TrashItem[];
  board: BoardState;
  graphSettings: GraphSettings;
  tagColorGroups: TagColorGroup[];
  appearance: AppearanceSettings;
  lastSavedAt: string;
}
