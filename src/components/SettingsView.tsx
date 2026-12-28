import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  FileArchive,
  History,
  Languages,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ACCENT_SWATCHES, THEME_PRESETS } from '../data/themes';
import { useTranslation } from '../lib/i18n';
import {
  createBackupSnapshot,
  exportAllNotesAsZip,
  exportWorkspaceJSON,
  listBackups,
  parseImportedWorkspaceJSON,
  storage,
} from '../lib/storage';
import {
  AppearanceSettings,
  BackupSnapshot,
  BoardBackground,
  GraphBackground,
  GraphSettings,
  Locale,
  TagColorGroup,
  ThemePresetId,
  UIDensity,
  WorkspaceData,
} from '../types/workspace';
import { normalizeTagInput } from '../utils/tagColors';
import { DataStorageCard } from './DataStorageCard';
import { HelpWikiSection } from './HelpWikiSection';

interface SettingsViewProps {
  workspace: WorkspaceData;
  onUpdateAppearance: (patch: Partial<AppearanceSettings>) => void;
  onChangeLanguage: (locale: Locale) => void;
  onApplyThemePreset: (preset: ThemePresetId) => void;
  onUpdateGraphSettings: (patch: Partial<GraphSettings>) => void;
  onUpdateTagColorGroups: (groups: TagColorGroup[]) => void;
  onImportWorkspace: (data: WorkspaceData) => void;
  onResetWorkspace: () => void;
  onOpenTrash: () => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  workspace,
  onUpdateAppearance,
  onChangeLanguage,
  onApplyThemePreset,
  onUpdateGraphSettings,
  onUpdateTagColorGroups,
  onImportWorkspace,
  onResetWorkspace,
  onOpenTrash,
  onNotify,
}) => {
  const { t, locale } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [settingsTab, setSettingsTab] = useState<'general' | 'wiki'>('general');
  const [confirmReset, setConfirmReset] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [newTagColor, setNewTagColor] = useState('#22C55E');
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>([]);
  const { appearance, graphSettings } = workspace;
  const tagColorGroups = workspace.tagColorGroups || [];

  useEffect(() => {
    let active = true;
    void listBackups().then((list) => {
      if (active) setSnapshots(list);
    });
    return () => {
      active = false;
    };
  }, [workspace.lastSavedAt]);

  const handleCreateSnapshot = async () => {
    const next = await createBackupSnapshot(workspace);
    setSnapshots(next);
    onNotify(t.backups.snapshotCreatedToast);
  };

  const formatSnapshotTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso.slice(0, 19).replace('T', ' ');
    }
  };

  const handleAddTagColor = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = normalizeTagInput(newTagInput);
    if (!tag) return;
    const existingIdx = tagColorGroups.findIndex((g) => normalizeTagInput(g.tag) === tag);
    if (existingIdx >= 0) {
      const next = tagColorGroups.map((g, idx) =>
        idx === existingIdx ? { ...g, tag, color: newTagColor } : g
      );
      onUpdateTagColorGroups(next);
      onNotify(t.tagColors.duplicateToast);
    } else {
      onUpdateTagColorGroups([...tagColorGroups, { id: `tc-${Date.now()}`, tag, color: newTagColor }]);
    }
    setNewTagInput('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedWorkspaceJSON(String(reader.result || ''));
      if (parsed) {
        onImportWorkspace(parsed);
        onNotify(t.settings.restoreSuccessToast);
      } else {
        onNotify(t.settings.restoreErrorToast);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportZip = async () => {
    setIsZipping(true);
    try {
      await exportAllNotesAsZip(workspace.notes);
      onNotify(t.settings.zipExportedToast(workspace.notes.length));
    } catch {
      onNotify(t.settings.zipErrorToast);
    } finally {
      setIsZipping(false);
    }
  };

  const densityLabels: Record<UIDensity, string> = {
    compact: t.settings.densityCompact,
    spacious: t.settings.densitySpacious,
  };

  const bgLabels: Record<BoardBackground, string> = {
    dots: t.settings.bgDots,
    lines: t.settings.bgLines,
    blank: t.settings.bgBlank,
  };

  return (
    <div
      className="flex h-full w-full min-w-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <header
        className="flex h-[52px] shrink-0 items-center justify-between gap-4 px-6"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-4 min-w-0">
          <h1
            className="text-[15px] font-semibold whitespace-nowrap shrink-0"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.settings.title}
          </h1>

          <div
            className="flex items-center rounded-md p-0.5 shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setSettingsTab('general')}
              className="rounded px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: settingsTab === 'general' ? 'var(--bg-active)' : 'transparent',
                color: settingsTab === 'general' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {t.wiki.tabSettings}
            </button>
            <button
              type="button"
              onClick={() => setSettingsTab('wiki')}
              className="flex items-center gap-1.5 rounded px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: settingsTab === 'wiki' ? 'var(--bg-active)' : 'transparent',
                color: settingsTab === 'wiki' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              {t.wiki.tabWiki}
            </button>
          </div>
        </div>

        <span className="hidden md:inline text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {storage.mode === 'tauri' ? t.settings.storageTauri : t.settings.storageBrowser}
        </span>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-7">
        <div className="mx-auto max-w-[820px] space-y-8 pb-12">
          {settingsTab === 'wiki' ? (
            <HelpWikiSection />
          ) : (
          <>
          {/* Language Switcher (Русский / English) */}
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2
                className="flex items-center gap-2 text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                <Languages className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                {t.settings.languageTitle}
              </h2>
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.settings.languageDesc}
              </p>
            </div>

            <div
              className="inline-flex rounded-md p-0.5 shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              role="group"
              aria-label={t.settings.languageTitle}
            >
              {(
                [
                  { id: 'ru', label: t.settings.languageRu },
                  { id: 'en', label: t.settings.languageEn },
                ] as { id: Locale; label: string }[]
              ).map((lang) => {
                const active = (appearance.language || 'ru') === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      if (!active) onChangeLanguage(lang.id);
                    }}
                    className="rounded px-4 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--bg-active)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

          {/* Theme Presets */}
          <section className="space-y-3">
            <div>
              <h2
                className="text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.settings.themePresetsTitle}
              </h2>
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.settings.themePresetsDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.values(THEME_PRESETS).map((preset) => {
                const active = appearance.themePreset === preset.id;
                const localized = t.themes[preset.id];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyThemePreset(preset.id)}
                    className="flex items-start justify-between gap-3 rounded-lg p-4 text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: active
                        ? '1.5px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="text-[13.5px] font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {localized.name}
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                        )}
                      </div>
                      <p
                        className="text-[12px] leading-snug"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {localized.description}
                      </p>
                    </div>
                    <div className="flex shrink-0 -space-x-1.5 pt-0.5">
                      {preset.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-5 w-5 rounded-full"
                          style={{
                            backgroundColor: hex,
                            border: '1px solid rgba(128,128,128,0.35)',
                          }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

          {/* Manual Appearance Controls */}
          <section className="space-y-5">
            <div>
              <h2
                className="text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.settings.appearanceTitle}
              </h2>
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.settings.appearanceDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Accent Color */}
              <div className="space-y-2">
                <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t.settings.accentColor}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_SWATCHES.map((hex) => {
                    const selected =
                      appearance.accentColor.toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateAppearance({ accentColor: hex })}
                        className="flex h-7 w-7 items-center justify-center rounded-full cursor-pointer"
                        style={{
                          backgroundColor: hex,
                          outline: selected ? '2px solid var(--text-primary)' : 'none',
                          outlineOffset: 2,
                        }}
                        aria-label={t.settings.setAccentLabel(hex)}
                      >
                        {selected && <Check className="h-3.5 w-3.5 text-black/80 stroke-[2.8]" />}
                      </button>
                    );
                  })}
                  <label
                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <input
                      type="color"
                      value={appearance.accentColor}
                      onChange={(e) =>
                        onUpdateAppearance({ accentColor: e.target.value })
                      }
                      className="h-4 w-5 cursor-pointer bg-transparent border-0 p-0"
                    />
                    <span className="font-mono text-[11px] uppercase">
                      {appearance.accentColor}
                    </span>
                  </label>
                </div>
              </div>

              {/* UI Density */}
              <div className="space-y-2">
                <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t.settings.uiDensity}
                </span>
                <div
                  className="inline-flex rounded-md p-0.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {(['compact', 'spacious'] as UIDensity[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateAppearance({ density: d })}
                      className="rounded px-4 py-1.5 text-[12.5px] font-medium cursor-pointer"
                      style={{
                        backgroundColor:
                          appearance.density === d ? 'var(--bg-active)' : 'transparent',
                        color:
                          appearance.density === d
                            ? 'var(--text-primary)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {densityLabels[d]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editor Font Size */}
              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {t.settings.editorFontSize}
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {appearance.editorFontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={13}
                  max={20}
                  step={1}
                  value={appearance.editorFontSize}
                  onChange={(e) =>
                    onUpdateAppearance({
                      editorFontSize: parseInt(e.target.value, 10),
                    })
                  }
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              {/* Board Background */}
              <div className="space-y-2">
                <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t.settings.boardBackground}
                </span>
                <div
                  className="inline-flex rounded-md p-0.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {(['dots', 'lines', 'blank'] as BoardBackground[]).map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => onUpdateAppearance({ boardBackground: bg })}
                      className="rounded px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer"
                      style={{
                        backgroundColor:
                          appearance.boardBackground === bg
                            ? 'var(--bg-active)'
                            : 'transparent',
                        color:
                          appearance.boardBackground === bg
                            ? 'var(--text-primary)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {bgLabels[bg]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <div className="h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

          {/* Network Graph Settings */}
          <section className="space-y-5">
            <div>
              <h2
                className="text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.settings.graphTitle}
              </h2>
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.settings.graphDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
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

              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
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

              <div className="space-y-2">
                <div className="flex justify-between text-[13px]">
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
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={graphSettings.showLabels}
                  onChange={(e) =>
                    onUpdateGraphSettings({ showLabels: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
                <span style={{ color: 'var(--text-primary)' }}>{t.settings.showLabels}</span>
              </label>

              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={graphSettings.showTagHubs}
                  onChange={(e) =>
                    onUpdateGraphSettings({ showTagHubs: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
                <span style={{ color: 'var(--text-primary)' }}>{t.settings.showTagHubs}</span>
              </label>

              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={graphSettings.incompleteTasksOnly}
                  onChange={(e) =>
                    onUpdateGraphSettings({ incompleteTasksOnly: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
                <span style={{ color: 'var(--text-primary)' }}>{t.settings.incompleteOnly}</span>
              </label>
            </div>

            {/* Graph Background Selector */}
            <div className="space-y-2.5 pt-2">
              <div>
                <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t.settings.graphBackground}
                </span>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {t.settings.graphBackgroundDesc}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'solid', label: t.settings.graphBgSolid },
                    { id: 'starfield', label: t.settings.graphBgStarfield },
                    { id: 'code-rain', label: t.settings.graphBgCodeRain },
                    { id: 'grid', label: t.settings.graphBgGrid },
                  ] as { id: GraphBackground; label: string }[]
                ).map((preset) => {
                  const selected = (graphSettings.background || 'solid') === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateGraphSettings({ background: preset.id })}
                      className="group relative flex flex-col overflow-hidden rounded-lg text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      }}
                      aria-pressed={selected}
                    >
                      {/* Lightweight pure-CSS mini preview swatch */}
                      <div
                        className="relative h-12 w-full overflow-hidden"
                        style={{ backgroundColor: 'var(--graph-bg)' }}
                      >
                        {preset.id === 'starfield' && (
                          <div
                            className="absolute inset-0 opacity-85"
                            style={{
                              backgroundImage:
                                'radial-gradient(1px 1px at 14% 28%, rgba(148,163,184,0.9) 50%, transparent 100%), radial-gradient(1.5px 1.5px at 38% 68%, rgba(148,163,184,0.75) 50%, transparent 100%), radial-gradient(1px 1px at 64% 22%, var(--accent) 50%, transparent 100%), radial-gradient(1.2px 1.2px at 82% 58%, rgba(148,163,184,0.85) 50%, transparent 100%), radial-gradient(1px 1px at 26% 80%, rgba(148,163,184,0.6) 50%, transparent 100%), radial-gradient(1px 1px at 54% 44%, rgba(148,163,184,0.75) 50%, transparent 100%), radial-gradient(1px 1px at 90% 24%, rgba(148,163,184,0.65) 50%, transparent 100%)',
                            }}
                          />
                        )}
                        {preset.id === 'code-rain' && (
                          <div
                            className="absolute inset-0 flex justify-around px-1.5 pt-0.5 font-mono text-[8.5px] leading-[10px] select-none opacity-45"
                            style={{ color: 'var(--accent)' }}
                          >
                            <span>0<br />1<br />A<br />7</span>
                            <span className="mt-1.5">F<br />0<br />#<br />3</span>
                            <span>1<br />9<br />E<br />0</span>
                            <span className="mt-1">:<br />1<br />C<br />4</span>
                            <span>0<br />[<br />8<br />1</span>
                          </div>
                        )}
                        {preset.id === 'grid' && (
                          <div
                            className="absolute inset-0 opacity-75"
                            style={{
                              backgroundImage:
                                'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
                              backgroundSize: '14px 14px',
                            }}
                          />
                        )}
                        {/* Tiny node cluster cue */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: 'var(--accent)' }}
                          />
                        </div>
                        {selected && (
                          <span
                            className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <span
                        className="px-2.5 py-1.5 text-[12px] font-medium truncate"
                        style={{
                          color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <div className="h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

          {/* Tag Color Groups */}
          <section className="space-y-4">
            <div>
              <h2
                className="flex items-center gap-2 text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                <Palette className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                {t.tagColors.sectionTitle}
              </h2>
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.tagColors.sectionDesc}
              </p>
            </div>

            <form onSubmit={handleAddTagColor} className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                placeholder={t.tagColors.tagPlaceholder}
                className="w-[190px] rounded-md px-3 py-1.5 text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <label
                className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[12px] cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="h-4 w-5 cursor-pointer bg-transparent border-0 p-0"
                />
                <span className="font-mono text-[11px] uppercase">{newTagColor}</span>
              </label>
              <button
                type="submit"
                disabled={!newTagInput.trim()}
                className="flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-medium transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                {t.tagColors.addButton}
              </button>
            </form>

            {tagColorGroups.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                {t.tagColors.emptyHint}
              </p>
            ) : (
              <div className="space-y-2">
                {tagColorGroups.map((group) => (
                  <div
                    key={group.tag}
                    className="flex items-center justify-between gap-3 rounded-lg px-3.5 py-2"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: group.color }}
                      />
                      <span
                        className="text-[13px] font-medium truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        #{group.tag}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="color"
                          value={group.color}
                          onChange={(e) => {
                            const nextColor = e.target.value;
                            onUpdateTagColorGroups(
                              tagColorGroups.map((g) =>
                                normalizeTagInput(g.tag) === normalizeTagInput(group.tag)
                                  ? { ...g, color: nextColor }
                                  : g
                              )
                            );
                          }}
                          className="h-4 w-5 cursor-pointer bg-transparent border-0 p-0"
                        />
                        <span
                          className="font-mono text-[11px] uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {group.color}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTagColorGroups(
                            tagColorGroups.filter(
                              (g) => normalizeTagInput(g.tag) !== normalizeTagInput(group.tag)
                            )
                          )
                        }
                        className="flex h-6 w-6 items-center justify-center rounded hover:opacity-100 opacity-65 cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                        aria-label={t.tagColors.removeLabel(group.tag)}
                        title={t.tagColors.removeLabel(group.tag)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

          {/* Import / Export & Local Storage */}
          <section className="space-y-4">
            <div>
              <h2
                className="text-[15px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.settings.backupTitle}
              </h2>
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {t.settings.backupDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  await exportWorkspaceJSON(workspace);
                  onNotify(t.settings.backupDownloadedToast);
                }}
                className="flex items-center gap-2 rounded-md px-4 py-2 text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                <Download className="h-4 w-4" />
                {t.settings.backupJson}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 rounded-md px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Upload className="h-4 w-4" />
                {t.settings.restoreJson}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={handleExportZip}
                disabled={isZipping}
                className="flex items-center gap-2 rounded-md px-4 py-2 text-[13px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileArchive className="h-4 w-4" />
                {isZipping ? t.settings.archiving : t.settings.exportZip}
              </button>

              <button
                type="button"
                onClick={onOpenTrash}
                className="flex items-center gap-2 rounded-md px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Trash2 className="h-4 w-4" />
                {t.trash.openTrashHint} ({(workspace.trash || []).length})
              </button>
            </div>

            {/* Data Folder & Storage Usage Breakdown */}
            <DataStorageCard
              workspace={workspace}
              snapshotCount={snapshots.length}
              isZipping={isZipping}
              onExportJson={async () => {
                await exportWorkspaceJSON(workspace);
                onNotify(t.settings.backupDownloadedToast);
              }}
              onExportZip={handleExportZip}
              onNotify={onNotify}
            />

            {/* Automatic Local Backups (last 5 snapshots) */}
            <div
              className="mt-4 rounded-lg p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    className="flex items-center gap-2 text-[13.5px] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <History className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                    {t.backups.sectionTitle}
                  </h3>
                  <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {t.backups.sectionDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCreateSnapshot()}
                  className="rounded-md px-3 py-1.5 text-[12px] font-medium cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t.backups.createSnapshot}
                </button>
              </div>

              {snapshots.length === 0 ? (
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {t.backups.emptyHint}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px]">
                        <span
                          className="font-mono tabular-nums"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatSnapshotTime(snap.createdAt)}
                        </span>
                        <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {t.backups.snapshotSummary(snap.noteCount, snap.taskCount)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onImportWorkspace(snap.data);
                          onNotify(t.backups.snapshotRestoredToast);
                        }}
                        className="rounded px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        {t.backups.restore}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg p-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <p className="text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t.settings.resetTitle}
                </p>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {t.settings.resetDesc}
                </p>
              </div>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setConfirmReset(false);
                    }}
                    className="rounded-md px-3 py-1.5 text-[12.5px] font-medium text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--danger)' }}
                  >
                    {t.settings.confirmReset}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-md px-3 py-1.5 text-[12.5px] cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.common.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.settings.resetButton}
                </button>
              )}
            </div>
          </section>
          </>
          )}
        </div>
      </div>
    </div>
  );
};
