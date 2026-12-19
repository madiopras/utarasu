export type Locale = 'id' | 'en';

export type ProductSector = 'industry' | 'education' | 'retail';

export interface ProductCopy {
  name: string;
  slug: string;
  sector: ProductSector;
  short: string;
  problem: string;
  audience: string;
  capabilities: string[];
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export type ProfileRole = 'admin' | 'editor';

export interface Profile {
  id: string;
  display_name: string;
  role: ProfileRole;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  name: string;
  path: string;
  publicUrl: string;
  size: number | null;
  mimeType: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content_md: string;
  status: 'draft' | 'published' | 'archived';
  category_slug: string;
  reading_time_minutes?: number;
  tags: string[];
  cover_image_path: string | null;
  cover_image_alt: string | null;
  social_image_path: string | null;
  social_image_alt: string | null;
  seo_title: string | null;
  seo_description: string | null;
  author_name: string;
  author_id: string;
  updated_by: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PostSummary = Omit<Post, 'content_md'>;

export interface PaginatedPostsResult {
  posts: PostSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface MarketingCopy {
  locale: Locale;
  languageName: string;
  nav: {
    about: string;
    solutions: string;
    blog: string;
    contact: string;
    menu: string;
    close: string;
    language: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    body: string;
    cta: string;
  };
  home: {
    bridge: string;
    bridgeBody: string;
    sectorsTitle: string;
    sectorsBody: string;
    solutionsTitle: string;
    solutionsBody: string;
    processTitle: string;
    processBody: string;
    localTitle: string;
    localBody: string;
    insightsTitle: string;
    insightsBody: string;
    finalTitle: string;
    finalBody: string;
  };
  sectors: Record<ProductSector, { label: string; description: string }>;
  process: Array<{ title: string; body: string }>;
  products: ProductCopy[];
  common: {
    pilot: string;
    viewSolution: string;
    allSolutions: string;
    startConversation: string;
    contactTeam: string;
    readBlog: string;
    noArticles: string;
    noArticlesBody: string;
    back: string;
    problem: string;
    audience: string;
    capabilities: string;
    status: string;
    next: string;
  };
  about: {
    title: string;
    intro: string;
    visionTitle: string;
    vision: string;
    approachTitle: string;
    approach: string;
    placeTitle: string;
    place: string;
  };
  contact: {
    title: string;
    intro: string;
    name: string;
    organization: string;
    interest: string;
    message: string;
    consent: string;
    sendWhatsapp: string;
    emailUs: string;
    addressLabel: string;
  };
  privacy: {
    title: string;
    intro: string;
    collectedTitle: string;
    collected: string;
    usageTitle: string;
    usage: string;
    controlTitle: string;
    control: string;
  };
  footer: {
    statement: string;
    address: string;
    channels: string;
    pendingLinks: string;
  };
}
