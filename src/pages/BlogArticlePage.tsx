import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link, useParams } from '../app/router';
import { BlogShell } from '../components/SiteShell';
import { formatDateId } from '../lib/format';
import { getPublishedPost, publicMediaUrl } from '../lib/supabase';
import { useSeo } from '../lib/seo';
import type { Post } from '../types';

export function BlogArticlePage() {
  const { slug = '' } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useSeo({ title: `${post?.seo_title || post?.title || 'Artikel'} — utaraSU`, description: post?.seo_description || post?.excerpt || 'Artikel utaraSU.', canonical: `/blog/${slug}` });
  useEffect(() => { getPublishedPost(slug).then((data) => { setPost(data); setState('ready'); }).catch(() => setState('error')); }, [slug]);
  const cover = publicMediaUrl(post?.cover_image_path ?? null);
  return (
    <BlogShell><main className="article-page">
      {state === 'loading' && <div className="article-loading">Memuat artikel…</div>}
      {state === 'error' && <div className="article-loading" role="alert">Artikel belum dapat dimuat.</div>}
      {state === 'ready' && !post && <div className="article-loading"><strong>Artikel tidak ditemukan.</strong><Link className="text-link" to="/blog"><ArrowLeft aria-hidden="true" />Kembali ke blog</Link></div>}
      {post && <>
        <header className="article-header"><Link className="back-link" to="/blog"><ArrowLeft aria-hidden="true" />Kembali ke blog</Link><span>{formatDateId(post.published_at)}</span><h1>{post.title}</h1><p>{post.excerpt}</p>{post.tags.length > 0 && <div className="tag-list">{post.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</header>
        {cover && <figure className="article-cover"><img src={cover} alt={post.cover_image_alt || ''} /></figure>}
        <article className="article-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content_md}</ReactMarkdown></article>
      </>}
    </main></BlogShell>
  );
}
