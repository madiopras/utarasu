<!-- Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V4 -->

# Rules — Pengembangan Website utaraSU

Status: Normatif v1  
Kata **wajib**, **dilarang**, dan **sebaiknya** bersifat preskriptif.

## 1. Urutan keputusan

1. Keamanan, privasi, dan aksesibilitas tidak boleh dikalahkan oleh fidelity visual.
2. Brand guideline mengunci logo, warna, dan tipografi.
3. `docs/desgin.md` mengunci DNA hero dan microinteraction.
4. PRD mengunci scope dan acceptance criteria.
5. Architecture dan scheme mengunci boundary teknis serta data.
6. Perubahan lintas batas wajib dicatat sebagai ADR singkat atau pembaruan dokumen terkait.

## 2. Aturan scope

- Implementasi dilakukan per fase di `phase-plan.md`.
- Fitur di luar MVP tidak boleh diselipkan tanpa mengubah PRD.
- Content dan aset referensi tidak boleh disalin kata demi kata bila bukan materi final yang diberikan untuk publikasi.
- Ketujuh solusi boleh ditampilkan hanya dengan status ketersediaan yang dikonfirmasi.
- Tidak boleh mengarang statistik, harga, partner, testimoni, penghargaan, badge media, atau logo pelanggan.

## 3. Aturan desain

- Hero wajib mempertahankan full-bleed video, floating two-pill nav, dan bottom-left content.
- Warna generik dari brief lama wajib dipetakan ke token brand.
- Semua warna komponen wajib melalui CSS variable/token; tidak ada hex/OKLCH dadakan di JSX.
- Montserrat Bold untuk heading dan Inter untuk body/UI sesuai brand guideline.
- Heading wajib roman; italic heading dilarang.
- Ulos Red adalah accent aksi dan tidak boleh memenuhi section besar tanpa alasan brand yang disetujui.
- Agri Green hanya digunakan untuk konteks Agri-Sense/agrikultur atau kebutuhan semantik yang telah ditetapkan.
- Gradient text, glassmorphism, neon AI glow, blob generik, dan fake browser/phone chrome dilarang.
- Tidak boleh memakai ritme kartu yang sama untuk seluruh section.
- Ikon UI menggunakan satu family; logo/mark tidak boleh digantikan ikon library.

## 4. Aturan responsive

- Setiap page wajib diverifikasi pada 320, 375, 414, 768, 1024, dan 1440 px.
- Tidak boleh ada horizontal scrolling tidak disengaja.
- `overflow-x: clip` digunakan pada root; `hidden` bukan solusi untuk bug layout.
- Clickable text tidak boleh membungkus dua baris.
- Target sentuh minimum 44 × 44 px.
- Grid yang membawa image/video wajib memakai `minmax(0, 1fr)`.
- Heading wajib `min-width: 0` dan `overflow-wrap: anywhere`.
- Floating nav tidak boleh menutupi focused element atau anchor target.

## 5. Aturan interaksi dan aksesibilitas

- Gunakan semantic HTML sebelum ARIA.
- Semua fungsi tersedia dengan keyboard.
- `:focus-visible` wajib jelas, instan, dan kontras minimal 3:1 terhadap sekitar.
- Setiap input memiliki label persisten, hint/error yang terhubung, dan error tidak hanya ditandai warna.
- Kontrol interaktif memiliki state default, hover, focus, active, disabled, loading, error, dan success bila relevan.
- Animasi hanya mengubah `transform` dan `opacity`.
- Wajib mendukung `prefers-reduced-motion`.
- Video dekoratif tidak boleh menjadi satu-satunya penyampai informasi.
- Auto-play wajib muted/playsInline serta memiliki poster/fallback.
- Dialog dan mobile menu wajib mengelola focus trap, Escape, dan focus return.
- Target aksesibilitas: WCAG 2.2 AA untuk alur inti.

## 6. Aturan content

- Halaman marketing publik wajib tersedia dalam Bahasa Indonesia dan Inggris saja; locale lain dilarang pada MVP.
- Blog dan CMS blog wajib tetap Bahasa Indonesia saja dan tidak memiliki route/field terjemahan Inggris.
- URL adalah sumber bahasa: `/id/*` dan `/en/*`; `/blog/*` selalu Bahasa Indonesia.
- Copy Inggris wajib diterjemahkan dan direview manusia, bukan diterjemahkan otomatis saat runtime.
- Language switcher wajib mempertahankan route ekuivalen, menyimpan preferensi, dan memiliki state aktif yang accessible.
- Link Blog pada situs Inggris boleh menuju `/blog`, tetapi tidak boleh memberi kesan bahwa artikel tersedia dalam Inggris.
- Bahasa Indonesia dan Inggris harus ringkas, spesifik, dan tidak hiperbolik.
- Nama brand selalu ditulis `utaraSU` kecuali di metadata yang punya batas teknis.
- Tagline resmi tidak diparafrasekan ketika tampil sebagai tagline.
- CTA menggunakan aksi nyata: “Diskusikan kebutuhan”, “Lihat solusi”, “Baca artikel”, bukan “Pelajari lebih lanjut” tanpa konteks.
- Klaim AI harus menyebutkan hasil kerja konkret dan batasnya.
- Artikel harus memiliki title, excerpt, author display name, tanggal, dan metadata SEO.
- Link eksternal harus jelas dan aman; `target="_blank"` disertai `rel="noopener noreferrer"`.

