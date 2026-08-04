import type { Post, PostSummary } from '../types.js';

export const serverPostColumns = 'id,slug,title,excerpt,content_md,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
export const serverPostSummaryColumns = 'id,slug,title,excerpt,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';

function credentials() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  return { url, key };
}

async function queryPosts<T extends Post | PostSummary>(parameters: URLSearchParams): Promise<T[]> {
  const { url, key } = credentials();
  if (!url || !key) return [];
  const response = await fetch(`${url}/rest/v1/posts?${parameters.toString()}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!response.ok) throw new Error(`Supabase posts request failed with ${response.status}.`);
  return await response.json() as T[];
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
  return queryPosts<PostSummary>(parameters);
}

export async function getPublishedPostServer(slug: string): Promise<Post | null> {
  const parameters = publishedParameters();
  parameters.set('slug', `eq.${slug}`);
  parameters.set('limit', '1');
  return (await queryPosts<Post>(parameters))[0] ?? null;
}

export function serverMediaUrl(path: string | null): string | null {
  if (!path) return null;
  const { url } = credentials();
  if (!url) return null;
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  return `${url}/storage/v1/object/public/blog-media/${encodedPath}`;
}
