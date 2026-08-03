<!-- Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 -->

# Design System & Experience Specification — utaraSU

Status: Locked direction v1  
Tanggal: 3 Agustus 2026  
Genre: modern-minimal, brand-custom  
Struktur: immersive video fold + alternating split-studio sections  
Nav: floating two-pill adaptation  
Footer: statement footer

## 1. Prinsip sumber kebenaran

Jika terjadi konflik saat implementasi, urutan prioritas adalah:

1. Permintaan produk terbaru dan kebutuhan aksesibilitas/keamanan.
2. `docs/brand-guideline-utaraSU.md` untuk logo, warna, dan tipografi.
3. `docs/desgin.md` untuk komposisi hero, proporsi, posisi, dan microinteraction.
4. Dokumen di `docs/utarasu/` untuk perluasan halaman, CMS, dan aturan implementasi.

Konsekuensinya:

- Struktur hero lama dipertahankan, tetapi warna Tailwind biru/abu generik diganti dengan token brand.
- Copy prostetik dan Shark Tank tidak digunakan karena tidak berkaitan dengan utaraSU.
- Larangan “hero only, no routing, no Supabase” pada brief lama tidak berlaku pada cakupan website company + CMS yang baru.
- Detail layout tidak boleh digeneralisasi menjadi template SaaS hero biasa.

## 2. Arah kreatif

Website harus terasa seperti perusahaan teknologi yang tenang, presisi, dan dekat dengan konteks Sumatera. Kesan lokal hadir melalui brand, bahasa, materi visual, dan pola aksen yang terinspirasi prinsip konektivitas “The Elevating Node”—bukan melalui ornamen budaya dekoratif yang berlebihan.

Tiga kata kerja visual: **jelas, mengangkat, menghubungkan**.

Yang harus dihindari:

- Gradient text, glassmorphism, glow AI biru-ungu, dan blob dekoratif generik.
- Grid kartu seragam untuk seluruh halaman.
- Metrik, testimoni, logo klien, atau badge media yang tidak benar.
- Motif Ulos yang ditempel tanpa konteks atau mengurangi keterbacaan.
- Heading miring/italic.
- Terlalu banyak Ulos Red sehingga kehilangan fungsi sebagai sinyal.

## 3. Logo

- Gunakan wordmark resmi `docs/utarasu/logo.png` pada navbar desktop dan area footer bila proporsinya memungkinkan; runtime asset berada di `public/logo.png`.
- Sediakan versi SVG resmi sebelum produksi untuk hasil tajam, ukuran kecil, dan aksesibilitas yang lebih baik.
- Variasi full-color dipakai di atas permukaan terang; putih untuk media gelap; monokrom hanya bila warna tidak memungkinkan.
- Jangan menggambar ulang wordmark dengan font biasa.
- Pada lingkaran logo kecil di hero, gunakan official compact mark bila tersedia. Jika belum ada, gunakan wordmark yang disederhanakan hanya sebagai placeholder internal dan jangan mengklaimnya sebagai logo final.
- Clear space minimum di sekeliling wordmark setara tinggi huruf `u`; jangan dipelintir, diberi shadow, atau recolor di luar variasi resmi.

## 4. Token warna

Hex berikut merupakan nilai brand sumber. Implementasi boleh menyimpan pasangan OKLCH hasil konversi, tetapi nilai visual harus tetap cocok dengan brand.

| Token | Nilai | Peran |
| --- | --- | --- |
| `--color-brand-blue` | `#0A4D68` | Headline, logo, struktur, link aktif |
| `--color-brand-red` | `#C1121F` | CTA utama, fokus penting, node elevating |
| `--color-brand-green` | `#2E8A57` | Konteks agrikultur/Agri-Sense saja |
| `--color-paper` | `#FFFFFF` | Latar utama |
| `--color-paper-subtle` | `#F3F4F6` | Permukaan sekunder |

Token turunan wajib dibuat dan diuji kontrasnya:

- `--color-ink`: Digital Blue yang digelapkan secukupnya untuk body utama.
- `--color-text`: neutral gelap bertint blue.
- `--color-muted`: neutral medium bertint blue.
- `--color-rule`: neutral terang bertint blue.
- `--color-focus`: Ulos Red yang memenuhi kontras pada paper.
- `--color-on-red`: putih/off-white yang lolos kontras di atas CTA merah.
- `--color-video-overlay`: overlay biru gelap transparan untuk menjaga teks terbaca.

