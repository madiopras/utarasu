<!-- Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V4 -->

# Product Requirements Document — Website utaraSU

Status: Draft baseline v1  
Tanggal: 3 Agustus 2026  
Pemilik: utaraSU  
Cakupan rilis: website company + blog CMS sederhana

## 1. Ringkasan produk

Website utaraSU adalah kanal resmi untuk memperkenalkan perusahaan SaaS dan AI yang berfokus pada kebutuhan nyata di Sumatera. Website harus membangun kepercayaan, membantu calon pelanggan menemukan solusi yang relevan, dan mengubah minat menjadi percakapan dengan tim utaraSU.

Pengalaman visual mempertahankan DNA dari `docs/desgin.md`: video penuh layar, navigasi mengambang berbentuk dua pill, dan pesan utama di kiri bawah. Identitas warna, logo, dan tipografi mengikuti `docs/brand-guideline-utaraSU.md`. Konten produk bersumber dari `docs/Produk-utaraSU.md`.

Seluruh halaman marketing publik tersedia dalam Bahasa Indonesia dan Inggris. Blog tetap hanya dalam Bahasa Indonesia. Website juga menyediakan CMS internal sederhana agar admin dapat menulis, menyimpan draft, mempratinjau, menerbitkan, dan memperbarui artikel tanpa mengubah kode.

## 2. Masalah yang diselesaikan

- Calon pelanggan belum memiliki satu sumber resmi untuk memahami posisi, sektor, dan solusi utaraSU.
- Portofolio produk mencakup beberapa sektor sehingga perlu navigasi yang sederhana tanpa menyamarkan perbedaan kebutuhan tiap sektor.
- Tim non-developer memerlukan cara aman untuk menerbitkan artikel dan pembaruan perusahaan.
- Brand membutuhkan presentasi digital yang terasa modern dan kredibel, tetapi tetap menunjukkan relevansi lokal Sumatera.

## 3. Sasaran dan indikator keberhasilan

### Sasaran MVP

1. Menjelaskan proposisi nilai utaraSU dalam satu layar pertama.
2. Membantu pengunjung menemukan solusi berdasarkan sektor.
3. Mengarahkan pengunjung ke satu aksi utama: menghubungi tim utaraSU.
4. Menyediakan blog publik yang dapat ditemukan mesin pencari.
5. Memberi admin alur penerbitan artikel yang sederhana dan aman.
6. Memberi pengunjung pilihan Bahasa Indonesia atau Inggris pada seluruh halaman marketing tanpa menduplikasi blog.

### Indikator yang diukur setelah peluncuran

- Rasio klik CTA utama dari halaman beranda dan detail solusi.
- Jumlah pengiriman formulir kontak yang valid.
- Kunjungan organik ke artikel blog.
- Artikel yang berhasil diterbitkan tanpa bantuan developer.
- Core Web Vitals dan tingkat error halaman.

Target angka tidak ditetapkan sampai baseline trafik dan target bisnis disetujui. Tidak boleh membuat angka keberhasilan, logo pelanggan, atau testimoni yang belum terverifikasi.

## 4. Audiens utama

### Pengambil keputusan perusahaan dan industri

Pemilik, direksi, kepala operasional, HR, dan manajer perkebunan/manufaktur. Mereka mencari efisiensi operasional, visibilitas data, pengurangan pekerjaan manual, dan penyedia yang memahami kondisi lapangan.

### Pengelola sekolah dan institusi pendidikan

Kepala sekolah, yayasan, dan staf administrasi. Mereka membutuhkan digitalisasi yang mudah dipahami, tidak menambah beban operasional, dan dapat mendukung guru serta siswa.

### Pemilik dan operator UMKM/retail

Pemilik usaha dan manajer toko yang membutuhkan alat terjangkau untuk penjualan, pelayanan pelanggan, dan pengambilan keputusan.

### Admin konten internal

Anggota tim utaraSU yang bertanggung jawab atas artikel, pengumuman, dan edukasi pasar. Mereka tidak diasumsikan memahami Git atau kode.

## 5. Proposisi nilai

Pesan payung:

> Teknologi SaaS dan AI global yang dirancang untuk cara kerja bisnis di Sumatera.

Pilar pesan:

- Canggih tetapi dapat digunakan untuk persoalan lapangan yang nyata.
- Relevan terhadap sektor penting Sumatera.
- Dekat secara bahasa, konteks, dan pendampingan.
- Dapat dimulai dari MVP dan berkembang bersama organisasi.

Tagline resmi tetap: **“utaraSU: Elevating Sumatra’s Digital Future.”**

## 6. Ruang lingkup MVP

### Halaman publik

