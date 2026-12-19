import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Clock, Copy, List, Share2 } from 'lucide-react';
import { useInitialData } from '../app/initial-data.js';
import { blogCategoryPath, blogTagPath } from '../app/public-routes.js';
import { Link, useParams } from '../app/router.js';
import { MarkdownContent } from '../components/MarkdownContent.js';
import { BlogShell } from '../components/SiteShell.js';
import { DEFAULT_CATEGORIES, findCategory } from '../lib/categories.js';
import { formatDateId } from '../lib/format.js';
import { estimateReadingTime, extractHeadings, formatReadingTimeId } from '../lib/reading.js';
import { articleStructuredData, useSeo } from '../lib/seo.js';
import { getPublishedPost, listCategories, listRelatedPosts, publicMediaUrl } from '../lib/supabase.js';
import type { Category, Post, PostSummary } from '../types.js';

function articleCtaCopy(categorySlug: string | undefined): { title: string; body: string } {
  if (categorySlug === 'vibe-coding') {
    return {
      title: 'Ingin membangun aplikasi internal atau MVP lebih cepat?',
      body: 'Tim utaraSU memadukan alur AI coding modern dengan standar engineering produksi untuk perusahaan, sekolah, dan UMKM di Sumatera.',
    };
  }
  if (categorySlug === 'arsitektur-software') {
    return {
      title: 'Merancang sistem yang siap bertumbuh bersama tim Anda?',
      body: 'Kami membantu merancang dan membangun arsitektur SaaS serta integrasi AI yang terukur mulai dari pilot hingga skala penuh.',
    };
  }
  if (categorySlug === 'video-ai') {
    return {
      title: 'Butuh automasi konten atau integrasi AI untuk bisnis Anda?',
      body: 'Diskusikan kebutuhan otomasi multimedia, pelatihan tim, atau pengembangan tools AI khusus bersama tim utaraSU.',
    };
  }
  return {
    title: 'Punya satu alur kerja yang ingin diuji bersama AI?',
    body: 'Mulai dari program pilot yang fokus dan terukur bersama utaraSU untuk perusahaan, sekolah, maupun UMKM.',
  };
}

