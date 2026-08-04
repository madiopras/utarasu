<!-- Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V4 -->

# Phase Plan — Website utaraSU

Status: Proposed execution plan v1  
Prinsip: setiap fase menghasilkan increment yang dapat ditinjau; tidak melanjutkan bila gate utamanya gagal.

## Ringkasan fase

| Fase | Fokus | Hasil utama |
| --- | --- | --- |
| 0 | Alignment & assets | Keputusan konten, status produk, akses backend, hak media |
| 1 | Foundation | Vite/React/TS/Tailwind, token, router, test harness |
| 2 | Hero fidelity | Hero video + floating nav yang responsif dan accessible |
| 3 | Public website | Beranda penuh, solusi, tentang, kontak |
| 4 | Blog public | Index, article, SEO, hybrid SSR |
| 5 | CMS | Auth, post CRUD, preview, publish, media |
| 6 | Hardening | Security, accessibility, performance, E2E |
| 7 | Release | Production deployment, smoke test, handoff |

## Status implementasi saat ini

| Fase | Status | Catatan |
| --- | --- | --- |
| 0 | Selesai untuk development | Aset, status produk, kontak, alamat, dan kebijakan bahasa sudah ditetapkan |
| 1 | Selesai | Foundation, token, router, locale dictionary, lazy route, dan environment example tersedia |
| 2 | Selesai | Hero video, poster fallback, floating navigation, language switcher, dan reduced-motion behavior tersedia |
| 3 | Implementasi awal selesai | Seluruh halaman marketing ID/EN tersedia; kontak membuka WhatsApp/email, penyimpanan lead dan analytics menunggu keputusan production |
| 4 | Implementasi selesai lokal | Hybrid SSR, metadata dinamis, Open Graph, JSON-LD, sitemap, robots, dan HTTP 404 tersedia; menunggu migration dan verifikasi preview Vercel |
| 5 | Menunggu migration remote | Project Supabase dan email admin sudah ditetapkan; login, guard, daftar post, editor Markdown, preview, status post, dan upload cover tersedia |
| 6 | Lulus lokal | Build, audit dependency, responsive viewport, route locale, CMS fallback, dan browser-error smoke test lulus; staging audit tetap dilakukan menjelang rilis |
| 7 | Persiapan dimulai | Vercel, `utarasu.com` sebagai canonical, SSR rewrite publik, dan SPA admin sudah ditetapkan; deployment, DNS, dan URL sosial belum diselesaikan |

## Fase 0 — Alignment dan kesiapan aset

Status per 3 Agustus 2026: **minimum gate terpenuhi; development dimulai**.

Keputusan yang sudah diterima:

- Seluruh produk berstatus `Pilot`.
- Hero memakai `docs/utarasu/video_robot_utarasu.mp4`.
- Logo memakai `docs/utarasu/logo.png`.
- Kontak: `081396433364` dan `support@utarasu.com`.
- Alamat: Jl Istiqomah No.42, Helvetia Timur, Medan 20124.
- Channel brand: Instagram, Facebook, YouTube, dan LinkedIn; URL akun masih menunggu konfirmasi sehingga belum dibuat sebagai link palsu.
- Copy Inggris disusun sebagai bagian implementasi dan telah tersedia di typed dictionary.
- Deployment menggunakan Vercel dengan `https://utarasu.com` sebagai domain utama dan `https://www.utarasu.com` diarahkan ke apex domain.
- Project Supabase sudah tersedia dan frontend development telah terhubung memakai publishable key.
- Admin awal menggunakan `admin@utarasu.com`; pembuatan user dan promosi role dilakukan setelah migration remote.

Keputusan production yang masih terbuka: URL sosial resmi dan retention data lead. Pekerjaan teknis yang masih berjalan: migration Supabase, pembuatan admin, deployment Vercel, dan DNS Hostinger.

### Tujuan

Menghilangkan ketidakpastian yang dapat mengubah arsitektur atau menimbulkan klaim yang tidak akurat.

### Pekerjaan