| Route | Tujuan | CTA utama |
| --- | --- | --- |
| `/` | Mendeteksi preferensi awal lalu mengarahkan ke `/id` atau `/en` | — |
| `/id`, `/en` | Memperkenalkan brand, sektor, solusi, dan pembeda | Hubungi tim / Contact us |
| `/id/solusi`, `/en/solutions` | Menampilkan seluruh solusi berdasarkan sektor | Diskusikan kebutuhan |
| `/id/solusi/:slug`, `/en/solutions/:slug` | Menjelaskan satu produk secara fokus | Jadwalkan konsultasi |
| `/id/tentang`, `/en/about` | Menjelaskan visi, pendekatan lokal, dan cara kerja | Kenal lebih dekat / kontak |
| `/blog` | Menampilkan artikel Bahasa Indonesia yang telah terbit | Baca artikel |
| `/blog/:slug` | Membaca artikel Bahasa Indonesia dan metadata terkait | Hubungi tim / artikel terkait |
| `/id/kontak`, `/en/contact` | Mengumpulkan lead dengan persetujuan yang jelas | Kirim pesan |
| `/id/privasi`, `/en/privacy` | Menjelaskan penggunaan data dalam bahasa aktif | — |
| `*` | Halaman 404 yang membantu pengguna kembali | Kembali ke beranda |

### Solusi awal

- Agri-Sense.
- HRIS.
- Docu-AI.
- EduSmart.
- AI Auto-Grader & Tutor.
- CRM & Chatbot.
- Smart POS.

Setiap solusi memiliki nama, sektor, ringkasan, persoalan yang diselesaikan, kemampuan utama, status ketersediaan yang jujur, dan CTA. Klaim produk harus mencerminkan kemampuan nyata atau diberi label “dalam pengembangan”, “pilot”, atau “segera hadir”.

Keputusan Phase 0: seluruh tujuh solusi ditampilkan dengan status **Pilot**.

### CMS admin

| Route | Kemampuan |
| --- | --- |
| `/admin/login` | Login admin dengan email dan kata sandi/magic link |
| `/admin/posts` | Daftar, cari, filter status, dan buka artikel |
| `/admin/posts/new` | Membuat artikel baru |
| `/admin/posts/:id/edit` | Mengedit, preview, publish, unpublish, dan archive |

Fitur CMS MVP:

- Autentikasi admin.
- Judul, slug, ringkasan, isi Markdown, cover image, alt text, tag, author display name, dan metadata SEO.
- Status `draft`, `published`, dan `archived`.
- Preview sebelum publish.
- Slug unik dan validasi field wajib.
- Timestamp serta identitas pembuat/pengubah.
- Upload gambar dengan pembatasan tipe dan ukuran.
- Konfirmasi sebelum archive; penghapusan permanen tidak tersedia di UI MVP.

### Form kontak

Field minimum: nama, organisasi, email/WhatsApp, sektor/minat, pesan, dan persetujuan pemrosesan data. Sistem menampilkan status loading, sukses, dan gagal tanpa menghilangkan isi form pada kegagalan.

Kontak resmi: WhatsApp `081396433364`, email `support@utarasu.com`, dan alamat `Jl Istiqomah No.42, Kelurahan Helvetia Timur, Kecamatan Medan Helvetia, Kota Medan 20124`. Implementasi awal menyiapkan pesan terstruktur ke WhatsApp dan menyediakan fallback email; penyimpanan lead server-side menunggu keputusan retensi.

## 7. Di luar cakupan MVP

- Dashboard pelanggan untuk setiap produk.
- Pembayaran, subscription billing, atau pricing engine.
- Bahasa publik tambahan di luar Indonesia dan Inggris.
- Terjemahan artikel blog dan field konten blog per bahasa.
- Komentar blog.
- Newsletter automation.
- Multi-tenant CMS dan approval workflow bertingkat.
- AI content generator di CMS.
- Integrasi CRM eksternal selain endpoint/handoff yang disepakati.
- Metrik pelanggan, testimoni, dan logo wall tanpa materi resmi.

## 8. Alur utama

### Pengunjung menjadi lead

1. Pengunjung memahami posisi utaraSU dari hero.
2. Pengunjung memilih sektor atau solusi.
3. Pengunjung membaca masalah, kemampuan, dan status solusi.
4. Pengunjung memilih CTA konsultasi.
5. Pengunjung mengirim formulir dan menerima konfirmasi.

### Admin menerbitkan artikel

1. Admin login.
2. Admin membuat draft dan mengisi metadata.
3. Sistem membuat atau memvalidasi slug.
4. Admin mengunggah cover dan mengisi alt text.
5. Admin memeriksa preview.
6. Admin publish; artikel langsung tersedia di route publik dan sitemap.

## 9. Kebutuhan fungsional

### Navigasi dan penemuan

