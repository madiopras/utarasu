import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Post, PostSummary } from '../types.js';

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

const postColumns = 'id,slug,title,excerpt,content_md,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';
const postSummaryColumns = 'id,slug,title,excerpt,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';

export async function listPublishedPosts(): Promise<PostSummary[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('posts')
    .select(postSummaryColumns)
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as PostSummary[];
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('posts')
    .select(postColumns)
    .eq('slug', slug)
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data as Post | null;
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
