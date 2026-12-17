# Changelog

Semua perubahan penting pada proyek **Portal Berita** wajib dicatat di file ini mengikuti format [Keep a Changelog](https://keepachangelog.com/id/1.1.0/).

## [Unreleased]

### Added
- **Sub-menu Kategori Accordion di Sidebar Publik (`PublicHeader.tsx`):** Menambahkan item **Kategori Berita** yang dapat dibuka/tutup (expand/collapse) di Cyan Side Drawer berisi daftar seluruh rubrik (`Semua Kategori` + 6 kategori dengan dot warna) serta sinkronisasi state query `/?kategori=...` di `PublicNewsFeed.tsx`.
- **Menu Bagikan 1-Klik Ringkas + Open Graph Card Preview (`ArticleShareBar.tsx`, `src/lib/share-card.ts`, `src/app/layout.tsx`, `src/app/(public)/berita/[slug]/page.tsx`):**
  - Menyederhanakan fitur bagikan menjadi menu popover ringkas 1-klik (`WhatsApp / Status`, `Salin Link`, `IG / TikTok Story 9:16`, `IG / TikTok Post 4:5`, dan `Lainnya`).
  - Menambahkan metadata **Open Graph (`og:title`, `og:description`, `og:image`)** & **Twitter Card (`summary_large_image`)** lengkap dengan `metadataBase` agar setiap link berita yang dibagikan ke WhatsApp, WA Status, X, Facebook, Telegram, atau Threads otomatis menampilkan kartu preview bergambar yang dapat diklik langsung ke artikel.
  - Untuk `IG / TikTok Story` & `Post`, 1 klik langsung men-generate kartu PNG HD (Canvas lengkap dengan foto sampul, judul, cuplikan isi berita, penulis, & domain otomatis) + otomatis menyalin link/caption dan mengirim file via Web Share API Level 2 (atau fallback unduh PNG di desktop).
- **Pencarian Tanggal Berita (`PublicNewsFeed.tsx`, `src/lib/format.ts`, `src/app/(public)/page.tsx`):**
  - Kotak pencarian kini mencocokkan judul, cuplikan, penulis, serta tanggal terbit berita (format Indonesia seperti `17 Des`, `Desember`, `2026`, `17/12/2026`, `2026-12-17`).
- **Nama Kanal YouTube Otomatis via oEmbed (`src/lib/security/youtube.ts`):**
  - Menambahkan `fetchYouTubeChannelInfo`, `parseYouTubeOEmbedResponse`, dan `sanitizeYouTubeChannelUrl` (SSRF-safe: hanya memanggil endpoint resmi `https://www.youtube.com/oembed` dengan 11-char video ID tervalidasi, cache 24 jam, dan validasi ketat `author_url` HTTPS YouTube) beserta unit test di `src/lib/security/__tests__/youtube.test.ts`.
  - Mengganti label `EMBED AMAN (NO-COOKIE)` pada header video YouTube di Popup Berita & halaman `/berita/[slug]` dengan nama kanal pemilik video YouTube (dapat diklik ke channel-nya).
- **Manajemen Password Admin (Ubah Password Sendiri & Reset Password oleh `SUPER_ADMIN`):**
  - Menambahkan halaman `/admin/password` (`ChangeOwnPasswordForm.tsx`, `changeOwnPasswordAction`, `adminService.changeOwnPassword`) agar setiap admin aktif dapat mengganti passwordnya sendiri (verifikasi password lama via `bcryptjs`, min. 8 karakter, tercatat `ADMIN_CHANGE_PASSWORD` di `AuditLog`).
  - Menambahkan tombol **`RESET PW`** di `/admin/users` (`resetAdminPasswordAction`, khusus `admin:manage`) agar `SUPER_ADMIN` dapat mereset password admin lain (tercatat `ADMIN_RESET_PASSWORD` di `AuditLog` tanpa mencatat isi password).
- **Email Opsional, Sosial Media Pengirim (Icon + Direct Link), & Statistik Dilihat/Dibagikan:**
  - Mengubah `senderEmail` menjadi opsional di `prisma/schema.prisma`, menambahkan enum `SocialPlatform` (`INSTAGRAM`, `TIKTOK`, `X`, `FACEBOOK`, `YOUTUBE`, `LINKEDIN`, `THREADS`), kolom `senderSocialPlatform`, `senderSocialHandle`, `viewCount`, dan `shareCount`.
  - Menambahkan helper `src/lib/social.ts`, komponen ikon SVG `src/components/SocialIcon.tsx`, `AuthorSocialBadge.tsx` (link langsung ke profil sosmed), serta `ArticleShareBar.tsx` (tombol bagikan ke WhatsApp, X, Facebook, Salin Link + live counter dilihat & dibagikan).
  - Menambahkan endpoint rate-limited `POST /api/articles/[id]/view` dan `POST /api/articles/[id]/share` (hanya menghitung artikel `PUBLISHED`).
  - Menambahkan unit test `src/lib/__tests__/social.test.ts` (validasi normalisasi username & anti-injeksi link).
- **Manajemen 2 Slot Iklan Kanan Hero (`HERO_AD_1` & `HERO_AD_2`) — Banner Manual & Script Iklan:**
  - Menambahkan `AdSlot`, `AdType`, dan model `AdBanner` di `prisma/schema.prisma`, permission khusus `ads:manage` (`SUPER_ADMIN`), `adRepository`, `adService` (dengan validasi magic-bytes gambar, validasi URL `http/https`, pembersihan gambar lama, dan `AuditLog`), serta `saveAdSlotAction`.
  - Menambahkan halaman admin [src/app/admin/ads/page.tsx](./src/app/admin/ads/page.tsx) & `AdminAdsManager.tsx` untuk mengelola **Slot Iklan Kanan Atas** & **Slot Iklan Kanan Bawah** (mode `Upload Banner Manual` atau `Script Iklan`).
  - Menambahkan `AdSlotCard.tsx` di beranda publik: iklan `SCRIPT` dijalankan secara terisolasi di dalam **sandboxed iframe** (`sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"` tanpa `allow-same-origin`) untuk mencegah akses ke cookie/sesi portal. Jika slot iklan dinonaktifkan, posisi otomatis fallback ke kartu berita `HERO_SIDE`.
- **Custom Running Text (Kalimat & Style) dari Panel Admin (`/admin/settings`):**
  - Menambahkan model `SiteSettings` di `prisma/schema.prisma`, permission `settings:manage` (`SUPER_ADMIN` & `EDITOR`), `settingsRepository`, `settingsService`, dan `updateSiteSettingsAction` (lengkap dengan validasi warna hex `#RRGGBB`, kecepatan 10–90 detik, dan `AuditLog`).
  - Menambahkan halaman [src/app/admin/settings/page.tsx](./src/app/admin/settings/page.tsx) & `AdminTickerSettingsForm.tsx` dengan **Live Preview**, toggle aktif/nonaktif, pilihan mode `AUTO` (judul berita terbaru) atau `CUSTOM` (kalimat custom), preset warna cepat, color picker custom, dan slider kecepatan scroll.
- **Wide Reader Popup Modal di Beranda Publik:**
  - Klik judul berita, gambar sampul, atau tombol **`BACA SELENGKAPNYA →` / `BACA →`** di `PublicNewsFeed.tsx` kini membuka popup modal lebar (`max-w-4xl`, scrollable, lengkap dengan gambar sampul, embed YouTube 16:9, tombol **Salin Link**, dan tutup via `ESC` / klik luar) tanpa pindah halaman (route `/berita/[slug]` tetap dipertahankan untuk link share & SEO).
- **Embed Video YouTube Aman (`youtubeUrl`):**
  - Menambahkan kolom opsional `youtubeUrl` di `prisma/schema.prisma`, parser/validator ketat `src/lib/security/youtube.ts` (hanya mengizinkan domain YouTube resmi & video ID 11 karakter, menolak `javascript:`/domain asing), serta unit test di `src/lib/security/__tests__/youtube.test.ts`.
  - Menampilkan player YouTube 16:9 privacy-enhanced (`youtube-nocookie.com/embed/...`) di halaman detail `/berita/[slug]`, badge `▶ VIDEO` pada card berita publik & dashboard admin, serta input opsional di form `/kirim-berita`, form upload manual, dan halaman Edit admin.
  - Memperbarui CSP `frame-src` di `next.config.ts` untuk mengizinkan `https://www.youtube-nocookie.com` dan `https://www.youtube.com`.
- **Seed Berita Contoh (`prisma/seed.ts`):** Menambahkan 9 artikel contoh idempoten (`6 PUBLISHED` mencakup `HERO_MAIN`, `HERO_SIDE`, dan `FEED` lintas semua kategori; `2 PENDING` untuk uji moderasi admin; `1 REJECTED` dengan catatan penolakan).
- **Kategori Berita & Kontrol Posisi Card Editorial (`ArticleCategory` & `ArticlePlacement`):**
  - Menambahkan enum `ArticleCategory` (`UMUM`, `POLITIK`, `OLAHRAGA`, `TEKNOLOGI`, `BUDAYA`, `SAINS`) dan `ArticlePlacement` (`HERO_MAIN`, `HERO_SIDE`, `FEED`) di `prisma/schema.prisma` serta metadata terpusat di `src/lib/article-meta.ts`.
  - Admin dapat memilih **Kategori** dan **Posisi Card Beranda** (`Sorotan Utama`, `Sorotan Samping`, atau `Grid Reguler`) langsung saat **ACC & Publish**, saat memindahkan slot artikel `PUBLISHED` (`updateArticleSlotAction`), saat upload manual, maupun di halaman Edit.
  - Penunjukan `HERO_MAIN` baru otomatis menurunkan `HERO_MAIN` lama ke `FEED` (`articleRepository.demoteOtherHeroMain`) dan mencatat perubahan di `AuditLog`.
  - Halaman beranda publik (`/`) kini mendukung filter chip kategori (termasuk query `/?kategori=...`) serta tata letak Hero & Feed sesuai slot pilihan redaksi.
  - Form kirim berita publik (`/kirim-berita`) menambahkan pilihan kategori (tetap memaksa `status: PENDING` dan `placement: FEED` di server).
- **UI/UX Neo-Brutalist Editorial (berbasis `Gardu.html`)** untuk seluruh halaman publik & panel admin:
  - Design tokens & utility classes di `src/app/globals.css` (`#F6F1E3` dotted paper, `#121212` ink border/hard-shadow, `#FFFDF7` card, aksen pink/lime/cyan/amber/violet) dengan `next/font/google` (`Fraunces`, `Plus Jakarta Sans`, `IBM Plex Mono`).
  - Komponen publik baru: `src/components/PublicHeader.tsx` (running headline ticker, sticky topbar, Cyan Side Drawer responsif dengan dukungan tombol `Escape`) dan `src/components/PublicNewsFeed.tsx` (Hero Spotlight `1.5fr 1fr`, 3-column news grid, dan live search).
  - Peningkatan panel admin: KPI summary strip (`PENDING`/`PUBLISHED`/`REJECTED`), live search moderasi, mobile Cyan Side Drawer di `AdminNav.tsx`, badge role & aksi audit berwarna.
- Menambahkan [README.md](./README.md) berisi panduan setup lokal, migrasi & seed Prisma, daftar perintah NPM, matriks RBAC, serta konfigurasi Nginx `/media/` untuk produksi.
- Menambahkan [AGENTS.md](./AGENTS.md) berisi aturan Clean Architecture, Clean Code, kewajiban update `CHANGELOG.md`, serta protokol QA & QC mencakup **20 Security Checklist Wajib Website**.
- Menambahkan `CHANGELOG.md` untuk melacak seluruh perubahan dan hasil verifikasi QA/QC.

### Fixed
- Memperbaiki teks/string panjang tanpa spasi yang keluar dari batas kartu berita dengan menambahkan `min-width: 0; overflow-wrap: anywhere; word-break: break-word;` pada `.nb-card`, `.nb-card-hero`, dan `.article-content` di `src/app/globals.css`.
- Menambahkan checkbox **Kirim sebagai Anonim** pada form `/kirim-berita` (`PublicSubmitForm.tsx`) yang otomatis menetapkan `senderName: "Anonim"` di sisi klien & server (`POST /api/articles/submit`).
- Menambahkan tampilan thumbnail `coverImage` pada kartu `HERO_SIDE` (Sorotan Samping) di `src/components/PublicNewsFeed.tsx` agar gambar sampul yang di-upload tampil di seluruh slot kartu (`HERO_MAIN`, `HERO_SIDE`, `FEED`), Reader Modal, dan dashboard admin.
- Memperbaiki `prisma/seed.ts` agar menjalankan ulang `npm run db:seed` otomatis mengisi `youtubeUrl` pada artikel seeder yang sudah ada, serta menambahkan contoh embed video YouTube ke 3 artikel `PUBLISHED` (`HERO_MAIN`, `HERO_SIDE`, dan `FEED`).

### Changed
- **Penggantian Seluruh Emoticon/Emoji menjadi Ikon SVG Konsisten (`src/components/UiIcon.tsx`):**
  - Membuat komponen ikon SVG reusable `UiIcon` (`search`, `eye`, `share`, `external`, `whatsapp`, `link`, `smartphone`, `image`, `loader`, `zap`, `star`, `play`, `menu`, `close`, `plus`, `check`, `alert`, `edit`, `chevronDown`, `code`).
  - Mengganti seluruh emoticon/emoji (`🔍`, `👁`, `💬`, `🔗`, `📱`, `🖼️`, `⏳`, `⚡`, `★`, `⚠`, `✓`, `☰`, `✕`, `▶`, dll.) di seluruh halaman publik, panel admin, dan kartu share Canvas agar tampilan konsisten lintas perangkat.
- Menghapus tombol **`TUTUP ARTIKEL`** yang redundan di pojok kanan bawah Reader Popup Modal (`PublicNewsFeed.tsx`) karena tombol `TUTUP [X]` sudah tersedia di sticky header atas.
- Mengganti strip kategori slide horizontal di mobile (`PublicNewsFeed.tsx`) menjadi **dropdown kategori yang jelas (`RUBRIK: SEMUA`)** di layar `< 768px` agar seluruh rubrik langsung terlihat dalam 1 ketukan (chip kategori tetap tampil di tablet/desktop).
- Menyederhanakan tombol bagikan berita di `ArticleShareBar.tsx` menjadi 1 tombol **`↗ BAGIKAN`** berbasis native Web Share API (`navigator.share`, dengan fallback salin link otomatis di desktop yang belum mendukung) dan menghapus tombol `SALIN LINK` duplikat di header Reader Modal (`PublicNewsFeed.tsx`).
- **Mobile-First Responsive Redesign (Multi-Device):**
  - Menambahkan utility `.nb-scroll-chips` (horizontal swipeable chip strip di mobile), touch target minimal 38–42px, input font `16px` di mobile (mencegah auto-zoom iOS Safari), dan hard-shadow adaptif di `src/app/globals.css`.
  - Merapikan `PublicHeader.tsx` & `AdminNav.tsx` agar tetap satu baris rapi di layar 360px–430px dengan drawer responsif hingga breakpoint `lg`.
  - Mengubah Reader Popup Modal di `PublicNewsFeed.tsx` menjadi full-height bottom sheet (`h-[94dvh]`) di mobile dan modal lebar `max-w-6xl` di desktop.
  - Mengubah KPI strip dashboard admin menjadi 3 kolom ringkas di mobile, menampilkan thumbnail artikel di mobile, serta menambahkan layout **Mobile Cards (`md:hidden`)** untuk halaman Manajemen Admin & Audit Log agar bebas scroll tabel horizontal di HP.
- Memperbarui [README.md](./README.md) agar mencakup seluruh fitur terbaru (Neo-Brutalist UI, kategori & slot card, popup modal lebar, embed YouTube, custom Running Text `/admin/settings`, manajemen slot iklan `/admin/ads`, matriks RBAC 10 permission, dan 18 unit tests).
- Menghapus menu `Portal Redaksi (Admin)` dari sidebar navigasi publik di `src/components/PublicHeader.tsx` agar sidebar fokus pada navigasi pembaca (akses admin tetap langsung melalui `/admin`).
- Memperlebar popup Reader Modal berita di `src/components/PublicNewsFeed.tsx` dari `max-w-4xl` menjadi `max-w-6xl` (`max-h-[94vh]`) agar lebih lega saat membaca berita dan menonton video YouTube.
- Memperbarui footer portal publik di `src/app/(public)/layout.tsx` menjadi footer editorial profesional 3 kolom (Brand & Edisi, Rubrik Berita, Partisipasi & Redaksi) dan menghapus label teknis arsitektur dari footer.

### Security
- Menambahkan **HTTP Security Headers** di `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, dan `Content-Security-Policy` kompatibel dengan Cloudflare Turnstile) sesuai Checklist #12 `AGENTS.md`.

---

## [0.2.0] - 2026-12-17

### Added
- **Repository Layer (`src/repositories/`):** `article.repository.ts`, `admin.repository.ts`, `audit.repository.ts` sebagai satu-satunya layer akses Prisma.
- **Service / Use-Case Layer (`src/services/`):** `article.service.ts`, `admin.service.ts`, dan domain errors (`errors.ts`).
- **Shared Helpers:** `src/lib/format.ts` (`formatDateTimeId`, `stripHtmlTags`) dan `requirePagePermission()` di `src/lib/authorization.ts`.
- **Unit Test Suite (`npm test`):** 13 test (5 suites) mencakup RBAC/PBAC (`permissions.test.ts`), sanitasi XSS & validasi magic-bytes gambar (`sanitize.test.ts`), dan sliding-window rate limiter (`rate-limit.test.ts`).

### Changed
- Refactor `src/app/api/articles/submit/route.ts`, `src/actions/article.actions.ts`, `src/actions/admin.actions.ts`, serta seluruh halaman publik & admin agar menjadi adapter tipis ke Service & Repository (tanpa pemanggilan `prisma.*` langsung).

### QA/QC Verification
- `npx tsc --noEmit`: PASS (0 error).
- `npm test`: PASS (13/13 tests).

---

## [0.1.0] - 2026-12-17

### Added
- Inisialisasi pondasi production-ready portal berita dengan **Next.js App Router + TypeScript + Prisma ORM (PostgreSQL) + Tailwind CSS**.
- Skema database (`prisma/schema.prisma`) untuk `Admin`, `Article`, `AuditLog` beserta index produksi dan `prisma/seed.ts` untuk akun `SUPER_ADMIN` awal.
- Autentikasi multi-admin dengan Auth.js v5 (`Credentials` + `bcryptjs`), cookie `HttpOnly`/`Secure`/`SameSite=Lax`, dan verifikasi live `isActive === true`.
- Centralized RBAC + Permission Engine (`SUPER_ADMIN`, `EDITOR`, `STAFF`) di `src/lib/permissions.ts` dan `src/lib/authorization.ts`.
- Keamanan berlapis: Middleware proteksi `/admin/*`, rate limiter per IP (5 kiriman/jam), verifikasi Cloudflare Turnstile, sanitasi HTML `isomorphic-dompurify`, validasi gambar magic-bytes (≤ 2 MB, rename UUID), serta pemaksaan `status: PENDING` di server pada kiriman publik.
- Storage abstraction (`StorageProvider`) dengan implementasi lokal di `UPLOAD_DIR` di luar `public/` dan fallback `/media/[filename]` untuk dev lokal.
- Halaman publik (`/`, `/berita/[slug]` dengan ISR, `/kirim-berita`) dan halaman admin (`/admin/login`, `/admin`, `/admin/articles/[id]/edit`, `/admin/users`, `/admin/logs`).
