import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Category, PaginatedPostsResult, Post, PostSummary } from '../types.js';
import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_SLUG } from './categories.js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = (
  import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env?.VITE_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

const postColumns = 'id,slug,title,excerpt,content_md,status,tags,category_slug,reading_time_minutes,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const postSummaryColumns = 'id,slug,title,excerpt,status,tags,category_slug,reading_time_minutes,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const legacyPostColumns = 'id,slug,title,excerpt,content_md,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const legacyPostSummaryColumns = 'id,slug,title,excerpt,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';

export interface PublishedPostsQuery {
  page?: number;
  pageSize?: number;
  category?: string;
  tag?: string;
  search?: string;
}

interface SupabaseErrorLike {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

export function isSchemaFallbackError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as SupabaseErrorLike;
  const code = candidate.code ?? '';
  if (code === '42703' || code === '42P01' || code === 'PGRST204' || code === 'PGRST205') return true;
  const combined = `${candidate.message ?? ''} ${candidate.details ?? ''} ${candidate.hint ?? ''}`;
  return /category_slug|reading_time_minutes|public\.categories|categories.*schema cache|column .* does not exist/i.test(combined);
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

export async function listPublishedPosts(): Promise<PostSummary[]> {
  if (!supabase) return [];
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('posts')
    .select(postSummaryColumns)
    .eq('status', 'published')
    .lte('published_at', nowIso)
    .order('published_at', { ascending: false });

  if (error) {
    if (!isSchemaFallbackError(error)) throw error;
    const legacy = await supabase
      .from('posts')
      .select(legacyPostSummaryColumns)
      .eq('status', 'published')
      .lte('published_at', nowIso)
      .order('published_at', { ascending: false });
    if (legacy.error) throw legacy.error;
    return (legacy.data ?? []).map((row) => normalizePostRow(row as unknown as PostSummary));
  }

  return (data ?? []).map((row) => normalizePostRow(row as unknown as PostSummary));
}

export async function listPublishedPostsPage(options: PublishedPostsQuery = {}): Promise<PaginatedPostsResult> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.max(1, Math.min(50, Math.floor(options.pageSize ?? 10)));
  const category = options.category?.trim() || undefined;
  const tag = options.tag?.trim().toLowerCase() || undefined;
  const search = sanitizeSearchTerm(options.search ?? '');

  if (!supabase) {
    return { posts: [], total: 0, page, pageSize, totalPages: 1 };
  }

  const nowIso = new Date().toISOString();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const runQuery = async (columns: string, withCategoryFilter: boolean, headOnly = false) => {
    let query = supabase!
      .from('posts')
      .select(columns, { count: 'exact', head: headOnly })
      .eq('status', 'published')
      .lte('published_at', nowIso);

    if (withCategoryFilter && category) query = query.eq('category_slug', category);
    if (tag) query = query.contains('tags', [tag]);
    if (search) query = query.or(`title.ilike.%${search}%,excerpt.ilike.%${search}%`);
    if (!headOnly) {
      query = query.order('published_at', { ascending: false }).range(from, to);
    }
    return query;
  };

  let response = await runQuery(postSummaryColumns, Boolean(category));
  let usingLegacy = false;

  if (response.error && isSchemaFallbackError(response.error)) {
    if (category && category !== DEFAULT_CATEGORY_SLUG) {
      return { posts: [], total: 0, page, pageSize, totalPages: 1 };
    }
    usingLegacy = true;
    response = await runQuery(legacyPostSummaryColumns, false);
  }

