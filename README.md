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
