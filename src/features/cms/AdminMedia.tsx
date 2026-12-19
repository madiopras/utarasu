import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Image as ImageIcon, Search, Trash2, Upload, X } from 'lucide-react';
import { CoverValidationError, INLINE_IMAGE_ACCEPT } from '../../lib/media.js';
import type { MediaAsset } from '../../types.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { deleteMediaAsset, listMediaAssets, uploadInlineMedia } from './api.js';

function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminMedia() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [search, setSearch] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    listMediaAssets()
      .then((rows) => {
        if (cancelled) return;
        setAssets(rows);
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => { cancelled = true; };
  }, [reloadTick]);

  useEffect(() => {
    if (!copiedKey) return;
    const timeout = window.setTimeout(() => setCopiedKey(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [copiedKey]);

  const filteredAssets = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return assets;
    return assets.filter((asset) => asset.path.toLowerCase().includes(needle));
  }, [assets, search]);

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const uploaded = await uploadInlineMedia(file, 'media');
      setFeedback({ kind: 'ok', text: `Gambar ${uploaded.name} berhasil diunggah ke pustaka media.` });
      setReloadTick((n) => n + 1);
    } catch (error) {
      setFeedback({
        kind: 'error',
        text: error instanceof CoverValidationError ? error.message : 'Gambar gagal diunggah ke pustaka media.',
      });
    } finally {
      setUploading(false);
    }
  }

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
    } catch {
      setFeedback({ kind: 'error', text: 'Gagal menyalin ke clipboard.' });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteMediaAsset(deleteTarget.path);
      setFeedback({ kind: 'ok', text: `Berkas ${deleteTarget.name} telah dihapus.` });
      setDeleteTarget(null);
      setReloadTick((n) => n + 1);
    } catch {
      setFeedback({
        kind: 'error',
        text: 'File gagal dihapus. Pastikan policy DELETE storage pada migration terbaru sudah dijalankan.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="admin-page-content">
      <header className="admin-page-head">
        <div>
          <span>Bucket blog-media</span>
          <h1>Pustaka Media</h1>
        </div>
        <label className="upload-field admin-upload-btn">
          <input
            type="file"
            accept={INLINE_IMAGE_ACCEPT}
            disabled={uploading}
            onChange={(event) => {
              void handleUpload(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <span className="button button--accent">
            <Upload aria-hidden="true" />
            <span>{uploading ? 'Mengunggah…' : 'Upload gambar'}</span>
          </span>
        </label>
      </header>

      <div className="admin-filter-bar">
        <div className="blog-search admin-search">
          <label className="sr-only" htmlFor="media-search-input">Cari file media</label>
          <div className="blog-search__field">
            <Search aria-hidden="true" />
            <input
              id="media-search-input"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama file atau folder…"
            />
            {search && (
              <button
                type="button"
                className="blog-search__clear"
                aria-label="Hapus pencarian media"
                onClick={() => setSearch('')}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="admin-media-count">{filteredAssets.length} berkas</span>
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

      {state === 'loading' && <div className="admin-empty">Memuat aset media…</div>}
      {state === 'error' && (
        <div className="admin-empty" role="alert">
          <strong>Pustaka media gagal dimuat.</strong>
          <p>Periksa koneksi dan izin bucket <code>blog-media</code> di Supabase.</p>
        </div>
      )}
      {state === 'ready' && filteredAssets.length === 0 && (
        <div className="admin-empty">
          <ImageIcon aria-hidden="true" />
          <strong>Belum ada media ditemukan.</strong>
          <p>Unggah gambar tutorial atau cover untuk menyimpannya di pustaka media.</p>
        </div>
      )}

      {state === 'ready' && filteredAssets.length > 0 && (
        <div className="admin-media-grid">
          {filteredAssets.map((asset) => {
            const urlKey = `url:${asset.path}`;
            const mdKey = `md:${asset.path}`;
            const folder = asset.path.includes('/') ? asset.path.slice(0, asset.path.lastIndexOf('/')) : 'root';

            return (
              <article className="admin-media-card" key={asset.path}>
                <div className="admin-media-card__preview">
                  <img src={asset.publicUrl} alt={asset.name} loading="lazy" />
                </div>
                <div className="admin-media-card__body">
                  <strong title={asset.path}>{asset.name}</strong>
                  <small>
                    {folder} · {formatBytes(asset.size)}
                  </small>
                  <div className="admin-media-card__actions">
                    <button
                      type="button"
                      className="button button--outline admin-btn-sm"
                      onClick={() => void copyText(urlKey, asset.publicUrl)}
                    >
                      {copiedKey === urlKey ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      <span>{copiedKey === urlKey ? 'URL disalin' : 'Salin URL'}</span>
                    </button>
                    <button
                      type="button"
                      className="button button--outline admin-btn-sm"
                      onClick={() => void copyText(mdKey, `![deskripsi gambar](${asset.publicUrl})`)}
                    >
                      {copiedKey === mdKey ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      <span>{copiedKey === mdKey ? 'MD disalin' : 'Markdown'}</span>
                    </button>
                    <button
                      type="button"
                      className="button button--quiet admin-btn-sm"
                      aria-label={`Hapus ${asset.name}`}
                      onClick={() => setDeleteTarget(asset)}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus file media?"
        description={`File “${deleteTarget?.path || ''}” akan dihapus dari bucket blog-media. Pastikan file ini tidak dipakai di artikel yang sedang tayang.`}
        confirmLabel="Hapus file"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
