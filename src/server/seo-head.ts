import {
  alternateMarketingPath,
  BLOG_POSTS_PER_PAGE,
  blogCategoryPath,
  blogPageHref,
  blogTagPath,
  parseBlogPageParam,
  parseBlogQueryParam,
  resolvePublicRoute,
  type PublicRoute,
} from '../app/public-routes.js';
import { content, marketingPath } from '../i18n/content.js';
import type { PublicInitialData } from '../app/initial-data.js';
import { DEFAULT_CATEGORIES, findCategory } from '../lib/categories.js';
import type { Category, Locale, Post } from '../types.js';
import { serverMediaUrl } from './supabase-rest.js';

export interface ServerSeo {
  title: string;
  description: string;
  canonicalPath: string;
  lang: Locale;
  status: number;
  robots: string;
  head: string;
}

const organizationAddress = {
  '@type': 'PostalAddress',
  streetAddress: 'Jl Istiqomah No.42',
  addressLocality: 'Medan',
  addressRegion: 'Sumatera Utara',
  postalCode: '20124',
  addressCountry: 'ID',
};

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function brandedTitle(value: string): string {
  return /utarasu/i.test(value) ? value : `${value} — utaraSU`;
}

function staticCopy(
  route: PublicRoute,
  blogPage = 1,
  category?: Category,
): { title: string; description: string; lang: Locale } {
  if (route.kind === 'blog-index') {
    return {
      title: blogPage > 1 ? `Blog — Halaman ${blogPage} — utaraSU` : 'Blog — utaraSU',
      description: 'Berita AI & teknologi, panduan Vibe Coding, arsitektur software, dan tutorial video AI dari tim utaraSU.',
      lang: 'id',
    };
  }
  if (route.kind === 'blog-category' && category) {
    return {
      title: `${category.name}${blogPage > 1 ? ` — Halaman ${blogPage}` : ''} — Blog utaraSU`,
      description: category.description || `Artikel dan panduan kategori ${category.name} di Blog utaraSU.`,
      lang: 'id',
    };
  }
  if (route.kind === 'blog-tag' && route.tag) {
    return {
      title: `Tag: #${route.tag}${blogPage > 1 ? ` — Halaman ${blogPage}` : ''} — Blog utaraSU`,
      description: `Kumpulan artikel blog utaraSU bertopik ${route.tag}.`,
      lang: 'id',
    };
  }
  if (route.kind !== 'marketing' || !route.locale || !route.page) {
    const lang = route.locale || 'id';
    return { title: lang === 'en' ? 'Page not found — utaraSU' : 'Halaman tidak ditemukan — utaraSU', description: lang === 'en' ? 'The page you are looking for is not available.' : 'Halaman yang Anda cari tidak tersedia.', lang };
  }
  const locale = route.locale;
  const copy = content[locale];
  if (route.page === 'home') return { title: locale === 'id' ? 'utaraSU — AI dan SaaS untuk Sumatera' : 'utaraSU — AI and SaaS for Sumatra', description: copy.hero.body, lang: locale };
  if (route.page === 'about') return { title: `${copy.nav.about} — utaraSU`, description: copy.about.intro, lang: locale };
  if (route.page === 'contact') return { title: `${copy.nav.contact} — utaraSU`, description: copy.contact.intro, lang: locale };
  if (route.page === 'privacy') return { title: `${copy.privacy.title} — utaraSU`, description: copy.privacy.intro, lang: locale };
  if (route.slug) {
    const product = copy.products.find((item) => item.slug === route.slug);
    return { title: `${product?.name || 'Solution'} — utaraSU`, description: product?.short || copy.home.solutionsBody, lang: locale };
  }
  return { title: locale === 'id' ? 'Solusi Pilot — utaraSU' : 'Pilot Solutions — utaraSU', description: copy.home.solutionsBody, lang: locale };
}

