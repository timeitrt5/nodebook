import { Note } from '../types/workspace';

export interface TagTreeNode {
  name: string;
  fullPath: string;
  count: number;
  directCount: number;
  children: TagTreeNode[];
}

export interface RelativeDateLabels {
  justNow: string;
  yesterday: string;
  minAgo: (n: number) => string;
  hourAgo: (n: number) => string;
  daysAgo: (n: number) => string;
}

/**
 * Strip fenced code blocks and inline code so tags/links inside code are ignored.
 */
function stripCode(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ');
}

/**
 * Extract unique nested Unicode tags like #work, #work/tasks, #философия/стоицизм.
 */
export function extractTags(markdown: string): string[] {
  const cleaned = stripCode(markdown);
  const tagRegex = /(?:^|[\s,(])#([\p{L}][\p{L}\p{N}_-]*(?:\/[\p{L}\p{N}_-]+)*)/gmu;
  const set = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(cleaned)) !== null) {
    const tag = match[1].toLowerCase().replace(/\/+$/, '');
    if (tag.length > 0 && !/^\d+$/.test(tag)) {
      set.add(tag);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Extract unique [[Wiki Link]] targets preserving original case.
 */
export function extractWikiLinks(markdown: string): string[] {
  const cleaned = stripCode(markdown);
  const linkRegex = /\[\[([^\]|]+?)(?:\|[^\]]+?)?\]\]/g;
  const set = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(cleaned)) !== null) {
    const target = match[1].trim();
    if (target) set.add(target);
  }
  return Array.from(set);
}

/**
 * Build a nested tree structure from all note tags.
 */
export function buildTagTree(notes: Note[]): TagTreeNode[] {
  const rootMap = new Map<string, TagTreeNode>();
  const pathNoteSets = new Map<string, Set<string>>();
  const directNoteSets = new Map<string, Set<string>>();

  for (const note of notes) {
    const tags = extractTags(note.content);
    for (const tag of tags) {
      const parts = tag.split('/');
      let currentPath = '';
      for (let i = 0; i < parts.length; i++) {
        currentPath = currentPath ? `${currentPath}/${parts[i]}` : parts[i];
        if (!pathNoteSets.has(currentPath)) {
          pathNoteSets.set(currentPath, new Set());
        }
        pathNoteSets.get(currentPath)!.add(note.id);
      }
      if (!directNoteSets.has(tag)) {
        directNoteSets.set(tag, new Set());
      }
      directNoteSets.get(tag)!.add(note.id);
    }
  }

  const allPaths = Array.from(pathNoteSets.keys()).sort((a, b) => a.localeCompare(b));
  const nodeMap = new Map<string, TagTreeNode>();

  for (const path of allPaths) {
    const parts = path.split('/');
    const name = parts[parts.length - 1];
    const node: TagTreeNode = {
      name,
      fullPath: path,
      count: pathNoteSets.get(path)?.size || 0,
      directCount: directNoteSets.get(path)?.size || 0,
      children: [],
    };
    nodeMap.set(path, node);

    if (parts.length === 1) {
      rootMap.set(path, node);
    } else {
      const parentPath = parts.slice(0, -1).join('/');
      const parent = nodeMap.get(parentPath);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  return Array.from(rootMap.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function noteMatchesTag(note: Note, tagFilter: string): boolean {
  const normalizedFilter = tagFilter.trim().replace(/^#+/, '').replace(/\/+$/, '').toLowerCase();
  if (!normalizedFilter) return true;
  const tags = extractTags(note.content);
  return tags.some((t) => {
    const low = t.toLowerCase();
    return low === normalizedFilter || low.startsWith(normalizedFilter + '/');
  });
}

export function toggleCheckboxAtLine(markdown: string, lineIndex: number): string {
  const lines = markdown.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return markdown;
  const line = lines[lineIndex];
  const uncheckedMatch = /^(\s*[-*]\s+)\[ \](\s.*|$)/;
  const checkedMatch = /^(\s*[-*]\s+)\[[xX]\](\s.*|$)/;
  if (uncheckedMatch.test(line)) {
    lines[lineIndex] = line.replace(uncheckedMatch, '$1[x]$2');
  } else if (checkedMatch.test(line)) {
    lines[lineIndex] = line.replace(checkedMatch, '$1[ ]$2');
  }
  return lines.join('\n');
}

export function getNoteExcerpt(markdown: string, maxLength = 115): string {
  const lines = markdown
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('# ') && !l.startsWith('```'));
  const joined = lines
    .join(' ')
    .replace(/^#{1,6}\s+/g, '')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias || target)
    .replace(/[-*]\s+\[[ xX]\]\s*/g, '')
    .replace(/[*_`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (joined.length <= maxLength) return joined;
  return joined.slice(0, maxLength).trimEnd() + '…';
}

export function getWordCount(markdown: string): number {
  const words = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.length;
}

export function formatRelativeDate(
  iso: string,
  labels?: RelativeDateLabels,
  locale: 'ru' | 'en' = 'ru'
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return labels ? labels.justNow : locale === 'ru' ? 'Только что' : 'Just now';
  if (diffMin < 60)
    return labels ? labels.minAgo(diffMin) : locale === 'ru' ? `${diffMin} мин. назад` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24)
    return labels ? labels.hourAgo(diffHr) : locale === 'ru' ? `${diffHr} ч. назад` : `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return labels ? labels.yesterday : locale === 'ru' ? 'Вчера' : 'Yesterday';
  if (diffDays < 7)
    return labels ? labels.daysAgo(diffDays) : locale === 'ru' ? `${diffDays} дн. назад` : `${diffDays}d ago`;
  return date.toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function findNoteByTitle(notes: Note[], title: string): Note | undefined {
  const normalized = title.trim().toLowerCase();
  return notes.find((n) => n.title.trim().toLowerCase() === normalized);
}

export function getBacklinks(notes: Note[], targetNote: Note): Note[] {
  const targetTitleLower = targetNote.title.trim().toLowerCase();
  return notes.filter((n) => {
    if (n.id === targetNote.id) return false;
    const links = extractWikiLinks(n.content);
    return links.some((l) => l.trim().toLowerCase() === targetTitleLower);
  });
}

export function countChecklistStats(markdown: string): { done: number; total: number } {
  const lines = markdown.split('\n');
  let done = 0;
  let total = 0;
  let inCode = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    if (/^\s*[-*]\s+\[[xX]\]/.test(line)) {
      done += 1;
      total += 1;
    } else if (/^\s*[-*]\s+\[ \]/.test(line)) {
      total += 1;
    }
  }
  return { done, total };
}

const DEFAULT_NOTE_TITLES = new Set([
  '',
  'без названия',
  'untitled',
  'untitled note',
]);

/**
 * Returns true if the title is empty or still matches a default placeholder.
 */
export function isDefaultNoteTitle(title: string): boolean {
  return DEFAULT_NOTE_TITLES.has(title.trim().toLowerCase());
}

/**
 * Extract a clean display title from the first heading or non-empty line of Markdown content.
 */
export function deriveAutoTitle(content: string): string | null {
  const firstLine = content
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !/^!\[.*\]\(.*\)$/.test(l) && !l.startsWith('```'));
  if (!firstLine) return null;

  const cleaned = firstLine
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[-*]\s+\[[ xX]\]\s+/, '')
    .replace(/^[-*>]\s+/, '')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias || target)
    .replace(/\*\*/g, '')
    .replace(/[*_`~]/g, '')
    .trim();

  if (!cleaned) return null;
  return cleaned.slice(0, 80);
}

