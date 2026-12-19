import type { Category, PaginatedPostsResult, Post, PostSummary } from '../types.js';
import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_SLUG } from '../lib/categories.js';
import type { PublishedPostsQuery } from '../lib/supabase.js';

export const serverPostColumns = 'id,slug,title,excerpt,content_md,status,tags,category_slug,reading_time_minutes,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
export const serverPostSummaryColumns = 'id,slug,title,excerpt,status,tags,category_slug,reading_time_minutes,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const legacyServerPostColumns = 'id,slug,title,excerpt,content_md,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const legacyServerPostSummaryColumns = 'id,slug,title,excerpt,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';

function credentials() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  return { url, key };
}

function normalizePostRow<T extends Partial<Post>>(row: T): T & { category_slug: string } {
  return {
    ...row,
    category_slug: row.category_slug || DEFAULT_CATEGORY_SLUG,
  };
}

function sanitizeSearchTerm(value: string): string {
  return value.replace(/[,()\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

function isServerSchemaFallback(status: number, errorText: string): boolean {
  if (status !== 400 && status !== 404) return false;
  return /42703|42P01|PGRST204|PGRST205|category_slug|reading_time_minutes|categories|schema cache|does not exist/i.test(errorText);
}

function parseContentRangeTotal(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const match = headerValue.match(/\/(\d+)$/);
  if (!match) return null;
  const total = Number.parseInt(match[1], 10);
  return Number.isFinite(total) ? total : null;
}

async function fetchRest(path: string, extraHeaders?: Record<string, string>): Promise<Response | null> {
  const { url, key } = credentials();
  if (!url || !key) return null;
  return fetch(`${url}/rest/v1/${path}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...extraHeaders,
    },
  });
}

async function queryPosts<T extends Post | PostSummary>(parameters: URLSearchParams, legacyColumns: string): Promise<T[]> {
  const response = await fetchRest(`posts?${parameters.toString()}`);
  if (!response) return [];
  if (!response.ok) {
    const errorText = await response.text();
    if (isServerSchemaFallback(response.status, errorText)) {
      const retryParams = new URLSearchParams(parameters);
      retryParams.set('select', legacyColumns);
      retryParams.delete('category_slug');
      const retry = await fetchRest(`posts?${retryParams.toString()}`);
      if (!retry) return [];
      if (!retry.ok) throw new Error(`Supabase posts request failed with ${retry.status}.`);
      const legacyRows = (await retry.json()) as T[];
      return legacyRows.map((row) => normalizePostRow(row));
    }
    throw new Error(`Supabase posts request failed with ${response.status}.`);
  }
  const rows = (await response.json()) as T[];
  return rows.map((row) => normalizePostRow(row));
}

function publishedParameters() {
  return new URLSearchParams({
    select: serverPostColumns,
    status: 'eq.published',
    published_at: `lte.${new Date().toISOString()}`,
  });
}

export async function listPublishedPostsServer(): Promise<PostSummary[]> {
  const parameters = publishedParameters();
  parameters.set('select', serverPostSummaryColumns);
  parameters.set('order', 'published_at.desc');
  return queryPosts<PostSummary>(parameters, legacyServerPostSummaryColumns);
}

export async function listPublishedPostsPageServer(options: PublishedPostsQuery = {}): Promise<PaginatedPostsResult> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.max(1, Math.min(50, Math.floor(options.pageSize ?? 10)));
  const category = options.category?.trim() || undefined;
  const tag = options.tag?.trim().toLowerCase() || undefined;
  const search = sanitizeSearchTerm(options.search ?? '');

  const { url, key } = credentials();
  if (!url || !key) {
    return { posts: [], total: 0, page, pageSize, totalPages: 1 };
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const buildParams = (columns: string, withCategoryFilter: boolean) => {
    const parameters = publishedParameters();
    parameters.set('select', columns);
    parameters.set('order', 'published_at.desc');
    if (withCategoryFilter && category) parameters.set('category_slug', `eq.${category}`);
    if (tag) parameters.set('tags', `cs.{${tag}}`);
    if (search) parameters.set('or', `(title.ilike.*${search}*,excerpt.ilike.*${search}*)`);
    return parameters;
  };

  const rangeHeaders = {
    Prefer: 'count=exact',
    'Range-Unit': 'items',
    Range: `${from}-${to}`,
  };

  let response = await fetchRest(`posts?${buildParams(serverPostSummaryColumns, Boolean(category)).toString()}`, rangeHeaders);
  if (!response) return { posts: [], total: 0, page, pageSize, totalPages: 1 };

  if (!response.ok && response.status !== 416) {
    const errorText = await response.text();
    if (!isServerSchemaFallback(response.status, errorText)) {
      throw new Error(`Supabase posts request failed with ${response.status}.`);
    }
    if (category && category !== DEFAULT_CATEGORY_SLUG) {
      return { posts: [], total: 0, page, pageSize, totalPages: 1 };
    }
    response = await fetchRest(`posts?${buildParams(legacyServerPostSummaryColumns, false).toString()}`, rangeHeaders);
    if (!response) return { posts: [], total: 0, page, pageSize, totalPages: 1 };
  }

  if (response.status === 416) {
    const total = parseContentRangeTotal(response.headers.get('content-range')) ?? 0;
    return {
      posts: [],
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  if (!response.ok) {
    throw new Error(`Supabase posts request failed with ${response.status}.`);
  }

  const parsedTotal = parseContentRangeTotal(response.headers.get('content-range'));
  const rawRows = (await response.json()) as PostSummary[];
  const rows = rawRows.map((row) => normalizePostRow(row));
  const total = parsedTotal ?? rows.length;
  const posts = parsedTotal === null ? rows.slice(from, to + 1) : rows;

  return {
    posts,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listLatestPublishedPostsServer(limit = 3): Promise<PostSummary[]> {
  const result = await listPublishedPostsPageServer({ page: 1, pageSize: limit });
  return result.posts;
}

export async function getPublishedPostServer(slug: string): Promise<Post | null> {
  const parameters = publishedParameters();
  parameters.set('slug', `eq.${slug}`);
  parameters.set('limit', '1');
  return (await queryPosts<Post>(parameters, legacyServerPostColumns))[0] ?? null;
}

export async function listCategoriesServer(): Promise<Category[]> {
  const response = await fetchRest('categories?select=slug,name,description,sort_order,created_at,updated_at&order=sort_order.asc,name.asc');
  if (!response) return [...DEFAULT_CATEGORIES];
  if (!response.ok) {
    const errorText = await response.text();
    if (isServerSchemaFallback(response.status, errorText)) return [...DEFAULT_CATEGORIES];
    throw new Error(`Supabase categories request failed with ${response.status}.`);
  }
  const rows = (await response.json()) as Category[];
  return rows.length > 0 ? rows : [...DEFAULT_CATEGORIES];
}

export async function listRelatedPostsServer(
  post: Pick<PostSummary, 'id' | 'category_slug' | 'tags'>,
  limit = 3,
): Promise<PostSummary[]> {
  const { url, key } = credentials();
  if (!url || !key) return [];

  const targetCategory = post.category_slug || DEFAULT_CATEGORY_SLUG;
  const collected: PostSummary[] = [];
  const seenIds = new Set<string>([post.id]);

  const primaryParams = publishedParameters();
  primaryParams.set('select', serverPostSummaryColumns);
  primaryParams.set('category_slug', `eq.${targetCategory}`);
  primaryParams.set('id', `neq.${post.id}`);
  primaryParams.set('order', 'published_at.desc');
  primaryParams.set('limit', String(limit));

  const primary = await queryPosts<PostSummary>(primaryParams, legacyServerPostSummaryColumns);
  for (const row of primary) {
    if (!seenIds.has(row.id)) {
      seenIds.add(row.id);
      collected.push(row);
    }
  }

  if (collected.length < limit) {
    const fallbackParams = publishedParameters();
    fallbackParams.set('select', serverPostSummaryColumns);
    fallbackParams.set('id', `neq.${post.id}`);
    fallbackParams.set('order', 'published_at.desc');
    fallbackParams.set('limit', String(limit + collected.length + 1));

    const fallback = await queryPosts<PostSummary>(fallbackParams, legacyServerPostSummaryColumns);
    for (const row of fallback) {
      if (collected.length >= limit) break;
      if (!seenIds.has(row.id)) {
        seenIds.add(row.id);
        collected.push(row);
      }
    }
  }

  return collected.slice(0, limit);
}

export function serverMediaUrl(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const { url } = credentials();
  if (!url) return null;
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  return `${url}/storage/v1/object/public/blog-media/${encodedPath}`;
}
