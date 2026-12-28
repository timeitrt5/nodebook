import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FileArchive,
  FileText,
  FolderCog,
  FolderOpen,
  HardDrive,
  History,
  Image as ImageIcon,
  RefreshCw,
  X,
} from 'lucide-react';
import { useTranslation } from '../lib/i18n';
import {
  StorageUsageStats,
  calculateStorageUsage,
  changeDataFolder,
  formatBytes,
  getDataDirectoryPath,
  isTauri,
  openDataFolder,
} from '../lib/storage';
import { WorkspaceData } from '../types/workspace';

interface DataStorageCardProps {
  workspace: WorkspaceData;
  snapshotCount: number;
  isZipping: boolean;
  onExportJson: () => Promise<void>;
  onExportZip: () => Promise<void>;
  onNotify: (message: string) => void;
}

export const DataStorageCard: React.FC<DataStorageCardProps> = ({
  workspace,
  snapshotCount,
  isZipping,
  onExportJson,
  onExportZip,
  onNotify,
}) => {
  const { t, locale } = useTranslation();
  const desktopMode = isTauri();
  const [dataPath, setDataPath] = useState<string>(
    desktopMode ? 'AppData/nodebook' : t.dataStorage.browserPathLabel
  );
  const [usage, setUsage] = useState<StorageUsageStats | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showBrowserNotice, setShowBrowserNotice] = useState(false);

  const loadPath = useCallback(async () => {
    if (!desktopMode) {
      setDataPath(t.dataStorage.browserPathLabel);
      return;
    }
    const resolved = await getDataDirectoryPath();
    setDataPath(resolved);
  }, [desktopMode, t.dataStorage.browserPathLabel]);

  const recalculate = useCallback(async () => {
    setIsCalculating(true);
    try {
      const next = await calculateStorageUsage(workspace);
      setUsage(next);
    } finally {
      setIsCalculating(false);
    }
  }, [workspace]);

  useEffect(() => {
    void loadPath();
  }, [loadPath]);

  useEffect(() => {
    void recalculate();
    // Re-measure when workspace saves or snapshot count changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.lastSavedAt, snapshotCount]);

  useEffect(() => {
    if (!showBrowserNotice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowBrowserNotice(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBrowserNotice]);

  const handleOpenFolder = async () => {
    const result = await openDataFolder();
    if (result.mode === 'browser') {
      setShowBrowserNotice(true);
      return;
    }
    if (result.opened) {
      onNotify(t.dataStorage.folderOpenedToast);
    } else {
      onNotify(t.dataStorage.folderOpenErrorToast(result.path || dataPath));
    }
  };

  const handleChangeFolder = async () => {
    const result = await changeDataFolder();
    if (result.mode === 'browser') {
      onNotify(t.dataStorage.changeFolderDesktopOnlyToast);
      return;
    }
    if (result.changed && result.path) {
      setDataPath(result.path);
      onNotify(t.dataStorage.folderChangedToast(result.path));
    }
  };

  const totalBytes = usage?.totalBytes ?? 0;
  const workspacePct = totalBytes > 0 ? Math.max(2, ((usage?.workspaceBytes ?? 0) / totalBytes) * 100) : 0;
  const assetsPct = totalBytes > 0 && (usage?.assetsBytes ?? 0) > 0
    ? Math.max(2, ((usage?.assetsBytes ?? 0) / totalBytes) * 100)
    : 0;
  const backupsPct = totalBytes > 0 && (usage?.backupsBytes ?? 0) > 0
    ? Math.max(2, ((usage?.backupsBytes ?? 0) / totalBytes) * 100)
    : 0;

  const formattedTime = usage
    ? new Date(usage.measuredAt).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <>
      <div
        className="rounded-lg p-4 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {/* Header & Folder Path */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3
                className="flex items-center gap-2 text-[13.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                <HardDrive className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                {t.dataStorage.sectionTitle}
              </h3>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t.dataStorage.sectionDesc}
              </p>
            </div>
            <span
              className="rounded px-2 py-0.5 text-[11px] font-medium shrink-0"
              style={{
                backgroundColor: desktopMode ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                color: desktopMode ? 'var(--accent)' : 'var(--text-secondary)',
                border: `1px solid ${desktopMode ? 'transparent' : 'var(--border-subtle)'}`,
              }}
            >
              {desktopMode ? t.dataStorage.modeDesktopBadge : t.dataStorage.modeBrowserBadge}
            </span>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-md px-3 py-2"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="text-[10.5px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {t.dataStorage.pathLabel}
              </div>
              <div
                className="truncate font-mono text-[12.5px] mt-0.5"
                style={{ color: 'var(--text-primary)' }}
                title={dataPath}
              >
                {dataPath}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleOpenFolder()}
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                {t.dataStorage.openFolder}
              </button>

              <button
                type="button"
                onClick={() => void handleChangeFolder()}
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <FolderCog className="h-3.5 w-3.5" />
                {t.dataStorage.changeFolder}
              </button>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />

        {/* Storage Usage Breakdown */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {t.dataStorage.usageTitle}
              </h4>
              <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {t.dataStorage.usageDesc}
                {formattedTime ? ` · ${t.dataStorage.measuredAtLabel(formattedTime)}` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void recalculate()}
              disabled={isCalculating}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors disabled:opacity-60 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isCalculating ? 'animate-spin' : ''}`} />
              {isCalculating ? t.dataStorage.refreshing : t.dataStorage.refresh}
            </button>
          </div>

          {/* Subtle proportional bar */}
          <div
            className="h-2 w-full overflow-hidden rounded-full flex"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            {workspacePct > 0 && (
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${workspacePct}%`, backgroundColor: 'var(--accent)' }}
              />
            )}
            {assetsPct > 0 && (
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${assetsPct}%`, backgroundColor: '#3B82F6' }}
              />
            )}
            {backupsPct > 0 && (
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${backupsPct}%`, backgroundColor: '#F59E0B' }}
              />
            )}
          </div>

          {/* Breakdown Rows */}
          <div
            className="rounded-md divide-y overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              className="flex items-center justify-between gap-3 px-3 py-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {t.dataStorage.categoryNotesTasks}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {t.dataStorage.categoryNotesTasksHint}
                  </div>
                </div>
              </div>
              <span
                className="font-mono text-[12.5px] tabular-nums shrink-0"
                style={{ color: 'var(--text-primary)' }}
              >
                {formatBytes(usage?.workspaceBytes ?? 0)}
              </span>
            </div>

            <div
              className="flex items-center justify-between gap-3 px-3 py-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: '#3B82F6' }}
                />
                <ImageIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {t.dataStorage.categoryAssets}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {t.dataStorage.categoryAssetsHint(usage?.assetCount ?? 0)}
                  </div>
                </div>
              </div>
              <span
                className="font-mono text-[12.5px] tabular-nums shrink-0"
                style={{ color: 'var(--text-primary)' }}
              >
                {formatBytes(usage?.assetsBytes ?? 0)}
              </span>
            </div>

            <div
              className="flex items-center justify-between gap-3 px-3 py-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: '#F59E0B' }}
                />
                <History className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {t.dataStorage.categoryBackups}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {t.dataStorage.categoryBackupsHint(usage?.backupCount ?? 0)}
                  </div>
                </div>
              </div>
              <span
                className="font-mono text-[12.5px] tabular-nums shrink-0"
                style={{ color: 'var(--text-primary)' }}
              >
                {formatBytes(usage?.backupsBytes ?? 0)}
              </span>
            </div>

            <div
              className="flex items-center justify-between gap-3 px-3 py-2.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span className="text-[12.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {t.dataStorage.categoryTotal}
              </span>
              <span
                className="font-mono text-[13px] font-semibold tabular-nums"
                style={{ color: 'var(--accent)' }}
              >
                {formatBytes(totalBytes)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Non-blocking Browser IndexedDB Notice Modal */}
      {showBrowserNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', backdropFilter: 'blur(2px)' }}
          onClick={() => setShowBrowserNotice(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="browser-storage-modal-title"
        >
          <div
            className="animate-fade-scale w-full max-w-md rounded-xl p-5 space-y-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <HardDrive className="h-4 w-4" />
                </div>
                <h3
                  id="browser-storage-modal-title"
                  className="text-[14.5px] font-semibold leading-snug"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.dataStorage.browserModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBrowserNotice(false)}
                className="rounded-md p-1 opacity-70 hover:opacity-100 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label={t.dataStorage.browserModalClose}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.dataStorage.browserModalDesc}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={async () => {
                  await onExportJson();
                  setShowBrowserNotice(false);
                }}
                className="flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[12.5px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                <Download className="h-3.5 w-3.5" />
                {t.dataStorage.browserModalJsonBtn}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await onExportZip();
                  setShowBrowserNotice(false);
                }}
                disabled={isZipping}
                className="flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[12.5px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileArchive className="h-3.5 w-3.5" />
                {isZipping ? t.settings.archiving : t.dataStorage.browserModalZipBtn}
              </button>

              <button
                type="button"
                onClick={() => setShowBrowserNotice(false)}
                className="ml-auto rounded-md px-3 py-2 text-[12.5px] cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.dataStorage.browserModalClose}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
