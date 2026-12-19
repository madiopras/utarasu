import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Search, X } from 'lucide-react';
import { useInitialData } from '../app/initial-data.js';
import {
  BLOG_POSTS_PER_PAGE,
  blogCategoryPath,
  blogPageHref,
  blogSearchString,
  blogTagPath,
  parseBlogPageParam,
  parseBlogQueryParam,
  resolvePublicRoute,
} from '../app/public-routes.js';
import { Link, useLocation, useNavigate } from '../app/router.js';
import { BlogShell } from '../components/SiteShell.js';
import { DEFAULT_CATEGORIES, categoryName } from '../lib/categories.js';
import { formatDateId } from '../lib/format.js';
import { formatReadingTimeId } from '../lib/reading.js';
import { blogCategoryStructuredData, blogIndexStructuredData, useSeo } from '../lib/seo.js';
import { listCategories, listPublishedPostsPage, publicMediaUrl } from '../lib/supabase.js';
import type { Category, PostSummary } from '../types.js';
import { NotFoundPage } from './NotFoundPage.js';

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
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const initialData = useInitialData();

  const route = resolvePublicRoute(pathname);
  const parsedPage = parseBlogPageParam(search);
  const searchQuery = parseBlogQueryParam(search);
  const expectedSearch = blogSearchString(parsedPage.page, searchQuery);

  const hasMatchingServerData = Boolean(
    initialData
    && initialData.pathname === pathname
    && (initialData.search ?? '') === expectedSearch
    && Array.isArray(initialData.posts)
    && typeof initialData.totalPosts === 'number',
  );

  const [categories, setCategories] = useState<Category[]>(
    initialData?.categories && initialData.categories.length > 0 ? initialData.categories : [...DEFAULT_CATEGORIES],
  );
  const [categoriesLoaded, setCategoriesLoaded] = useState(
    Boolean(initialData?.categories && initialData.categories.length > 0),
  );
  const [posts, setPosts] = useState<PostSummary[]>(hasMatchingServerData ? initialData?.posts ?? [] : []);
  const [totalPosts, setTotalPosts] = useState<number>(hasMatchingServerData ? initialData?.totalPosts ?? 0 : 0);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(
    hasMatchingServerData ? (initialData?.loadError ? 'error' : 'ready') : 'loading',
  );
  const [searchInput, setSearchInput] = useState(searchQuery);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    if (categoriesLoaded) return;
    let cancelled = false;
    listCategories()
      .then((rows) => {
        if (!cancelled) {
          setCategories(rows);
          setCategoriesLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCategories([...DEFAULT_CATEGORIES]);
          setCategoriesLoaded(true);
        }
      });
    return () => { cancelled = true; };
  }, [categoriesLoaded]);

  const activeCategory = route.kind === 'blog-category' && route.category
    ? categories.find((cat) => cat.slug === route.category)
    : undefined;
  const isInvalidCategory = route.kind === 'blog-category' && categoriesLoaded && !activeCategory;

  const basePath = route.kind === 'blog-category' && route.category
    ? blogCategoryPath(route.category)
    : route.kind === 'blog-tag' && route.tag
      ? blogTagPath(route.tag)
      : '/blog';

  const totalPages = Math.max(1, Math.ceil(totalPosts / POSTS_PER_PAGE));
  const currentPage = Math.min(parsedPage.page, totalPages);

  useEffect(() => {
    if (hasMatchingServerData) {
      setPosts(initialData?.posts ?? []);
      setTotalPosts(initialData?.totalPosts ?? 0);
      setState(initialData?.loadError ? 'error' : 'ready');
      return;
    }
    if (isInvalidCategory) {
      setPosts([]);
      setTotalPosts(0);
      setState('ready');
      return;
    }

    let cancelled = false;
    setState('loading');

    listPublishedPostsPage({
      page: parsedPage.page,
      pageSize: POSTS_PER_PAGE,
      category: route.category,
      tag: route.tag,
      search: searchQuery,
    })
      .then((result) => {
        if (cancelled) return;
        setPosts(result.posts);
        setTotalPosts(result.total);
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });

    return () => { cancelled = true; };
  }, [
    hasMatchingServerData,
    initialData,
    isInvalidCategory,
    parsedPage.page,
    route.category,
    route.tag,
    searchQuery,
  ]);

  const canonicalPath = isInvalidCategory
    ? pathname
    : blogPageHref(searchQuery && route.kind !== 'blog-tag' ? 1 : currentPage, { basePath });

  const pageTitle = isInvalidCategory
    ? 'Halaman tidak ditemukan — utaraSU'
    : route.kind === 'blog-category' && activeCategory
      ? `${activeCategory.name}${currentPage > 1 ? ` — Halaman ${currentPage}` : ''} — Blog utaraSU`
      : route.kind === 'blog-tag' && route.tag
        ? `Tag: #${route.tag}${currentPage > 1 ? ` — Halaman ${currentPage}` : ''} — Blog utaraSU`
        : currentPage > 1
          ? `Blog — Halaman ${currentPage} — utaraSU`
          : 'Blog — utaraSU';

  const pageDescription = route.kind === 'blog-category' && activeCategory
    ? activeCategory.description
    : route.kind === 'blog-tag' && route.tag
      ? `Kumpulan artikel blog utaraSU bertopik ${route.tag}.`
      : 'Berita AI & teknologi, panduan Vibe Coding, arsitektur software, dan tutorial video AI dari tim utaraSU.';

  const structuredData = useMemo(() => {
    if (isInvalidCategory) return [];
    if (route.kind === 'blog-category' && activeCategory) {
      return blogCategoryStructuredData(activeCategory, canonicalPath);
    }
    return blogIndexStructuredData(canonicalPath);
  }, [activeCategory, canonicalPath, isInvalidCategory, route.kind]);

  const isNoindexFollow = !isInvalidCategory && (route.kind === 'blog-tag' || Boolean(searchQuery));

  useSeo({
    title: pageTitle,
    description: pageDescription,
    canonical: canonicalPath,
    index: !isInvalidCategory,
    robots: isInvalidCategory ? 'noindex, nofollow' : isNoindexFollow ? 'noindex, follow' : undefined,
    prev: !isInvalidCategory && !searchQuery && currentPage > 1 ? blogPageHref(currentPage - 1, { basePath }) : null,
    next: !isInvalidCategory && !searchQuery && currentPage < totalPages ? blogPageHref(currentPage + 1, { basePath }) : null,
    structuredData,
  });

  if (isInvalidCategory) {
    return <NotFoundPage />;
  }

  const rangeStart = totalPosts === 0 ? 0 : (currentPage - 1) * POSTS_PER_PAGE + 1;
  const rangeEnd = Math.min(currentPage * POSTS_PER_PAGE, totalPosts);
  const pageItems = buildPageItems(currentPage, totalPages);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = searchInput.replace(/\s+/g, ' ').trim();
    const targetBase = route.kind === 'blog-tag' ? '/blog' : basePath;
    navigate(blogPageHref(1, { basePath: targetBase, query: cleaned }));
  }

  function clearSearch() {
    setSearchInput('');
    if (searchQuery) {
      navigate(blogPageHref(1, { basePath }));
    }
  }

  return (
    <BlogShell>
      <main className="inner-page blog-page">
        <header className="inner-hero">
          <span className="language-note">
            {route.kind === 'blog-category'
              ? 'Kategori · Bahasa Indonesia'
              : route.kind === 'blog-tag'
                ? 'Topik · Bahasa Indonesia'
                : 'Bahasa Indonesia'}
          </span>
          <h1>
            {route.kind === 'blog-category' && activeCategory
              ? activeCategory.name
              : route.kind === 'blog-tag' && route.tag
                ? `Tag: #${route.tag}`
                : 'Berita AI, Vibe Coding, dan Arsitektur Sistem.'}
          </h1>
          <p>
            {route.kind === 'blog-category' && activeCategory
              ? activeCategory.description
              : route.kind === 'blog-tag' && route.tag
                ? `Kumpulan artikel dan catatan teknis utaraSU dengan tag #${route.tag}.`
                : 'Kabar terbaru AI, panduan Vibe Coding, desain arsitektur software, dan tutorial video kreatif AI dari tim utaraSU di Medan.'}
          </p>
        </header>

        <section className="page-section">
          <div className="blog-toolbar">
            <nav className="blog-categories" aria-label="Kategori blog">
              <Link
                className={route.kind === 'blog-index' ? 'blog-category-pill is-active' : 'blog-category-pill'}
                to="/blog"
                aria-current={route.kind === 'blog-index' ? 'page' : undefined}
              >
                Semua
              </Link>
              {categories.map((category) => {
                const isActive = route.kind === 'blog-category' && route.category === category.slug;
                return (
                  <Link
                    key={category.slug}
                    className={isActive ? 'blog-category-pill is-active' : 'blog-category-pill'}
                    to={blogCategoryPath(category.slug)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {category.name}
                  </Link>
                );
              })}
            </nav>

            <form className="blog-search" role="search" onSubmit={submitSearch}>
              <label className="sr-only" htmlFor="blog-search-input">Cari artikel</label>
              <div className="blog-search__field">
                <Search aria-hidden="true" />
                <input
                  id="blog-search-input"
                  type="text"
                  inputMode="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari judul atau topik artikel…"
                />
                {searchInput && (
                  <button
                    type="button"
                    className="blog-search__clear"
                    onClick={clearSearch}
                    aria-label="Hapus pencarian"
                  >
                    <X aria-hidden="true" />
                  </button>
                )}
              </div>
              <button className="button button--outline blog-search__submit" type="submit">Cari</button>
            </form>
          </div>

          {(searchQuery || route.kind === 'blog-tag') && (
            <div className="blog-active-filter">
              <span>
                {route.kind === 'blog-tag' && route.tag
                  ? `Menampilkan artikel dengan tag #${route.tag}`
                  : `Hasil pencarian untuk “${searchQuery}”`}
                {state === 'ready' ? ` (${totalPosts} artikel)` : ''}
              </span>
              <Link className="text-link" to={route.kind === 'blog-tag' ? '/blog' : basePath}>
                Reset filter
              </Link>
            </div>
          )}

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
              <strong>
                {searchQuery
                  ? 'Tidak ada artikel yang cocok.'
                  : route.kind === 'blog-category'
                    ? 'Belum ada artikel di kategori ini.'
                    : 'Belum ada artikel terbit.'}
              </strong>
              <p>
                {searchQuery
                  ? 'Coba kata kunci lain atau hapus filter untuk melihat seluruh artikel.'
                  : 'Tim utaraSU sedang menyiapkan konten terbaru untuk topik ini.'}
              </p>
              {(searchQuery || route.kind !== 'blog-index') && (
                <Link className="text-link" to="/blog">
                  Lihat semua artikel
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {posts.length > 0 && (
            <>
              <div className="blog-index">
                {posts.map((post, index) => (
                  <article className="blog-index__card" key={post.id}>
                    <Link className="blog-index__item" to={`/blog/${post.slug}`}>
                      <BlogCardCover post={post} priority={index < 2} />
                      <div className="blog-index__body">
                        <div className="blog-index__meta">
                          <span className="blog-index__category">{categoryName(categories, post.category_slug)}</span>
                          <time dateTime={post.published_at || undefined}>{formatDateId(post.published_at)}</time>
                          {typeof post.reading_time_minutes === 'number' && (
                            <span className="blog-index__reading">
                              <Clock aria-hidden="true" />
                              {formatReadingTimeId(post.reading_time_minutes)}
                            </span>
                          )}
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
                  Menampilkan {rangeStart}–{rangeEnd} dari {totalPosts} berita · Halaman {currentPage} dari {totalPages}
                </p>
                <nav className="blog-pagination__nav" aria-label="Navigasi halaman blog">
                  {currentPage > 1 ? (
                    <Link
                      className="blog-pagination__control"
                      to={blogPageHref(currentPage - 1, { basePath, query: searchQuery })}
                      aria-label="Halaman sebelumnya"
                    >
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
                        <Link
                          className="blog-pagination__page"
                          key={item}
                          to={blogPageHref(item, { basePath, query: searchQuery })}
                          aria-label={`Halaman ${item}`}
                        >
                          {item}
                        </Link>
                      ),
                    )}
                  </div>
                  {currentPage < totalPages ? (
                    <Link
                      className="blog-pagination__control"
                      to={blogPageHref(currentPage + 1, { basePath, query: searchQuery })}
                      aria-label="Halaman berikutnya"
                    >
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