Aturan pemakaian:

- Digital Blue adalah anchor dominan.
- Ulos Red dipakai hemat, terutama CTA utama dan satu sinyal aktif; target footprint visual sekitar 5% atau kurang.
- Agri Green tidak menjadi warna global dan tidak dipakai untuk status sukses di luar konteks produk jika dapat membingungkan identitas.
- Jangan memakai warna mentah di dalam komponen; semua warna mengacu pada token.
- Error dan success memerlukan token semantik terpisah yang lulus kontras, bukan sekadar brand red/green.

## 5. Tipografi

| Peran | Font | Weight | Catatan |
| --- | --- | --- | --- |
| Display/headline | Montserrat | 700 | Sesuai brand guideline; roman, tracking ketat |
| Body/UI | Inter | 400–600 | Keterbacaan untuk isi dan aplikasi |
| Fallback | sans-serif terkurasi | normal | Dipakai hanya jika font gagal dimuat |

Scale awal:

- Hero: `clamp(1.5rem, 1.25rem + 1vw, 1.75rem)` untuk mempertahankan ukuran referensi.
- H2 utama setelah fold: `clamp(2rem, 1.25rem + 3vw, 4.5rem)`.
- H3: `clamp(1.25rem, 1rem + 1vw, 2rem)`.
- Body large: `1.125rem`, line-height `1.6`.
- Body: `1rem`, line-height `1.65`.
- Small: `0.8125rem`–`0.875rem`; jangan turun di bawah 12 px untuk navigasi final.

Heading memakai `font-style: normal`, `overflow-wrap: anywhere`, dan `min-width: 0`. Panjang hero disarankan maksimum 7–10 kata agar ukuran referensi tetap punya daya.

## 6. Spacing, grid, radius, dan elevation

Gunakan skala dasar 4 px:

| Token | Nilai |
| --- | --- |
| `--space-1` | 4 px |
| `--space-2` | 8 px |
| `--space-3` | 12 px |
| `--space-4` | 16 px |
| `--space-6` | 24 px |
| `--space-8` | 32 px |
| `--space-12` | 48 px |
| `--space-16` | 64 px |
| `--space-20` | 80 px |
| `--space-24` | 96 px |

- Content max width: 1200–1280 px.
- Page gutter: 24 px mobile, 48 px tablet, 80–112 px desktop.
- Section gap: minimum 64 px mobile dan 96 px desktop.
- Radius kontrol: full pill untuk CTA/nav yang memang pill; 12 px untuk panel; 8 px untuk field.
- Shadow hanya untuk memisahkan floating nav dari video, lembut dan tidak berwarna.
- Image-bearing grid menggunakan `minmax(0, 1fr)`.

## 7. Hero beranda — spesifikasi terkunci

### Struktur

```text
Hero (min-height: 100svh)
├── background video, absolute, inset 0, cover
├── brand-toned contrast overlay
└── foreground, relative z-index
    ├── centered floating navigation
    │   ├── circular logo pill
    │   └── navigation pill with 4 links + ID/EN switcher
    └── bottom-left content
        ├── contextual eyebrow link
        ├── H1
        ├── supporting sentence
        └── outlined-to-filled CTA
```

### Video

- Aset video final: `docs/utarasu/video_robot_utarasu.mp4`; runtime asset berada di `public/video_robot_utarasu.mp4`.
- Atribut: `autoplay`, `muted`, `loop`, dan `playsInline`.
- Posisi: absolute inset 0, width/height 100%, `object-fit: cover`.
- Root: relative, `min-height: 100svh` dengan fallback `min-height: 100vh`, overflow clip, background paper-subtle.
- Tambahkan poster dan fallback tanpa layout shift.
- Pada `prefers-reduced-motion: reduce` atau kondisi hemat data, tampilkan poster/still dan jangan memaksa playback.
- Aset telah dipilih oleh brand owner sebagai video hero utaraSU. Optimasi codec/CDN dapat dilakukan saat deployment tanpa mengubah komposisi.

### Floating navigation

