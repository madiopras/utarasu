import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Link, NavLink, useLocation } from '../app/router.js';
import { content, marketingPath } from '../i18n/content.js';
import type { Locale } from '../types.js';

const contact = {
  phoneDisplay: '0815 8562 9103',
  phoneHref: 'https://wa.me/6281585629103',
  email: 'supports@utarasu.com',
};

function localeEquivalent(pathname: string, nextLocale: Locale): string {
  const parts = pathname.split('/').filter(Boolean);
  const currentLocale = parts[0] === 'en' ? 'en' : 'id';
  const page = parts[1] || '';
  const slug = parts[2];
  const pageMap: Record<string, 'home' | 'about' | 'solutions' | 'contact' | 'privacy'> = {
    '': 'home', tentang: 'about', about: 'about', solusi: 'solutions', solutions: 'solutions', kontak: 'contact', contact: 'contact', privasi: 'privacy', privacy: 'privacy',
  };
  const targetPage = pageMap[page] ?? 'home';
  const target = marketingPath(nextLocale, targetPage, targetPage === 'solutions' ? slug : undefined);
  return currentLocale === nextLocale ? pathname : target;
}

export function SiteShell({ locale, children, hero = false }: { locale: Locale; children: ReactNode; hero?: boolean }) {
  const copy = content[locale];
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  const links = [
    { label: copy.nav.about, to: marketingPath(locale, 'about') },
    { label: copy.nav.solutions, to: marketingPath(locale, 'solutions') },
    { label: copy.nav.blog, to: '/blog' },
    { label: copy.nav.contact, to: marketingPath(locale, 'contact') },
  ];

  return (
    <div className={hero ? 'site site--hero' : 'site'}>
      <header className="floating-header">
        <Link className="logo-pill" to={marketingPath(locale, 'home')} aria-label="utaraSU home">
          <img src="/logo.png" width="780" height="320" alt="utaraSU" />
        </Link>
        <nav className="nav-pill" aria-label="Primary navigation">
          <div className="nav-pill__links">
            {links.map((link) => (
              <NavLink key={link.to} className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`} to={link.to}>
                {link.label}
              </NavLink>
            ))}
            <span className="nav-divider" aria-hidden="true" />
            <div className="language-switch" aria-label={copy.nav.language}>
              <Link onClick={() => localStorage.setItem('utarasu-locale', 'id')} className={locale === 'id' ? 'is-active' : ''} aria-current={locale === 'id' ? 'page' : undefined} to={localeEquivalent(location.pathname, 'id')}>ID</Link>
              <span aria-hidden="true">/</span>
              <Link onClick={() => localStorage.setItem('utarasu-locale', 'en')} className={locale === 'en' ? 'is-active' : ''} aria-current={locale === 'en' ? 'page' : undefined} to={localeEquivalent(location.pathname, 'en')}>EN</Link>
            </div>
          </div>
          <button className="menu-button" type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? copy.nav.close : copy.nav.menu} onClick={() => setOpen((value) => !value)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </nav>
      </header>

      {open && (
        <nav className="mobile-menu" id="mobile-menu" aria-label="Mobile navigation">
          {links.map((link) => <Link key={link.to} to={link.to}>{link.label}<ArrowUpRight aria-hidden="true" /></Link>)}
          <div className="mobile-menu__languages" aria-label={copy.nav.language}>
            <Link onClick={() => localStorage.setItem('utarasu-locale', 'id')} className={locale === 'id' ? 'is-active' : ''} to={localeEquivalent(location.pathname, 'id')}>Bahasa Indonesia</Link>
            <Link onClick={() => localStorage.setItem('utarasu-locale', 'en')} className={locale === 'en' ? 'is-active' : ''} to={localeEquivalent(location.pathname, 'en')}>English</Link>
          </div>
        </nav>
      )}

      {children}

      <footer className="statement-footer">
        <p className="statement-footer__line">{copy.footer.statement}</p>
        <div className="statement-footer__meta">
          <img src="/logo.png" width="780" height="320" alt="utaraSU" />
          <div className="statement-footer__contact">
            <a href={contact.phoneHref}>{contact.phoneDisplay}</a>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </div>
        </div>
        <div className="statement-footer__fine">
          <span>{copy.footer.address}</span>
          <span title={copy.footer.pendingLinks}>{copy.footer.channels}</span>
          <Link to={marketingPath(locale, 'privacy')}>{locale === 'id' ? 'Privasi' : 'Privacy'}</Link>
          <span>© {new Date().getFullYear()} utaraSU</span>
        </div>
      </footer>
    </div>
  );
}

export function BlogShell({ children }: { children: ReactNode }) {
  return <SiteShell locale="id">{children}</SiteShell>;
}
