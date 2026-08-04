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

## Deployment Vercel

Project sudah dilengkapi `vercel.json` untuk build Vite dan fallback seluruh deep link SPA ke `index.html`.

Tambahkan environment variables berikut pada Vercel Project Settings untuk Production, Preview, dan Development:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_SITE_URL=https://www.utarasu.com
```

Gunakan `www.utarasu.com` sebagai primary domain dan redirect `utarasu.com` ke `www.utarasu.com` melalui pengaturan Domains di Vercel. SSL production diterbitkan dan diperbarui oleh Vercel setelah DNS tervalidasi.

## Route

- Marketing Indonesia: `/id/*`
- Marketing Inggris: `/en/*`
- Blog Indonesia: `/blog/*`
- CMS: `/admin/posts`

## Pemeriksaan

```bash
npm run typecheck
npm run build
```