function jsonLd(
  siteUrl: string,
  route: PublicRoute,
  post: Post | null,
  image: string,
  canonicalPath: string,
  category?: Category,
): unknown[] {
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: 'utaraSU',
    url: siteUrl,
    logo: `${siteUrl}/logo.png`,
    email: 'madio@utarasu.com',
    telephone: '+6281585629103',
    areaServed: 'Sumatera, Indonesia',
    address: organizationAddress,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+6281585629103',
      email: 'madio@utarasu.com',
      contactType: 'customer support',
      availableLanguage: ['Indonesian', 'English'],
    },
  };
  if (route.kind === 'not-found') return [];
  if (post) {
    const articleUrl = `${siteUrl}/blog/${post.slug}`;
    const authorName = post.author_name || 'Tim utaraSU';
    const author = authorName.toLowerCase().includes('utarasu')
      ? { '@type': 'Organization', name: authorName, url: `${siteUrl}/id/tentang` }
      : { '@type': 'Person', name: authorName };
    const article: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.seo_description || post.excerpt,
      image: [image],
      datePublished: post.published_at,
      dateModified: post.updated_at,
      author,
      publisher: { '@id': `${siteUrl}/#organization` },
      mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
      keywords: post.tags.join(', '),
      inLanguage: 'id-ID',
    };
    if (category) article.articleSection = category.name;

    const breadcrumbItems = category
      ? [
          { '@type': 'ListItem', position: 1, name: 'Blog', item: `${siteUrl}/blog` },
          { '@type': 'ListItem', position: 2, name: category.name, item: `${siteUrl}${blogCategoryPath(category.slug)}` },
          { '@type': 'ListItem', position: 3, name: post.title, item: articleUrl },
        ]
      : [
          { '@type': 'ListItem', position: 1, name: 'Blog', item: `${siteUrl}/blog` },
          { '@type': 'ListItem', position: 2, name: post.title, item: articleUrl },
        ];
    const breadcrumbs = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    };
    return [organization, article, breadcrumbs];
  }
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: siteUrl,
    name: 'utaraSU',
    publisher: { '@id': `${siteUrl}/#organization` },
    inLanguage: ['id-ID', 'en-US'],
  };
  if (route.kind === 'blog-index') {
    const blog = {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Blog utaraSU',
      description: 'Berita AI & teknologi, panduan Vibe Coding, arsitektur software, dan tutorial video AI dari tim utaraSU.',
      url: `${siteUrl}${canonicalPath}`,
      inLanguage: 'id-ID',
      publisher: { '@id': `${siteUrl}/#organization` },
    };
    return [organization, website, blog];
  }
  if (route.kind === 'blog-category' && category) {
    const categoryUrl = `${siteUrl}${canonicalPath}`;
    const collection = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${category.name} — Blog utaraSU`,
      description: category.description,
      url: categoryUrl,
      inLanguage: 'id-ID',
      isPartOf: { '@id': `${siteUrl}/#website` },
    };
    const breadcrumbs = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Blog', item: `${siteUrl}/blog` },
        { '@type': 'ListItem', position: 2, name: category.name, item: `${siteUrl}${blogCategoryPath(category.slug)}` },
      ],
    };
    return [organization, website, collection, breadcrumbs];
  }
  if (route.kind === 'marketing' && route.page === 'solutions' && route.slug && route.locale) {
    const locale = route.locale;
    const copy = content[locale];
    const product = copy.products.find((item) => item.slug === route.slug);
    if (product) {
      const productUrl = `${siteUrl}${marketingPath(locale, 'solutions', product.slug)}`;
      const software = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: product.name,
        description: product.short,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: productUrl,
        inLanguage: locale === 'id' ? 'id-ID' : 'en-US',
        areaServed: 'Sumatera, Indonesia',
        provider: { '@id': `${siteUrl}/#organization` },
      };
      const breadcrumbs = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: locale === 'id' ? 'Beranda' : 'Home', item: `${siteUrl}${marketingPath(locale, 'home')}` },
          { '@type': 'ListItem', position: 2, name: copy.nav.solutions, item: `${siteUrl}${marketingPath(locale, 'solutions')}` },
          { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
        ],
      };
      return [organization, website, software, breadcrumbs];
    }
  }
  return [organization, website];
}

