import JSZip from 'jszip';
import { createEmptyWorkspace } from '../data/seed';
import { BackupSnapshot, Note, WorkspaceData } from '../types/workspace';

const DB_NAME = 'nodebook_local_db';
const DB_VERSION = 3;
const STORE_NAME = 'workspace';
const ASSETS_STORE = 'assets';
const BACKUPS_STORE = 'backups';
const RECORD_KEY = 'primary_workspace_v2';
const LS_KEY = 'nodebook_workspace_v2';
const LS_BACKUPS_KEY = 'nodebook_backups_v1';
const MAX_BACKUPS = 5;
const AUTO_BACKUP_INTERVAL_MS = 90_000;

// Tauri AppData subdirectories and filenames
const TAURI_ROOT_DIR = 'nodebook';
const TAURI_NOTES_DIR = 'nodebook/notes';
const TAURI_ASSETS_DIR = 'nodebook/assets';
const TAURI_BACKUPS_DIR = 'nodebook/backups';
const TAURI_WORKSPACE_FILE = 'nodebook/workspace.json';

/**
 * Runtime check for the Tauri v2 desktop container.
 * Uses '__TAURI_INTERNALS__' so it stays completely safe in browser/AI Studio previews.
 */
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export interface StorageAdapter {
  readonly mode: 'tauri' | 'browser';
  readonly locationLabel: string;
  loadWorkspace: () => Promise<WorkspaceData>;
  saveWorkspace: (data: WorkspaceData) => Promise<void>;
  deleteNoteFile: (noteId: string) => Promise<void>;
  saveImageAsset: (blob: Blob, extension?: string) => Promise<string>;
}

// ---------------------------------------------------------------------------
// Shared validation & Markdown frontmatter helpers
// ---------------------------------------------------------------------------

function isValidWorkspace(candidate: unknown): candidate is WorkspaceData {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<WorkspaceData>;
  return (
    Array.isArray(obj.notes) &&
    Array.isArray(obj.tasks) &&
    typeof obj.board === 'object' &&
    obj.board !== null &&
    Array.isArray(obj.board.cards) &&
    Array.isArray(obj.board.edges) &&
    typeof obj.graphSettings === 'object' &&
    obj.graphSettings !== null &&
    typeof obj.appearance === 'object' &&
    obj.appearance !== null
  );
}

function normalizeWorkspace(data: WorkspaceData): WorkspaceData {
  return {
    ...data,
    trash: Array.isArray(data.trash) ? data.trash : [],
    graphSettings: {
      ...data.graphSettings,
      mode: data.graphSettings.mode === '3d' ? '3d' : '2d',
      background: data.graphSettings.background || 'solid',
    },
    appearance: {
      ...data.appearance,
      language: data.appearance.language || 'ru',
    },
    tagColorGroups: Array.isArray(data.tagColorGroups) ? data.tagColorGroups : [],
  };
}

function inferImageExtension(blob: Blob, explicit?: string): string {
  if (explicit) {
    const clean = explicit.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (clean) return clean === 'jpeg' ? 'jpg' : clean;
  }
  const type = blob.type.toLowerCase();
  if (type.includes('jpeg') || type.includes('jpg')) return 'jpg';
  if (type.includes('webp')) return 'webp';
  if (type.includes('gif')) return 'gif';
  if (type.includes('svg')) return 'svg';
  if (type.includes('bmp')) return 'bmp';
  return 'png';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode image as data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export function slugifyFilename(title: string): string {
  const cleaned = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s+/g, '-')
    .slice(0, 64);
  return cleaned || 'untitled-note';
}

