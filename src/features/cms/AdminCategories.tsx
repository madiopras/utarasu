import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, FolderPlus, Pencil, Save, Trash2, X } from 'lucide-react';
import { blogCategoryPath } from '../../app/public-routes.js';
import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_SLUG } from '../../lib/categories.js';
import { slugify } from '../../lib/format.js';
import type { Category, PostSummary, Profile } from '../../types.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { deleteCategory, listAdminCategories, listAllAdminPostSummaries, upsertCategory } from './api.js';

interface AdminCategoriesProps {
  profile: Profile | null;
  schemaReady: boolean;
}

export function AdminCategories({ profile, schemaReady }: AdminCategoriesProps) {
  const [categories, setCategories] = useState<Category[]>([...DEFAULT_CATEGORIES]);
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('10');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const isAdmin = profile?.role === 'admin';
  const canEdit = isAdmin && schemaReady;

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    Promise.all([listAdminCategories(), listAllAdminPostSummaries()])
      .then(([catRows, postRows]) => {
        if (cancelled) return;
        setCategories(catRows);
        setPosts(postRows);
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => { cancelled = true; };
  }, [reloadTick]);

  const countsBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      const key = post.category_slug || DEFAULT_CATEGORY_SLUG;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [posts]);

  function resetForm() {
    setEditingSlug(null);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setSortOrder(String((categories.length + 1) * 1));
  }

  function startEdit(cat: Category) {
    setEditingSlug(cat.slug);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setDescription(cat.description);
    setSortOrder(String(cat.sort_order));
    setFeedback(null);
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit) return;
    const cleanSlug = slugify(slug || name);
    if (cleanSlug.length < 2 || name.trim().length < 2) {
      setFeedback({ kind: 'error', text: 'Nama dan slug kategori minimal 2 karakter.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await upsertCategory(
        {
          slug: cleanSlug,
          name: name.trim(),
          description: description.trim(),
          sort_order: Number.parseInt(sortOrder, 10) || 100,
        },
        editingSlug ?? undefined,
      );
      setFeedback({
        kind: 'ok',
        text: editingSlug ? `Kategori “${name.trim()}” diperbarui.` : `Kategori “${name.trim()}” ditambahkan.`,
      });
      resetForm();
      setReloadTick((n) => n + 1);
    } catch {
      setFeedback({ kind: 'error', text: 'Kategori gagal disimpan. Pastikan slug belum digunakan.' });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteCategory() {
    if (!deleteTarget || !canEdit) return;
    setSaving(true);
    setFeedback(null);
    try {
      await deleteCategory(deleteTarget.slug);
      setFeedback({ kind: 'ok', text: `Kategori “${deleteTarget.name}” telah dihapus.` });
      if (editingSlug === deleteTarget.slug) resetForm();
      setDeleteTarget(null);
      setReloadTick((n) => n + 1);
    } catch {
      setFeedback({ kind: 'error', text: 'Kategori gagal dihapus. Pastikan tidak ada artikel yang masih menggunakannya.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-page-content">
      <header className="admin-page-head">
        <div>
          <span>Struktur Topik Blog</span>
          <h1>Kategori</h1>
        </div>
      </header>

      {feedback && (
        <div
          className={`admin-feedback${feedback.kind === 'error' ? ' is-error' : ''}`}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
        >
          {feedback.text}
        </div>
      )}

      <div className="admin-categories-grid">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Daftar Kategori ({categories.length})</h2>
          </div>

          {state === 'loading' && <p className="admin-muted-note">Memuat kategori…</p>}
          {state === 'error' && <p className="admin-muted-note">Kategori gagal dimuat.</p>}

          {state === 'ready' && (
            <div className="admin-category-list">
              {categories.map((cat) => {
                const count = countsBySlug.get(cat.slug) ?? 0;
                const deleteLocked = count > 0 || cat.slug === DEFAULT_CATEGORY_SLUG;

                return (
                  <article className="admin-category-item" key={cat.slug}>
                    <div className="admin-category-item__info">
                      <div className="admin-category-item__title">
                        <strong>{cat.name}</strong>
                        <span className="admin-post-row__category">{count} artikel</span>
                      </div>
                      <small className="admin-category-item__slug">
                        /blog/kategori/{cat.slug} · Urutan {cat.sort_order}
                      </small>
                      {cat.description && <p>{cat.description}</p>}
                    </div>

                    <div className="admin-category-item__actions">
                      <a
                        className="button button--outline admin-btn-sm"
                        href={blogCategoryPath(cat.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink aria-hidden="true" />
                        <span>Lihat</span>
                      </a>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            className="button button--outline admin-btn-sm"
                            disabled={!schemaReady}
                            onClick={() => startEdit(cat)}
                          >
                            <Pencil aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="button button--quiet admin-btn-sm"
                            disabled={!schemaReady || deleteLocked}
                            title={deleteLocked ? 'Kategori yang masih berisi artikel atau kategori default tidak dapat dihapus.' : 'Hapus kategori'}
                            onClick={() => setDeleteTarget(cat)}
                          >
                            <Trash2 aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="admin-panel admin-category-form-panel">
          <div className="admin-panel__head">
            <h2>{editingSlug ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
            {editingSlug && (
              <button type="button" className="icon-button" aria-label="Batal edit kategori" onClick={resetForm}>
                <X aria-hidden="true" />
              </button>
            )}
          </div>

          {!isAdmin ? (
            <p className="admin-muted-note">
              Hanya akun dengan role <strong>Admin</strong> yang dapat menambah atau mengubah struktur kategori.
            </p>
          ) : (
            <form className="admin-form" onSubmit={submitCategory}>
              <label>
                <span>Nama kategori</span>
                <input
                  value={name}
                  minLength={2}
                  maxLength={60}
                  disabled={!canEdit || saving}
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setName(nextName);
                    if (!editingSlug && !slugTouched) setSlug(slugify(nextName));
                  }}
                  placeholder="Misalnya: Tutorial LLM"
                  required
                />
              </label>

              <label>
                <span>Slug URL</span>
                <input
                  value={slug}
                  minLength={2}
                  maxLength={60}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  disabled={!canEdit || saving}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(slugify(event.target.value));
                  }}
                  placeholder="tutorial-llm"
                  required
                />
                <small className="field-help">Tampil di /blog/kategori/{slug || 'slug-kategori'}</small>
              </label>

              <label>
                <span>Deskripsi SEO kategori</span>
                <textarea
                  rows={3}
                  maxLength={240}
                  disabled={!canEdit || saving}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Penjelasan singkat kategori untuk halaman arsip blog & meta description."
                />
                <small className="field-help">{description.length}/240 karakter</small>
              </label>

              <label>
                <span>Urutan tampil</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  disabled={!canEdit || saving}
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                />
              </label>

              <button type="submit" className="button button--accent" disabled={!canEdit || saving}>
                {editingSlug ? <Save aria-hidden="true" /> : <FolderPlus aria-hidden="true" />}
                <span>{saving ? 'Menyimpan…' : editingSlug ? 'Simpan perubahan' : 'Tambah kategori'}</span>
              </button>
            </form>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus kategori ini?"
        description={`Kategori “${deleteTarget?.name || ''}” akan dihapus dari daftar kategori blog.`}
        confirmLabel="Hapus kategori"
        busy={saving}
        onConfirm={() => void confirmDeleteCategory()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
