import type { Category } from '../types.js';

export const DEFAULT_CATEGORY_SLUG = 'berita-ai';

export const DEFAULT_CATEGORIES: readonly Category[] = [
  {
    slug: 'berita-ai',
    name: 'Berita AI & Tech',
    description: 'Berita terbaru seputar kecerdasan buatan, teknologi global, regulasi, dan perkembangan ekosistem digital Indonesia.',
    sort_order: 1,
  },
  {
    slug: 'vibe-coding',
    name: 'Vibe Coding',
    description: 'Panduan praktis membangun aplikasi dengan AI coding agent, tech stack modern, dan alur prompt-to-production.',
    sort_order: 2,
  },
  {
    slug: 'arsitektur-software',
    name: 'Arsitektur Software',
    description: 'Pembahasan mendalam seputar Monolith, Microservice, Monorepo, infrastruktur cloud, dan perancangan sistem berskala.',
    sort_order: 3,
  },
  {
    slug: 'video-ai',
    name: 'Video & Kreatif AI',
    description: 'Tutorial membuat dan mengedit video dengan AI untuk UMKM, edukasi, produktivitas tim, dan automasi konten.',
    sort_order: 4,
  },
];

export function normalizeCategorySlug(slug: string | null | undefined): string {
  const trimmed = slug?.trim().toLowerCase();
  return trimmed || DEFAULT_CATEGORY_SLUG;
}

export function findCategory(categories: readonly Category[], slug: string | null | undefined): Category | undefined {
  const normalized = normalizeCategorySlug(slug);
  return categories.find((category) => category.slug === normalized)
    ?? DEFAULT_CATEGORIES.find((category) => category.slug === normalized);
}

export function categoryName(categories: readonly Category[], slug: string | null | undefined): string {
  return findCategory(categories, slug)?.name ?? 'Berita AI & Tech';
}