function getNoteFilename(note: Note): string {
  const safeId = note.id.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${slugifyFilename(note.title)}--${safeId}.md`;
}

function serializeNoteMarkdown(note: Note): string {
  const escape = (val: string) => val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const lines = [
    '---',
    `id: "${escape(note.id)}"`,
    `title: "${escape(note.title)}"`,
    `pinned: ${Boolean(note.pinned)}`,
    `isHub: ${Boolean(note.isHub)}`,
    `createdAt: "${escape(note.createdAt)}"`,
    `updatedAt: "${escape(note.updatedAt)}"`,
    '---',
    '',
    note.content,
  ];
  return lines.join('\n');
}

function parseNoteMarkdown(raw: string, fallbackFilename: string): Note | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  const now = new Date().toISOString();

  if (!match) {
    // Plain .md file added externally to the notes folder
    const title = fallbackFilename.replace(/\.md$/i, '').replace(/[-_]+/g, ' ').trim() || 'Untitled Note';
    const id = `note-ext-${slugifyFilename(title)}`;
    return {
      id,
      title,
      content: raw,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
  }

  const frontmatter = match[1];
  const body = match[2].replace(/^\r?\n/, '');
  const fields: Record<string, string> = {};

  for (const line of frontmatter.split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    let val = line.slice(colonIdx + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
    fields[key] = val;
  }

  const title =
    fields.title ||
    fallbackFilename.replace(/--[^.]+\.md$/i, '').replace(/\.md$/i, '').replace(/[-_]+/g, ' ') ||
    'Untitled Note';
  const id = fields.id || `note-file-${slugifyFilename(fallbackFilename)}`;

  return {
    id,
    title,
    content: body,
    pinned: fields.pinned === 'true',
    isHub: fields.isHub === 'true' ? true : undefined,
    createdAt: fields.createdAt || now,
    updatedAt: fields.updatedAt || now,
  };
}

// ---------------------------------------------------------------------------
// Browser / AI Studio Preview Adapter (IndexedDB + localStorage)
// ---------------------------------------------------------------------------

function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
        if (!db.objectStoreNames.contains(ASSETS_STORE)) {
          db.createObjectStore(ASSETS_STORE);
        }
        if (!db.objectStoreNames.contains(BACKUPS_STORE)) {
          db.createObjectStore(BACKUPS_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

const browserAdapter: StorageAdapter = {
  mode: 'browser',
  locationLabel: 'Saved locally in browser (IndexedDB)',

  async loadWorkspace(): Promise<WorkspaceData> {
    const db = await openDB();
    if (db) {
      try {
        const record = await new Promise<unknown>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(RECORD_KEY);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        });
        if (isValidWorkspace(record)) {
          return normalizeWorkspace(record);
        }
      } catch {
        // Fallback to localStorage below
      }
    }

    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidWorkspace(parsed)) {
          return normalizeWorkspace(parsed);
        }
      }
    } catch {
      // Corrupt localStorage ignored
    }

    const empty = createEmptyWorkspace();
    await browserAdapter.saveWorkspace(empty);
    return empty;
  },

  async saveWorkspace(data: WorkspaceData): Promise<void> {
    const payload: WorkspaceData = {
      ...data,
      lastSavedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(LS_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota exceeded; rely on IndexedDB
    }

    const db = await openDB();
    if (db) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.put(payload, RECORD_KEY);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
        });
      } catch {
        // Ignore IndexedDB transient errors
      }
    }
  },

  async deleteNoteFile(): Promise<void> {
    // Handled automatically when saveWorkspace persists the updated notes array.
  },

  async saveImageAsset(blob: Blob, extension?: string): Promise<string> {
    const ext = inferImageExtension(blob, extension);
    const assetKey = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const dataUrl = await blobToDataUrl(blob);

    // Best-effort copy of the raw blob inside IndexedDB assets store
    const db = await openDB();
    if (db && db.objectStoreNames.contains(ASSETS_STORE)) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(ASSETS_STORE, 'readwrite');
          const store = tx.objectStore(ASSETS_STORE);
          const req = store.put(blob, assetKey);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
        });
      } catch {
        // Data URL still guarantees immediate rendering and persistence
      }
    }

    return dataUrl;
  },
};

// ---------------------------------------------------------------------------
// Tauri v2 Desktop Adapter (@tauri-apps/plugin-fs -> real .md / .json files)
// ---------------------------------------------------------------------------

// Tracks last written filename per note ID so renames clean up old .md files
const noteFilenameCache = new Map<string, string>();

const tauriAdapter: StorageAdapter = {
  mode: 'tauri',
  locationLabel: 'Saved as .md & .json in AppData/nodebook',

  async loadWorkspace(): Promise<WorkspaceData> {
    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const opts = { baseDir: fs.BaseDirectory.AppData };

      await fs.mkdir(TAURI_ROOT_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_NOTES_DIR, { ...opts, recursive: true });

      const hasWorkspaceFile = await fs.exists(TAURI_WORKSPACE_FILE, opts);
      let loaded: WorkspaceData | null = null;

      if (hasWorkspaceFile) {
        const rawJson = await fs.readTextFile(TAURI_WORKSPACE_FILE, opts);
        const parsed: unknown = JSON.parse(rawJson);
        if (isValidWorkspace(parsed)) {
          loaded = parsed;
        }
      }

      // Load real .md files from AppData/nodebook/notes/
      const entries = await fs.readDir(TAURI_NOTES_DIR, opts);
      const mdNotes: Note[] = [];
      noteFilenameCache.clear();

      for (const entry of entries) {
        if (!entry.isFile || !entry.name.toLowerCase().endsWith('.md')) continue;
        try {
          const rawMd = await fs.readTextFile(`${TAURI_NOTES_DIR}/${entry.name}`, opts);
          const parsedNote = parseNoteMarkdown(rawMd, entry.name);
          if (parsedNote) {
            mdNotes.push(parsedNote);
            noteFilenameCache.set(parsedNote.id, entry.name);
          }
        } catch {
          // Skip unreadable files without crashing app startup
        }
      }

      if (loaded) {
        const normalized = normalizeWorkspace(loaded);
        if (mdNotes.length > 0) {
          normalized.notes = mdNotes.sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return b.updatedAt.localeCompare(a.updatedAt);
          });
        }
        return normalized;
      }

      // First launch on desktop: start with a completely clean empty workspace
      const empty = createEmptyWorkspace();
      await tauriAdapter.saveWorkspace(empty);
      return empty;
    } catch {
      // Safe fallback so the app still opens cleanly if FS access fails
      return browserAdapter.loadWorkspace();
    }
  },

  async saveWorkspace(data: WorkspaceData): Promise<void> {
    const payload: WorkspaceData = {
      ...data,
      lastSavedAt: new Date().toISOString(),
    };

    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const opts = { baseDir: fs.BaseDirectory.AppData };

      await fs.mkdir(TAURI_ROOT_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_NOTES_DIR, { ...opts, recursive: true });

      // Write full structured workspace state (tasks, board, graph, theme + notes backup)
      await fs.writeTextFile(
        TAURI_WORKSPACE_FILE,
        JSON.stringify(payload, null, 2),
        opts
      );

      // Sync each note as a standalone Markdown file with YAML frontmatter
      const activeNoteIds = new Set<string>();
      for (const note of payload.notes) {
        activeNoteIds.add(note.id);
        const filename = getNoteFilename(note);
        const prevFilename = noteFilenameCache.get(note.id);

        if (prevFilename && prevFilename !== filename) {
          try {
            const existsOld = await fs.exists(`${TAURI_NOTES_DIR}/${prevFilename}`, opts);
            if (existsOld) {
              await fs.remove(`${TAURI_NOTES_DIR}/${prevFilename}`, opts);
            }
          } catch {
            // Ignore stale rename cleanup errors
          }
        }

        await fs.writeTextFile(
          `${TAURI_NOTES_DIR}/${filename}`,
          serializeNoteMarkdown(note),
          opts
        );
        noteFilenameCache.set(note.id, filename);
      }

      // Remove .md files for notes no longer present in the workspace
      for (const [cachedId, cachedName] of Array.from(noteFilenameCache.entries())) {
        if (!activeNoteIds.has(cachedId)) {
          try {
            const existsOld = await fs.exists(`${TAURI_NOTES_DIR}/${cachedName}`, opts);
            if (existsOld) {
              await fs.remove(`${TAURI_NOTES_DIR}/${cachedName}`, opts);
            }
          } catch {
            // Ignore removal error
          }
          noteFilenameCache.delete(cachedId);
        }
      }
    } catch {
      // Fall back to browser storage so edits are never lost
      await browserAdapter.saveWorkspace(payload);
    }
  },

  async deleteNoteFile(noteId: string): Promise<void> {
    const filename = noteFilenameCache.get(noteId);
    if (!filename) return;
    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const opts = { baseDir: fs.BaseDirectory.AppData };
      const path = `${TAURI_NOTES_DIR}/${filename}`;
      if (await fs.exists(path, opts)) {
        await fs.remove(path, opts);
      }
      noteFilenameCache.delete(noteId);
    } catch {
      // Ignored; next saveWorkspace sweep handles cleanup
    }
  },

  async saveImageAsset(blob: Blob, extension?: string): Promise<string> {
    const ext = inferImageExtension(blob, extension);
    const filename = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const relativePath = `${TAURI_ASSETS_DIR}/${filename}`;

    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const { appDataDir, join } = await import('@tauri-apps/api/path');
      const { convertFileSrc } = await import('@tauri-apps/api/core');
      const opts = { baseDir: fs.BaseDirectory.AppData };

      await fs.mkdir(TAURI_ROOT_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_ASSETS_DIR, { ...opts, recursive: true });

      const buffer = await blob.arrayBuffer();
      await fs.writeFile(relativePath, new Uint8Array(buffer), opts);

      const baseDir = await appDataDir();
      const fullPath = await join(baseDir, TAURI_ASSETS_DIR, filename);
      return convertFileSrc(fullPath);
    } catch {
      return browserAdapter.saveImageAsset(blob, extension);
    }
  },
};

/**
 * Active storage adapter resolved automatically at runtime.
 */
export const storage: StorageAdapter = isTauri() ? tauriAdapter : browserAdapter;

export async function loadWorkspace(): Promise<WorkspaceData> {
  return storage.loadWorkspace();
}

export async function saveWorkspace(data: WorkspaceData): Promise<void> {
  return storage.saveWorkspace(data);
}

export async function deleteNoteFromStorage(noteId: string): Promise<void> {
  return storage.deleteNoteFile(noteId);
}

export async function saveImageAsset(blob: Blob, extension?: string): Promise<string> {
  return storage.saveImageAsset(blob, extension);
}

// ---------------------------------------------------------------------------
// Auto-Backup Snapshots (last 5 snapshots in browser IDB/LS or Tauri backups/)
// ---------------------------------------------------------------------------

const BACKUPS_RECORD_KEY = 'snapshots_v1';
let lastAutoBackupAt = 0;

function isValidSnapshot(candidate: unknown): candidate is BackupSnapshot {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<BackupSnapshot>;
  return (
    typeof s.id === 'string' &&
    typeof s.createdAt === 'string' &&
    typeof s.noteCount === 'number' &&
    typeof s.taskCount === 'number' &&
    isValidWorkspace(s.data)
  );
}

function buildSnapshot(data: WorkspaceData): BackupSnapshot {
  const now = new Date().toISOString();
  const normalized = normalizeWorkspace(data);
  return {
    id: `bak-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
    noteCount: normalized.notes.length,
    taskCount: normalized.tasks.length,
    data: JSON.parse(JSON.stringify(normalized)) as WorkspaceData,
  };
}

