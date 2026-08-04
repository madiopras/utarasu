import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from '../app/router';
import { SiteShell } from '../components/SiteShell';
import { marketingPath } from '../i18n/content';
import { useSeo } from '../lib/seo';
import type { Locale } from '../types';

export function NotFoundPage() {
  const location = useLocation();
  const locale: Locale = location.pathname.startsWith('/en') ? 'en' : 'id';
  useSeo({ lang: locale, title: locale === 'id' ? 'Halaman tidak ditemukan — utaraSU' : 'Page not found — utaraSU', description: locale === 'id' ? 'Halaman yang Anda cari tidak tersedia.' : 'The page you are looking for is not available.', canonical: location.pathname, index: false });
  return <SiteShell locale={locale}><main className="not-found"><span>404</span><h1>{locale === 'id' ? 'Halaman ini tidak ditemukan.' : 'This page could not be found.'}</h1><p>{locale === 'id' ? 'Alamat mungkin berubah atau halaman belum tersedia.' : 'The address may have changed, or the page is not available yet.'}</p><Link className="button button--outline" to={marketingPath(locale, 'home')}><ArrowLeft aria-hidden="true" />{locale === 'id' ? 'Kembali ke beranda' : 'Back to home'}</Link></main></SiteShell>;
}