function RelatedCover({ post }: { post: PostSummary }) {
  const coverUrl = publicMediaUrl(post.cover_image_path) || publicMediaUrl(post.social_image_path);
  const [failed, setFailed] = useState(false);

  if (coverUrl && !failed) {
    return (
      <div className="blog-index__cover">
        <img
          src={coverUrl}
          alt={post.cover_image_alt || post.social_image_alt || post.title}
          width={1600}
          height={900}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div className="blog-index__cover blog-index__cover--fallback" aria-hidden="true">
      <span className="blog-index__cover-badge">
        <img src="/logo.png" width={780} height={320} alt="" loading="lazy" />
      </span>
    </div>
  );
}

export function BlogArticlePage() {
  const { slug = '' } = useParams();
  const initialData = useInitialData();
  const hasServerData = Boolean(
    initialData
    && initialData.pathname === `/blog/${slug}`
    && Object.prototype.hasOwnProperty.call(initialData, 'post'),
  );

  const [post, setPost] = useState<Post | null>(hasServerData ? initialData?.post ?? null : null);
  const [categories, setCategories] = useState<Category[]>(
    initialData?.categories && initialData.categories.length > 0 ? initialData.categories : [...DEFAULT_CATEGORIES],
  );
  const [relatedPosts, setRelatedPosts] = useState<PostSummary[]>(
    hasServerData ? initialData?.relatedPosts ?? [] : [],
  );
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(
    hasServerData ? (initialData?.loadError ? 'error' : 'ready') : 'loading',
  );
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');

  const cover = publicMediaUrl(post?.cover_image_path ?? null);
  const socialImage = publicMediaUrl(post?.social_image_path ?? null);
  const rasterCover = post?.cover_image_path && !post.cover_image_path.toLowerCase().endsWith('.svg') ? cover : null;
  const seoImage = socialImage || rasterCover || '/logo.png';
  const rawTitle = post?.seo_title || post?.title || 'Artikel';
  const seoTitle = /utarasu/i.test(rawTitle) ? rawTitle : `${rawTitle} — utaraSU`;
  const category = post ? findCategory(categories, post.category_slug) : undefined;
  const headings = useMemo(() => extractHeadings(post?.content_md ?? ''), [post?.content_md]);
  const readingMinutes = post ? (post.reading_time_minutes ?? estimateReadingTime(post.content_md)) : 1;
  const hasToc = headings.length >= 3;
  const structuredData = useMemo(
    () => (post ? articleStructuredData(post, seoImage, category) : []),
    [category, post, seoImage],
  );

  useSeo({
    title: seoTitle,
    description: post?.seo_description || post?.excerpt || 'Artikel utaraSU.',
    canonical: `/blog/${slug}`,
    index: state === 'ready' && Boolean(post),
    type: 'article',
    image: seoImage,
    imageAlt: post?.social_image_alt || post?.cover_image_alt,
    publishedAt: post?.published_at,
    modifiedAt: post?.updated_at,
    tags: post?.tags,
    structuredData,
  });

  useEffect(() => {
    if (hasServerData) return;
    let cancelled = false;
    setState('loading');

    Promise.all([
      getPublishedPost(slug),
      listCategories().catch(() => [...DEFAULT_CATEGORIES]),
    ])
      .then(async ([fetchedPost, fetchedCategories]) => {
        if (cancelled) return;
        setCategories(fetchedCategories);
        setPost(fetchedPost);
        if (fetchedPost) {
          const related = await listRelatedPosts(fetchedPost, 3).catch(() => []);
          if (!cancelled) setRelatedPosts(related);
        } else {
          setRelatedPosts([]);
        }
        if (!cancelled) setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });

    return () => { cancelled = true; };
  }, [hasServerData, slug]);

  useEffect(() => {
    if (copyState === 'idle') return;
    const timeout = window.setTimeout(() => setCopyState('idle'), 2200);
    return () => window.clearTimeout(timeout);
  }, [copyState]);

  const siteOrigin = (import.meta.env?.VITE_SITE_URL?.trim() || 'https://utarasu.com').replace(/\/$/, '');
  const shareUrl = post ? `${siteOrigin}/blog/${post.slug}` : `${siteOrigin}/blog`;
  const cta = articleCtaCopy(post?.category_slug);

  async function copyArticleLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyState('copied');
    } catch {
      setCopyState('idle');
    }
  }

  return (
    <BlogShell>
      <main className="article-page">
        {state === 'loading' && <div className="article-loading">Memuat artikel…</div>}
        {state === 'error' && <div className="article-loading" role="alert">Artikel belum dapat dimuat.</div>}
        {state === 'ready' && !post && (
          <div className="article-loading">
            <strong>Artikel tidak ditemukan.</strong>
            <Link className="text-link" to="/blog"><ArrowLeft aria-hidden="true" />Kembali ke blog</Link>
          </div>
        )}
        {post && (
          <>
            <header className="article-header">
              <nav className="article-breadcrumb" aria-label="Breadcrumb">
                <Link to="/blog">Blog</Link>
                {category && (
                  <>
                    <ChevronRight aria-hidden="true" />
                    <Link to={blogCategoryPath(category.slug)}>{category.name}</Link>
                  </>
                )}
              </nav>

              <div className="article-meta-row">
                {category && (
                  <Link className="blog-index__category" to={blogCategoryPath(category.slug)}>
                    {category.name}
                  </Link>
                )}
                <time dateTime={post.published_at || undefined}>{formatDateId(post.published_at)}</time>
                <span className="article-reading-time">
                  <Clock aria-hidden="true" />
                  {formatReadingTimeId(readingMinutes)}
                </span>
              </div>

              <h1>{post.title}</h1>
              <p>{post.excerpt}</p>
              <p className="article-byline">Oleh {post.author_name || 'Tim utaraSU'}</p>
              {post.tags.length > 0 && (
                <div className="tag-list">
                  {post.tags.map((tag) => (
                    <Link key={tag} to={blogTagPath(tag)}>#{tag}</Link>
                  ))}
                </div>
              )}
            </header>

            {cover && (
              <figure className="article-cover">
                <img src={cover} alt={post.cover_image_alt || post.title} width={1600} height={900} />
              </figure>
            )}

            <div className={hasToc ? 'article-layout has-toc' : 'article-layout'}>
              {hasToc && (
                <aside className="article-toc article-toc--desktop" aria-label="Daftar isi artikel">
                  <div className="article-toc__head">
                    <List aria-hidden="true" />
                    <span>Daftar isi</span>
                  </div>
                  <ol className="article-toc__list">
                    {headings.map((item) => (
                      <li key={item.id} className={item.level === 3 ? 'is-sub' : undefined}>
                        <a href={`#${item.id}`}>{item.text}</a>
                      </li>
                    ))}
                  </ol>
                </aside>
              )}

              <div className="article-layout__main">
                {hasToc && (
                  <details className="article-toc article-toc--mobile">
                    <summary>
                      <List aria-hidden="true" />
                      <span>Daftar isi ({headings.length} bagian)</span>
                    </summary>
                    <ol className="article-toc__list">
                      {headings.map((item) => (
                        <li key={item.id} className={item.level === 3 ? 'is-sub' : undefined}>
                          <a href={`#${item.id}`}>{item.text}</a>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}

                <article className="article-body">
                  <MarkdownContent>{post.content_md}</MarkdownContent>
                </article>

                <section className="article-share" aria-label="Bagikan artikel">
                  <span className="article-share__label">
                    <Share2 aria-hidden="true" />
                    Bagikan artikel ini
                  </span>
                  <div className="article-share__actions">
                    <a
                      className="button button--outline"
                      href={`https://wa.me/?text=${encodeURIComponent(`${post.title}\n${shareUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp
                    </a>
                    <a
                      className="button button--outline"
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      LinkedIn
                    </a>
                    <a
                      className="button button--outline"
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      X
                    </a>
                    <button className="button button--outline" type="button" onClick={copyArticleLink}>
                      {copyState === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      <span>{copyState === 'copied' ? 'Tersalin' : 'Salin tautan'}</span>
                    </button>
                  </div>
                </section>

                <aside className="article-cta">
                  <div>
                    <span>utaraSU Pilot &amp; AI</span>
                    <h2>{cta.title}</h2>
                    <p>{cta.body}</p>
                  </div>
                  <div className="article-cta__actions">
                    <Link className="button button--accent" to="/id/kontak">
                      Diskusikan kebutuhan
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link className="button button--outline" to="/id/solusi">
                      Lihat solusi
                    </Link>
                  </div>
                </aside>
              </div>
            </div>

            {relatedPosts.length > 0 && (
              <section className="article-related" aria-labelledby="article-related-heading">
                <div className="article-related__head">
                  <h2 id="article-related-heading">Artikel terkait lainnya</h2>
                  <Link className="text-link" to={category ? blogCategoryPath(category.slug) : '/blog'}>
                    Lihat semua
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
                <div className="article-related__grid">
                  {relatedPosts.map((related) => {
                    const relatedCategory = findCategory(categories, related.category_slug);
                    return (
                      <article className="blog-index__card" key={related.id}>
                        <Link className="blog-index__item" to={`/blog/${related.slug}`}>
                          <RelatedCover post={related} />
                          <div className="blog-index__body">
                            <div className="blog-index__meta">
                              <span className="blog-index__category">{relatedCategory?.name ?? 'Berita AI & Tech'}</span>
                              <time dateTime={related.published_at || undefined}>{formatDateId(related.published_at)}</time>
                            </div>
                            <h3>{related.title}</h3>
                            <span className="blog-index__more">
                              Baca artikel
                              <ArrowRight aria-hidden="true" />
                            </span>
                          </div>
                        </Link>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </BlogShell>
  );
}