  if (response.error?.code === 'PGRST103') {
    const countResponse = await runQuery(usingLegacy ? legacyPostSummaryColumns : postSummaryColumns, !usingLegacy && Boolean(category), true);
    if (countResponse.error) throw countResponse.error;
    const total = countResponse.count ?? 0;
    return {
      posts: [],
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  if (response.error) throw response.error;

  const rows = (response.data ?? []).map((row) => normalizePostRow(row as unknown as PostSummary));
  const hasExactCount = typeof response.count === 'number';
  const total = hasExactCount ? response.count! : rows.length;
  const posts = hasExactCount ? rows : rows.slice(from, to + 1);
  return {
    posts,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listLatestPublishedPosts(limit = 3): Promise<PostSummary[]> {
  const result = await listPublishedPostsPage({ page: 1, pageSize: limit });
  return result.posts;
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  if (!supabase) return null;
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('posts')
    .select(postColumns)
    .eq('slug', slug)
    .eq('status', 'published')
    .lte('published_at', nowIso)
    .maybeSingle();

  if (error) {
    if (!isSchemaFallbackError(error)) throw error;
    const legacy = await supabase
      .from('posts')
      .select(legacyPostColumns)
      .eq('slug', slug)
      .eq('status', 'published')
      .lte('published_at', nowIso)
      .maybeSingle();
    if (legacy.error) throw legacy.error;
    return legacy.data ? normalizePostRow(legacy.data as unknown as Post) : null;
  }

  return data ? normalizePostRow(data as unknown as Post) : null;
}

export async function listCategories(): Promise<Category[]> {
  if (!supabase) return [...DEFAULT_CATEGORIES];
  const { data, error } = await supabase
    .from('categories')
    .select('slug,name,description,sort_order,created_at,updated_at')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    if (isSchemaFallbackError(error)) return [...DEFAULT_CATEGORIES];
    throw error;
  }

  const rows = (data ?? []) as Category[];
  return rows.length > 0 ? rows : [...DEFAULT_CATEGORIES];
}

export async function listRelatedPosts(
  post: Pick<PostSummary, 'id' | 'category_slug' | 'tags'>,
  limit = 3,
): Promise<PostSummary[]> {
  if (!supabase) return [];
  const nowIso = new Date().toISOString();
  const targetCategory = post.category_slug || DEFAULT_CATEGORY_SLUG;

  const collected: PostSummary[] = [];
  const seenIds = new Set<string>([post.id]);

  const primary = await supabase
    .from('posts')
    .select(postSummaryColumns)
    .eq('status', 'published')
    .lte('published_at', nowIso)
    .eq('category_slug', targetCategory)
    .neq('id', post.id)
    .order('published_at', { ascending: false })
    .limit(limit);

  let legacyMode = false;
  if (primary.error) {
    if (!isSchemaFallbackError(primary.error)) throw primary.error;
    legacyMode = true;
  } else {
    for (const row of primary.data ?? []) {
      const normalized = normalizePostRow(row as unknown as PostSummary);
      if (!seenIds.has(normalized.id)) {
        seenIds.add(normalized.id);
        collected.push(normalized);
      }
    }
  }

  if (collected.length < limit) {
    const fallbackColumns: string = legacyMode ? legacyPostSummaryColumns : postSummaryColumns;
    const fallback = await supabase
      .from('posts')
      .select(fallbackColumns)
      .eq('status', 'published')
      .lte('published_at', nowIso)
      .neq('id', post.id)
      .order('published_at', { ascending: false })
      .limit(limit + collected.length + 1);

    if (fallback.error) throw fallback.error;
    for (const row of fallback.data ?? []) {
      if (collected.length >= limit) break;
      const normalized = normalizePostRow(row as unknown as PostSummary);
      if (!seenIds.has(normalized.id)) {
        seenIds.add(normalized.id);
        collected.push(normalized);
      }
    }
  }

  return collected.slice(0, limit);
}

export async function checkCmsSchemaReady(): Promise<boolean> {
  if (!supabase) return false;
  const [catCheck, postCheck] = await Promise.all([
    supabase.from('categories').select('slug').limit(1),
    supabase.from('posts').select('category_slug,reading_time_minutes').limit(1),
  ]);
  if (catCheck.error && isSchemaFallbackError(catCheck.error)) return false;
  if (postCheck.error && isSchemaFallbackError(postCheck.error)) return false;
  return !catCheck.error && !postCheck.error;
}

export function publicMediaUrl(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (supabase) return supabase.storage.from('blog-media').getPublicUrl(path).data.publicUrl;
  const fallbackUrl = typeof process !== 'undefined'
    ? (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
    : '';
  if (!fallbackUrl) return null;
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  return `${fallbackUrl}/storage/v1/object/public/blog-media/${encodedPath}`;
}