- Tetap berupa dua pill terpisah, centered, dengan gap 8–12 px.
- Offset atas: 16 px mobile dan 24 px mulai small.
- Gutter horizontal: 16 px mobile dan 32 px desktop.
- Logo pill: 40 × 40 px mobile, 44 × 44 px mulai small.
- Nav pill: radius 12 px, padding horizontal 16/32 px, padding vertikal 10/12 px.
- Permukaan menggunakan paper-subtle dengan opacity yang cukup dan optional backdrop blur; teks harus tetap terbaca di setiap frame video.
- Empat link: **Tentang**, **Solusi**, **Blog**, **Kontak**.
- Versi Inggris: **About**, **Solutions**, **Blog**, **Contact**.
- Tambahkan language switcher ringkas `ID / EN` di dalam navigation pill sebagai control kelima yang terpisah secara visual dengan divider halus.
- Locale aktif ditandai dengan weight/ink dan state terpilih yang tetap terbaca tanpa hanya mengandalkan warna.
- Mengganti bahasa mempertahankan halaman/solusi ekuivalen; jika tidak ada mapping, arahkan ke homepage locale tujuan.
- Pada route `/blog` dan `/blog/:slug`, blog tetap Bahasa Indonesia dan switcher terjemahan tidak ditampilkan. Link Blog dari versi Inggris boleh membawa label pendukung `Bahasa Indonesia` pada menu mobile atau landing blog.
- Ukuran teks: 12 px mobile, 14 px desktop, weight 500.
- Desktop gap: 16 px mobile hingga 40 px desktop.
- Mobile 320–414 px: logo + tombol menu tetap dua pill; daftar link dan pilihan `ID / EN` berpindah ke menu yang tidak membuat pill melebihi viewport.
- Link tidak boleh membungkus dua baris.

### Konten kiri bawah

- Outer: flex-grow, align end.
- Padding bottom: 40 px mobile, 64 px small, 80 px large.
- Padding horizontal: 24 px mobile, 48 px small, 80 px medium, 112 px large.
- Lebar teks utama: sekitar 320 px seperti referensi; dapat naik hingga 380 px jika copy Bahasa Indonesia membutuhkan ruang.
- Jarak antar empat elemen: 12 px.

Copy baseline yang harus divalidasi oleh brand owner:

- Eyebrow: `Teknologi global. Relevansi lokal. →`
- H1: `AI dan SaaS yang bekerja untuk Sumatera.`
- Subtext: `Dari perkebunan hingga sekolah dan UMKM, kami membangun solusi untuk persoalan nyata.`
- CTA: `Diskusikan kebutuhan Anda →`

Pasangan copy Inggris wajib ditulis dan direview manusia, bukan diterjemahkan saat runtime. Panjang headline/CTA Inggris harus diuji ulang agar proporsi hero tetap sama dan clickable text tidak membungkus.

### Interaction

- Arrow bergerak horizontal maksimum 2 px pada hover; hanya `transform`, 200 ms.
- Link berubah dari muted ke Digital Blue pada hover.
- CTA default: border Ulos Red, teks Ulos Red, latar transparan/paper tipis.
- CTA hover: background Ulos Red, teks `--color-on-red`, border Ulos Red.
- Focus ring muncul instan, terlihat jelas, dan tidak hanya bergantung pada perubahan warna.
- Active memberi displacement maksimum 1 px.
- Disabled/loading/error/success disediakan pada komponen CTA/form meskipun tidak semua muncul di hero.

## 8. Struktur beranda setelah hero

Beranda tidak mengikuti ritme generik “hero → tiga kartu → CTA”. Urutan yang dipakai:

1. **Positioning bridge** — satu pernyataan besar tentang teknologi global dan konteks lokal.
2. **Sector index** — daftar tiga sektor sebagai navigation surface, bukan tiga kartu identik.
3. **Alternating solution stories** — pasangan teks/bukti visual yang bergantian kiri-kanan untuk solusi pilihan.
4. **How utaraSU works** — discovery → MVP/pilot → integration → iteration; ditampilkan sebagai alur, bukan statistik palsu.
5. **Local intelligence statement** — kemampuan bahasa/konteks lokal dengan contoh yang telah disetujui.
6. **Latest insights** — maksimal tiga artikel terbaru dengan satu card unggulan dan dua list row.
7. **Final CTA** — satu aksi, tidak ada CTA kedua.
8. **Statement footer** — tagline besar, logo, link legal minimum, dan copyright.