## 7. Aturan TypeScript dan React

- TypeScript strict wajib aktif.
- `any` dilarang kecuali boundary library yang dijelaskan dengan komentar.
- Komponen harus kecil dan dimiliki domain yang tepat; page hanya merakit.
- Jangan menyimpan server data yang sama pada beberapa state lokal tanpa kebutuhan.
- Side effect harus berada pada hook/service yang jelas.
- Route admin wajib lazy-loaded.
- Error boundary tersedia pada root publik dan admin.
- Semua list memakai key stabil, bukan index jika item dapat berubah.
- Unsafe HTML (`dangerouslySetInnerHTML`) dilarang kecuali hasil sanitasi yang diuji.

## 8. Aturan styling

- `tokens.css` adalah satu sumber token warna, font, space, radius, shadow, duration, dan easing.
- Tailwind class dipakai untuk komposisi; nilai berulang harus dinaikkan menjadi token/theme.
- Existing global stylesheet bersifat append-aware; directive framework tidak boleh dihapus.
- Arbitrary value hanya boleh untuk fidelity yang benar-benar spesifik dan harus diberi alasan.
- Transisi tidak memakai browser default `ease`; gunakan token easing.
- Motion maksimal tiga primitive per page.

## 9. Aturan data dan CMS

- RLS wajib aktif sebelum data nyata masuk.
- Frontend route guard bukan pengganti policy database.
- Anonymous hanya dapat membaca post published yang waktunya valid.
- Raw Markdown disimpan; raw HTML dari editor ditolak pada MVP.
- Slug unik, lowercase, kebab-case, dan stabil setelah publish.
- Hard delete tidak tersedia di CMS MVP.
- Alt text wajib untuk image informatif sebelum publish.
- Publish harus atomic dan tervalidasi.
- Perubahan role hanya oleh admin.
- Secret/service key dilarang memakai prefix `VITE_` atau masuk bundle browser.

## 10. Aturan form dan privasi

- Validasi dilakukan pada client dan server.
- Error server ke user bersifat aman dan membantu; detail internal masuk log.
- Form kontak wajib rate limited dan memiliki minimal honeypot/time check.
- Jangan mencatat isi pesan, email, atau telepon di analytics/log umum.
- Consent harus eksplisit sebelum menyimpan/meneruskan lead.
- Retention dan akses data lead harus diputuskan sebelum production.
- CAPTCHA hanya ditambahkan jika data spam menunjukkan kebutuhan.

## 11. Aturan keamanan

- Dependency baru harus memiliki alasan, maintenance aktif, dan ukuran/risiko yang wajar.
- Semua input dianggap tidak tepercaya.
- Markdown renderer memakai allowlist dan URL protocol validation.
- Upload memeriksa MIME, ekstensi, ukuran, dimensi/rasio, dan melakukan sanitasi SVG cover sebelum Storage.
- SVG tidak boleh dipakai sebagai Open Graph image; artikel memakai social image raster 1200 × 630, cover raster, atau fallback brand.
- Security header minimum: CSP, `X-Content-Type-Options`, `Referrer-Policy`, dan frame policy yang sesuai.
- Link preview/media eksternal tidak boleh mengeksekusi konten aktif di origin utama.
- Error/log tidak boleh membocorkan environment, token, query sensitif, atau stack production.

## 12. Aturan testing dan quality gate

Sebelum merge:

- Typecheck, lint, unit test, dan build wajib lulus.
- Perubahan UI diuji dengan keyboard dan minimal breakpoint terkait.
- Perubahan schema disertai migration dan policy test.
- Query anonymous untuk draft wajib gagal.
- Copy baru diperiksa terhadap larangan fabricated proof.

Sebelum release:

- E2E alur pengunjung dan admin lulus.
- Audit responsive 320/375/414/768/1024/1440 lulus.
- Audit reduced motion dan contrast lulus.
- SEO metadata, sitemap, robots, canonical, dan 404 diperiksa.
- `lang`, localized canonical, serta `hreflang` `id/en/x-default` diperiksa untuk halaman marketing; blog tidak boleh memiliki alternate Inggris.
- Video/poster fallback diuji pada koneksi lambat dan media gagal.
- Form kontak diuji untuk success, validation, server error, dan repeat submit.

## 13. Definition of done

Sebuah item dianggap selesai bila:

1. Acceptance criteria item terpenuhi.
2. Tidak melanggar source-of-truth dan aturan di dokumen ini.
3. State kosong/loading/error/success yang relevan tersedia.
4. Responsive dan keyboard behavior diverifikasi.
5. Test proporsional terhadap risiko ditambahkan dan lulus.
6. Dokumentasi berubah bila kontrak atau keputusan berubah.