async function listBrowserBackups(): Promise<BackupSnapshot[]> {
  const db = await openDB();
  if (db && db.objectStoreNames.contains(BACKUPS_STORE)) {
    try {
      const record = await new Promise<unknown>((resolve) => {
        const tx = db.transaction(BACKUPS_STORE, 'readonly');
        const store = tx.objectStore(BACKUPS_STORE);
        const req = store.get(BACKUPS_RECORD_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
      if (Array.isArray(record)) {
        return record
          .filter(isValidSnapshot)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, MAX_BACKUPS);
      }
    } catch {
      // fallback to localStorage
    }
  }

  try {
    const raw = localStorage.getItem(LS_BACKUPS_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(isValidSnapshot)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, MAX_BACKUPS);
      }
    }
  } catch {
    // ignore corrupt backups list
  }
  return [];
}

async function saveBrowserBackups(snapshots: BackupSnapshot[]): Promise<void> {
  const trimmed = snapshots
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, MAX_BACKUPS);

  try {
    localStorage.setItem(LS_BACKUPS_KEY, JSON.stringify(trimmed));
  } catch {
    // Quota reached; rely on IndexedDB
  }

  const db = await openDB();
  if (db && db.objectStoreNames.contains(BACKUPS_STORE)) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(BACKUPS_STORE, 'readwrite');
        const store = tx.objectStore(BACKUPS_STORE);
        const req = store.put(trimmed, BACKUPS_RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
      });
    } catch {
      // ignore transient error
    }
  }
}

