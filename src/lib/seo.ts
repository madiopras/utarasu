import { useEffect } from 'react';
import type { Post } from '../types.js';

export interface SeoOptions {
  title: string;
  description: string;
  lang?: 'id' | 'en';
  canonical?: string;
  index?: boolean;
  type?: 'website' | 'article';
  image?: string | null;
  imageAlt?: string | null;
  publishedAt?: string | null;
  modifiedAt?: string | null;
  tags?: string[];
  structuredData?: unknown[];
}

function currentSiteUrl(): string {
  const configured = import.meta.env?.VITE_SITE_URL?.trim();
  const origin = typeof window === 'undefined' ? 'https://utarasu.com' : window.location.origin;
  return (configured || origin).replace(/\/$/, '');
}

function absoluteUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `${currentSiteUrl()}${value.startsWith('/') ? value : `/${value}`}`;
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attribute, key);
    document.head.append(node);
  }
  node.content = content;
  node.dataset.utarasuSeo = 'true';
}

function setCanonical(path: string) {
  let node = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!node) {
    node = document.createElement('link');
    node.rel = 'canonical';
    document.head.append(node);
  }
  node.href = absoluteUrl(path);
  node.dataset.utarasuSeo = 'true';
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
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  if (!enabled) return;
  const alternates: Array<[string, string]> = [['id', localePath(canonical, 'id')], ['en', localePath(canonical, 'en')], ['x-default', localePath(canonical, 'id')]];
  alternates.forEach(([language, path]) => {
    const node = document.createElement('link');
    node.rel = 'alternate';
    node.hreflang = language;
    node.href = absoluteUrl(path);
    node.dataset.utarasuSeo = 'true';
    document.head.append(node);
  });
}

function organizationSchema() {
  const siteUrl = currentSiteUrl();
  return {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': `${siteUrl}/#organization`, name: 'utaraSU', url: siteUrl, logo: `${siteUrl}/logo.png`, email: 'support@utarasu.com', telephone: '+6281396433364',
    address: { '@type': 'PostalAddress', streetAddress: 'Jl Istiqomah No.42', addressLocality: 'Medan', addressRegion: 'Sumatera Utara', postalCode: '20124', addressCountry: 'ID' },
  };
}

function websiteSchema() {
  const siteUrl = currentSiteUrl();
  return { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: siteUrl, name: 'utaraSU', publisher: { '@id': `${siteUrl}/#organization` }, inLanguage: ['id-ID', 'en-US'] };
}

export function articleStructuredData(post: Post, image: string): unknown[] {
  const siteUrl = currentSiteUrl();
  const articleUrl = `${siteUrl}/blog/${post.slug}`;
  const authorName = post.author_name || 'Tim utaraSU';
  const author = authorName.toLowerCase().includes('utarasu')
    ? { '@type': 'Organization', name: authorName, url: `${siteUrl}/id/tentang` }
    : { '@type': 'Person', name: authorName };
  return [
    organizationSchema(),
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.seo_description || post.excerpt, image: [absoluteUrl(image)], datePublished: post.published_at, dateModified: post.updated_at, author, publisher: { '@id': `${siteUrl}/#organization` }, mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl }, keywords: post.tags.join(', '), inLanguage: 'id-ID' },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: `${siteUrl}/blog` }, { '@type': 'ListItem', position: 2, name: post.title, item: articleUrl }] },
  ];
}

function setStructuredData(values: unknown[]) {
  document.head.querySelectorAll('script[data-utarasu-jsonld]').forEach((node) => node.remove());
  for (const value of values) {
    const node = document.createElement('script');
    node.type = 'application/ld+json';
    node.dataset.utarasuJsonld = 'true';
    node.textContent = JSON.stringify(value);
    document.head.append(node);
  }
}

export function useSeo({ title, description, lang = 'id', canonical, index = true, type = 'website', image, imageAlt, publishedAt, modifiedAt, tags = [], structuredData }: SeoOptions) {
  const canonicalPath = canonical || (typeof window === 'undefined' ? '/' : window.location.pathname);
  const resolvedImage = absoluteUrl(image || '/logo.png');
  useEffect(() => {
    document.title = title;
    document.documentElement.lang = lang;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:site_name', 'utaraSU');
    setMeta('property', 'og:locale', lang === 'id' ? 'id_ID' : 'en_US');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', absoluteUrl(canonicalPath));
    setMeta('property', 'og:image', resolvedImage);
    setMeta('property', 'og:image:alt', imageAlt || 'Logo utaraSU');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', resolvedImage);
    document.head.querySelectorAll('meta[property^="article:"]').forEach((node) => node.remove());
    if (type === 'article') {
      if (publishedAt) setMeta('property', 'article:published_time', publishedAt);
      if (modifiedAt) setMeta('property', 'article:modified_time', modifiedAt);
      for (const tag of tags) {
        const node = document.createElement('meta');
        node.setAttribute('property', 'article:tag');
        node.content = tag;
        node.dataset.utarasuSeo = 'true';
        document.head.append(node);
      }
    }
    setCanonical(canonicalPath);
    setAlternates(canonicalPath, canonicalPath.startsWith('/id') || canonicalPath.startsWith('/en'));
    setStructuredData(structuredData || (index ? [organizationSchema(), websiteSchema()] : []));
  }, [canonicalPath, description, imageAlt, index, lang, modifiedAt, publishedAt, resolvedImage, structuredData, tags, title, type]);
}