- Konfirmasi domain, deployment, dan project Supabase — **selesai**; keputusan penyimpanan lead masih pending.
- Konfirmasi status aktual tujuh solusi — **selesai: seluruhnya Pilot**.
- Tetapkan CTA dan kontak resmi — **selesai**.
- Finalisasi copy marketing Bahasa Indonesia serta terjemahan Inggris yang direview manusia — **draft implementasi selesai, review owner berikutnya**.
- Audit logo: PNG resmi tersedia; SVG/varian putih/compact mark tetap opsional untuk production.
- Verifikasi media hero — **selesai: aset lokal dipilih brand owner**.
- Kumpulkan screenshot produk, foto, diagram, testimoni, logo klien, atau nyatakan belum tersedia.
- Setujui kebijakan privasi dan retention lead.
- Finalisasi copy baseline dan daftar admin.

### Gate keluar

- Tidak ada claim produk yang statusnya tidak diketahui.
- Aset hero memiliki keputusan: licensed reference, replaced, atau official.
- Kanal kontak dan consent text disetujui.
- Environment development dapat dibuat tanpa production secret.

## Fase 1 — Foundation

### Tujuan

Membentuk basis teknis dan design token tanpa membangun seluruh halaman.

### Pekerjaan

- Scaffold Vite React TypeScript.
- Tambahkan Tailwind dan token brand.
- Konfigurasi Montserrat dan Inter dengan strategi loading/fallback.
- Bangun router, `PublicLayout`, `AdminLayout`, error boundary, dan 404.
- Bangun locale resolver, typed dictionaries `id/en`, localized route mapping, dan document `lang` handling.
- Buat primitives: Button, Link, Input, Textarea, Select, Badge, Dialog, Spinner.
- Sediakan seluruh state interaksi dan preview internal.
- Setup lint, typecheck, unit test, build, dan CI.
- Buat `.env.example`.

### Gate keluar

- Build dan test pipeline lulus.
- Token tidak memakai warna generik di komponen.
- Primitive dapat digunakan keyboard dan lulus contrast dasar.
- Route admin lazy-loaded dan tidak masuk initial public bundle secara tidak perlu.
- Route `/id/*` dan `/en/*` memiliki mapping dua arah; `/blog/*` tetap di luar locale prefix.

## Fase 2 — Hero fidelity

### Tujuan

Mendapatkan persetujuan visual pada bagian paling penting sebelum membangun seluruh situs.

### Pekerjaan

- Implementasikan video full-bleed, poster, overlay, dan fallback.
- Implementasikan two-pill navigation desktop dan compact mobile variant.
- Implementasikan switcher `ID / EN` pada desktop dan di dalam menu mobile.
- Implementasikan bottom-left hero copy dan CTA.
- Terapkan exact spacing/size dari referensi lalu uji copy Bahasa Indonesia dan Inggris tanpa mengubah DNA komposisi.
- Tambahkan focus, hover, active, reduced motion, dan data-saver behavior.
- Capture visual pada 320, 375, 414, 768, 1024, dan 1440 px.

### Gate keluar

- Stakeholder menyetujui fidelity komposisi hero.
- Tidak ada horizontal scroll, overlap, atau unreadable frame.
- Video gagal/reduced motion tetap menghasilkan hero yang utuh.
- Nav dapat dipakai keyboard dan sentuh.

## Fase 3 — Website publik

### Tujuan

Menyelesaikan journey dari awareness ke lead.

### Pekerjaan

- Bangun seluruh section beranda sesuai `design.md`.
- Bangun seluruh section, index solusi, detail solusi, Tentang/About, dan Kontak/Contact untuk locale `id` serta `en`.
- Buat typed content data dan dictionary marketing untuk kedua bahasa.
- Implementasi server function form kontak, validation, anti-spam, dan consent.
- Tambahkan statement footer, privacy, 404, dan loading/error state.
- Tambahkan analytics event tanpa PII jika provider telah dipilih.

### Gate keluar

- Calon pengguna dapat menemukan solusi per sektor dan mengirim lead.
- Semua claim telah direview owner.
- Form contact lulus success/error/retry/rate-limit test.
- Page publik memenuhi responsive dan accessibility baseline.
- Language switcher mempertahankan konteks route dan semua halaman marketing memiliki pasangan `id/en`.

## Fase 4 — Blog publik

### Tujuan

Menyediakan kanal editorial yang dapat ditemukan dan dibagikan.

### Pekerjaan

- Terapkan migration `profiles` dan `posts` serta RLS public read.
- Bangun blog index, pagination, empty state, dan article page.
- Kunci blog, metadata artikel, dan CMS content ke Bahasa Indonesia tanpa alternate route Inggris.
- Render Markdown dengan sanitasi/allowlist.
- Implementasi metadata, canonical, Open Graph, JSON-LD, sitemap, dan robots.
- Render route publik melalui Vercel Function, cache CDN singkat, lalu hydrate dengan React.
- Buat seed artikel placeholder yang jelas berlabel internal atau gunakan artikel resmi.

