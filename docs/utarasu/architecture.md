<!-- Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V4 -->

# Architecture — Website utaraSU

Status: Implemented hybrid rendering v2
Tanggal: 4 Agustus 2026

## 1. Keputusan arsitektur

Arsitektur yang direkomendasikan adalah React + TypeScript + Tailwind CSS di Vite untuk aplikasi web, dengan Supabase sebagai backend terkelola untuk PostgreSQL, Auth, Storage, dan fungsi server yang dibutuhkan. Pilihan ini menjaga stack frontend sesuai `docs/desgin.md`, tetapi memperluasnya secara terkontrol agar website multi-route dan CMS dapat berjalan.

Dependensi minimum yang diantisipasi:

- `react` dan `react-dom` untuk UI.
- Router History API internal untuk route client-side yang kecil dan deterministik; dependency React Router dihapus setelah audit menemukan advisory pada cabang versi yang tersedia.
- `lucide-react` untuk ikon antarmuka non-brand.
- Tailwind CSS untuk styling berbasis token.
- Supabase client untuk Auth, database, dan Storage.
- Renderer Markdown dengan sanitasi/allowlist yang eksplisit.
- Library schema validation kecil untuk payload form dan CMS.

Versi final harus dipin saat fase setup, setelah compatibility check. Tidak ada library animasi pada MVP; transisi memakai CSS `transform` dan `opacity`.

## 2. Konteks sistem

```mermaid
flowchart LR
    V[Pengunjung] --> SSR[Vercel SSR + CDN cache]
    A[Admin konten] --> WEB
    SSR --> WEB[React/Vite hydration]
    SSR --> API
    WEB --> API[Supabase API]
    API --> DB[(PostgreSQL)]
    API --> AUTH[Supabase Auth]
    API --> STORE[Supabase Storage]
    WEB --> FN[Server/Edge Function]
    FN --> LEAD[Email / WhatsApp / CRM tujuan]
    FN --> DB
```

Frontend publik membaca konten terbit saja. Admin yang terautentikasi mengelola draft dan media melalui policy database. Form kontak tidak mengirim rahasia dari browser; proses sensitif berjalan pada server/Edge Function.

## 3. Struktur aplikasi

```text
src/
├── app/
│   ├── router.tsx
│   ├── providers.tsx
│   └── config.ts
├── i18n/
│   ├── config.ts
│   ├── routes.ts
│   └── messages/
│       ├── id.ts
│       └── en.ts
├── assets/
│   ├── brand/
│   └── media/
├── components/
│   ├── ui/
│   ├── layout/
│   ├── marketing/
│   └── blog/
├── features/
│   ├── solutions/
│   ├── blog/
│   ├── contact/
│   └── cms/
├── lib/
│   ├── supabase/
│   ├── validation/
│   ├── markdown/
│   └── seo/
├── pages/
│   ├── public/
│   └── admin/
├── styles/
│   ├── tokens.css
│   └── globals.css
├── types/
└── main.tsx
supabase/
├── migrations/
├── functions/
│   └── submit-contact/
└── seed.sql
public/
├── fonts/
├── images/
└── video/
```

Prinsip ownership:

- `components/ui` hanya komponen generik yang tidak tahu domain.
- `features/*` memiliki query, mutation, validation, dan UI domainnya.
- `pages/*` merakit fitur dan menetapkan metadata halaman.
- `lib/supabase` menjadi satu-satunya tempat inisialisasi client.
- Content produk statis MVP disimpan sebagai typed data di `features/solutions`; konten blog berasal dari database.
- Copy marketing Bahasa Indonesia dan Inggris disimpan sebagai typed dictionaries di `i18n/messages`; blog tidak masuk dictionary dan tetap berasal dari database Bahasa Indonesia.

## 4. Routing dan rendering

Vite menghasilkan client bundle dan server bundle. Vercel Function merender route publik menjadi HTML lengkap, menyuntikkan data awal dan metadata, lalu browser melakukan hydration. Respons sukses di-cache singkat pada CDN dengan stale-while-revalidate. Route `/admin/*` tetap SPA dan di-rewrite ke `index.html` dengan `X-Robots-Tag: noindex`.

### Strategi locale