export async function listBackups(): Promise<BackupSnapshot[]> {
  if (isTauri()) {
    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const opts = { baseDir: fs.BaseDirectory.AppData };
      await fs.mkdir(TAURI_ROOT_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_BACKUPS_DIR, { ...opts, recursive: true });

      const entries = await fs.readDir(TAURI_BACKUPS_DIR, opts);
      const snapshots: BackupSnapshot[] = [];

      for (const entry of entries) {
        if (!entry.isFile || !entry.name.toLowerCase().endsWith('.json')) continue;
        try {
          const raw = await fs.readTextFile(`${TAURI_BACKUPS_DIR}/${entry.name}`, opts);
          const parsed: unknown = JSON.parse(raw);
          if (isValidSnapshot(parsed)) {
            snapshots.push({
              ...parsed,
              data: normalizeWorkspace(parsed.data),
            });
          }
        } catch {
          // skip unreadable backup file
        }
      }

      return snapshots
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, MAX_BACKUPS);
    } catch {
      return listBrowserBackups();
    }
  }

  return listBrowserBackups();
}

export async function createBackupSnapshot(data: WorkspaceData): Promise<BackupSnapshot[]> {
  const snapshot = buildSnapshot(data);
  lastAutoBackupAt = Date.now();

  if (isTauri()) {
    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const opts = { baseDir: fs.BaseDirectory.AppData };
      await fs.mkdir(TAURI_ROOT_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_BACKUPS_DIR, { ...opts, recursive: true });

      const stamp = snapshot.createdAt.replace(/[:.]/g, '-');
      const filename = `backup-${stamp}.json`;
      await fs.writeTextFile(
        `${TAURI_BACKUPS_DIR}/${filename}`,
        JSON.stringify(snapshot, null, 2),
        opts
      );

      // Keep only the newest MAX_BACKUPS JSON files
      const entries = (await fs.readDir(TAURI_BACKUPS_DIR, opts))
        .filter((e) => e.isFile && e.name.toLowerCase().endsWith('.json'))
        .sort((a, b) => b.name.localeCompare(a.name));

      for (const oldEntry of entries.slice(MAX_BACKUPS)) {
        try {
          await fs.remove(`${TAURI_BACKUPS_DIR}/${oldEntry.name}`, opts);
        } catch {
          // ignore cleanup failure
        }
      }

      return await listBackups();
    } catch {
      // fall back to browser snapshots
    }
  }

  const existing = await listBrowserBackups();
  const next = [snapshot, ...existing].slice(0, MAX_BACKUPS);
  await saveBrowserBackups(next);
  return next;
}

