import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useInitialData } from '../app/initial-data.js';
import { Link, useParams } from '../app/router.js';
import { MarkdownContent } from '../components/MarkdownContent.js';
import { BlogShell } from '../components/SiteShell.js';
import { formatDateId } from '../lib/format.js';
import { getPublishedPost, publicMediaUrl } from '../lib/supabase.js';
import { articleStructuredData, useSeo } from '../lib/seo.js';
import type { Post } from '../types.js';

export function BlogArticlePage() {
  const { slug = '' } = useParams();
  const initialData = useInitialData();
  const hasServerData = initialData?.pathname === `/blog/${slug}` && Object.prototype.hasOwnProperty.call(initialData, 'post');
  const [post, setPost] = useState<Post | null>(hasServerData ? initialData?.post ?? null : null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(hasServerData ? (initialData?.loadError ? 'error' : 'ready') : 'loading');
  const cover = publicMediaUrl(post?.cover_image_path ?? null);
  const socialImage = publicMediaUrl(post?.social_image_path ?? null);
  const rasterCover = post?.cover_image_path && !post.cover_image_path.toLowerCase().endsWith('.svg') ? cover : null;
  const seoImage = socialImage || rasterCover || '/logo.png';
  const rawTitle = post?.seo_title || post?.title || 'Artikel';
  const seoTitle = /utarasu/i.test(rawTitle) ? rawTitle : `${rawTitle} — utaraSU`;
  useSeo({ title: seoTitle, description: post?.seo_description || post?.excerpt || 'Artikel utaraSU.', canonical: `/blog/${slug}`, index: state === 'ready' && Boolean(post), type: 'article', image: seoImage, imageAlt: post?.social_image_alt || post?.cover_image_alt, publishedAt: post?.published_at, modifiedAt: post?.updated_at, tags: post?.tags, structuredData: post ? articleStructuredData(post, seoImage) : [] });
  useEffect(() => {
    if (hasServerData) return;
    getPublishedPost(slug).then((data) => { setPost(data); setState('ready'); }).catch(() => setState('error'));
  }, [hasServerData, slug]);
  return (
    <BlogShell><main className="article-page">
      {state === 'loading' && <div className="article-loading">Memuat artikel…</div>}
      {state === 'error' && <div className="article-loading" role="alert">Artikel belum dapat dimuat.</div>}
      {state === 'ready' && !post && <div className="article-loading"><strong>Artikel tidak ditemukan.</strong><Link className="text-link" to="/blog"><ArrowLeft aria-hidden="true" />Kembali ke blog</Link></div>}
      {post && <>
        <header className="article-header"><Link className="back-link" to="/blog"><ArrowLeft aria-hidden="true" />Kembali ke blog</Link><time dateTime={post.published_at || undefined}>{formatDateId(post.published_at)}</time><h1>{post.title}</h1><p>{post.excerpt}</p><p className="article-byline">Oleh {post.author_name || 'Tim utaraSU'}</p>{post.tags.length > 0 && <div className="tag-list">{post.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</header>
        {cover && <figure className="article-cover"><img src={cover} alt={post.cover_image_alt || post.title} width={1600} height={900} /></figure>}
        <article className="article-body"><MarkdownContent>{post.content_md}</MarkdownContent></article>
      </>}
    </main></BlogShell>
  );
}
