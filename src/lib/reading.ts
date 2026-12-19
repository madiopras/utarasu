import { slugify } from './format.js';

export interface HeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

const WORDS_PER_MINUTE = 200;

export function countWords(markdown: string): number {
  const trimmed = markdown.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTime(markdown: string): number {
  const words = countWords(markdown);
  if (words === 0) return 1;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

export function formatReadingTimeId(minutes: number | null | undefined): string {
  const resolved = typeof minutes === 'number' && Number.isFinite(minutes) && minutes >= 1
    ? Math.round(minutes)
    : 1;
  return `${resolved} menit baca`;
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^#+\s*/, '')
    .replace(/\s+#+$/, '')
    .trim();
}

export function createHeadingIdFactory(): (text: string) => string {
  const seen = new Map<string, number>();
  return (rawText: string) => {
    const clean = stripInlineMarkdown(rawText);
    const base = slugify(clean) || 'bagian';
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };
}

export function extractHeadings(markdown: string): HeadingItem[] {
  const nextId = createHeadingIdFactory();
  const headings: HeadingItem[] = [];
  const lines = markdown.split(/\r?\n/);
  let activeFence: { char: '`' | '~'; length: number } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!activeFence) {
      const openMatch = trimmed.match(/^(`{3,}|~{3,})/);
      if (openMatch) {
        activeFence = { char: openMatch[1][0] as '`' | '~', length: openMatch[1].length };
        continue;
      }
    } else {
      const closePattern = new RegExp(`^\\${activeFence.char}{${activeFence.length},}\\s*$`);
      if (closePattern.test(trimmed)) {
        activeFence = null;
      }
      continue;
    }

    const match = trimmed.match(/^(#{2,3})\s+(.+?)(?:\s+#+\s*)?$/);
    if (!match) continue;
    const text = stripInlineMarkdown(match[2]);
    if (!text) continue;
    headings.push({
      id: nextId(match[2]),
      text,
      level: match[1].length as 2 | 3,
    });
  }

  return headings;
}