export async function maybeAutoBackup(data: WorkspaceData): Promise<void> {
  const hasContent =
    data.notes.length > 0 ||
    data.tasks.length > 0 ||
    data.board.cards.length > 0;
  if (!hasContent) return;

  const now = Date.now();
  if (lastAutoBackupAt > 0 && now - lastAutoBackupAt < AUTO_BACKUP_INTERVAL_MS) {
    return;
  }

  if (lastAutoBackupAt === 0) {
    const existing = await listBackups();
    if (existing.length > 0) {
      const latestMs = Date.parse(existing[0].createdAt);
      if (!Number.isNaN(latestMs) && now - latestMs < AUTO_BACKUP_INTERVAL_MS) {
        lastAutoBackupAt = latestMs;
        return;
      }
    }
  }

  await createBackupSnapshot(data);
}

// ---------------------------------------------------------------------------
// Export / Import helpers (native Tauri dialog in desktop, Blob download in web)
// ---------------------------------------------------------------------------

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedWorkspaceJSON(rawText: string): WorkspaceData | null {
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!isValidWorkspace(parsed)) return null;
    return normalizeWorkspace(parsed);
  } catch {
    return null;
  }
}

export async function exportWorkspaceJSON(data: WorkspaceData): Promise<void> {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `nodebook-backup-${dateStamp}.json`;
  const text = JSON.stringify(data, null, 2);

  if (isTauri()) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const { writeTextFile } = await import('@tauri-apps/plugin-fs');
      const targetPath = await save({
        defaultPath: filename,
        filters: [{ name: 'JSON Backup', extensions: ['json'] }],
      });
      if (targetPath) {
        await writeTextFile(targetPath, text);
      }
      return;
    } catch {
      // Fallback to browser download below
    }
  }

  triggerDownload(new Blob([text], { type: 'application/json' }), filename);
}

