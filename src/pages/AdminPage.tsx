import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Archive, ArrowLeft, Eye, FilePlus2, LogOut, Save, Upload } from 'lucide-react';
import { Link, useNavigate, useParams } from '../app/router.js';
import { MarkdownContent } from '../components/MarkdownContent.js';
import { slugify } from '../lib/format.js';
import { COVER_ACCEPT, SOCIAL_ACCEPT, CoverValidationError, prepareCoverUpload, prepareSocialUpload } from '../lib/media.js';
import { isSupabaseConfigured, publicMediaUrl, supabase } from '../lib/supabase.js';
import { useSeo } from '../lib/seo.js';
import type { Post } from '../types.js';

const columns = 'id,slug,title,excerpt,content_md,status,tags,cover_image_path,cover_image_alt,social_image_path,social_image_alt,seo_title,seo_description,author_name,author_id,updated_by,published_at,created_at,updated_at';

function AdminFrame({ children, session }: { children: React.ReactNode; session: Session }) {
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <Link to="/admin/posts"><img src="/logo.png" width="780" height="320" alt="utaraSU CMS" /></Link>
        <span>{session.user.email}</span>
        <button className="icon-button" type="button" aria-label="Keluar dari CMS" onClick={() => supabase?.auth.signOut()}><LogOut aria-hidden="true" /></button>
      </header>
      {children}
    </div>
  );
}

function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [message, setMessage] = useState('Gunakan akun yang telah diundang oleh admin utaraSU.');

  async function login(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setStatus('loading');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setStatus('error'); setMessage('Login gagal. Periksa email dan kata sandi, lalu coba lagi.'); return; }
    setStatus('idle');
  }

  return <main className="admin-login"><div className="admin-login__card"><img src="/logo.png" width="780" height="320" alt="utaraSU" /><h1>Masuk ke CMS</h1><p>Kelola artikel Bahasa Indonesia untuk blog utaraSU.</p><form onSubmit={login}><label><span>Alamat email</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label><span>Kata sandi</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><span className={`form-message${status === 'error' ? ' is-error' : ''}`} role={status === 'error' ? 'alert' : undefined}>{message}</span><button className="button button--accent" disabled={status === 'loading'} type="submit">{status === 'loading' ? 'Memeriksa…' : 'Masuk'}</button></form></div></main>;
}

function PostsDashboard({ session }: { session: Session }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    supabase?.from('posts').select(columns).order('updated_at', { ascending: false }).then(({ data, error }) => {
      if (error) setState('error'); else { setPosts((data ?? []) as Post[]); setState('ready'); }
    });
  }, []);
  return <AdminFrame session={session}><main className="admin-main"><header className="admin-page-head"><div><span>Blog · Bahasa Indonesia</span><h1>Artikel</h1></div><Link className="button button--accent" to="/admin/posts/new"><FilePlus2 aria-hidden="true" />Artikel baru</Link></header>{state === 'loading' && <div className="admin-empty">Memuat artikel…</div>}{state === 'error' && <div className="admin-empty" role="alert">Daftar artikel gagal dimuat. Periksa koneksi dan policy Supabase.</div>}{state === 'ready' && posts.length === 0 && <div className="admin-empty"><strong>Belum ada artikel.</strong><p>Buat draft pertama untuk memulai blog utaraSU.</p><Link className="button button--outline" to="/admin/posts/new">Buat artikel</Link></div>}{posts.length > 0 && <div className="post-table" role="table" aria-label="Daftar artikel"><div className="post-table__head" role="row"><span>Judul</span><span>Status</span><span>Terakhir diubah</span></div>{posts.map((post) => <Link className="post-table__row" role="row" to={`/admin/posts/${post.id}/edit`} key={post.id}><span><strong>{post.title}</strong><small>/{post.slug}</small></span><span className={`status-badge status-badge--${post.status}`}>{post.status}</span><time>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(post.updated_at))}</time></Link>)}</div>}</main></AdminFrame>;
}

function emptyPost(userId: string): Post {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), slug: '', title: '', excerpt: '', content_md: '', status: 'draft', tags: [], cover_image_path: null, cover_image_alt: null, social_image_path: null, social_image_alt: null, seo_title: null, seo_description: null, author_name: 'Tim utaraSU', author_id: userId, updated_by: userId, published_at: null, created_at: now, updated_at: now };
}

