import { Locale, WorkspaceData } from '../types/workspace';

export function getOffsetDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyWorkspace(locale: Locale = 'ru'): WorkspaceData {
  const now = new Date().toISOString();
  return {
    version: 2,
    notes: [],
    tasks: [],
    trash: [],
    board: {
      viewport: { x: 0, y: 0, zoom: 1 },
      cards: [],
      edges: [],
    },
    graphSettings: {
      gravity: 0.45,
      linkDistance: 135,
      nodeSize: 1.0,
      showLabels: true,
      showTagHubs: true,
      incompleteTasksOnly: false,
      mode: '2d',
      background: 'solid',
    },
    tagColorGroups: [],
    appearance: {
      themePreset: 'obsidian',
      accentColor: '#22C55E',
      density: 'spacious',
      editorFontSize: 15,
      boardBackground: 'dots',
      language: locale,
    },
    lastSavedAt: now,
  };
}