export async function exportNoteAsMarkdown(note: Note): Promise<void> {
  const filename = `${slugifyFilename(note.title)}.md`;
  const content = note.content.startsWith('# ')
    ? note.content
    : `# ${note.title}\n\n${note.content}`;

  if (isTauri()) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const { writeTextFile } = await import('@tauri-apps/plugin-fs');
      const targetPath = await save({
        defaultPath: filename,
        filters: [{ name: 'Markdown', extensions: ['md'] }],
      });
      if (targetPath) {
        await writeTextFile(targetPath, content);
      }
      return;
    } catch {
      // Fallback to browser download below
    }
  }

  triggerDownload(new Blob([content], { type: 'text/markdown;charset=utf-8' }), filename);
}

export async function exportAllNotesAsZip(notes: Note[]): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const note of notes) {
    const base = slugifyFilename(note.title);
    const count = usedNames.get(base) || 0;
    usedNames.set(base, count + 1);
    const name = count === 0 ? `${base}.md` : `${base}-${count + 1}.md`;
    zip.file(name, serializeNoteMarkdown(note));
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `nodebook-notes-${dateStamp}.zip`;

  if (isTauri()) {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const { writeFile } = await import('@tauri-apps/plugin-fs');
      const targetPath = await save({
        defaultPath: filename,
        filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
      });
      if (targetPath) {
        const bytes = await zip.generateAsync({ type: 'uint8array' });
        await writeFile(targetPath, bytes);
      }
      return;
    } catch {
      // Fallback to browser download below
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, filename);
}

// ---------------------------------------------------------------------------
// Data Folder Actions & Storage Usage Breakdown (Browser IDB + Tauri v2)
// ---------------------------------------------------------------------------

const CUSTOM_DATA_DIR_KEY = 'nodebook_custom_data_dir';