function PostEditor({ session }: { session: Session }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const [post, setPost] = useState<Post>(() => emptyPost(session.user.id));
  const [tags, setTags] = useState('');
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'saved'>('idle');
  const [message, setMessage] = useState('Draft belum disimpan.');

  useEffect(() => {
    if (!id) return;
    setStatus('loading');
    supabase?.from('posts').select(columns).eq('id', id).single().then(({ data, error }) => {
      if (error || !data) { setStatus('error'); setMessage('Artikel tidak dapat dimuat.'); return; }
      const loaded = data as Post; setPost(loaded); setTags(loaded.tags.join(', ')); setStatus('idle'); setMessage('Semua perubahan tersimpan.');
    });
  }, [id]);

  const canPublish = useMemo(() => post.title.trim().length >= 3 && post.slug.length >= 3 && post.excerpt.trim().length >= 20 && post.content_md.trim().length > 0 && post.author_name.trim().length >= 2 && (!post.cover_image_path || Boolean(post.cover_image_alt?.trim())) && (!post.social_image_path || Boolean(post.social_image_alt?.trim())), [post]);

  function update<K extends keyof Post>(key: K, value: Post[K]) { setPost((current) => ({ ...current, [key]: value })); setStatus('idle'); setMessage('Ada perubahan yang belum disimpan.'); }

  async function save(nextStatus: Post['status'] = post.status) {
    if (!supabase) return;
    if (nextStatus === 'published' && !canPublish) { setStatus('error'); setMessage('Publikasi membutuhkan judul, slug, ringkasan minimal 20 karakter, isi, nama penulis, serta alt text untuk setiap gambar.'); return; }
    setStatus('loading');
    const payload = { ...post, slug: post.slug || slugify(post.title), tags: tags.split(',').map((tag) => tag.trim().toLowerCase()).filter(Boolean), status: nextStatus, updated_by: session.user.id, published_at: nextStatus === 'published' ? (post.published_at || new Date().toISOString()) : post.published_at };
    const { data, error } = await supabase.from('posts').upsert(payload).select(columns).single();
    if (error || !data) { setStatus('error'); setMessage('Perubahan gagal disimpan. Periksa field dan koneksi, lalu coba lagi.'); return; }
    setPost(data as Post); setTags((data as Post).tags.join(', ')); setStatus('saved'); setMessage(nextStatus === 'published' ? 'Artikel telah diterbitkan.' : nextStatus === 'archived' ? 'Artikel telah diarsipkan.' : 'Draft tersimpan.');
    if (isNew) navigate(`/admin/posts/${(data as Post).id}/edit`, { replace: true });
  }

  async function uploadCover(file: File | undefined) {
    if (!file || !supabase) return;
    setStatus('loading');
    let prepared: Awaited<ReturnType<typeof prepareCoverUpload>>;
    try {
      prepared = await prepareCoverUpload(file);
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof CoverValidationError ? error.message : 'Cover tidak dapat diproses.');
      return;
    }
    const path = `${post.id}/${crypto.randomUUID()}.${prepared.extension}`;
    const { error } = await supabase.storage.from('blog-media').upload(path, prepared.file, { upsert: false, contentType: prepared.file.type });
    if (error) { setStatus('error'); setMessage('Cover gagal diunggah. Periksa bucket dan coba lagi.'); return; }
    update('cover_image_path', path); setStatus('idle'); setMessage('Cover siap. Simpan draft untuk menyimpan perubahan.');
  }

  async function uploadSocialImage(file: File | undefined) {
    if (!file || !supabase) return;
    setStatus('loading');
    let prepared: Awaited<ReturnType<typeof prepareSocialUpload>>;
    try {
      prepared = await prepareSocialUpload(file);
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof CoverValidationError ? error.message : 'Gambar sosial tidak dapat diproses.');
      return;
    }
    const path = `${post.id}/social-${crypto.randomUUID()}.${prepared.extension}`;
    const { error } = await supabase.storage.from('blog-media').upload(path, prepared.file, { upsert: false, contentType: prepared.file.type });
    if (error) { setStatus('error'); setMessage('Gambar sosial gagal diunggah. Periksa bucket dan coba lagi.'); return; }
    update('social_image_path', path); setStatus('idle'); setMessage('Gambar sosial siap. Simpan draft untuk menyimpan perubahan.');
  }

  return <AdminFrame session={session}><main className="admin-main editor-page"><header className="editor-toolbar"><Link className="back-link" to="/admin/posts"><ArrowLeft aria-hidden="true" />Artikel</Link><div className="editor-toolbar__actions"><span className={`save-state${status === 'error' ? ' is-error' : ''}`} role={status === 'error' ? 'alert' : 'status'}>{message}</span><button className="button button--outline" type="button" disabled={status === 'loading'} onClick={() => save('draft')}><Save aria-hidden="true" />Simpan draft</button><button className="button button--accent" type="button" disabled={status === 'loading' || !canPublish} onClick={() => save('published')}>Terbitkan</button></div></header><div className="editor-grid"><section className="editor-fields"><label><span>Judul</span><input value={post.title} onChange={(event) => { const title = event.target.value; setPost((current) => ({ ...current, title, slug: isNew && !current.slug ? slugify(title) : current.slug })); setStatus('idle'); setMessage('Ada perubahan yang belum disimpan.'); }} required /></label><label><span>Slug</span><input value={post.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" onChange={(event) => update('slug', slugify(event.target.value))} required /></label><label><span>Ringkasan</span><textarea rows={3} value={post.excerpt} onChange={(event) => update('excerpt', event.target.value)} required /></label><div className="editor-tabs" role="tablist"><button type="button" role="tab" aria-selected={tab === 'write'} onClick={() => setTab('write')}>Tulis</button><button type="button" role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}><Eye aria-hidden="true" />Preview</button></div>{tab === 'write' ? <label><span>Isi Markdown</span><textarea className="content-editor" rows={20} value={post.content_md} onChange={(event) => update('content_md', event.target.value)} required /></label> : <article className="editor-preview"><MarkdownContent>{post.content_md || '*Preview akan tampil di sini.*'}</MarkdownContent></article>}<label><span>Tags — pisahkan dengan koma</span><input value={tags} onChange={(event) => setTags(event.target.value)} /></label></section><aside className="editor-meta"><h2>Publikasi & SEO</h2><label><span>Nama penulis</span><input value={post.author_name} minLength={2} maxLength={80} onChange={(event) => update('author_name', event.target.value)} required /></label><label className="upload-field"><span>Cover artikel</span><input type="file" accept={COVER_ACCEPT} onChange={(event) => uploadCover(event.target.files?.[0])} /><span className="button button--outline"><Upload aria-hidden="true" />Pilih gambar</span><small className="field-help">Raster: 1600 × 900 px disarankan, 1200 × 675 hingga 3200 × 1800 px, maksimal 5 MB. SVG: viewBox 16:9 (disarankan 0 0 1600 900), maksimal 1 MB.</small></label>{post.cover_image_path && <img className="cover-preview" src={publicMediaUrl(post.cover_image_path) || ''} alt="Preview cover" />}<label><span>Alt text cover</span><input value={post.cover_image_alt || ''} onChange={(event) => update('cover_image_alt', event.target.value)} /></label><label className="upload-field"><span>Gambar media sosial</span><input type="file" accept={SOCIAL_ACCEPT} onChange={(event) => uploadSocialImage(event.target.files?.[0])} /><span className="button button--outline"><Upload aria-hidden="true" />Pilih gambar sosial</span><small className="field-help">JPEG, PNG, atau WebP; tepat 1200 × 630 px; maksimal 2 MB. Digunakan oleh WhatsApp, LinkedIn, Facebook, dan X.</small></label>{post.social_image_path && <img className="cover-preview" src={publicMediaUrl(post.social_image_path) || ''} alt="Preview gambar sosial" />}<label><span>Alt text gambar sosial</span><input value={post.social_image_alt || ''} onChange={(event) => update('social_image_alt', event.target.value)} /></label><label><span>SEO title</span><input value={post.seo_title || ''} maxLength={70} onChange={(event) => update('seo_title', event.target.value || null)} /><small className="field-help">{post.seo_title?.length || 0}/70 karakter · disarankan 50–60.</small></label><label><span>SEO description</span><textarea rows={4} value={post.seo_description || ''} maxLength={180} onChange={(event) => update('seo_description', event.target.value || null)} /><small className="field-help">{post.seo_description?.length || 0}/180 karakter · disarankan 140–160.</small></label><button className="button button--quiet" type="button" disabled={status === 'loading' || post.status === 'archived'} onClick={() => save('archived')}><Archive aria-hidden="true" />Arsipkan</button></aside></div></main></AdminFrame>;
}

export function AdminPage({ mode }: { mode: 'list' | 'edit' }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useSeo({ title: 'CMS — utaraSU', description: 'CMS internal utaraSU.', canonical: '/admin', index: false });
  useEffect(() => {
    if (!supabase) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);
  if (!isSupabaseConfigured) return <main className="admin-config"><img src="/logo.png" width="780" height="320" alt="utaraSU" /><h1>CMS menunggu konfigurasi.</h1><p>Tambahkan <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> ke environment, lalu jalankan migration Supabase.</p><Link className="button button--outline" to="/id">Kembali ke website</Link></main>;
  if (!ready) return <main className="admin-config">Memuat sesi…</main>;
  if (!session) return <AdminLogin />;
  return mode === 'list' ? <PostsDashboard session={session} /> : <PostEditor session={session} />;
}