- URL adalah sumber locale: `/id/*` untuk Bahasa Indonesia dan `/en/*` untuk Inggris.
- Route marketing memakai mapping eksplisit, misalnya `/id/solusi/agri-sense` ↔ `/en/solutions/agri-sense`.
- `/` hanya menjadi locale resolver: preferensi tersimpan → `Accept-Language`/bahasa browser → fallback `id`.
- Locale valid hanya `id` dan `en`; nilai lain menghasilkan 404 atau redirect aman ke `/id`.
- Language switcher menggunakan route mapping, bukan mengganti segmen string secara bebas.
- `/blog` dan `/blog/:slug` berada di luar prefix locale serta selalu menggunakan `lang="id"`.
- Link Blog pada navigation Inggris menuju `/blog`; tidak dibuat `/en/blog` palsu.
- CMS admin menggunakan Bahasa Indonesia pada MVP dan tidak terikat locale publik.

Renderer server memakai publishable key dan policy RLS yang sama dengan public client; service-role key tidak dibutuhkan untuk membaca artikel. Artikel baru tersedia setelah cache CDN singkat berakhir tanpa rebuild Vercel. Respons artikel yang tidak ditemukan mengirim HTTP 404 nyata, sedangkan kegagalan backend mengirim 503 dan `noindex`.

Route dipisahkan menjadi dua boundary:

- `PublicLayout`: navbar, main, footer, SEO, dan analytics consent.
- `LocalizedMarketingLayout`: menetapkan `lang`, dictionary, localized navigation, dan language switcher untuk `/id/*` serta `/en/*`.
- `BlogLayout`: UI Bahasa Indonesia tanpa language switcher terjemahan artikel.
- `AdminLayout`: auth guard, sidebar/header admin, status penyimpanan, dan sign out.

Halaman admin dan editor dimuat dengan route-level lazy loading agar bundle publik tidak membawa kode CMS.

## 5. Lapisan data

### Public read

- Mengambil artikel dengan status `published` dan waktu publikasi yang valid.
- Query memilih kolom minimum; draft metadata tidak terekspos.
- Daftar artikel dipaginasi dengan cursor/timestamp, bukan memuat seluruh tabel.

### Admin write

- Memerlukan sesi Auth dan role `admin` atau `editor`.
- Mutation divalidasi di UI dan database.
- Slug dinormalisasi lalu dijaga unik oleh constraint database.
- Publish dilakukan sebagai satu update atomik atas status dan `published_at`.

### Cache

- Aset statis menggunakan hashed filename dan cache jangka panjang.
- Query daftar artikel boleh memakai cache singkat dan revalidation setelah publish.
- HTML SSR publik memakai `s-maxage=60` dan `stale-while-revalidate=300`; sitemap memakai cache lima menit.
- Preview draft tidak di-cache secara publik.

## 6. Autentikasi dan otorisasi

- Auth hanya diperlukan untuk route `/admin/*`.
- Registrasi publik dimatikan; admin diundang melalui dashboard/backend.
- Role disimpan pada tabel `profiles`, bukan dipercaya dari input browser.
- Row Level Security aktif pada seluruh tabel CMS.
- Anonymous hanya memiliki `SELECT` untuk post yang benar-benar terbit.
- Editor dapat membuat/mengubah post; perubahan role hanya dapat dilakukan admin.
- Service-role key hanya tersedia pada environment server.
- Session refresh dan logout ditangani secara eksplisit.

Detail policy ada di `scheme.md`.

## 7. Media dan video

- Cover blog disimpan di bucket `blog-media`.
- Path file menggunakan UUID; nama asli hanya metadata.
- Cover menerima JPEG, PNG, WebP, AVIF, dan SVG yang disanitasi. SVG wajib viewBox 16:9 dan maksimal 1 MB.
- Gambar sosial terpisah menerima JPEG, PNG, atau WebP tepat 1200 × 630 px dan maksimal 2 MB.
- Ukuran maksimum ditetapkan saat implementasi dan diperiksa di client serta Storage policy/function.
- Alt text wajib untuk gambar informatif sebelum publish.
- Video hero memakai aset resmi lokal `docs/utarasu/video_robot_utarasu.mp4`, disalin ke `public/video_robot_utarasu.mp4` untuk build.
- Video memiliki poster lokal teroptimasi dan fallback background.

## 8. Form kontak

Alur:

