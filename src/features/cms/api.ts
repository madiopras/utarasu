import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_SLUG } from '../../lib/categories.js';
import { slugify } from '../../lib/format.js';
import { prepareInlineImageUpload } from '../../lib/media.js';
import { estimateReadingTime } from '../../lib/reading.js';
import { isSchemaFallbackError, publicMediaUrl, supabase } from '../../lib/supabase.js';
import type { Category, MediaAsset, PaginatedPostsResult, Post, PostSummary, Profile, ProfileRole } from '../../types.js';

const summaryColumns: string = 'id,slug,title,excerpt,status,tags,category_slug,reading_time_minutes,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const legacySummaryColumns: string = 'id,slug,title,excerpt,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const fullColumns: string = 'id,slug,title,excerpt,content_md,status,tags,category_slug,reading_time_minutes,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const legacyFullColumns: string = 'id,slug,title,excerpt,content_md,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';

export type AdminPostEffectiveStatus = 'published' | 'scheduled' | 'draft' | 'archived';

export interface AdminPostsQuery {
  page?: number;
  pageSize?: number;
  status?: 'all' | AdminPostEffectiveStatus;
  category?: string;
  search?: string;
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

export function effectivePostStatus(post: Pick<PostSummary, 'status' | 'published_at'>): AdminPostEffectiveStatus {
  if (post.status === 'published' && post.published_at) {
    const timestamp = new Date(post.published_at).getTime();
    if (Number.isFinite(timestamp) && timestamp > Date.now()) {
      return 'scheduled';
    }
  }
  return post.status;
}

export async function getCurrentProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id,display_name,role,created_at,updated_at')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}

export async function listProfiles(): Promise<Profile[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id,display_name,role,created_at,updated_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function updateProfile(
  id: string,
  patch: { display_name?: string; role?: ProfileRole },
): Promise<Profile> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', id)
    .select('id,display_name,role,created_at,updated_at')
    .single();
  if (error || !data) throw error ?? new Error('Profil gagal diperbarui.');
  return data as Profile;
}

export async function listAllAdminPostSummaries(): Promise<PostSummary[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('posts')
    .select(summaryColumns)
    .order('updated_at', { ascending: false });

  if (error) {
    if (!isSchemaFallbackError(error)) throw error;
    const legacy = await supabase
      .from('posts')
      .select(legacySummaryColumns)
      .order('updated_at', { ascending: false });
    if (legacy.error) throw legacy.error;
    return (legacy.data ?? []).map((row) => normalizePostRow(row as unknown as PostSummary));
  }

  return (data ?? []).map((row) => normalizePostRow(row as unknown as PostSummary));
}

export async function listAdminPostsPage(options: AdminPostsQuery = {}): Promise<PaginatedPostsResult> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.max(1, Math.min(50, Math.floor(options.pageSize ?? 15)));
  const status = options.status ?? 'all';
  const category = options.category && options.category !== 'all' ? options.category.trim() : undefined;
  const search = sanitizeSearchTerm(options.search ?? '');

  if (!supabase) {
    return { posts: [], total: 0, page, pageSize, totalPages: 1 };
  }

