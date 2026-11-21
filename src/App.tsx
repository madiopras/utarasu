import { lazy, Suspense, useEffect } from 'react';
import { Navigate, useLocation } from './app/router.js';
import { resolvePublicRoute } from './app/public-routes.js';
import { AboutPage } from './pages/AboutPage.js';
import { ContactPage } from './pages/ContactPage.js';
import { HomePage } from './pages/HomePage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { PrivacyPage } from './pages/PrivacyPage.js';
import { SolutionDetailPage } from './pages/SolutionDetailPage.js';
import { SolutionsPage } from './pages/SolutionsPage.js';

const AdminPage = lazy(() => import('./pages/AdminPage.js').then((module) => ({ default: module.AdminPage })));
const BlogPage = lazy(() => import('./pages/BlogPage.js').then((module) => ({ default: module.BlogPage })));
const BlogArticlePage = lazy(() => import('./pages/BlogArticlePage.js').then((module) => ({ default: module.BlogArticlePage })));

function LocaleRedirect() {
  const stored = typeof window === 'undefined' ? null : localStorage.getItem('utarasu-locale');
  const browser = typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('en') ? 'en' : 'id';
  return <Navigate to={`/${stored === 'en' || stored === 'id' ? stored : browser}`} replace />;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname, search]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  let page;
  if (pathname === '/') page = <LocaleRedirect />;
  else if (pathname === '/id') page = <HomePage locale="id" />;
  else if (pathname === '/en') page = <HomePage locale="en" />;
  else if (pathname === '/id/tentang') page = <AboutPage locale="id" />;
  else if (pathname === '/en/about') page = <AboutPage locale="en" />;
  else if (pathname === '/id/solusi') page = <SolutionsPage locale="id" />;
  else if (pathname === '/en/solutions') page = <SolutionsPage locale="en" />;
  else if (/^\/id\/solusi\/[^/]+$/.test(pathname) && resolvePublicRoute(pathname).kind === 'marketing') page = <SolutionDetailPage locale="id" />;
  else if (/^\/en\/solutions\/[^/]+$/.test(pathname) && resolvePublicRoute(pathname).kind === 'marketing') page = <SolutionDetailPage locale="en" />;
  else if (pathname === '/id/kontak') page = <ContactPage locale="id" />;
  else if (pathname === '/en/contact') page = <ContactPage locale="en" />;
  else if (pathname === '/id/privasi') page = <PrivacyPage locale="id" />;
  else if (pathname === '/en/privacy') page = <PrivacyPage locale="en" />;
  else if (pathname === '/blog') page = <Suspense fallback={<main className="article-loading">Memuat blog…</main>}><BlogPage /></Suspense>;
  else if (/^\/blog\/[^/]+$/.test(pathname)) page = <Suspense fallback={<main className="article-loading">Memuat artikel…</main>}><BlogArticlePage key={pathname} /></Suspense>;
  else if (pathname === '/admin') page = <Navigate to="/admin/posts" replace />;
  else if (pathname === '/admin/login' || pathname === '/admin/posts') page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage mode="list" /></Suspense>;
  else if (pathname === '/admin/posts/new' || /^\/admin\/posts\/[^/]+\/edit$/.test(pathname)) page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage mode="edit" /></Suspense>;
  else page = <NotFoundPage />;

  return (
    <>
      <ScrollToTop />
      {page}
    </>
  );
}