export interface StorageUsageStats {
  workspaceBytes: number;
  assetsBytes: number;
  backupsBytes: number;
  totalBytes: number;
  assetCount: number;
  backupCount: number;
  measuredAt: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb < 10 ? 2 : 1)} MB`;
}

function utf8ByteLength(text: string): number {
  if (!text) return 0;
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return new Blob([text]).size;
}

function getSavedCustomDataDir(): string | null {
  try {
    const val = localStorage.getItem(CUSTOM_DATA_DIR_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export async function getDataDirectoryPath(): Promise<string> {
  if (isTauri()) {
    const custom = getSavedCustomDataDir();
    if (custom) return custom;
    try {
      const { appDataDir, join } = await import('@tauri-apps/api/path');
      const base = await appDataDir();
      return await join(base, TAURI_ROOT_DIR);
    } catch {
      return `AppData/${TAURI_ROOT_DIR}`;
    }
  }
  return 'IndexedDB';
}

export async function openDataFolder(): Promise<{
  opened: boolean;
  mode: 'tauri' | 'browser';
  path?: string;
}> {
  if (!isTauri()) {
    return { opened: false, mode: 'browser' };
  }

  let fullPath = `AppData/${TAURI_ROOT_DIR}`;
  try {
    if (!getSavedCustomDataDir()) {
      const fs = await import('@tauri-apps/plugin-fs');
      const opts = { baseDir: fs.BaseDirectory.AppData };
      await fs.mkdir(TAURI_ROOT_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_NOTES_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_ASSETS_DIR, { ...opts, recursive: true });
      await fs.mkdir(TAURI_BACKUPS_DIR, { ...opts, recursive: true });
    }
    fullPath = await getDataDirectoryPath();
  } catch {
    // Continue to opener attempt with resolved path fallback
  }

  // Dynamic specifiers avoid build/type errors when optional opener plugins
  // are only installed in the Tauri v2 desktop build environment.
  try {
    const openerPkg = '@tauri-apps/plugin-opener';
    const openerMod = (await import(/* @vite-ignore */ openerPkg)) as {
      openPath?: (path: string) => Promise<void>;
    };
    if (typeof openerMod.openPath === 'function') {
      await openerMod.openPath(fullPath);
      return { opened: true, mode: 'tauri', path: fullPath };
    }
  } catch {
    // Fall back to shell plugin stub below
  }

  try {
    const shellPkg = '@tauri-apps/plugin-shell';
    const shellMod = (await import(/* @vite-ignore */ shellPkg)) as {
      open?: (path: string) => Promise<void>;
    };
    if (typeof shellMod.open === 'function') {
      await shellMod.open(fullPath);
      return { opened: true, mode: 'tauri', path: fullPath };
    }
  } catch {
    // Plugin not installed yet
  }

  return { opened: false, mode: 'tauri', path: fullPath };
}

export async function changeDataFolder(): Promise<{
  changed: boolean;
  mode: 'tauri' | 'browser';
  path?: string;
}> {
  if (!isTauri()) {
    return { changed: false, mode: 'browser' };
  }

  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
    });
    if (typeof selected === 'string' && selected.trim()) {
      const cleanPath = selected.trim();
      try {
        localStorage.setItem(CUSTOM_DATA_DIR_KEY, cleanPath);
      } catch {
        // Ignore localStorage persistence error
      }
      return { changed: true, mode: 'tauri', path: cleanPath };
    }
    return { changed: false, mode: 'tauri', path: await getDataDirectoryPath() };
  } catch {
    return { changed: false, mode: 'tauri', path: await getDataDirectoryPath() };
  }
}

async function readBrowserAssetStoreStats(): Promise<{ bytes: number; count: number }> {
  const db = await openDB();
  if (!db || !db.objectStoreNames.contains(ASSETS_STORE)) {
    return { bytes: 0, count: 0 };
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(ASSETS_STORE, 'readonly');
      const store = tx.objectStore(ASSETS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items: unknown[] = Array.isArray(req.result) ? req.result : [];
        let bytes = 0;
        let count = 0;
        for (const item of items) {
          if (item instanceof Blob) {
            bytes += item.size;
            count += 1;
          } else if (typeof item === 'string') {
            bytes += utf8ByteLength(item);
            count += 1;
          }
        }
        resolve({ bytes, count });
      };
      req.onerror = () => resolve({ bytes: 0, count: 0 });
    } catch {
      resolve({ bytes: 0, count: 0 });
    }
  });
}

function measureEmbeddedImages(serializedWorkspace: string): {
  bytes: number;
  count: number;
} {
  const regex = /data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/g;
  let bytes = 0;
  let count = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(serializedWorkspace)) !== null) {
    bytes += match[0].length;
    count += 1;
  }
  return { bytes, count };
}

async function measureTauriDir(
  fs: typeof import('@tauri-apps/plugin-fs'),
  relativeDir: string,
  baseDir: number
): Promise<{ bytes: number; count: number }> {
  let bytes = 0;
  let count = 0;
  try {
    const exists = await fs.exists(relativeDir, { baseDir });
    if (!exists) return { bytes: 0, count: 0 };
    const entries = await fs.readDir(relativeDir, { baseDir });
    for (const entry of entries) {
      const childPath = `${relativeDir}/${entry.name}`;
      if (entry.isDirectory) {
        const sub = await measureTauriDir(fs, childPath, baseDir);
        bytes += sub.bytes;
        count += sub.count;
      } else if (entry.isFile) {
        try {
          const info = await fs.stat(childPath, { baseDir });
          bytes += typeof info.size === 'number' ? info.size : 0;
          count += 1;
        } catch {
          // Ignore individual stat failure
        }
      }
    }
  } catch {
    // Ignore unreadable directory
  }
  return { bytes, count };
}

export async function calculateStorageUsage(
  workspace: WorkspaceData
): Promise<StorageUsageStats> {
  if (isTauri()) {
    try {
      const fs = await import('@tauri-apps/plugin-fs');
      const baseDir = fs.BaseDirectory.AppData;

      let workspaceFileBytes = 0;
      if (await fs.exists(TAURI_WORKSPACE_FILE, { baseDir })) {
        const info = await fs.stat(TAURI_WORKSPACE_FILE, { baseDir });
        workspaceFileBytes = typeof info.size === 'number' ? info.size : 0;
      }

      const [notesStats, assetsStats, backupsStats] = await Promise.all([
        measureTauriDir(fs, TAURI_NOTES_DIR, baseDir),
        measureTauriDir(fs, TAURI_ASSETS_DIR, baseDir),
        measureTauriDir(fs, TAURI_BACKUPS_DIR, baseDir),
      ]);

      const workspaceBytes = workspaceFileBytes + notesStats.bytes;
      const assetsBytes = assetsStats.bytes;
      const backupsBytes = backupsStats.bytes;

      return {
        workspaceBytes,
        assetsBytes,
        backupsBytes,
        totalBytes: workspaceBytes + assetsBytes + backupsBytes,
        assetCount: assetsStats.count,
        backupCount: backupsStats.count,
        measuredAt: new Date().toISOString(),
      };
    } catch {
      // Fall through to in-memory/browser estimate if FS calls fail
    }
  }

  const serialized = JSON.stringify(workspace);
  const fullWorkspaceBytes = utf8ByteLength(serialized);
  const embeddedImages = measureEmbeddedImages(serialized);
  const assetStore = await readBrowserAssetStoreStats();
  const backups = await listBrowserBackups();

  const workspaceBytes = Math.max(0, fullWorkspaceBytes - embeddedImages.bytes);
  // Avoid double-counting images stored both as data URLs in workspace and raw Blobs in IDB assets store
  const assetsBytes = Math.max(assetStore.bytes, embeddedImages.bytes);
  const assetCount = Math.max(assetStore.count, embeddedImages.count);
  const backupsBytes = backups.length > 0 ? utf8ByteLength(JSON.stringify(backups)) : 0;

  return {
    workspaceBytes,
    assetsBytes,
    backupsBytes,
    totalBytes: workspaceBytes + assetsBytes + backupsBytes,
    assetCount,
    backupCount: backups.length,
    measuredAt: new Date().toISOString(),
  };
}

