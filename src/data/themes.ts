import { AppearanceSettings, ThemePresetId } from '../types/workspace';

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  description: string;
  isDark: boolean;
  defaultAccent: string;
  vars: {
    '--bg-canvas': string;
    '--bg-surface': string;
    '--bg-elevated': string;
    '--bg-hover': string;
    '--bg-active': string;
    '--border-subtle': string;
    '--border-strong': string;
    '--text-primary': string;
    '--text-secondary': string;
    '--text-muted': string;
    '--graph-bg': string;
    '--graph-hub': string;
    '--graph-node': string;
    '--graph-edge': string;
    '--board-grid': string;
  };
  swatches: [string, string, string];
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetDefinition> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Dark',
    description: 'Deep graphite canvas with subtle borders and crisp green accents.',
    isDark: true,
    defaultAccent: '#22C55E',
    vars: {
      '--bg-canvas': '#121214',
      '--bg-surface': '#1A1A1E',
      '--bg-elevated': '#232329',
      '--bg-hover': 'rgba(255, 255, 255, 0.05)',
      '--bg-active': 'rgba(255, 255, 255, 0.09)',
      '--border-subtle': 'rgba(255, 255, 255, 0.08)',
      '--border-strong': 'rgba(255, 255, 255, 0.15)',
      '--text-primary': '#F2F2F4',
      '--text-secondary': '#A1A1AA',
      '--text-muted': '#71717A',
      '--graph-bg': '#121214',
      '--graph-hub': '#F4F4F5',
      '--graph-node': '#787882',
      '--graph-edge': 'rgba(255, 255, 255, 0.12)',
      '--board-grid': 'rgba(255, 255, 255, 0.10)',
    },
    swatches: ['#121214', '#1A1A1E', '#22C55E'],
  },
  'bear-light': {
    id: 'bear-light',
    name: 'Bear Light',
    description: 'Warm paper-like writing surface inspired by classic editorial notebooks.',
    isDark: false,
    defaultAccent: '#C2410C',
    vars: {
      '--bg-canvas': '#FBF9F5',
      '--bg-surface': '#F3EFE7',
      '--bg-elevated': '#FFFFFF',
      '--bg-hover': 'rgba(28, 25, 23, 0.045)',
      '--bg-active': 'rgba(28, 25, 23, 0.08)',
      '--border-subtle': 'rgba(28, 25, 23, 0.09)',
      '--border-strong': 'rgba(28, 25, 23, 0.16)',
      '--text-primary': '#1C1917',
      '--text-secondary': '#57534E',
      '--text-muted': '#78716C',
      '--graph-bg': '#F7F3EC',
      '--graph-hub': '#1C1917',
      '--graph-node': '#8E8880',
      '--graph-edge': 'rgba(28, 25, 23, 0.13)',
      '--board-grid': 'rgba(28, 25, 23, 0.13)',
    },
    swatches: ['#FBF9F5', '#F3EFE7', '#C2410C'],
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Blue',
    description: 'Cool slate-navy workspace balanced for late-night reading and planning.',
    isDark: true,
    defaultAccent: '#38BDF8',
    vars: {
      '--bg-canvas': '#0B1120',
      '--bg-surface': '#111A2E',
      '--bg-elevated': '#18243E',
      '--bg-hover': 'rgba(148, 163, 184, 0.08)',
      '--bg-active': 'rgba(148, 163, 184, 0.14)',
      '--border-subtle': 'rgba(148, 163, 184, 0.12)',
      '--border-strong': 'rgba(148, 163, 184, 0.22)',
      '--text-primary': '#F1F5F9',
      '--text-secondary': '#94A3B8',
      '--text-muted': '#64748B',
      '--graph-bg': '#0B1120',
      '--graph-hub': '#F1F5F9',
      '--graph-node': '#64748B',
      '--graph-edge': 'rgba(148, 163, 184, 0.16)',
      '--board-grid': 'rgba(148, 163, 184, 0.14)',
    },
    swatches: ['#0B1120', '#111A2E', '#38BDF8'],
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk Accent',
    description: 'High-contrast carbon base with electric lime-cyan signal highlights.',
    isDark: true,
    defaultAccent: '#00F5D4',
    vars: {
      '--bg-canvas': '#0D0D12',
      '--bg-surface': '#15151E',
      '--bg-elevated': '#1E1E2B',
      '--bg-hover': 'rgba(255, 255, 255, 0.06)',
      '--bg-active': 'rgba(0, 245, 212, 0.10)',
      '--border-subtle': 'rgba(255, 255, 255, 0.09)',
      '--border-strong': 'rgba(0, 245, 212, 0.26)',
      '--text-primary': '#F4F4F8',
      '--text-secondary': '#A3A3B8',
      '--text-muted': '#707089',
      '--graph-bg': '#0D0D12',
      '--graph-hub': '#FFFFFF',
      '--graph-node': '#6D6D84',
      '--graph-edge': 'rgba(0, 245, 212, 0.15)',
      '--board-grid': 'rgba(0, 245, 212, 0.13)',
    },
    swatches: ['#0D0D12', '#15151E', '#00F5D4'],
  },
};

export const ACCENT_SWATCHES = [
  '#22C55E', // Emerald green (reference)
  '#38BDF8', // Sky blue
  '#F59E0B', // Amber
  '#C2410C', // Bear terracotta
  '#E11D48', // Rose
  '#A855F7', // Violet
  '#00F5D4', // Cyan mint
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 34, g: 197, b: 94 };
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function getContrastText(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#0B0F0C' : '#FFFFFF';
}

export function applyThemeToDocument(appearance: AppearanceSettings): void {
  const preset = THEME_PRESETS[appearance.themePreset] || THEME_PRESETS.obsidian;
  const root = document.documentElement;

  if (preset.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.colorScheme = preset.isDark ? 'dark' : 'light';

  Object.entries(preset.vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });

  const { r, g, b } = hexToRgb(appearance.accentColor);
  root.style.setProperty('--accent', appearance.accentColor);
  root.style.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, ${preset.isDark ? 0.16 : 0.12})`);
  root.style.setProperty('--accent-text', getContrastText(appearance.accentColor));
  root.style.setProperty('--editor-font-size', `${appearance.editorFontSize}px`);
}
