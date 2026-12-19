# utaraSU company website

Website company bilingual (Bahasa Indonesia/English) dan blog CMS Bahasa Indonesia untuk utaraSU.

## Menjalankan lokal

```bash
npm install
cp .env.example .env
npm run dev
```

Website publik tetap dapat dijalankan tanpa Supabase. Blog akan menampilkan empty state dan `/admin` menampilkan petunjuk konfigurasi.

## Mengaktifkan CMS

1. Buat project Supabase development.
2. Jalankan migration di `supabase/migrations/202608030001_initial_cms.sql`.
3. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` pada `.env.local`.
4. Undang user melalui Supabase Auth. User pertama mendapat role `editor`; ubah menjadi `admin` melalui SQL/dashboard yang aman.
5. Jalankan ulang development server.

Publishable key aman digunakan oleh browser dengan RLS aktif. Jangan menaruh secret key, service-role key, database password, atau JWT secret pada variable berawalan `VITE_`.

## Menulis code block di artikel

Gunakan fenced code block dan tuliskan nama bahasanya agar preview CMS serta artikel publik memakai syntax highlighting yang sama:

````markdown
```typescript
const product: string = 'utaraSU';
```
````

Bahasa umum seperti JavaScript, TypeScript, JSX/TSX, Python, SQL, JSON, Bash, CSS, HTML/XML, Java, Go, Rust, PHP, Ruby, Swift, Kotlin, C, dan C++ didukung. Code block tanpa nama bahasa tetap tampil sebagai plain text. Deteksi otomatis sengaja dimatikan agar hasil highlight konsisten. Setiap code block memiliki label bahasa, horizontal scroll pada layar kecil, dan tombol salin.

### Tabel

Gunakan format GitHub Flavored Markdown. Tabel otomatis dapat digeser horizontal pada layar kecil:

```markdown
| Produk | Sektor | Status |
| --- | --- | --- |
| Agri-Sense | Perkebunan | Pilot |
| EduCore | Pendidikan | Pilot |
```

### Diagram Mermaid

Gunakan fenced code block dengan bahasa `mermaid`. Diagram dimuat secara dinamis hanya pada artikel yang membutuhkannya:

````markdown
```mermaid
flowchart TD
    accTitle: Alur validasi data pilot
    accDescr: Data diperiksa sebelum diproses oleh AI
    A[Data masuk] --> B{Valid?}
    B -->|Ya| C[Proses AI]
    B -->|Tidak| D[Periksa kembali]
```
````

Mermaid berjalan dengan `securityLevel: strict`. Raw HTML tidak diaktifkan. Syntax diagram yang tidak valid menampilkan error dan sumber diagram di preview sehingga dapat diperbaiki sebelum artikel diterbitkan.

### Callout & Prompt Box

Gunakan blockquote dengan penanda `[!NOTE]`, `[!TIP]`, `[!WARNING]`, atau `[!PROMPT]`. Varian `[!PROMPT]` menyediakan tombol salin prompt sekali klik untuk pembaca:

```markdown
> [!PROMPT]
> Buatkan arsitektur modular untuk aplikasi SaaS UMKM Sumatera.
```

### Embed Video Tutorial

Gunakan fenced code block `video` dengan tautan YouTube atau file `.mp4`/`.webm` HTTPS (baris kedua opsional sebagai keterangan video):

````markdown
```video
https://www.youtube.com/watch?v=VIDEO_ID
Demo pembuatan video AI untuk produk UMKM
```
````

## Spesifikasi cover artikel

Semua cover wajib menggunakan rasio `16:9`.

| Format | Resolusi / kanvas | Batas file |
| --- | --- | --- |
| JPEG | Disarankan 1600 × 900 px; diterima 1200 × 675 sampai 3200 × 1800 px | 5 MB |
| PNG | Disarankan 1600 × 900 px; diterima 1200 × 675 sampai 3200 × 1800 px | 5 MB |
| WebP | Disarankan 1600 × 900 px; diterima 1200 × 675 sampai 3200 × 1800 px | 5 MB |
| AVIF | Disarankan 1600 × 900 px; diterima 1200 × 675 sampai 3200 × 1800 px | 5 MB |
| SVG | Wajib memiliki `viewBox` 16:9; disarankan `viewBox="0 0 1600 900"` | 1 MB |

SVG disanitasi sebelum upload. Script, event handler, embedded external image/media, `foreignObject`, inline style, dan referensi URL eksternal dihapus. Setelah deployment kode terbaru, jalankan migration `supabase/migrations/202608040001_allow_svg_blog_covers.sql` pada project Supabase yang sudah ada.

## Gambar media sosial artikel

Cover SVG tetap dapat dipakai di halaman artikel, tetapi preview sosial memakai gambar raster terpisah agar kompatibel dengan WhatsApp, LinkedIn, Facebook, dan X.

| Format | Resolusi | Batas file |
| --- | --- | --- |
| JPEG, PNG, WebP | Tepat 1200 × 630 px | 2 MB |

Jika gambar sosial tidak tersedia, metadata memakai cover raster. Cover SVG tidak dipakai sebagai Open Graph image dan akan fallback ke logo utaraSU.

## Deployment Vercel

Project menggunakan hybrid SSR: route publik dirender oleh Vercel Function dan di-cache singkat pada CDN, lalu React melakukan hydration. CMS `/admin/*` tetap menjadi SPA serta menerima `X-Robots-Tag: noindex`.

Tambahkan environment variables berikut pada Vercel Project Settings untuk Production, Preview, dan Development:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_SITE_URL=https://utarasu.com
SITE_URL=https://utarasu.com
```

Gunakan `utarasu.com` sebagai primary domain dan redirect `www.utarasu.com` ke apex domain melalui pengaturan Domains di Vercel. SSL production diterbitkan dan diperbarui oleh Vercel setelah DNS tervalidasi.

Untuk project Supabase yang sudah ada, jalankan migration ini sebelum deploy kode SSR agar query artikel menggunakan schema terbaru:

```text
supabase/migrations/202608040001_allow_svg_blog_covers.sql
supabase/migrations/202608040002_article_seo_fields.sql
supabase/migrations/202612190001_blog_categories_and_admin_cms.sql
```

`/sitemap.xml` mengambil daftar kategori dan artikel published langsung dari Supabase. `/robots.txt`, canonical, `hreflang`, Open Graph, Twitter Card, `BlogPosting`, `CollectionPage`, `SoftwareApplication`, `Organization`, `WebSite`, status 404 nyata, dan metadata artikel tersedia pada HTML awal.

## Route

- Marketing Indonesia: `/id/*`
- Marketing Inggris: `/en/*`
- Blog Indonesia: `/blog`, `/blog/kategori/:slug`, `/blog/:slug`
- CMS: `/admin`, `/admin/posts`, `/admin/categories`, `/admin/media`, `/admin/team`

## Pemeriksaan

```bash
npm run typecheck
npm run build
npm run test:ssr
```
