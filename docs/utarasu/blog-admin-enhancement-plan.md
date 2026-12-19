# Rencana Implementasi & Checklist — Enhancement Blog Publik & Admin CMS utaraSU

Status: Selesai (Fase 1–6 Terverifikasi)  
Tanggal: 19 Desember 2026  
Prinsip: Setiap fase menghasilkan increment yang terukur dan dapat diverifikasi; progress diperbarui secara berkala pada checklist di dokumen ini (`[ ]` → `[x]`) mengikuti aturan `docs/utarasu/rules.md`.

---

## 1. Ringkasan Tujuan & Ruang Lingkup

Dokumen ini menjadi panduan terstruktur untuk meningkatkan **Blog Publik** dan **Admin CMS** utaraSU secara terintegrasi, sehingga mendukung konten berita AI harian sekaligus tutorial mendalam (*Video AI*, *Vibe Coding*, dan *Arsitektur Software*) dengan pengalaman editorial yang rapi, cepat, aman, dan ramah SEO.

### Fokus Utama
- **Blog Publik (`/blog/*`):** Sistem kategori resmi, pencarian artikel, estimasi waktu baca, Daftar Isi otomatis (TOC), artikel terkait, tombol bagikan, CTA kontekstual utaraSU, dukungan gambar *inline*, *embed video*, *Prompt Box / Callout*, serta *server-side pagination*.
- **Admin CMS (`/admin/*`):** Antarmuka sidebar modern dengan 5 modul lengkap (**Dashboard**, **Artikel**, **Kategori**, **Pustaka Media**, **Tim & Role**), serta **Editor Markdown** dengan *Split View*, toolbar konten tutorial, upload gambar *inline*, penjadwalan publikasi, *Publish Readiness Checklist*, dan *Live Google SERP Preview*.

### Ringkasan Progress 6 Fase

| Fase | Fokus Utama | Status | Target Hasil |
| --- | --- | --- | --- |
| Fase 1 | Database Migration, Tipe & Data Layer | Selesai | Schema kategori, RLS lengkap, query server-side pagination, helper media & baca |
| Fase 2 | Upgrade Markdown Renderer | Selesai | Auto-ID heading (TOC), embed video aman, Callout & Prompt Box, gambar inline responsif |
| Fase 3 | Enhancement Blog Publik & SSR SEO | Selesai | Route kategori & tag, search, filter kategori, TOC, artikel terkait, share & CTA, SSR SEO |
| Fase 4 | Shell Admin CMS & 5 Modul Utama | Selesai | Sidebar layout + Dashboard, Daftar Artikel, Kategori, Pustaka Media, Tim & Role |
| Fase 5 | Upgrade Editor Artikel Modern | Selesai | Split view, toolbar Markdown, drag/drop/paste gambar, jadwal tayang, checklist & SERP preview |
| Fase 6 | Styling, Pengujian & Verification Gate | Selesai | CSS token-compliant & responsif, lolos `typecheck`, `build`, `test:ssr`, E2E, dan panduan migration |

---

## 2. Arsitektur Kategori Inti & Strategi Migrasi Data

### Daftar 4 Kategori Inti (`public.categories`)

| Slug | Nama Kategori | Urutan (`sort_order`) | Fokus Konten |
| --- | --- | --- | --- |
| `berita-ai` | Berita AI & Tech | `1` | Berita harian industri AI, chip, regulasi, cloud, dan rilis model global maupun Indonesia |
| `vibe-coding` | Vibe Coding | `2` | Tutorial *prompt-to-production*, AI coding agent, tech stack, dan praktik pengembangan cepat |
| `arsitektur-software` | Arsitektur Software | `3` | Desain sistem (*Monolith*, *Microservice*, *Monorepo*), cloud/infra, AI lokal vs cloud, dan diagram |
| `video-ai` | Video & Kreatif AI | `4` | Tutorial pembuatan/editing video berbasis AI, workflow prompt-to-video bisnis/UMKM/edukasi, dan otomasi media |

