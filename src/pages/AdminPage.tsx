import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Link, Navigate, useLocation } from '../app/router.js';
import { AdminCategories } from '../features/cms/AdminCategories.js';
import { AdminDashboard } from '../features/cms/AdminDashboard.js';
import { AdminLayout } from '../features/cms/AdminLayout.js';
import { AdminMedia } from '../features/cms/AdminMedia.js';
import { AdminPostEditor } from '../features/cms/AdminPostEditor.js';
import { AdminPostsList } from '../features/cms/AdminPostsList.js';
import { AdminTeam } from '../features/cms/AdminTeam.js';
import { getCurrentProfile } from '../features/cms/api.js';
import { useSeo } from '../lib/seo.js';
import { checkCmsSchemaReady, isSupabaseConfigured, supabase } from '../lib/supabase.js';
import type { Profile } from '../types.js';

export type AdminSection = 'dashboard' | 'posts' | 'edit' | 'categories' | 'media' | 'team';

const sectionTitleMap: Record<AdminSection, string> = {
  dashboard: 'Dashboard',
  posts: 'Artikel',
  edit: 'Editor Artikel',
  categories: 'Kategori',
  media: 'Pustaka Media',
  team: 'Tim & Role',
};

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
    if (error) {
      setStatus('error');
      setMessage('Login gagal. Periksa email dan kata sandi, lalu coba lagi.');
      return;
    }
    setStatus('idle');
  }

  return (
    <main className="admin-login">
      <div className="admin-login__card">
        <img src="/logo.png" width="780" height="320" alt="utaraSU" />
        <h1>Masuk ke CMS</h1>
        <p>Kelola artikel Bahasa Indonesia untuk blog utaraSU.</p>
        <form onSubmit={login}>
          <label>
            <span>Alamat email</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Kata sandi</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <span
            className={`form-message${status === 'error' ? ' is-error' : ''}`}
            role={status === 'error' ? 'alert' : undefined}
          >
            {message}
          </span>
          <button className="button button--accent" disabled={status === 'loading'} type="submit">
            {status === 'loading' ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
      </div>
    </main>
  );
}

export function AdminPage({ section }: { section: AdminSection }) {
  const { pathname } = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [schemaReady, setSchemaReady] = useState(true);
  const [ready, setReady] = useState(false);

  useSeo({ title: `${sectionTitleMap[section]} · CMS — utaraSU`, description: 'CMS internal utaraSU.', canonical: '/admin', index: false });

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) setProfile(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    Promise.all([
      getCurrentProfile(session.user.id).catch(() => null),
      checkCmsSchemaReady().catch(() => false),
    ]).then(([loadedProfile, isReady]) => {
      if (cancelled) return;
      setProfile(loadedProfile);
      setSchemaReady(isReady);
    });
    return () => { cancelled = true; };
  }, [session]);

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-config">
        <img src="/logo.png" width="780" height="320" alt="utaraSU" />
        <h1>CMS menunggu konfigurasi.</h1>
        <p>Tambahkan <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> ke environment, lalu jalankan migration Supabase.</p>
        <Link className="button button--outline" to="/id">Kembali ke website</Link>
      </main>
    );
  }

  if (!ready) return <main className="admin-config">Memuat sesi…</main>;
  if (!session) return <AdminLogin />;
  if (pathname === '/admin/login') return <Navigate to="/admin" replace />;

  let contentNode;
  if (section === 'dashboard') contentNode = <AdminDashboard />;
  else if (section === 'posts') contentNode = <AdminPostsList session={session} profile={profile} />;
  else if (section === 'edit') contentNode = <AdminPostEditor session={session} profile={profile} schemaReady={schemaReady} />;
  else if (section === 'categories') contentNode = <AdminCategories profile={profile} schemaReady={schemaReady} />;
  else if (section === 'media') contentNode = <AdminMedia />;
  else contentNode = <AdminTeam session={session} profile={profile} onProfileUpdated={setProfile} />;

  return (
    <AdminLayout
      session={session}
      profile={profile}
      schemaReady={schemaReady}
      title={sectionTitleMap[section]}
    >
      {contentNode}
    </AdminLayout>
  );
}