```mermaid
sequenceDiagram
    participant U as Pengunjung
    participant W as Web
    participant F as submit-contact
    participant D as Database/tujuan lead
    U->>W: Isi dan kirim form
    W->>W: Validasi client
    W->>F: Payload + anti-spam token
    F->>F: Validasi, rate limit, sanitasi
    F->>D: Simpan/kirim lead
    D-->>F: Berhasil
    F-->>W: Respons aman
    W-->>U: Status sukses
```

Honeypot, time-based bot check, rate limit, dan penyedia CAPTCHA opsional dipertimbangkan. CAPTCHA tidak ditambahkan kecuali spam membenarkannya.

## 9. SEO dan discovery

- Metadata unik per route.
- Metadata marketing diterjemahkan secara manual untuk `id` dan `en`; tidak memakai terjemahan otomatis saat request.
- Open Graph dan social image default brand.
- Canonical URL.
- Setiap halaman marketing memancarkan alternate `hreflang="id"`, `hreflang="en"`, dan `hreflang="x-default"` menuju pasangan route yang benar.
- Blog memakai `lang="id"`, canonical `/blog...`, dan tidak memancarkan alternate Inggris.
- `sitemap.xml` mencakup halaman publik dan artikel terbit.
- `robots.txt` melarang indeks route admin dan preview.
- JSON-LD `Organization`, `WebSite`, `SoftwareApplication` bila datanya valid, dan `BlogPosting` untuk artikel.
- Slug artikel stabil; perubahan slug memerlukan redirect mapping pada fase setelah MVP atau dilarang setelah publish pada MVP.

## 10. Observability dan analytics

- Error boundary publik dan admin.
- Logging terstruktur pada function tanpa isi pesan sensitif.
- Monitoring error frontend dapat ditambahkan saat deployment.
- Analytics bersifat privacy-conscious dan hanya memuat setelah mekanisme consent bila diwajibkan.
- Event minimum: `cta_click`, `solution_view`, `contact_submit_success`, `article_view`, dan `cms_publish_success`.
- Event tidak membawa isi pesan, email, nomor telepon, atau isi draft.

## 11. Environment

| Nama | Scope | Keterangan |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser | URL project, bukan rahasia |
| `VITE_SUPABASE_ANON_KEY` | Browser | Aman hanya bersama RLS yang benar |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Tidak pernah memakai prefix `VITE_` |
| `VITE_SITE_URL` | Browser/build | Canonical origin untuk navigasi client |
| `SITE_URL` | Server | Canonical origin SSR dan sitemap |
| `LEAD_DESTINATION_*` | Server only | Konfigurasi kanal lead |

File `.env` tidak dikomit. Sediakan `.env.example` tanpa nilai rahasia.

## 12. Deployment

- Frontend publik: Vercel Function SSR + CDN cache; aset Vite tetap statis dan hashed.
- CMS: SPA Vite pada `/admin/*` dengan response header `noindex`.
- Backend: Supabase project dengan migration yang tersimpan di repo.
- Pipeline minimum: install bersih → typecheck → lint → unit test → build → smoke test.
- Production migration dijalankan sebagai langkah terpisah dengan backup dan review.
- Preview deployment memakai backend development/staging, bukan production.

## 13. Testing

- Unit: slug, validator, formatter tanggal, locale resolution, localized route mapping, mapping SEO, dan helper Markdown.
- Component: state tombol/form, card artikel, editor metadata.
- Integration: public policy vs authenticated policy, create/update/publish/archive.
- End-to-end: navigasi publik pada `id`/`en`, language switcher, fallback locale, submit kontak, login admin, publish artikel, dan pembacaan blog Bahasa Indonesia.
- Visual: hero pada breakpoint 320/375/414/768/1024/1440 dan reduced motion.
- Security: anon tidak dapat membaca draft, editor tidak dapat mengubah role, upload invalid ditolak.

## 14. Batas dan jalur evolusi

- Jika trafik meningkat, cache dapat dipurge melalui webhook publish atau dinaikkan menjadi ISR/tag-based revalidation tanpa mengubah schema CMS.
- Jika editorial workflow menjadi kompleks, CMS dapat berevolusi ke approval/revision table atau headless CMS khusus.
- Jika produk membutuhkan login pelanggan, authentication boundary pelanggan harus dipisah dari CMS admin.
- Jika solusi menjadi produk mandiri, masing-masing mendapat app/subdomain dan website company tetap berfungsi sebagai discovery layer.