### Strategi Migrasi Data Artikel Lama (77 Artikel)
- Kolom `posts.category_slug` memakai default constraint `'berita-ai'` yang merujuk ke `public.categories(slug)`.
- Seluruh artikel lama secara default diarahkan ke **`berita-ai`** (*Berita AI & Tech*).
- Artikel *evergreen* yang sudah teridentifikasi otomatis dipetakan saat *backfill* migration:
  - `top-5-tech-stack-vibe-coding-2026` & `tools-vibe-coding-terbaru-2026` → **`vibe-coding`**
  - `ai-lokal-vs-ai-cloud-kapan-menjalankan-model-sendiri` & `penyedia-data-center-indonesia` → **`arsitektur-software`**

### Strategi Zero-Downtime & Backward Compatibility
- Sebelum SQL migration dijalankan di Supabase Dashboard, lapisan data client & server tetap aman dengan fallback ke `DEFAULT_CATEGORIES` dan query kolom kompatibel agar halaman publik maupun build tidak rusak.
- Halaman `/admin` menampilkan banner peringatan yang jelas apabila schema migration terbaru belum aktif di database remote, lengkap dengan petunjuk file migration yang perlu dijalankan.

### Strategi SEO URL
- **`/blog/kategori/:slug`**: `index, follow`, dirender SSR, memiliki metadata unik, JSON-LD `CollectionPage` + `BreadcrumbList`, dan otomatis masuk `/sitemap.xml`.
- **`/blog/tag/:tag`**: `noindex, follow`, tetap dirender SSR agar nyaman diklik pembaca, namun mencegah duplikasi/thin content di indeks Google dari ratusan variasi tag bebas.

---

## 3. Checklist Progress per Fase

### Fase 1 — Database Migration, Tipe & Data Layer (Server-Side Pagination)
- [x] Buat migration `supabase/migrations/202612190001_blog_categories_and_admin_cms.sql` (tabel `public.categories`, kolom `posts.category_slug` FK default `'berita-ai'`, seed 4 kategori, backfill artikel evergreen, index `posts_published_category_idx` & `posts_tags_gin_idx`, RLS `categories`, policy `DELETE` khusus `admin` untuk post `draft`/`archived`, policy `DELETE` bucket `blog-media`, policy `profiles` update nama sendiri / admin update role).
- [x] Perbarui tipe di `src/types.ts` (`Category`, `Profile`, `MediaAsset`, `PaginatedPostsResult`, dan `category_slug` pada `Post`/`PostSummary`).
- [x] Buat `src/lib/categories.ts` (`DEFAULT_CATEGORIES`, helper metadata & fallback kategori).
- [x] Buat `src/lib/reading.ts` (`estimateReadingTime`, `extractHeadings` dengan slug anchor deterministik).
- [x] Upgrade `src/lib/supabase.ts` & `src/server/supabase-rest.ts` untuk server-side pagination (`range` + `count: exact`), query ringan beranda (`limit = 3`), query kategori, related posts, serta graceful fallback sebelum migration dijalankan.
- [x] Tambah `prepareInlineImageUpload` (gambar tutorial bebas rasio ≤ 5 MB + SVG sanitasi ≤ 1 MB) dan validasi aman `parseVideoEmbed` di `src/lib/media.ts`.

