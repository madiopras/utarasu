import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useInitialData } from '../app/initial-data.js';
import { Link } from '../app/router.js';
import { BlogShell } from '../components/SiteShell.js';
import { formatDateId } from '../lib/format.js';
import { listPublishedPosts } from '../lib/supabase.js';
import { useSeo } from '../lib/seo.js';
import type { PostSummary } from '../types.js';

export function BlogPage() {
  const initialData = useInitialData();
  const serverPosts = initialData?.pathname === '/blog' ? initialData.posts : undefined;
  const [posts, setPosts] = useState<PostSummary[]>(serverPosts ?? []);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(serverPosts ? (initialData?.loadError ? 'error' : 'ready') : 'loading');
  useSeo({ title: 'Blog — utaraSU', description: 'Catatan utaraSU tentang proses pilot, SaaS, dan penggunaan AI yang bertanggung jawab.', canonical: '/blog' });
  useEffect(() => {
    if (serverPosts) return;
    listPublishedPosts().then((data) => { setPosts(data); setState('ready'); }).catch(() => setState('error'));
  }, [serverPosts]);
  return (
    <BlogShell><main className="inner-page blog-page">
      <header className="inner-hero"><span className="language-note">Bahasa Indonesia</span><h1>Catatan dari proses membangun.</h1><p>Eksperimen, pembelajaran pilot, dan penggunaan AI yang bertanggung jawab—ditulis dari Medan.</p></header>
      <section className="page-section">
        {state === 'loading' && <div className="article-skeleton" aria-label="Memuat artikel"><span /><span /><span /></div>}
        {state === 'error' && <div className="empty-state" role="alert"><strong>Artikel belum dapat dimuat.</strong><p>Periksa koneksi lalu muat ulang halaman ini.</p></div>}
        {state === 'ready' && posts.length === 0 && <div className="empty-state"><strong>Belum ada artikel terbit.</strong><p>Tim utaraSU sedang menyiapkan catatan pertama dari proses pilot.</p></div>}
        {posts.length > 0 && <div className="blog-index">{posts.map((post, index) => <Link className={index === 0 ? 'blog-index__item is-featured' : 'blog-index__item'} to={`/blog/${post.slug}`} key={post.id}><span>{formatDateId(post.published_at)}</span><h2>{post.title}</h2><p>{post.excerpt}</p><ArrowRight aria-hidden="true" /></Link>)}</div>}
      </section>
    </main></BlogShell>
  );
}
