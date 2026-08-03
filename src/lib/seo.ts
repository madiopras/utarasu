import { useEffect } from 'react';

interface SeoOptions {
  title: string;
  description: string;
  lang?: 'id' | 'en';
  canonical?: string;
}

const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');

function setMeta(name: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.name = name;
    document.head.append(node);
  }
  node.content = content;
}

function setCanonical(path: string) {
  let node = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!node) {
    node = document.createElement('link');
    node.rel = 'canonical';
    document.head.append(node);
  }
  node.href = `${siteUrl}${path}`;
}

function localePath(path: string, locale: 'id' | 'en') {
  const parts = path.split('/').filter(Boolean);
  const pageMap: Record<string, { id: string; en: string }> = {
    tentang: { id: 'tentang', en: 'about' }, about: { id: 'tentang', en: 'about' },
    solusi: { id: 'solusi', en: 'solutions' }, solutions: { id: 'solusi', en: 'solutions' },
    kontak: { id: 'kontak', en: 'contact' }, contact: { id: 'kontak', en: 'contact' },
    privasi: { id: 'privasi', en: 'privacy' }, privacy: { id: 'privasi', en: 'privacy' },
  };
  const page = parts[1] ? pageMap[parts[1]]?.[locale] : '';
  const suffix = parts[2] ? `/${parts[2]}` : '';
  return `/${locale}${page ? `/${page}` : ''}${suffix}`;
}

function setAlternates(canonical: string, enabled: boolean) {
  document.head.querySelectorAll('link[data-utarasu-alternate]').forEach((node) => node.remove());
  if (!enabled) return;
  const alternates: Array<[string, string]> = [['id', localePath(canonical, 'id')], ['en', localePath(canonical, 'en')], ['x-default', '/']];
  alternates.forEach(([language, path]) => {
    const node = document.createElement('link');
    node.rel = 'alternate';
    node.hreflang = language;
    node.href = `${siteUrl}${path}`;
    node.dataset.utarasuAlternate = 'true';
    document.head.append(node);
  });
}

export function useSeo({ title, description, lang = 'id', canonical = window.location.pathname }: SeoOptions) {
  useEffect(() => {
    document.title = title;
    document.documentElement.lang = lang;
    setMeta('description', description);
    setCanonical(canonical);
    setAlternates(canonical, canonical.startsWith('/id') || canonical.startsWith('/en'));
  }, [canonical, description, lang, title]);
}