export function buildServerSeo(pathname: string, initialData: PublicInitialData, siteUrlInput: string, search = ''): ServerSeo {
  const siteUrl = siteUrlInput.replace(/\/$/, '');
  const route = resolvePublicRoute(pathname);
  const categories = initialData.categories ?? [...DEFAULT_CATEGORIES];
  const post = route.kind === 'blog-article' ? initialData.post ?? null : null;

  let activeCategory: Category | undefined;
  let invalidCategory = false;
  if (route.kind === 'blog-category') {
    activeCategory = categories.find((item) => item.slug === route.category);
    if (!activeCategory) invalidCategory = true;
  } else if (post) {
    activeCategory = findCategory(categories, post.category_slug);
  }

  const isBlogListRoute = route.kind === 'blog-index' || route.kind === 'blog-category' || route.kind === 'blog-tag';
  const query = isBlogListRoute ? parseBlogQueryParam(search) : '';
  let blogPage = 1;
  let blogTotalPages = 1;
  let invalidBlogPage = false;

  if (isBlogListRoute) {
    const parsed = parseBlogPageParam(search);
    const total = initialData.totalPosts ?? initialData.posts?.length ?? 0;
    blogTotalPages = Math.max(1, Math.ceil(total / BLOG_POSTS_PER_PAGE));
    if (parsed.hasParam && (!parsed.isValid || (!initialData.loadError && parsed.page > blogTotalPages))) {
      invalidBlogPage = true;
    } else {
      blogPage = parsed.page;
    }
  }

  const isNotFound = route.kind === 'not-found'
    || invalidCategory
    || invalidBlogPage
    || (route.kind === 'blog-article' && !post && !initialData.loadError);

  const effectiveRoute: PublicRoute = isNotFound ? { kind: 'not-found', locale: route.locale } : route;
  const base = post
    ? { title: brandedTitle(post.seo_title?.trim() || post.title), description: post.seo_description?.trim() || post.excerpt, lang: 'id' as const }
    : staticCopy(effectiveRoute, blogPage, activeCategory);

  const blogListBasePath = route.kind === 'blog-category' && route.category
    ? blogCategoryPath(route.category)
    : route.kind === 'blog-tag' && route.tag
      ? blogTagPath(route.tag)
      : '/blog';

  const canonicalPath = isNotFound
    ? pathname
    : post
      ? `/blog/${post.slug}`
      : isBlogListRoute
        ? blogPageHref(query && route.kind !== 'blog-tag' ? 1 : blogPage, { basePath: blogListBasePath })
        : pathname;

  const canonical = `${siteUrl}${canonicalPath}`;
  const socialImage = serverMediaUrl(post?.social_image_path ?? null);
  const coverImage = serverMediaUrl(post?.cover_image_path ?? null);
  const rasterCover = post?.cover_image_path && !post.cover_image_path.toLowerCase().endsWith('.svg') ? coverImage : null;
  const image = socialImage || rasterCover || `${siteUrl}/logo.png`;
  const imageAlt = post?.social_image_alt || (socialImage ? post?.cover_image_alt : null) || post?.cover_image_alt || 'Logo utaraSU';

  const isNoindexFollow = !isNotFound && !initialData.loadError && (route.kind === 'blog-tag' || Boolean(query));
  const robots = isNotFound || initialData.loadError
    ? 'noindex, nofollow'
    : isNoindexFollow
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large';

  const type = post ? 'article' : 'website';
  const tags = [
    `<title>${escapeAttribute(base.title)}</title>`,
    `<meta name="description" content="${escapeAttribute(base.description)}">`,
    `<meta name="robots" content="${robots}">`,
    `<link rel="canonical" href="${escapeAttribute(canonical)}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="utaraSU">`,
    `<meta property="og:locale" content="${base.lang === 'id' ? 'id_ID' : 'en_US'}">`,
    `<meta property="og:title" content="${escapeAttribute(base.title)}">`,
    `<meta property="og:description" content="${escapeAttribute(base.description)}">`,
    `<meta property="og:url" content="${escapeAttribute(canonical)}">`,
    `<meta property="og:image" content="${escapeAttribute(image)}">`,
    `<meta property="og:image:alt" content="${escapeAttribute(imageAlt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeAttribute(base.title)}">`,
    `<meta name="twitter:description" content="${escapeAttribute(base.description)}">`,
    `<meta name="twitter:image" content="${escapeAttribute(image)}">`,
  ];
  if (!isNotFound && route.kind === 'marketing' && route.page === 'home') {
    tags.push('<link rel="preload" href="/video_robot_utarasu.mp4" as="video" type="video/mp4">');
  }
  if (!isNotFound && isBlogListRoute && !query) {
    if (blogPage > 1) tags.push(`<link rel="prev" href="${escapeAttribute(`${siteUrl}${blogPageHref(blogPage - 1, { basePath: blogListBasePath })}`)}">`);
    if (blogPage < blogTotalPages) tags.push(`<link rel="next" href="${escapeAttribute(`${siteUrl}${blogPageHref(blogPage + 1, { basePath: blogListBasePath })}`)}">`);
  }
  if (socialImage) tags.push('<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">');
  if (post?.published_at) tags.push(`<meta property="article:published_time" content="${escapeAttribute(post.published_at)}">`);
  if (post?.updated_at) tags.push(`<meta property="article:modified_time" content="${escapeAttribute(post.updated_at)}">`);
  for (const tag of post?.tags ?? []) tags.push(`<meta property="article:tag" content="${escapeAttribute(tag)}">`);
  if (!isNotFound && route.kind === 'marketing') {
    const idPath = alternateMarketingPath(route, 'id');
    const enPath = alternateMarketingPath(route, 'en');
    if (idPath && enPath) {
      tags.push(`<link rel="alternate" hreflang="id" href="${siteUrl}${idPath}">`);
      tags.push(`<link rel="alternate" hreflang="en" href="${siteUrl}${enPath}">`);
      tags.push(`<link rel="alternate" hreflang="x-default" href="${siteUrl}${idPath}">`);
    }
  }
  for (const value of jsonLd(siteUrl, effectiveRoute, post, image, canonicalPath, activeCategory)) {
    tags.push(`<script type="application/ld+json" data-utarasu-jsonld="true">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`);
  }
  return { title: base.title, description: base.description, canonicalPath, lang: base.lang, status: isNotFound ? 404 : initialData.loadError ? 503 : 200, robots, head: tags.join('\n    ') };
}
