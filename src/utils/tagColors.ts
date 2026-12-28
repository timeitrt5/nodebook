import { TagColorGroup } from '../types/workspace';

export function normalizeTagInput(raw: string): string {
  return raw.trim().replace(/^#+/, '').replace(/\/+$/, '').toLowerCase().replace(/\s+/g, '-');
}

/**
 * Resolve the first matching custom color for a single tag (exact or parent prefix), case-insensitively.
 */
export function getColorForTag(
  tag: string,
  groups: TagColorGroup[]
): string | null {
  if (!groups || groups.length === 0) return null;
  const clean = normalizeTagInput(tag);
  if (!clean) return null;
  // Prefer exact matches first, then longest matching parent prefix
  let bestMatch: TagColorGroup | null = null;
  let bestLen = -1;
  for (const g of groups) {
    const gt = normalizeTagInput(g.tag);
    if (!gt) continue;
    if (clean === gt) return g.color;
    if (clean.startsWith(gt + '/')) {
      if (gt.length > bestLen) {
        bestMatch = g;
        bestLen = gt.length;
      }
    }
  }
  return bestMatch ? bestMatch.color : null;
}

/**
 * Resolve the first matching custom color among a note's extracted tags.
 */
export function getColorForNoteTags(
  tags: string[],
  groups: TagColorGroup[]
): string | null {
  if (!groups || groups.length === 0 || tags.length === 0) return null;
  for (const tag of tags) {
    const color = getColorForTag(tag, groups);
    if (color) return color;
  }
  return null;
}
