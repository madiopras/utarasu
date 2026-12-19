import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, FilePlus2, FileText } from 'lucide-react';
import { Link } from '../../app/router.js';
import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_SLUG } from '../../lib/categories.js';
import { formatDateId } from '../../lib/format.js';
import type { Category, PostSummary } from '../../types.js';
import { effectivePostStatus, listAdminCategories, listAllAdminPostSummaries } from './api.js';

interface SeoAuditItem {
  post: PostSummary;
  issues: string[];
}

export function AdminDashboard() {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([...DEFAULT_CATEGORIES]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    Promise.all([listAllAdminPostSummaries(), listAdminCategories()])
      .then(([postRows, categoryRows]) => {
        if (cancelled) return;
        setPosts(postRows);
        setCategories(categoryRows);
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => {
    let published = 0;
    let draft = 0;
    let scheduled = 0;
    let archived = 0;

    for (const post of posts) {
      const effective = effectivePostStatus(post);
      if (effective === 'published') published += 1;
      else if (effective === 'scheduled') scheduled += 1;
      else if (effective === 'draft') draft += 1;
      else archived += 1;
    }

    return { published, draft, scheduled, archived };
  }, [posts]);

  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      if (post.status === 'archived') continue;
      const slug = post.category_slug || DEFAULT_CATEGORY_SLUG;
      map.set(slug, (map.get(slug) ?? 0) + 1);
    }
    const maxCount = Math.max(1, ...Array.from(map.values()));
    return categories.map((cat) => {
      const count = map.get(cat.slug) ?? 0;
      return {
        category: cat,
        count,
        widthPct: Math.round((count / maxCount) * 100),
      };
    });
  }, [categories, posts]);

  const recentDrafts = useMemo(() => {
    const drafts = posts.filter((post) => post.status === 'draft');
    return (drafts.length > 0 ? drafts : posts).slice(0, 5);
  }, [posts]);

  const seoAuditItems = useMemo<SeoAuditItem[]>(() => {
    const items: SeoAuditItem[] = [];
    for (const post of posts) {
      if (post.status === 'archived') continue;
      const issues: string[] = [];
      if (!post.cover_image_path) issues.push('Belum ada cover');
      if (post.tags.length === 0) issues.push('Tag kosong');
      const desc = (post.seo_description || post.excerpt || '').trim();
      if (desc.length < 70) issues.push('Deskripsi < 70 karakter');
      const rawTitle = (post.seo_title?.trim() || post.title || '').trim();
      const brandedTitle = /utarasu/i.test(rawTitle) ? rawTitle : `${rawTitle} — utaraSU`;
      if (brandedTitle.length > 65) issues.push(`Title ${brandedTitle.length} karakter (> 65)`);
      if (issues.length > 0) items.push({ post, issues });
    }
    return items.slice(0, 8);
  }, [posts]);

  return (
    <div className="admin-page-content">
      <header className="admin-page-head">
        <div>
          <span>Ringkasan Editorial</span>
          <h1>Dashboard</h1>
        </div>
        <Link className="button button--accent" to="/admin/posts/new">
          <FilePlus2 aria-hidden="true" />
          <span>Artikel baru</span>
        </Link>
      </header>

      {state === 'loading' && <div className="admin-empty">Memuat ringkasan CMS…</div>}
      {state === 'error' && (
        <div className="admin-empty" role="alert">
          <strong>Data dashboard gagal dimuat.</strong>
          <p>Periksa koneksi dan izin RLS Supabase, lalu muat ulang halaman.</p>
        </div>
      )}

      {state === 'ready' && (
        <>
          <section className="admin-kpi-grid" aria-label="Statistik artikel">
            <article className="admin-kpi-card">
              <span>Terbit</span>
              <strong>{counts.published}</strong>
              <small>Tayang di blog publik</small>
            </article>
            <article className="admin-kpi-card">
              <span>Draft</span>
              <strong>{counts.draft}</strong>
              <small>Sedang disusun</small>
            </article>
            <article className="admin-kpi-card">
              <span>Terjadwal</span>
              <strong>{counts.scheduled}</strong>
              <small>Menunggu waktu terbit</small>
            </article>
            <article className="admin-kpi-card">
              <span>Arsip</span>
              <strong>{counts.archived}</strong>
              <small>Disimpan tidak tayang</small>
            </article>
          </section>

          <div className="admin-dashboard-grid">
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>Sebaran Kategori</h2>
                <Link className="text-link" to="/admin/categories">
                  Kelola
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
              <div className="admin-category-bars">
                {categoryStats.map(({ category, count, widthPct }) => (
                  <div className="admin-category-bar" key={category.slug}>
                    <div className="admin-category-bar__label">
                      <span>{category.name}</span>
                      <strong>{count} artikel</strong>
                    </div>
                    <div className="admin-category-bar__track" aria-hidden="true">
                      <span className="admin-category-bar__fill" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2>{posts.some((p) => p.status === 'draft') ? 'Lanjutkan Draft' : 'Artikel Terbaru Diubah'}</h2>
                <Link className="text-link" to="/admin/posts">
                  Semua artikel
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
              {recentDrafts.length === 0 ? (
                <p className="admin-muted-note">Belum ada artikel. Mulai menulis artikel pertama Anda.</p>
              ) : (
                <ul className="admin-compact-list">
                  {recentDrafts.map((post) => (
                    <li key={post.id}>
                      <Link to={`/admin/posts/${post.id}/edit`}>
                        <FileText aria-hidden="true" />
                        <span>
                          <strong>{post.title || '(Tanpa judul)'}</strong>
                          <small>
                            {post.status === 'draft' ? 'Draft' : 'Terbit'} · Diubah {formatDateId(post.updated_at)}
                          </small>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Audit Kualitas SEO &amp; Kelengkapan</h2>
              <span className="admin-panel__hint">{seoAuditItems.length} artikel perlu perhatian</span>
            </div>
            {seoAuditItems.length === 0 ? (
              <div className="admin-audit-ok">
                <CheckCircle2 aria-hidden="true" />
                <span>Seluruh artikel aktif sudah memiliki cover, tag, serta panjang judul &amp; deskripsi SEO yang baik.</span>
              </div>
            ) : (
              <ul className="admin-audit-list">
                {seoAuditItems.map(({ post, issues }) => (
                  <li key={post.id}>
                    <Link to={`/admin/posts/${post.id}/edit`}>
                      <AlertCircle aria-hidden="true" />
                      <div className="admin-audit-list__body">
                        <strong>{post.title}</strong>
                        <div className="admin-audit-list__tags">
                          {issues.map((issue) => (
                            <span key={issue}>{issue}</span>
                          ))}
                        </div>
                      </div>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