- Navigasi utama memiliki empat destination: Tentang, Solusi, Blog, Kontak.
- Language switcher hanya menawarkan `ID` dan `EN`, mempertahankan halaman ekuivalen saat bahasa diganti.
- Bahasa dari URL adalah sumber kebenaran. Pada kunjungan pertama ke `/`, sistem memakai preferensi tersimpan, lalu bahasa browser, dan fallback Bahasa Indonesia.
- Pilihan bahasa disimpan untuk kunjungan berikutnya tanpa menimpa URL yang dipilih secara eksplisit.
- Route blog tidak memiliki versi Inggris. Link Blog dari navigasi Inggris menuju `/blog` dan diberi konteks bahwa kontennya tersedia dalam Bahasa Indonesia.
- Logo selalu mengarah ke beranda.
- Mobile memakai menu ringkas dengan fokus keyboard yang benar.
- Halaman solusi dapat dipindai berdasarkan sektor.

### Blog publik

- Seluruh UI blog, metadata artikel, dan isi artikel tersedia dalam Bahasa Indonesia saja.
- Hanya artikel berstatus `published` dengan `published_at <= now()` yang terlihat publik.
- Daftar artikel diurutkan dari tanggal publikasi terbaru.
- Metadata Open Graph, canonical URL, title, description, dan gambar tersedia per artikel.
- Artikel mendukung heading, paragraf, list, link, blockquote, gambar, dan code block dasar.
- Isi Markdown dirender menggunakan allowlist; HTML mentah tidak diizinkan pada MVP.

### CMS

- Pengguna anonim tidak dapat membuka data draft atau route admin.
- Admin hanya dapat mengelola konten sesuai role.
- Perubahan menyimpan `updated_at` dan `updated_by`.
- Publish gagal jika title, slug, excerpt, content, atau alt text cover yang relevan belum valid.

### Kontak

- Validasi dilakukan di klien dan server.
- Endpoint memiliki proteksi spam/rate limit.
- Rahasia dan service-role key tidak pernah dikirim ke browser.
- Data hanya disimpan/dikirim ke tujuan yang disetujui sebelum implementasi.

## 10. Kebutuhan nonfungsional

- Responsif tanpa horizontal scroll pada 320, 375, 414, 768, 1024, dan 1440 px.
- Semantic HTML, keyboard navigation, focus visible, label form, alt text, dan reduced motion.
- Target WCAG 2.2 AA untuk alur publik dan admin inti.
- Video hero memiliki poster, fallback, dan tidak menghalangi konten ketika gagal dimuat.
- JavaScript publik dijaga ringan; admin editor boleh dimuat secara lazy.
- Halaman publik memiliki title/description unik, sitemap, robots, canonical, dan structured data yang relevan.
- Halaman marketing berbahasa Indonesia dan Inggris memiliki `lang`, canonical, serta pasangan `hreflang` `id`, `en`, dan `x-default`; blog hanya menerbitkan canonical Bahasa Indonesia tanpa alternate Inggris.
- Error tidak membocorkan konfigurasi, token, atau detail database.
- Browser target: dua versi stabil terakhir Chrome, Edge, Firefox, dan Safari.

## 11. Kriteria penerimaan MVP

- Seluruh route publik dan admin yang tercantum dapat diakses sesuai izin.
- Language switcher berpindah antara route marketing ekuivalen tanpa kehilangan konteks halaman; fallback selalu menuju homepage locale yang valid jika mapping tidak tersedia.
- Tidak ada route atau field terjemahan Inggris untuk blog.
- Hero beranda mempertahankan komposisi, responsivitas, dan microinteraction referensi dengan warna brand.
- Ketujuh solusi tampil dengan informasi yang berasal dari dokumen produk dan status yang terverifikasi.
- Admin dapat menyelesaikan siklus draft → preview → publish → edit → archive.
- Draft tidak dapat dibaca melalui API publik.
- Artikel terbit memiliki URL stabil, metadata SEO, dan masuk sitemap.
- Form kontak berhasil, memiliki state lengkap, dan terlindungi dari submit berulang dasar.
- Audit accessibility, responsive, security policy, dan smoke test lulus sebelum rilis.

## 12. Keputusan dan pekerjaan sebelum produksi

- Domain final: `utarasu.com` sebagai canonical dengan redirect dari `www.utarasu.com`; deployment menggunakan Vercel.
- URL akun resmi Instagram, Facebook, YouTube, dan LinkedIn.
- Project Supabase dan admin awal `admin@utarasu.com` sudah ditetapkan; migration remote serta pembuatan user masih perlu dijalankan.
- Keputusan apakah lead hanya diteruskan ke WhatsApp/email atau juga disimpan di database.
- Kebijakan privasi final serta periode retensi data lead.
