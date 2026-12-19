import { useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FilePlus2,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from '../../app/router.js';
import { DEFAULT_CATEGORIES, categoryName } from '../../lib/categories.js';
import { formatDateId } from '../../lib/format.js';
import { formatReadingTimeId } from '../../lib/reading.js';
import { publicMediaUrl } from '../../lib/supabase.js';
import type { Category, PostSummary, Profile } from '../../types.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import {
  archiveAdminPost,
  deleteAdminPost,
  effectivePostStatus,
  listAdminCategories,
  listAdminPostsPage,
  type AdminPostEffectiveStatus,
} from './api.js';

interface AdminPostsListProps {
  session: { user: { id: string } };
  profile: Profile | null;
}

const PAGE_SIZE = 15;

const statusOptions: Array<{ value: 'all' | AdminPostEffectiveStatus; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'published', label: 'Terbit' },
  { value: 'scheduled', label: 'Terjadwal' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Arsip' },
];

const statusLabelMap: Record<AdminPostEffectiveStatus, string> = {
  published: 'Terbit',
  scheduled: 'Terjadwal',
  draft: 'Draft',
  archived: 'Arsip',
};

export function AdminPostsList({ session, profile }: AdminPostsListProps) {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([...DEFAULT_CATEGORIES]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | AdminPostEffectiveStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PostSummary | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    listAdminCategories()
      .then((rows) => setCategories(rows))
      .catch(() => setCategories([...DEFAULT_CATEGORIES]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    listAdminPostsPage({
      page,
      pageSize: PAGE_SIZE,
      status: statusFilter,
      category: categoryFilter,
      search: searchQuery,
    })
      .then((result) => {
        if (cancelled) return;
        setPosts(result.posts);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        if (page > result.totalPages && result.totalPages >= 1) {
          setPage(result.totalPages);
        }
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => { cancelled = true; };
  }, [categoryFilter, page, reloadTick, searchQuery, statusFilter]);

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  async function handleArchive(post: PostSummary) {
    setBusyId(post.id);
    setFeedback(null);
    try {
      await archiveAdminPost(post.id, session.user.id);
      setFeedback({ kind: 'ok', text: `Artikel “${post.title}” telah diarsipkan.` });
      setReloadTick((n) => n + 1);
    } catch {
      setFeedback({ kind: 'error', text: 'Artikel gagal diarsipkan. Periksa koneksi dan coba lagi.' });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setFeedback(null);
    try {
      await deleteAdminPost(deleteTarget.id);
      setFeedback({ kind: 'ok', text: `Artikel “${deleteTarget.title}” telah dihapus permanen.` });
      setDeleteTarget(null);
      setReloadTick((n) => n + 1);
    } catch {
      setFeedback({ kind: 'error', text: 'Gagal menghapus artikel. Pastikan akun memiliki role Admin dan migration RLS sudah dijalankan.' });
    } finally {
      setBusyId(null);
    }
  }

  const isAdmin = profile?.role === 'admin';
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="admin-page-content">
      <header className="admin-page-head">
        <div>
          <span>Blog · Bahasa Indonesia</span>
          <h1>Artikel</h1>
        </div>
        <Link className="button button--accent" to="/admin/posts/new">
          <FilePlus2 aria-hidden="true" />
          <span>Artikel baru</span>
        </Link>
      </header>

      <div className="admin-filter-bar">
        <div className="admin-status-tabs" role="group" aria-label="Filter status artikel">
          {statusOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`admin-status-tab${statusFilter === option.value ? ' is-active' : ''}`}
              aria-pressed={statusFilter === option.value}
              onClick={() => {
                setStatusFilter(option.value);
                setPage(1);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="admin-filter-controls">
          <label className="admin-filter-select">
            <span className="sr-only">Filter kategori</span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter kategori"
            >
              <option value="all">Semua kategori</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>{cat.name}</option>
              ))}
            </select>
          </label>

          <form className="blog-search admin-search" role="search" onSubmit={applySearch}>
            <label className="sr-only" htmlFor="admin-posts-search">Cari artikel</label>
            <div className="blog-search__field">
              <Search aria-hidden="true" />
              <input
                id="admin-posts-search"
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari judul atau slug…"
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
            <button type="submit" className="button button--outline">Cari</button>
          </form>
        </div>
      </div>

      {feedback && (
        <div
          className={`admin-feedback${feedback.kind === 'error' ? ' is-error' : ''}`}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
        >
          {feedback.text}
        </div>
      )}

      {state === 'loading' && <div className="admin-empty">Memuat daftar artikel…</div>}
      {state === 'error' && (
        <div className="admin-empty" role="alert">
          <strong>Daftar artikel gagal dimuat.</strong>
          <p>Periksa koneksi dan policy Supabase, lalu muat ulang halaman.</p>
        </div>
      )}
      {state === 'ready' && posts.length === 0 && (
        <div className="admin-empty">
          <strong>Tidak ada artikel ditemukan.</strong>
          <p>Ubah filter pencarian atau buat artikel baru untuk memulai.</p>
          <Link className="button button--outline" to="/admin/posts/new">Buat artikel baru</Link>
        </div>
      )}

      {state === 'ready' && posts.length > 0 && (
        <>
          <div className="admin-post-list">
            {posts.map((post) => {
              const effective = effectivePostStatus(post);
              const coverUrl = publicMediaUrl(post.cover_image_path) || publicMediaUrl(post.social_image_path);
              const canDelete = isAdmin && (post.status === 'draft' || post.status === 'archived');
              const isBusy = busyId === post.id;

              return (
                <article className="admin-post-row" key={post.id}>
                  <Link className="admin-post-row__thumb" to={`/admin/posts/${post.id}/edit`}>
                    {coverUrl ? (
                      <img src={coverUrl} alt="" loading="lazy" width={160} height={90} />
                    ) : (
                      <span className="admin-post-row__thumb-fallback">
                        <img src="/logo.png" alt="" loading="lazy" />
                      </span>
                    )}
                  </Link>

                  <div className="admin-post-row__main">
                    <div className="admin-post-row__badges">
                      <span className={`status-badge status-badge--${effective}`}>
                        {statusLabelMap[effective]}
                      </span>
                      <span className="admin-post-row__category">
                        {categoryName(categories, post.category_slug)}
                      </span>
                    </div>
                    <Link className="admin-post-row__title" to={`/admin/posts/${post.id}/edit`}>
                      {post.title || '(Tanpa judul)'}
                    </Link>
                    <div className="admin-post-row__meta">
                      <span>/{post.slug || 'belum-ada-slug'}</span>
                      <span>· {post.author_name || 'Tim utaraSU'}</span>
                      {typeof post.reading_time_minutes === 'number' && (
                        <span>· {formatReadingTimeId(post.reading_time_minutes)}</span>
                      )}
                      <time>
                        · {effective === 'published' || effective === 'scheduled'
                          ? `${effective === 'scheduled' ? 'Tayang' : 'Terbit'} ${formatDateId(post.published_at)}`
                          : `Diubah ${formatDateId(post.updated_at)}`}
                      </time>
                    </div>
                  </div>

                  <div className="admin-post-row__actions">
                    <Link className="button button--outline admin-btn-sm" to={`/admin/posts/${post.id}/edit`}>
                      <Pencil aria-hidden="true" />
                      <span>Edit</span>
                    </Link>
                    {effective === 'published' && (
                      <a
                        className="button button--outline admin-btn-sm"
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Lihat artikel live ${post.title}`}
                      >
                        <ExternalLink aria-hidden="true" />
                        <span>Live</span>
                      </a>
                    )}
                    {post.status !== 'archived' && (
                      <button
                        type="button"
                        className="button button--outline admin-btn-sm"
                        disabled={isBusy}
                        onClick={() => void handleArchive(post)}
                        title="Arsipkan artikel"
                      >
                        <Archive aria-hidden="true" />
                        <span>Arsipkan</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        className="button button--quiet admin-btn-sm"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(post)}
                        title="Hapus permanen draft/arsip"
                      >
                        <Trash2 aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="blog-pagination admin-pagination">
            <p className="blog-pagination__summary">
              Menampilkan {rangeStart}–{rangeEnd} dari {total} artikel · Halaman {page} dari {totalPages}
            </p>
            <div className="blog-pagination__nav">
              <button
                type="button"
                className="blog-pagination__control"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                className="blog-pagination__control"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Berikutnya</span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus artikel ini?"
        description={`Artikel “${deleteTarget?.title || ''}” akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus permanen"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