Jika bukti visual produk belum tersedia, gunakan diagram atau UI schematic yang jelas diberi label konsep. Jangan menggambar fake browser chrome dan jangan menjadikan mockup konsep sebagai bukti produk live.

## 9. Halaman solusi

- `/solusi` memakai sector index dengan heading Digital Blue dan Ulos Red hanya pada CTA.
- Detail solusi berisi: masalah, siapa yang dibantu, kemampuan, cara kerja, status ketersediaan, FAQ spesifik, dan CTA.
- Agri-Sense boleh menggunakan Agri Green sebagai contextual accent dalam batas satu section/illustration.
- Setiap claim teknis harus dapat dilacak ke produk aktual.
- Pricing hanya ditampilkan jika harga nyata telah disetujui; jangan mengarang tier.

## 10. Blog publik

- Blog hanya menggunakan Bahasa Indonesia. Tidak ada switcher versi artikel, alternate English, atau field terjemahan di CMS.
- Saat pengunjung datang dari halaman Inggris, blog boleh menampilkan satu keterangan tenang bahwa insight saat ini tersedia dalam Bahasa Indonesia; jangan tampilkan modal atau interstitial.
- Artikel mengutamakan keterbacaan: measure 65–72 ch, body 16–18 px, line-height 1.65–1.75.
- H1 artikel, excerpt, author display name, tanggal, estimasi baca opsional, cover, isi, tag, dan artikel terkait.
- Cover image tidak wajib untuk draft, tetapi alt text wajib jika gambar dipublish.
- Tautan dibedakan tidak hanya dengan warna; gunakan underline yang tenang.
- Code block memakai style sederhana tanpa browser/IDE chrome palsu.

## 11. CMS admin

Admin tetap satu keluarga visual, tetapi lebih utilitarian:

- Paper/light grey sebagai background, Digital Blue pada navigasi dan judul.
- Ulos Red hanya untuk publish/aksi utama serta destructive warning yang sesuai.
- Editor dua pane pada desktop: fields/editor dan preview; stack pada mobile/tablet.
- Autosave tidak menjadi syarat MVP. Tombol Save Draft harus memperlihatkan status eksplisit.
- Seluruh control memiliki state default, hover, focus, active, disabled, loading, error, dan success.
- Archive memakai confirmation dialog; tidak ada hard delete di UI.

## 12. Motion

Maksimum tiga primitive global:

- Arrow nudge pada CTA.
- Opacity/translate reveal yang sangat ringan untuk konten below-fold, sekali saja.
- Cross-fade pada pasangan visual yang memang berubah.

Durasi UI 150–250 ms. Gunakan easing token; tidak ada bounce, parallax berat, scroll hijacking, atau animasi layout. Reduced motion menghapus gerak spasial dan menyisakan cross-fade maksimal 150 ms.

## 13. Responsive dan aksesibilitas

- Verifikasi khusus pada 320, 375, 414, dan 768 px, lalu desktop.
- `html` dan `body` memakai `overflow-x: clip`, bukan `hidden`.
- Heading panjang dapat wrap di tengah kata bila diperlukan.
- Semua target sentuh minimum 44 × 44 px.
- Fokus keyboard tidak tertutup floating navigation.
- Kontras diuji di atas frame video paling terang dan gelap; overlay dapat disesuaikan per breakpoint.
- Navigation drawer mengunci fokus, dapat ditutup dengan Escape, dan mengembalikan fokus ke trigger.
- Language switcher memiliki accessible name, state aktif (`aria-current` atau semantik setara), dan urutan fokus yang wajar.
- Video dekoratif tidak memerlukan transcript; jika membawa informasi, sediakan alternatif yang setara.
- Landmark: header/nav, main, sections yang bernama, dan footer.

## 14. Pre-implementation preview

- **Macrostructure** · immersive video fold + Split Studio continuation.
- **Theme** · custom utaraSU; light paper, Digital Blue anchor, Ulos Red signal, geometric sans.
- **Enrichment** · full-bleed video robot utaraSU dengan poster fallback.
- **Sections** · Hero · Positioning · Sector index · Solution stories · Process · Local intelligence · Insights · CTA · Footer.
- **Motion** · arrow nudge · restrained reveal · cross-fade.
- **Slop test** · specification pass; full 58-gate visual check wajib dijalankan setelah UI dirender.
- **Restraint** · no invented proof, no gradient text, no generic equal-card rhythm.