  const nowIso = new Date().toISOString();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const runQuery = async (cols: string, withCategoryFilter: boolean, headOnly = false) => {
    let query = supabase!
      .from('posts')
      .select(cols, { count: 'exact', head: headOnly });

    if (status === 'published') {
      query = query.eq('status', 'published').lte('published_at', nowIso);
    } else if (status === 'scheduled') {
      query = query.eq('status', 'published').gt('published_at', nowIso);
    } else if (status === 'draft' || status === 'archived') {
      query = query.eq('status', status);
    }

    if (withCategoryFilter && category) {
      query = query.eq('category_slug', category);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,slug.ilike.%${search}%,excerpt.ilike.%${search}%`);
    }

    if (!headOnly) {
      query = query.order('updated_at', { ascending: false }).range(from, to);
    }

    return query;
  };

  let response = await runQuery(summaryColumns, Boolean(category));
  let usingLegacy = false;

  if (response.error && isSchemaFallbackError(response.error)) {
    if (category && category !== DEFAULT_CATEGORY_SLUG) {
      return { posts: [], total: 0, page, pageSize, totalPages: 1 };
    }
    usingLegacy = true;
    response = await runQuery(legacySummaryColumns, false);
  }

  if (response.error?.code === 'PGRST103') {
    const countRes = await runQuery(
      usingLegacy ? legacySummaryColumns : summaryColumns,
      !usingLegacy && Boolean(category),
      true,
    );
    if (countRes.error) throw countRes.error;
    const total = countRes.count ?? 0;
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
  const total = response.count ?? rows.length;
  return {
    posts: rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdminPost(id: string): Promise<Post | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('posts')
    .select(fullColumns)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    if (!isSchemaFallbackError(error)) throw error;
    const legacy = await supabase
      .from('posts')
      .select(legacyFullColumns)
      .eq('id', id)
      .maybeSingle();
    if (legacy.error) throw legacy.error;
    return legacy.data ? normalizePostRow(legacy.data as unknown as Post) : null;
  }

  return data ? normalizePostRow(data as unknown as Post) : null;
}

export async function saveAdminPost(post: Post, options: { schemaReady: boolean }): Promise<Post> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');

  const normalizedTags = Array.from(
    new Set(
      post.tags
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  );

  const normalizedSlug = slugify(post.slug || post.title);
  const publishedAt = post.status === 'published'
    ? (post.published_at || new Date().toISOString())
    : post.published_at;
  const readingTime = estimateReadingTime(post.content_md);

  const legacyBase = {
    id: post.id,
    slug: normalizedSlug,
    title: post.title,
    excerpt: post.excerpt,
    content_md: post.content_md,
    status: post.status,
    tags: normalizedTags,
    cover_image_path: post.cover_image_path,
    cover_image_alt: post.cover_image_alt,
    social_image_path: post.social_image_path,
    social_image_alt: post.social_image_alt,
    seo_title: post.seo_title,
    seo_description: post.seo_description,
    author_name: post.author_name,
    author_id: post.author_id,
    updated_by: post.updated_by,
    published_at: publishedAt,
  };

  if (options.schemaReady) {
    const fullPayload = {
      ...legacyBase,
      category_slug: post.category_slug || DEFAULT_CATEGORY_SLUG,
      reading_time_minutes: readingTime,
    };
    const { data, error } = await supabase
      .from('posts')
      .upsert(fullPayload)
      .select(fullColumns)
      .single();

    if (!error && data) {
      return normalizePostRow(data as unknown as Post);
    }
    if (error && !isSchemaFallbackError(error)) {
      throw error;
    }
  }

  const { data, error } = await supabase
    .from('posts')
    .upsert(legacyBase)
    .select(legacyFullColumns)
    .single();

  if (error || !data) throw error ?? new Error('Artikel gagal disimpan.');
  return normalizePostRow(data as unknown as Post);
}

export async function archiveAdminPost(id: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase
    .from('posts')
    .update({ status: 'archived', updated_by: userId })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteAdminPost(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', id)
    .in('status', ['draft', 'archived']);
  if (error) throw error;
}

export async function listDistinctTags(): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('posts').select('tags');
  if (error) throw error;
  const tagSet = new Set<string>();
  for (const row of (data ?? []) as Array<{ tags?: string[] }>) {
    for (const tag of row.tags ?? []) {
      const cleaned = tag.trim().toLowerCase();
      if (cleaned) tagSet.add(cleaned);
    }
  }
  return Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'id'));
}

export async function listAdminCategories(): Promise<Category[]> {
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

export async function upsertCategory(
  category: { slug: string; name: string; description: string; sort_order: number },
  existingSlug?: string,
): Promise<Category> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const payload = {
    slug: slugify(category.slug),
    name: category.name.trim(),
    description: category.description.trim(),
    sort_order: Number.isFinite(category.sort_order) ? Math.round(category.sort_order) : 100,
  };

  if (existingSlug) {
    const { data, error } = await supabase
      .from('categories')
      .update(payload)
      .eq('slug', existingSlug)
      .select('slug,name,description,sort_order,created_at,updated_at')
      .single();
    if (error || !data) throw error ?? new Error('Kategori gagal diperbarui.');
    return data as Category;
  }

  const { data, error } = await supabase
    .from('categories')
    .insert(payload)
    .select('slug,name,description,sort_order,created_at,updated_at')
    .single();
  if (error || !data) throw error ?? new Error('Kategori gagal dibuat.');
  return data as Category;
}

export async function deleteCategory(slug: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase.from('categories').delete().eq('slug', slug);
  if (error) throw error;
}

interface StorageListEntry {
  id: string | null;
  name: string;
  created_at?: string | null;
  updated_at?: string | null;
  metadata?: { size?: number; mimetype?: string } | null;
}

export async function listMediaAssets(): Promise<MediaAsset[]> {
  if (!supabase) return [];
  const assets: MediaAsset[] = [];

  async function collectFolder(prefix: string, depth: number): Promise<void> {
    if (depth > 3 || !supabase) return;
    const { data, error } = await supabase.storage
      .from('blog-media')
      .list(prefix, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });

    if (error) throw error;
    const entries = (data ?? []) as StorageListEntry[];
    const subfolders: string[] = [];

    for (const entry of entries) {
      if (!entry.name || entry.name === '.emptyFolderPlaceholder') continue;
      const fullPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) {
        subfolders.push(fullPath);
      } else {
        assets.push({
          name: entry.name,
          path: fullPath,
          publicUrl: publicMediaUrl(fullPath) || '',
          size: typeof entry.metadata?.size === 'number' ? entry.metadata.size : null,
          mimeType: typeof entry.metadata?.mimetype === 'string' ? entry.metadata.mimetype : null,
          createdAt: entry.created_at ?? null,
          updatedAt: entry.updated_at ?? null,
        });
      }
    }

    for (let index = 0; index < subfolders.length; index += 5) {
      const batch = subfolders.slice(index, index + 5);
      await Promise.all(batch.map((folderPath) => collectFolder(folderPath, depth + 1)));
    }
  }

  await collectFolder('', 0);
  return assets.sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
}

export async function uploadInlineMedia(file: File, folder = 'media'): Promise<MediaAsset> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const prepared = await prepareInlineImageUpload(file);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '') || 'media';
  const path = `${cleanFolder}/${crypto.randomUUID()}.${prepared.extension}`;
  const { error } = await supabase.storage
    .from('blog-media')
    .upload(path, prepared.file, { upsert: false, contentType: prepared.file.type });
  if (error) throw error;
  return {
    name: `${path.split('/').pop() || path}`,
    path,
    publicUrl: publicMediaUrl(path) || '',
    size: prepared.file.size,
    mimeType: prepared.file.type,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteMediaAsset(path: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { error } = await supabase.storage.from('blog-media').remove([path]);
  if (error) throw error;
}
