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
  const publicRoute = resolvePublicRoute(pathname);
  let page;

  if (pathname === '/') page = <LocaleRedirect />;
  else if (pathname === '/id') page = <HomePage locale="id" />;
  else if (pathname === '/en') page = <HomePage locale="en" />;
  else if (pathname === '/id/tentang') page = <AboutPage locale="id" />;
  else if (pathname === '/en/about') page = <AboutPage locale="en" />;
  else if (pathname === '/id/solusi') page = <SolutionsPage locale="id" />;
  else if (pathname === '/en/solutions') page = <SolutionsPage locale="en" />;
  else if (/^\/id\/solusi\/[^/]+$/.test(pathname) && publicRoute.kind === 'marketing') page = <SolutionDetailPage locale="id" />;
  else if (/^\/en\/solutions\/[^/]+$/.test(pathname) && publicRoute.kind === 'marketing') page = <SolutionDetailPage locale="en" />;
  else if (pathname === '/id/kontak') page = <ContactPage locale="id" />;
  else if (pathname === '/en/contact') page = <ContactPage locale="en" />;
  else if (pathname === '/id/privasi') page = <PrivacyPage locale="id" />;
  else if (pathname === '/en/privacy') page = <PrivacyPage locale="en" />;
  else if (publicRoute.kind === 'blog-index' || publicRoute.kind === 'blog-category' || publicRoute.kind === 'blog-tag') {
    page = <Suspense fallback={<main className="article-loading">Memuat blog…</main>}><BlogPage /></Suspense>;
  } else if (publicRoute.kind === 'blog-article') {
    page = <Suspense fallback={<main className="article-loading">Memuat artikel…</main>}><BlogArticlePage key={pathname} /></Suspense>;
  }
  else if (pathname === '/admin' || pathname === '/admin/login') page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage section="dashboard" /></Suspense>;
  else if (pathname === '/admin/posts') page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage section="posts" /></Suspense>;
  else if (pathname === '/admin/posts/new' || /^\/admin\/posts\/[^/]+\/edit$/.test(pathname)) page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage section="edit" /></Suspense>;
  else if (pathname === '/admin/categories') page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage section="categories" /></Suspense>;
  else if (pathname === '/admin/media') page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage section="media" /></Suspense>;
  else if (pathname === '/admin/team') page = <Suspense fallback={<main className="admin-config">Memuat CMS…</main>}><AdminPage section="team" /></Suspense>;
  else page = <NotFoundPage />;

  return (
    <>
      <ScrollToTop />
      {page}
    </>
  );
}
