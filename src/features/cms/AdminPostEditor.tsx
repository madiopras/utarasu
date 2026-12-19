import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Archive,
  ArrowLeft,
  Bold,
  CheckCircle2,
  Circle,
  Code2,
  Columns2,
  ExternalLink,
  Eye,
  GitBranch,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  PenLine,
  Quote,
  RefreshCw,
  Save,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useNavigate, useParams } from '../../app/router.js';
import { MarkdownContent } from '../../components/MarkdownContent.js';
import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_SLUG } from '../../lib/categories.js';
import { slugify } from '../../lib/format.js';
import {
  COVER_ACCEPT,
  CoverValidationError,
  INLINE_IMAGE_ACCEPT,
  SOCIAL_ACCEPT,
  prepareCoverUpload,
  prepareSocialUpload,
} from '../../lib/media.js';
import { countWords, estimateReadingTime, formatReadingTimeId } from '../../lib/reading.js';
import { publicMediaUrl, supabase } from '../../lib/supabase.js';
import type { Category, Post, Profile } from '../../types.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import {
  deleteAdminPost,
  effectivePostStatus,
  getAdminPost,
  listAdminCategories,
  listDistinctTags,
  saveAdminPost,
  uploadInlineMedia,
} from './api.js';

interface AdminPostEditorProps {
  session: { user: { id: string } };
  profile: Profile | null;
  schemaReady: boolean;
}

interface LocalBackupPayload {
  savedAt: string;
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  category_slug: string;
  tags: string[];
  author_name: string;
  seo_title: string | null;
  seo_description: string | null;
}

function emptyPost(userId: string, defaultAuthor: string): Post {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    slug: '',
    title: '',
    excerpt: '',
    content_md: '',
    status: 'draft',
    category_slug: DEFAULT_CATEGORY_SLUG,
    tags: [],
    cover_image_path: null,
    cover_image_alt: null,
    social_image_path: null,
    social_image_alt: null,
    seo_title: null,
    seo_description: null,
    author_name: defaultAuthor || 'Tim utaraSU',
    author_id: userId,
    updated_by: userId,
    published_at: null,
    created_at: now,
    updated_at: now,
  };
}

function toLocalDatetimeInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalDatetimeInput(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function backupStorageKey(id?: string): string {
  return `utarasu-cms-draft:${id || 'new'}`;
}

export function AdminPostEditor({ session, profile, schemaReady }: AdminPostEditorProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [post, setPost] = useState<Post>(() => emptyPost(session.user.id, profile?.display_name || 'Tim utaraSU'));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [categories, setCategories] = useState<Category[]>([...DEFAULT_CATEGORIES]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [viewMode, setViewMode] = useState<'write' | 'split' | 'preview'>(() => (
    typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches ? 'split' : 'write'
  ));
  const [status, setStatus] = useState<'idle' | 'loading' | 'saving' | 'saved' | 'error'>(isNew ? 'idle' : 'loading');
  const [message, setMessage] = useState(isNew ? 'Draft baru siap ditulis.' : 'Memuat artikel…');
  const [isDirty, setIsDirty] = useState(false);
  const [isHydrated, setIsHydrated] = useState(isNew);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [backupCandidate, setBackupCandidate] = useState<LocalBackupPayload | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    listAdminCategories().then(setCategories).catch(() => setCategories([...DEFAULT_CATEGORIES]));
    listDistinctTags().then(setAllTags).catch(() => setAllTags([]));
  }, []);

  useEffect(() => {
    if (!id) {
      setIsHydrated(true);
      return;
    }
    let cancelled = false;
    setStatus('loading');
    setMessage('Memuat artikel…');
    getAdminPost(id)
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setStatus('error');
          setMessage('Artikel tidak ditemukan atau gagal dimuat.');
          setIsHydrated(true);
          return;
        }
        setPost(loaded);
        setSlugTouched(true);
        setIsDirty(false);
        setStatus('idle');
        setMessage('Semua perubahan tersimpan.');
        setIsHydrated(true);
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error');
          setMessage('Artikel tidak dapat dimuat.');
          setIsHydrated(true);
        }
      });
    return () => { cancelled = true; };
  }, [id]);

  // Cek cadangan lokal setelah artikel dimuat.
  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(backupStorageKey(id));
      if (!raw) return;
      const parsed = JSON.parse(raw) as LocalBackupPayload;
      const differs = parsed.title !== post.title
        || parsed.excerpt !== post.excerpt
        || parsed.content_md !== post.content_md;
      if (differs) setBackupCandidate(parsed);
    } catch {
      // Abaikan backup lokal yang rusak.
    }
    // Jalankan satu kali saat hydration selesai untuk ID aktif.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isHydrated]);

  // Simpan cadangan lokal otomatis saat user mengetik.
  useEffect(() => {
    if (!isHydrated || !isDirty || typeof window === 'undefined') return;
    const timeout = window.setTimeout(() => {
      try {
        const payload: LocalBackupPayload = {
          savedAt: new Date().toISOString(),
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content_md: post.content_md,
          category_slug: post.category_slug,
          tags: post.tags,
          author_name: post.author_name,
          seo_title: post.seo_title,
          seo_description: post.seo_description,
        };
        localStorage.setItem(backupStorageKey(id), JSON.stringify(payload));
      } catch {
        // Quota localStorage penuh: abaikan tanpa mengganggu penulisan.
      }
    }, 800);
    return () => window.clearTimeout(timeout);
  }, [id, isDirty, isHydrated, post]);

  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const updateField = useCallback(<K extends keyof Post>(key: K, value: Post[K]) => {
    setPost((current) => ({ ...current, [key]: value }));
    setIsDirty(true);
    setStatus('idle');
    setMessage('Ada perubahan yang belum disimpan.');
  }, []);

  const wordCount = useMemo(() => countWords(post.content_md), [post.content_md]);
  const readingMinutes = useMemo(() => estimateReadingTime(post.content_md), [post.content_md]);

  const readinessChecks = useMemo(() => [
    { label: 'Judul minimal 3 karakter', ok: post.title.trim().length >= 3 },
    { label: 'Slug URL valid (min. 3 karakter)', ok: slugify(post.slug || post.title).length >= 3 },
    { label: 'Kategori dipilih', ok: Boolean(post.category_slug) },
    {
      label: 'Ringkasan 20–320 karakter',
      ok: post.excerpt.trim().length >= 20 && post.excerpt.trim().length <= 320,
    },
    { label: 'Isi artikel tidak kosong', ok: post.content_md.trim().length > 0 },
    { label: 'Nama penulis min. 2 karakter', ok: post.author_name.trim().length >= 2 },
    {
      label: 'Alt text cover terisi',
      ok: !post.cover_image_path || Boolean(post.cover_image_alt?.trim()),
    },
    {
      label: 'Alt text gambar sosial terisi',
      ok: !post.social_image_path || Boolean(post.social_image_alt?.trim()),
    },
  ], [post]);

  const canPublish = useMemo(() => readinessChecks.every((item) => item.ok), [readinessChecks]);

  const handleSave = useCallback(async (nextStatus: Post['status'] = post.status) => {
    const pendingTags = tagInput
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);
    const mergedTags = Array.from(new Set([...post.tags, ...pendingTags]));

    if (nextStatus === 'published' && !canPublish) {
      setStatus('error');
      setMessage('Lengkapi seluruh syarat pada Publish Checklist sebelum menerbitkan.');
      return;
    }

    setStatus('saving');
    setMessage('Menyimpan perubahan…');

    try {
      const saved = await saveAdminPost(
        {
          ...post,
          tags: mergedTags,
          status: nextStatus,
          updated_by: session.user.id,
        },
        { schemaReady },
      );

      if (typeof window !== 'undefined') {
        localStorage.removeItem(backupStorageKey(id));
        localStorage.removeItem(backupStorageKey(saved.id));
      }

      setPost(saved);
      setTagInput('');
      setSlugTouched(true);
      setIsDirty(false);
      setBackupCandidate(null);
      setStatus('saved');
      const effective = effectivePostStatus(saved);
      setMessage(
        effective === 'scheduled'
          ? 'Artikel dijadwalkan untuk tayang otomatis.'
          : nextStatus === 'published'
            ? 'Artikel telah diterbitkan.'
            : nextStatus === 'archived'
              ? 'Artikel telah diarsipkan.'
              : 'Draft tersimpan.',
      );

      if (isNew) {
        navigate(`/admin/posts/${saved.id}/edit`, { replace: true });
      }
    } catch {
      setStatus('error');
      setMessage('Perubahan gagal disimpan. Periksa field dan koneksi Supabase.');
    }
  }, [canPublish, id, isNew, navigate, post, schemaReady, session.user.id, tagInput]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (status === 'loading' || status === 'saving') return;
        const targetStatus: Post['status'] = post.status === 'published' && canPublish ? 'published' : 'draft';
        void handleSave(targetStatus);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [canPublish, handleSave, post.status, status]);

  function insertSnippet(before: string, after = '', placeholder = '') {
    const textarea = textareaRef.current;
    if (!textarea) {
      updateField('content_md', `${post.content_md}${before}${placeholder}${after}`);
      return;
    }

    const start = textarea.selectionStart ?? post.content_md.length;
    const end = textarea.selectionEnd ?? post.content_md.length;
    const selected = post.content_md.slice(start, end) || placeholder;
    const nextValue = `${post.content_md.slice(0, start)}${before}${selected}${after}${post.content_md.slice(end)}`;
    updateField('content_md', nextValue);

    const nextCursorStart = start + before.length;
    const nextCursorEnd = nextCursorStart + selected.length;
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextCursorStart, nextCursorEnd);
    });
  }

  async function insertInlineImage(file: File | undefined) {
    if (!file) return;
    setUploadingInline(true);
    setMessage('Mengunggah gambar inline…');
    try {
      const asset = await uploadInlineMedia(file, `inline/${post.id}`);
      const altBase = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Ilustrasi tutorial';
      insertSnippet(`\n![${altBase}](${asset.publicUrl})\n`);
      setMessage('Gambar inline ditambahkan ke isi artikel.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof CoverValidationError ? error.message : 'Gambar inline gagal diunggah.');
    } finally {
      setUploadingInline(false);
    }
  }

  function handleTextareaDrop(event: DragEvent<HTMLTextAreaElement>) {
    const file = Array.from(event.dataTransfer.files).find((item) => item.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();
    void insertInlineImage(file);
  }

  function handleTextareaPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();
    void insertInlineImage(file);
  }

  async function uploadCover(file: File | undefined) {
    if (!file || !supabase) return;
    setStatus('saving');
    setMessage('Memvalidasi cover…');
    try {
      const prepared = await prepareCoverUpload(file);
      const path = `${post.id}/${crypto.randomUUID()}.${prepared.extension}`;
      const { error } = await supabase.storage
        .from('blog-media')
        .upload(path, prepared.file, { upsert: false, contentType: prepared.file.type });
      if (error) throw error;
      updateField('cover_image_path', path);
      setMessage('Cover siap. Lengkapi alt text lalu simpan artikel.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof CoverValidationError ? error.message : 'Cover gagal diunggah.');
    }
  }

  async function uploadSocialImage(file: File | undefined) {
    if (!file || !supabase) return;
    setStatus('saving');
    setMessage('Memvalidasi gambar sosial…');
    try {
      const prepared = await prepareSocialUpload(file);
      const path = `${post.id}/social-${crypto.randomUUID()}.${prepared.extension}`;
      const { error } = await supabase.storage
        .from('blog-media')
        .upload(path, prepared.file, { upsert: false, contentType: prepared.file.type });
      if (error) throw error;
      updateField('social_image_path', path);
      setMessage('Gambar sosial siap. Lengkapi alt text lalu simpan artikel.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof CoverValidationError ? error.message : 'Gambar sosial gagal diunggah.');
    }
  }

  function addTagsFromRaw(raw: string) {
    const incoming = raw
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (incoming.length === 0) return;
    const nextTags = Array.from(new Set([...post.tags, ...incoming]));
    updateField('tags', nextTags);
    setTagInput('');
  }

  function handleTagKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTagsFromRaw(tagInput);
    } else if (event.key === 'Backspace' && !tagInput && post.tags.length > 0) {
      updateField('tags', post.tags.slice(0, -1));
    }
  }

  const tagSuggestions = useMemo(() => {
    const needle = tagInput.trim().toLowerCase();
    return allTags
      .filter((tag) => !post.tags.includes(tag) && (!needle || tag.includes(needle)))
      .slice(0, 6);
  }, [allTags, post.tags, tagInput]);

  function restoreLocalBackup() {
    if (!backupCandidate) return;
    setPost((current) => ({
      ...current,
      title: backupCandidate.title,
      slug: backupCandidate.slug,
      excerpt: backupCandidate.excerpt,
      content_md: backupCandidate.content_md,
      category_slug: backupCandidate.category_slug || DEFAULT_CATEGORY_SLUG,
      tags: backupCandidate.tags,
      author_name: backupCandidate.author_name,
      seo_title: backupCandidate.seo_title,
      seo_description: backupCandidate.seo_description,
    }));
    setIsDirty(true);
    setBackupCandidate(null);
    setMessage('Cadangan lokal dipulihkan. Simpan untuk mengirim ke database.');
  }

  function dismissLocalBackup() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(backupStorageKey(id));
    }
    setBackupCandidate(null);
  }

  async function handleConfirmDelete() {
    if (isNew) return;
    setStatus('saving');
    try {
      await deleteAdminPost(post.id);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(backupStorageKey(id));
      }
      navigate('/admin/posts', { replace: true });
    } catch {
      setStatus('error');
      setMessage('Artikel gagal dihapus. Pastikan statusnya draft/arsip dan akun ber-role Admin.');
      setDeleteConfirmOpen(false);
    }
  }

  const isScheduled = Boolean(post.published_at && new Date(post.published_at).getTime() > Date.now());
  const effectiveStatus = effectivePostStatus(post);
  const isBusy = status === 'loading' || status === 'saving';
  const canDelete = profile?.role === 'admin' && !isNew && (post.status === 'draft' || post.status === 'archived');

  const rawSerpTitle = post.seo_title?.trim() || post.title.trim() || 'Judul artikel blog';
  const serpTitle = /utarasu/i.test(rawSerpTitle) ? rawSerpTitle : `${rawTitleOrFallback(rawSerpTitle)} — utaraSU`;
  const serpDesc = post.seo_description?.trim() || post.excerpt.trim() || 'Ringkasan atau deskripsi SEO artikel akan tampil di hasil pencarian Google.';
  const socialPreviewUrl = publicMediaUrl(post.social_image_path)
    || (post.cover_image_path && !post.cover_image_path.toLowerCase().endsWith('.svg') ? publicMediaUrl(post.cover_image_path) : null)
    || '/logo.png';

  function rawTitleOrFallback(value: string): string {
    return value || 'Judul artikel';
  }

  return (
    <div className="admin-page-content editor-page">
      <header className="editor-toolbar">
        <div className="editor-toolbar__left">
          <button
            type="button"
            className="back-link editor-back-btn"
            onClick={() => {
              if (isDirty) setLeaveConfirmOpen(true);
              else navigate('/admin/posts');
            }}
          >
            <ArrowLeft aria-hidden="true" />
            <span>Artikel</span>
          </button>
          <span className="editor-word-stats">
            {wordCount} kata · {formatReadingTimeId(readingMinutes)}
          </span>
        </div>

        <div className="editor-toolbar__actions">
          <span
            className={`save-state${status === 'error' ? ' is-error' : ''}`}
            role={status === 'error' ? 'alert' : 'status'}
          >
            {message}
          </span>
          {effectiveStatus === 'published' && post.slug && (
            <a
              className="button button--outline"
              href={`/blog/${post.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink aria-hidden="true" />
              <span>Lihat Live</span>
            </a>
          )}
          <button
            className="button button--outline"
            type="button"
            disabled={isBusy}
            onClick={() => void handleSave('draft')}
          >
            <Save aria-hidden="true" />
            <span>Simpan draft</span>
          </button>
          <button
            className="button button--accent"
            type="button"
            disabled={isBusy || !canPublish}
            onClick={() => void handleSave('published')}
          >
            <span>
              {isScheduled
                ? 'Jadwalkan'
                : post.status === 'published'
                  ? 'Perbarui tayang'
                  : 'Terbitkan'}
            </span>
          </button>
        </div>
      </header>

      {backupCandidate && (
        <div className="admin-banner admin-banner--info" role="status">
          <div>
            <strong>Cadangan lokal ditemukan</strong>
            <p>Terdapat perubahan yang belum tersimpan ke server dari sesi sebelumnya.</p>
          </div>
          <div className="admin-banner__actions">
            <button type="button" className="button button--outline admin-btn-sm" onClick={dismissLocalBackup}>
              Abaikan
            </button>
            <button type="button" className="button button--accent admin-btn-sm" onClick={restoreLocalBackup}>
              Pulihkan cadangan
            </button>
          </div>
        </div>
      )}

      <div className="editor-grid">
        <section className="editor-fields">
          <label>
            <span>Judul artikel</span>
            <input
              value={post.title}
              maxLength={140}
              onChange={(event) => {
                const nextTitle = event.target.value;
                setPost((current) => ({
                  ...current,
                  title: nextTitle,
                  slug: isNew && !slugTouched ? slugify(nextTitle) : current.slug,
                }));
                setIsDirty(true);
                setStatus('idle');
                setMessage('Ada perubahan yang belum disimpan.');
              }}
              placeholder="Contoh: Panduan Vibe Coding Menuju Production"
              required
            />
          </label>

          <div className="editor-slug-row">
            <label>
              <span>Slug URL</span>
              <input
                value={post.slug}
                maxLength={160}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                onChange={(event) => {
                  setSlugTouched(true);
                  updateField('slug', slugify(event.target.value));
                }}
                placeholder="panduan-vibe-coding-menuju-production"
                required
              />
            </label>
            <button
              type="button"
              className="button button--outline editor-slug-regen"
              onClick={() => {
                setSlugTouched(false);
                updateField('slug', slugify(post.title));
              }}
              title="Buat ulang slug dari judul"
            >
              <RefreshCw aria-hidden="true" />
              <span>Buat ulang</span>
            </button>
          </div>

          <label>
            <span>Ringkasan (Excerpt)</span>
            <textarea
              rows={3}
              maxLength={320}
              value={post.excerpt}
              onChange={(event) => updateField('excerpt', event.target.value)}
              placeholder="Ringkasan singkat 20–320 karakter yang tampil di kartu blog dan pembuka artikel."
              required
            />
            <small className="field-help">{post.excerpt.trim().length}/320 karakter · minimal 20.</small>
          </label>

          <div className="editor-workspace-bar">
            <div className="editor-tabs" role="tablist" aria-label="Mode editor">
              <button type="button" role="tab" aria-selected={viewMode === 'write'} onClick={() => setViewMode('write')}>
                <PenLine aria-hidden="true" />
                <span>Tulis</span>
              </button>
              <button
                type="button"
                role="tab"
                className="editor-tab-split"
                aria-selected={viewMode === 'split'}
                onClick={() => setViewMode('split')}
              >
                <Columns2 aria-hidden="true" />
                <span>Split</span>
              </button>
              <button type="button" role="tab" aria-selected={viewMode === 'preview'} onClick={() => setViewMode('preview')}>
                <Eye aria-hidden="true" />
                <span>Preview</span>
              </button>
            </div>
          </div>

          {viewMode !== 'preview' && (
            <div className="editor-md-toolbar" role="toolbar" aria-label="Alat format Markdown">
              <button type="button" onClick={() => insertSnippet('\n## ', '', 'Subjudul')} title="Heading 2">
                <Heading2 aria-hidden="true" />
              </button>
              <button type="button" onClick={() => insertSnippet('\n### ', '', 'Subbagian')} title="Heading 3">
                <Heading3 aria-hidden="true" />
              </button>
              <button type="button" onClick={() => insertSnippet('**', '**', 'teks tebal')} title="Tebal">
                <Bold aria-hidden="true" />
              </button>
              <button type="button" onClick={() => insertSnippet('*', '*', 'teks miring')} title="Miring">
                <Italic aria-hidden="true" />
              </button>
              <button type="button" onClick={() => insertSnippet('[', '](https://)', 'teks tautan')} title="Tautan">
                <Link2 aria-hidden="true" />
              </button>
              <button type="button" onClick={() => insertSnippet('\n- ', '', 'Poin daftar')} title="Daftar">
                <List aria-hidden="true" />
              </button>
              <button type="button" onClick={() => insertSnippet('\n> ', '', 'Kutipan')} title="Kutipan">
                <Quote aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n| Kolom 1 | Kolom 2 | Kolom 3 |\n| --- | --- | --- |\n| Data 1 | Data 2 | Data 3 |\n')}
                title="Sisip tabel"
              >
                <Table2 aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n```typescript\n', '\n```\n', "const contoh = 'utaraSU';")}
                title="Blok kode"
              >
                <Code2 aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n```mermaid\nflowchart TD\n  A[Mulai] --> B{Valid?}\n  B -->|Ya| C[Proses]\n  B -->|Tidak| D[Periksa]\n```\n')}
                title="Diagram Mermaid"
              >
                <GitBranch aria-hidden="true" />
                <span>Mermaid</span>
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n> [!PROMPT]\n> ', '\n', 'Tuliskan prompt AI lengkap di sini.')}
                title="Prompt Box AI"
              >
                <Sparkles aria-hidden="true" />
                <span>Prompt</span>
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('\n```video\nhttps://www.youtube.com/watch?v=VIDEO_ID\nKeterangan video tutorial\n```\n')}
                title="Embed Video YouTube atau MP4"
              >
                <Video aria-hidden="true" />
                <span>Video</span>
              </button>
              <label className="editor-md-toolbar__upload" title="Unggah gambar ke dalam isi artikel">
                <input
                  type="file"
                  accept={INLINE_IMAGE_ACCEPT}
                  disabled={uploadingInline}
                  onChange={(event) => {
                    void insertInlineImage(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
                <ImagePlus aria-hidden="true" />
                <span>{uploadingInline ? 'Mengunggah…' : 'Gambar'}</span>
              </label>
            </div>
          )}

          <div className={viewMode === 'split' ? 'editor-split' : 'editor-single'}>
            {viewMode !== 'preview' && (
              <label className="editor-write-pane">
                <span className="sr-only">Isi Markdown</span>
                <textarea
                  ref={textareaRef}
                  className="content-editor"
                  rows={22}
                  value={post.content_md}
                  onChange={(event) => updateField('content_md', event.target.value)}
                  onDragOver={(event) => {
                    if (Array.from(event.dataTransfer.types).includes('Files')) event.preventDefault();
                  }}
                  onDrop={handleTextareaDrop}
                  onPaste={handleTextareaPaste}
                  placeholder="Tulis isi artikel dalam format Markdown… Anda juga bisa drag-and-drop atau tempel gambar langsung di sini."
                  required
                />
              </label>
            )}

            {viewMode !== 'write' && (
              <article className="editor-preview article-body">
                <MarkdownContent>{post.content_md || '*Preview artikel akan tampil di sini.*'}</MarkdownContent>
              </article>
            )}
          </div>

          <div className="editor-tags-box">
            <label htmlFor="editor-tag-input">
              <span>Tags</span>
            </label>
            <div className="tag-chip-input">
              {post.tags.map((tag) => (
                <span className="tag-chip" key={tag}>
                  <span>#{tag}</span>
                  <button
                    type="button"
                    aria-label={`Hapus tag ${tag}`}
                    onClick={() => updateField('tags', post.tags.filter((item) => item !== tag))}
                  >
                    <X aria-hidden="true" />
                  </button>
                </span>
              ))}
              <input
                id="editor-tag-input"
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={handleTagKeyDown}
                onBlur={() => {
                  if (tagInput.trim()) addTagsFromRaw(tagInput);
                }}
                placeholder="Ketik tag lalu tekan Enter…"
              />
            </div>
            {tagSuggestions.length > 0 && (
              <div className="tag-suggestions" aria-label="Saran tag yang sudah ada">
                <small>Saran:</small>
                {tagSuggestions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="tag-suggestion-btn"
                    onClick={() => addTagsFromRaw(tag)}
                  >
                    + #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="editor-meta">
          <div className="editor-meta__card">
            <h2>Status &amp; Publikasi</h2>

            <div className="readiness-box">
              <strong>Publish Checklist</strong>
              <ul className="readiness-list">
                {readinessChecks.map((check) => (
                  <li key={check.label} className={check.ok ? 'is-ok' : 'is-missing'}>
                    {check.ok ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />}
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <label>
              <span>Kategori artikel</span>
              <select
                value={post.category_slug || DEFAULT_CATEGORY_SLUG}
                onChange={(event) => updateField('category_slug', event.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Jadwal tayang (opsional)</span>
              <div className="editor-schedule-row">
                <input
                  type="datetime-local"
                  value={toLocalDatetimeInput(post.published_at)}
                  onChange={(event) => updateField('published_at', fromLocalDatetimeInput(event.target.value))}
                />
                {post.published_at && (
                  <button
                    type="button"
                    className="button button--outline admin-btn-sm"
                    onClick={() => updateField('published_at', null)}
                  >
                    Reset
                  </button>
                )}
              </div>
              <small className="field-help">
                Kosongkan untuk langsung terbit saat klik Terbitkan, atau pilih tanggal mendatang untuk menjadwalkan tayang.
              </small>
            </label>

            <label>
              <span>Nama penulis</span>
              <input
                value={post.author_name}
                minLength={2}
                maxLength={80}
                onChange={(event) => updateField('author_name', event.target.value)}
                required
              />
            </label>
          </div>

          <div className="editor-meta__card">
            <h2>Media Cover &amp; Sosial</h2>

            <label className="upload-field">
              <span>Cover artikel (16:9)</span>
              <input
                type="file"
                accept={COVER_ACCEPT}
                onChange={(event) => {
                  void uploadCover(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <span className="button button--outline">
                <Upload aria-hidden="true" />
                <span>{post.cover_image_path ? 'Ganti cover' : 'Pilih cover'}</span>
              </span>
              <small className="field-help">
                Raster 16:9 (1600×900 disarankan, 1200×675–3200×1800, maks. 5 MB) atau SVG 16:9 (maks. 1 MB).
              </small>
            </label>

            {post.cover_image_path && (
              <div className="editor-media-preview">
                <img className="cover-preview" src={publicMediaUrl(post.cover_image_path) || ''} alt="Preview cover" />
                <button
                  type="button"
                  className="button button--quiet admin-btn-sm"
                  onClick={() => {
                    updateField('cover_image_path', null);
                    updateField('cover_image_alt', null);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                  <span>Hapus cover</span>
                </button>
              </div>
            )}

            <label>
              <span>Alt text cover</span>
              <input
                value={post.cover_image_alt || ''}
                onChange={(event) => updateField('cover_image_alt', event.target.value || null)}
                placeholder="Deskripsi singkat gambar cover"
              />
            </label>

            <label className="upload-field">
              <span>Gambar media sosial (1200×630)</span>
              <input
                type="file"
                accept={SOCIAL_ACCEPT}
                onChange={(event) => {
                  void uploadSocialImage(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <span className="button button--outline">
                <Upload aria-hidden="true" />
                <span>{post.social_image_path ? 'Ganti gambar sosial' : 'Pilih gambar sosial'}</span>
              </span>
              <small className="field-help">JPEG, PNG, atau WebP; tepat 1200 × 630 px; maks. 2 MB.</small>
            </label>

            {post.social_image_path && (
              <div className="editor-media-preview">
                <img className="cover-preview" src={publicMediaUrl(post.social_image_path) || ''} alt="Preview gambar sosial" />
                <button
                  type="button"
                  className="button button--quiet admin-btn-sm"
                  onClick={() => {
                    updateField('social_image_path', null);
                    updateField('social_image_alt', null);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                  <span>Hapus gambar sosial</span>
                </button>
              </div>
            )}

            <label>
              <span>Alt text gambar sosial</span>
              <input
                value={post.social_image_alt || ''}
                onChange={(event) => updateField('social_image_alt', event.target.value || null)}
                placeholder="Deskripsi untuk WhatsApp, LinkedIn, dan X"
              />
            </label>
          </div>

          <div className="editor-meta__card">
            <h2>SEO &amp; Preview Tampilan</h2>

            <label>
              <span>SEO title</span>
              <input
                value={post.seo_title || ''}
                maxLength={70}
                onChange={(event) => updateField('seo_title', event.target.value || null)}
                placeholder={post.title || 'Judul khusus mesin pencari'}
              />
              <small className="field-help">
                {(post.seo_title || '').length}/70 · Total final dengan brand: {serpTitle.length} karakter (disarankan ≤ 60).
              </small>
            </label>

            <label>
              <span>SEO description</span>
              <textarea
                rows={4}
                value={post.seo_description || ''}
                maxLength={180}
                onChange={(event) => updateField('seo_description', event.target.value || null)}
                placeholder={post.excerpt || 'Deskripsi meta untuk hasil pencarian'}
              />
              <small className="field-help">{(post.seo_description || '').length}/180 karakter · disarankan 140–160.</small>
            </label>

            <div className="serp-preview" aria-label="Preview Google Search">
              <span className="serp-preview__label">Preview Google Search</span>
              <div className="serp-preview__url">https://utarasu.com › blog › {post.slug || 'slug-artikel'}</div>
              <div className="serp-preview__title">{serpTitle}</div>
              <div className="serp-preview__desc">{serpDesc}</div>
            </div>

            <div className="social-preview" aria-label="Preview share sosial">
              <span className="serp-preview__label">Preview Share Sosial</span>
              <div className="social-preview__card">
                <img src={socialPreviewUrl} alt="" />
                <div>
                  <small>UTARASU.COM</small>
                  <strong>{serpTitle}</strong>
                  <p>{serpDesc}</p>
                </div>
              </div>
            </div>

            <div className="editor-danger-actions">
              <button
                className="button button--quiet"
                type="button"
                disabled={isBusy || post.status === 'archived'}
                onClick={() => void handleSave('archived')}
              >
                <Archive aria-hidden="true" />
                <span>Arsipkan artikel</span>
              </button>

              {canDelete && (
                <button
                  className="button button--danger"
                  type="button"
                  disabled={isBusy}
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  <Trash2 aria-hidden="true" />
                  <span>Hapus permanen</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={leaveConfirmOpen}
        title="Tinggalkan halaman editor?"
        description="Anda masih memiliki perubahan yang belum disimpan ke server. Yakin ingin kembali ke daftar artikel?"
        confirmLabel="Tinggalkan halaman"
        tone="accent"
        onConfirm={() => {
          setLeaveConfirmOpen(false);
          navigate('/admin/posts');
        }}
        onCancel={() => setLeaveConfirmOpen(false)}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Hapus permanen artikel?"
        description={`Artikel “${post.title || '(Tanpa judul)'}” akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus permanen"
        busy={status === 'saving'}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </div>
  );
}