### Fase 2 — Upgrade Markdown Renderer (Tutorial Video AI, Vibe Coding & Arsitektur)
- [x] Auto-ID anchor pada heading `h2`/`h3` di `src/components/MarkdownContent.tsx` untuk integrasi Daftar Isi (TOC) + `scroll-margin-top`.
- [x] Dukungan embed video aman (`` ```video `` atau link YouTube standalone → `youtube-nocookie.com/embed/...` 16:9 responsif, atau `<video controls preload="metadata">` untuk URL MP4/WebM HTTPS).
- [x] Dukungan Callout & Prompt Box (`[!NOTE]`, `[!TIP]`, `[!WARNING]`, `[!PROMPT]` dengan tombol Salin Prompt 1-klik).
- [x] Rendering gambar inline responsif (`loading="lazy"`, radius & caption).

### Fase 3 — Enhancement Blog Publik, Filter Kategori, Pencarian & SSR SEO
- [x] Tambah route `/blog/kategori/:slug` dan `/blog/tag/:tag` di `src/app/public-routes.ts`, `src/App.tsx`, `src/app/router.tsx`, `src/entry-server.tsx`, `src/app/initial-data.tsx`, `api/render.ts`, `scripts/preview-ssr.mjs`.
- [x] Update SEO SSR & client di `src/server/seo-head.ts`, `src/lib/seo.ts`, dan `src/server/sitemap.ts` (JSON-LD `CollectionPage` + `BreadcrumbList` untuk kategori, `noindex, follow` untuk halaman tag, kategori masuk `/sitemap.xml`).
- [x] Upgrade `src/pages/BlogPage.tsx`: copywriting hero 4 pilar, tab navigasi kategori, search bar (`?q=...`), badge kategori & waktu baca pada kartu, cover 16:9, pagination server-side 10 berita/halaman.
- [x] Upgrade `src/pages/BlogArticlePage.tsx`: breadcrumb kategori, estimasi waktu baca, Daftar Isi (TOC) sticky desktop / collapsible mobile (muncul jika ≥ 3 heading), tag klikabel, tombol share (WhatsApp, LinkedIn, X, Salin Link), CTA box utaraSU kontekstual, dan 3 Artikel Terkait.
- [x] Optimasi `src/pages/HomePage.tsx` memakai query `limit = 3` agar payload SSR beranda ringan.

### Fase 4 — Arsitektur Shell Admin CMS & 5 Modul Utama (Lazy-Loaded)
- [x] Buat layer API admin di `src/features/cms/api.ts` (daftar post tanpa `content_md` + filter/search/pagination, CRUD kategori, manajemen Storage `blog-media`, manajemen `profiles`/tim, daftar tag unik untuk autocomplete).
- [x] Bangun `src/features/cms/AdminLayout.tsx`: sidebar responsif (drawer mobile dengan Escape & fokus), 5 menu (**Dashboard**, **Artikel**, **Kategori**, **Pustaka Media**, **Tim & Role**), indikator role, banner info migration jika belum dijalankan, tautan `Buka Blog ↗`, dan Logout.
- [x] Bangun `src/features/cms/AdminDashboard.tsx` (`/admin`): 4 KPI cards (Terbit, Draft, Terjadwal, Arsip), distribusi per kategori, daftar cepat Lanjutkan Draft, dan Audit Kualitas SEO.
- [x] Bangun `src/features/cms/AdminPostsList.tsx` (`/admin/posts`): search, tab status (termasuk Terjadwal), filter kategori, pagination, thumbnail cover, badge kategori/status, aksi cepat (`Edit`, `Lihat Live`, `Arsipkan`, `Hapus Draft/Arsip` khusus `admin` dengan konfirmasi).
- [x] Bangun `src/features/cms/AdminCategories.tsx` (`/admin/categories`): tambah/edit/hapus kategori (nama, slug, deskripsi SEO, urutan, hitung jumlah artikel; proteksi hapus bila masih digunakan; write khusus `admin`).
- [x] Bangun `src/features/cms/AdminMedia.tsx` (`/admin/media`): galeri `blog-media`, upload aset tutorial, cari file, salin URL & Markdown, hapus file dengan konfirmasi.
- [x] Bangun `src/features/cms/AdminTeam.tsx` (`/admin/team`): daftar user CMS, edit `display_name` sendiri, ubah role `admin`/`editor` (khusus `admin`), dan petunjuk undang user via Supabase Auth.
- [x] Sambungkan seluruh route `/admin/*` di `src/App.tsx`, `src/app/router.tsx`, dan `src/pages/AdminPage.tsx` (tetap lazy-loaded).

### Fase 5 — Upgrade Editor Artikel Modern (`src/features/cms/AdminPostEditor.tsx`)
- [x] Perbaiki bug auto-slug (`slugTouched` tracking + tombol regenerate slug).
- [x] Workspace 3 mode: `Tulis` | `Split View` (desktop) | `Preview Penuh`.
- [x] Markdown Toolbar: heading, bold/italic, link, tabel, code block, template Mermaid, Prompt Box, Embed Video, dan Upload Gambar Inline (termasuk drag-and-drop & paste clipboard).
- [x] Dropdown Kategori + Tag chip input dengan autocomplete tag eksisting.
- [x] Input jadwal publikasi (`published_at` datetime-local) untuk Scheduled Publishing.
- [x] Publish Readiness Checklist real-time, penghitung kata & waktu baca, Live Google SERP Preview (termasuk suffix ` — utaraSU`), dan preview social card.
- [x] Tombol Hapus/Ganti Cover, tombol `Lihat Live ↗`, shortcut `Ctrl/Cmd + S`, proteksi Unsaved Changes, dan autosave backup lokal (`localStorage`).

### Fase 6 — Styling Token-Compliant, Pengujian & Verification Gate
- [x] Tambah styling terstruktur di `src/styles/app.css` mengikuti `tokens.css` & `docs/utarasu/rules.md` (tanpa warna hardcoded di JSX, target sentuh ≥ 44×44 px, responsif 320/375/414/768/1024/1440 px, `prefers-reduced-motion`).
- [x] Perluas `scripts/verify-ssr.mjs` (uji kategori, tag `noindex`, pagination SSR, TOC, related posts, beranda 3 post, sitemap kategori).
- [x] Perluas `e2e/smoke.spec.ts` (uji filter kategori, search blog, halaman artikel + TOC + share + related posts, responsive overflow).
- [x] Jalankan `npm run typecheck`, `npm run build`, dan `npm run test:ssr` hingga lulus 100%.
- [x] Berikan instruksi singkat menjalankan SQL migration di Supabase Dashboard dan verifikasi akhir di lokal.

---

## 4. Aturan & Guardrail Teknis (`docs/utarasu/rules.md`)

1. **Design Token & Visual:** Seluruh komponen publik dan CMS wajib memakai CSS variables di `tokens.css` (tanpa nilai warna hex/OKLCH dadakan di JSX), mempertahankan Montserrat untuk heading & Inter untuk body/UI, serta menghindari `overflow-x` atau target sentuh di bawah `44 × 44 px`.
2. **Boundary Bahasa:** Blog publik (`/blog/*`) dan Admin CMS (`/admin/*`) tetap konsisten dalam Bahasa Indonesia tanpa memunculkan rute atau metadata `hreflang` Inggris palsu.
3. **Keamanan & Sanitasi:** Upload SVG tetap disanitasi (`DOMPurify` + pemeriksaan `viewBox` dan penghapusan script/handler/external URL), HTML mentah pada Markdown tetap ditolak, dan embed video hanya mengizinkan domain YouTube resmi (`youtube-nocookie.com`) serta URL video HTTPS (`MP4`/`WebM`) yang tervalidasi.
4. **Integritas Data CMS:** Tidak ada hard-delete untuk artikel berstatus `published`; penghapusan hanya diizinkan pada `draft`/`archived` oleh role `admin` dengan penegakan RLS di PostgreSQL, bukan hanya UI guard.
5. **Performa Bundle:** Seluruh halaman dan modul di bawah `/admin/*` tetap dimuat menggunakan *route-level lazy loading* agar bundle pengunjung publik tetap ringan.
