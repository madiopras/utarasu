import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation } from '../../app/router.js';
import { supabase } from '../../lib/supabase.js';
import type { Profile } from '../../types.js';

interface AdminLayoutProps {
  session: { user: { email?: string | null } };
  profile: Profile | null;
  schemaReady: boolean;
  title: string;
  children: ReactNode;
}

const navItems = [
  { label: 'Dashboard', to: '/admin', end: true, Icon: LayoutDashboard },
  { label: 'Artikel', to: '/admin/posts', end: false, Icon: FileText },
  { label: 'Kategori', to: '/admin/categories', end: false, Icon: FolderTree },
  { label: 'Pustaka Media', to: '/admin/media', end: false, Icon: ImageIcon },
  { label: 'Tim & Role', to: '/admin/team', end: false, Icon: Users },
];

export function AdminLayout({ session, profile, schemaReady, title, children }: AdminLayoutProps) {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const roleLabel = profile?.role === 'admin' ? 'Admin' : 'Editor';
  const displayName = profile?.display_name || session.user.email || 'Tim utaraSU';

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <button
          type="button"
          className="icon-button admin-topbar__menu"
          aria-label={drawerOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={drawerOpen}
          aria-controls="admin-sidebar"
          onClick={() => setDrawerOpen((value) => !value)}
        >
          {drawerOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <Link className="admin-topbar__brand" to="/admin">
          <img src="/logo.png" width="780" height="320" alt="utaraSU CMS" />
        </Link>
        <span className="admin-topbar__title">{title}</span>
      </header>

      {drawerOpen && (
        <div
          className="admin-sidebar__backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside id="admin-sidebar" className={`admin-sidebar${drawerOpen ? ' is-open' : ''}`} aria-label="Navigasi CMS">
        <div className="admin-sidebar__brand">
          <Link to="/admin">
            <img src="/logo.png" width="780" height="320" alt="utaraSU CMS" />
          </Link>
          <span>Editorial CMS</span>
        </div>

        <nav className="admin-nav">
          {navItems.map(({ label, to, end, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav__link${isActive ? ' is-active' : ''}`}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          <a className="admin-nav__external" href="/blog" target="_blank" rel="noopener noreferrer">
            <span>Buka Blog</span>
            <ExternalLink aria-hidden="true" />
          </a>

          <div className="admin-user-card">
            <div className="admin-user-card__info">
              <strong>{displayName}</strong>
              {session.user.email && <small>{session.user.email}</small>}
            </div>
            <span className={`admin-role-badge admin-role-badge--${profile?.role === 'admin' ? 'admin' : 'editor'}`}>
              {roleLabel}
            </span>
          </div>

          <button
            type="button"
            className="button button--outline admin-logout-btn"
            onClick={() => supabase?.auth.signOut()}
          >
            <LogOut aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="admin-workspace">
        {!schemaReady && (
          <div className="admin-banner" role="status">
            <AlertTriangle aria-hidden="true" />
            <div>
              <strong>Migration database CMS terbaru belum dijalankan.</strong>
              <p>
                Jalankan file <code>supabase/migrations/202612190001_blog_categories_and_admin_cms.sql</code> melalui SQL Editor Supabase agar manajemen kategori, estimasi waktu baca, dan penghapusan media berjalan penuh.
              </p>
            </div>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
