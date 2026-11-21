import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useInitialData } from '../app/initial-data.js';
import { BLOG_POSTS_PER_PAGE, blogPageHref, parseBlogPageParam } from '../app/public-routes.js';
import { Link, useLocation } from '../app/router.js';
import { BlogShell } from '../components/SiteShell.js';
import { formatDateId } from '../lib/format.js';
import { listPublishedPosts, publicMediaUrl } from '../lib/supabase.js';
import { blogIndexStructuredData, useSeo } from '../lib/seo.js';
import type { PostSummary } from '../types.js';

export const POSTS_PER_PAGE = BLOG_POSTS_PER_PAGE;

function buildPageItems(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const items: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) items.push('ellipsis');
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

function BlogCardCover({ post, priority }: { post: PostSummary; priority: boolean }) {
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
          loading={priority ? 'eager' : 'lazy'}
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

export function BlogPage() {
  const { search } = useLocation();
  const initialData = useInitialData();
  const serverPosts = initialData?.pathname === '/blog' ? initialData.posts : undefined;
  const [posts, setPosts] = useState<PostSummary[]>(serverPosts ?? []);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(serverPosts ? (initialData?.loadError ? 'error' : 'ready') : 'loading');

  const parsedPage = parseBlogPageParam(search);
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const currentPage = Math.min(parsedPage.page, totalPages);
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const visiblePosts = posts.slice(startIndex, startIndex + POSTS_PER_PAGE);
  const rangeStart = posts.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + POSTS_PER_PAGE, posts.length);
  const pageItems = buildPageItems(currentPage, totalPages);
  const canonicalPath = blogPageHref(currentPage);
  const structuredData = useMemo(() => blogIndexStructuredData(canonicalPath), [canonicalPath]);

  useSeo({
    title: currentPage > 1 ? `Blog — Halaman ${currentPage} — utaraSU` : 'Blog — utaraSU',
    description: 'Catatan utaraSU tentang proses pilot, SaaS, dan penggunaan AI yang bertanggung jawab.',
    canonical: canonicalPath,
    prev: currentPage > 1 ? blogPageHref(currentPage - 1) : null,
    next: currentPage < totalPages ? blogPageHref(currentPage + 1) : null,
    structuredData,
  });

  useEffect(() => {
    if (serverPosts) return;
    listPublishedPosts().then((data) => { setPosts(data); setState('ready'); }).catch(() => setState('error'));
  }, [serverPosts]);

  return (
    <BlogShell>
      <main className="inner-page blog-page">
        <header className="inner-hero">
          <span className="language-note">Bahasa Indonesia</span>
          <h1>Catatan dari proses membangun.</h1>
          <p>Eksperimen, pembelajaran pilot, dan penggunaan AI yang bertanggung jawab—ditulis dari Medan.</p>
        </header>
        <section className="page-section">
          {state === 'loading' && (
            <div className="article-skeleton" aria-label="Memuat artikel">
              <span /><span /><span /><span />
            </div>
          )}
          {state === 'error' && (
            <div className="empty-state" role="alert">
              <strong>Artikel belum dapat dimuat.</strong>
              <p>Periksa koneksi lalu muat ulang halaman ini.</p>
            </div>
          )}
          {state === 'ready' && posts.length === 0 && (
            <div className="empty-state">
              <strong>Belum ada artikel terbit.</strong>
              <p>Tim utaraSU sedang menyiapkan catatan pertama dari proses pilot.</p>
            </div>
          )}
          {visiblePosts.length > 0 && (
            <>
              <div className="blog-index">
                {visiblePosts.map((post, index) => (
                  <article className="blog-index__card" key={post.id}>
                    <Link className="blog-index__item" to={`/blog/${post.slug}`}>
                      <BlogCardCover post={post} priority={index < 2} />
                      <div className="blog-index__body">
                        <div className="blog-index__meta">
                          <time dateTime={post.published_at || undefined}>{formatDateId(post.published_at)}</time>
                          {post.tags.length > 0 && <span className="blog-index__tag">{post.tags[0]}</span>}
                        </div>
                        <h2>{post.title}</h2>
                        <p className="blog-index__excerpt">{post.excerpt}</p>
                        <span className="blog-index__more">
                          Baca selengkapnya
                          <ArrowRight aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
              <div className="blog-pagination">
                <p className="blog-pagination__summary">
                  Menampilkan {rangeStart}–{rangeEnd} dari {posts.length} berita · Halaman {currentPage} dari {totalPages}
                </p>
                <nav className="blog-pagination__nav" aria-label="Navigasi halaman blog">
                  {currentPage > 1 ? (
                    <Link className="blog-pagination__control" to={blogPageHref(currentPage - 1)} aria-label="Halaman sebelumnya">
                      <ChevronLeft aria-hidden="true" />
                      <span>Sebelumnya</span>
                    </Link>
                  ) : (
                    <span className="blog-pagination__control is-disabled" aria-disabled="true">
                      <ChevronLeft aria-hidden="true" />
                      <span>Sebelumnya</span>
                    </span>
                  )}
                  <div className="blog-pagination__pages">
                    {pageItems.map((item, idx) =>
                      item === 'ellipsis' ? (
                        <span className="blog-pagination__ellipsis" key={`ellipsis-${idx}`} aria-hidden="true">…</span>
                      ) : item === currentPage ? (
                        <span className="blog-pagination__page is-active" key={item} aria-current="page">{item}</span>
                      ) : (
                        <Link className="blog-pagination__page" key={item} to={blogPageHref(item)} aria-label={`Halaman ${item}`}>
                          {item}
                        </Link>
                      ),
                    )}
                  </div>
                  {currentPage < totalPages ? (
                    <Link className="blog-pagination__control" to={blogPageHref(currentPage + 1)} aria-label="Halaman berikutnya">
                      <span>Berikutnya</span>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="blog-pagination__control is-disabled" aria-disabled="true">
                      <span>Berikutnya</span>
                      <ChevronRight aria-hidden="true" />
                    </span>
                  )}
                </nav>
              </div>
            </>
          )}
        </section>
      </main>
    </BlogShell>
  );
}