### Gate keluar

- Anonymous hanya bisa membaca published posts.
- Draft tidak muncul di list, direct API, sitemap, atau metadata cache.
- Artikel memiliki URL stabil dan social preview.
- Markdown berbahaya ditolak/diamankan.

## Fase 5 — CMS admin

### Tujuan

Memungkinkan tim menerbitkan artikel tanpa developer.

### Pekerjaan

- Konfigurasi invitation-only Auth dan profiles/roles.
- Bangun login, auth guard, dan session handling.
- Bangun post list/filter serta editor Markdown + preview.
- Implementasi slug validation, SEO fields, tags, cover upload, dan alt text.
- Implementasi save draft, publish, unpublish, dan archive.
- Tambahkan status loading/error/success dan protection dari double-submit.
- Tambahkan revisions bila dipilih untuk MVP.
- Uji RLS dengan anonymous, editor, dan admin.

### Gate keluar

- Admin non-teknis menyelesaikan draft → preview → publish tanpa bantuan.
- Editor tidak dapat mengubah role atau membaca data lead.
- Publish invalid ditolak di UI dan database.
- Hard delete tidak tersedia di UI.

## Fase 6 — Hardening

### Tujuan

Menutup risiko sebelum traffic production.

### Pekerjaan

- Audit WCAG, keyboard, screen reader spot check, dan reduced motion.
- Optimasi video, font, image, route chunk, dan cache.
- Jalankan E2E seluruh critical journey.
- Audit headers, secrets, RLS, upload, Markdown, rate limit, dan error leakage.
- Uji browser matrix dan koneksi lambat.
- Uji SEO crawlability dan link integrity.
- Uji locale resolution, route parity `id/en`, document `lang`, canonical, `hreflang`, serta transisi dari halaman Inggris ke blog Indonesia.
- Tambahkan monitoring/error reporting yang disetujui.

### Gate keluar

- Tidak ada issue severity tinggi pada security/accessibility.
- Performance budget yang disepakati lulus pada halaman publik utama.
- Critical E2E hijau di environment staging.
- Backup/rollback database dan deployment terdokumentasi.

## Fase 7 — Release dan handoff

### Tujuan

Meluncurkan dengan jalur rollback dan kepemilikan operasional yang jelas.

### Pekerjaan

- Freeze konten dan migration.
- Backup database, jalankan production migration, lalu deploy frontend.
- Konfigurasi domain, TLS, redirects, canonical, sitemap, dan monitoring.
- Jalankan production smoke test publik dan admin.
- Undang admin awal dan lakukan sesi handoff CMS.
- Dokumentasikan cara publish, archive, mengganti media, dan menangani error.
- Pantau error, contact submission, dan indexing pada periode awal.

### Gate selesai

- Semua acceptance criteria PRD terpenuhi.
- Smoke test production dan rollback rehearsal selesai.
- Admin dapat mengoperasikan CMS.
- Daftar backlog pasca-MVP diprioritaskan dari data nyata.

## Dependensi utama

```mermaid
flowchart LR
    P0[Fase 0 Alignment] --> P1[Fase 1 Foundation]
    P1 --> P2[Fase 2 Hero]
    P2 --> P3[Fase 3 Public]
    P1 --> P4[Fase 4 Blog]
    P4 --> P5[Fase 5 CMS]
    P3 --> P6[Fase 6 Hardening]
    P5 --> P6
    P6 --> P7[Fase 7 Release]
```

Fase 3 dan 4 dapat berjalan paralel setelah foundation stabil, tetapi integrasi final menunggu keduanya. Minimum gate Fase 0 telah terpenuhi dan implementasi foundation/public/CMS scaffold telah dimulai.

## Backlog pasca-MVP

- Bahasa tambahan di luar Indonesia/Inggris.
- Terjemahan/multi-language artikel blog.
- Revision diff dan approval workflow.
- Scheduled publishing.
- Redirect manager untuk perubahan slug.
- Newsletter dan CRM integration.
- Search blog.
- Per-product lead routing.
- Customer portal terpisah.
- Structured case studies setelah bukti resmi tersedia.
