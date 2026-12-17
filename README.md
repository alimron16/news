# WARTA GARDU — Portal Berita Production-Ready

Portal berita **production-ready** dengan desain **Neo-Brutalist Editorial**, arsitektur **Clean Architecture (Layered / Ports & Adapters)**, **RBAC + Permission-Based Access Control (PBAC)** terpusat, **Defense-in-Depth Security**, **Audit Logging**, dan **Storage Abstraction** menggunakan **Next.js App Router + TypeScript + Prisma ORM (PostgreSQL) + Auth.js v5**.

---

## Fitur Utama

### Portal Publik (Tanpa Login)
* **Beranda Editorial (`/`):**
  * **Running Headline Ticker** di bagian atas yang dapat dikustomisasi kalimat, warna, dan kecepatannya dari panel admin.
  * **Filter Kategori Rubrik** (`Politik`, `Olahraga`, `Teknologi`, `Budaya`, `Sains`, `Umum`) + **Live Search**.
  * **Hero Spotlight Grid (`1.5fr 1fr`):** Sorotan Utama (`HERO_MAIN`), 2 Slot Kanan (otomatis menampilkan **Iklan Aktif** atau fallback ke berita **Sorotan Samping `HERO_SIDE`**), serta **Grid Berita 3 Kolom (`FEED`)**.
  * **Wide Reader Popup Modal (`max-w-6xl`):** Membaca berita lengkap, menonton **Embed Video YouTube 16:9**, dan menyalin link share langsung dari popup tanpa pindah halaman (route `/berita/[slug]` tetap tersedia untuk link share & SEO dengan ISR).
* **Kirim Berita Warga (`/kirim-berita`):**
  * Publik dapat mengirim berita + memilih kategori + upload gambar sampul (JPG/PNG/WEBP ≤ 2 MB) + link video YouTube (opsional) tanpa membuat akun.
  * Semua kiriman publik **wajib dipaksa `status: PENDING` dan `placement: FEED`** di sisi backend.

### Panel Redaksi Multi-Admin (`/admin`)
* **Moderasi Artikel (`/admin`):**
  * KPI Summary Strip (`PENDING`, `PUBLISHED`, `REJECTED`), filter status, dan live search.
  * **ACC & Pilih Slot:** Admin menentukan **Kategori** dan **Posisi Card Beranda** (`Sorotan Utama`, `Sorotan Samping`, `Grid Reguler`) langsung saat mempublikasikan atau memindahkan slot berita tayang.
  * Reject dengan catatan wajib, Edit lengkap (`/admin/articles/[id]/edit`), Hapus permanen (termasuk file gambar), dan Upload berita manual.
* **Manajemen Slot Iklan (`/admin/ads` — khusus `ads:manage`):**
  * Mengelola **Slot Kanan Atas (`HERO_AD_1`)** & **Slot Kanan Bawah (`HERO_AD_2`)**.
  * Mendukung **Upload Banner Gambar Manual** (dengan link sponsor tervalidasi) maupun **Script Iklan** (AdSense/HTML) yang dieksekusi aman di dalam **sandboxed iframe** tanpa `allow-same-origin`.
* **Custom Running Text (`/admin/settings` — khusus `settings:manage`):**
  * Live Preview, toggle aktif/nonaktif, mode **Otomatis** (judul berita terbaru) atau **Kalimat Custom**, preset style, color picker (hex tervalidasi), dan slider kecepatan scroll.
* **Manajemen Admin & Role (`/admin/users` — khusus `admin:manage`):**
  * Tambah admin, ubah role (`SUPER_ADMIN`, `EDITOR`, `STAFF`), dan aktif/nonaktifkan akun secara instan.
* **Audit Log (`/admin/logs` — khusus `audit:read`):**
  * Mencatat setiap aksi penting admin (`ARTICLE_*`, `ADMIN_*`, `SETTINGS_UPDATE`, `AD_UPDATE`) lengkap dengan aktor, target, metadata, dan waktu.

### Keamanan Berlapis (Defense-in-Depth)
* Edge Middleware proteksi `/admin/*` + verifikasi live `isActive === true` & role ke PostgreSQL di setiap request.
* Rate limiting per IP pada endpoint publik (maks. 5 kiriman/jam → `429 Too Many Requests` + `Retry-After`).
* Dukungan **Cloudflare Turnstile** (aktif otomatis saat `TURNSTILE_SECRET_KEY` terisi).
* Validasi gambar ketat: ekstensi + MIME + **magic-bytes** (`JPEG`/`PNG`/`WEBP`) + maks. 2 MB + rename UUID di luar `public/`.
* Sanitasi HTML anti-XSS (`isomorphic-dompurify`), parser YouTube ketat (`youtube-nocookie.com`), validasi URL iklan, serta **HTTP Security Headers** (`CSP`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`) di `next.config.ts`.

---

## Prasyarat

* **Node.js** ≥ 20.x
* **PostgreSQL** ≥ 14.x (lokal, Docker, atau cloud seperti Supabase/Neon)
* **npm** ≥ 10.x

---

## Panduan Menjalankan Secara Lokal

### 1. Install Dependencies

```bash
npm install
```

### 2. Konfigurasi Environment Variable

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu sesuaikan isi `.env` (khususnya `DATABASE_URL`, `AUTH_SECRET`, dan akun `SEED_SUPER_ADMIN_*`):

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/news_portal?schema=public"
AUTH_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
AUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST="true"

UPLOAD_DIR="./storage/uploads"
MEDIA_PUBLIC_URL="/media"

# Opsional di local dev (kosongkan untuk menonaktifkan Turnstile saat dev)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=""
TURNSTILE_SECRET_KEY=""

# Akun SUPER_ADMIN awal (dipakai oleh `npm run db:seed`)
SEED_SUPER_ADMIN_EMAIL="superadmin@newsportal.local"
SEED_SUPER_ADMIN_PASSWORD="ChangeMe123!@#"
SEED_SUPER_ADMIN_NAME="Super Admin"
```

> **Tip generate `AUTH_SECRET`:**
> ```bash
> openssl rand -base64 32
> ```

### 3. Generate Prisma Client, Migrasi & Seed Data Awal

Pastikan PostgreSQL sudah berjalan, lalu jalankan:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Perintah `npm run db:seed` secara idempoten akan membuat:
* 1 akun `SUPER_ADMIN` sesuai `.env`
* 9 artikel contoh (`6 PUBLISHED` termasuk 3 artikel dengan embed YouTube, `2 PENDING` untuk uji moderasi, dan `1 REJECTED`)

### 4. Jalankan Server Development

```bash
npm run dev
```

| Halaman | URL | Akses |
| :--- | :--- | :--- |
| Beranda Berita | `http://localhost:3000` | Publik |
| Form Kirim Berita | `http://localhost:3000/kirim-berita` | Publik (tanpa login) |
| Login Admin | `http://localhost:3000/admin/login` | Admin |
| Dashboard Moderasi | `http://localhost:3000/admin` | Admin (`article:read`) |
| Manajemen Slot Iklan | `http://localhost:3000/admin/ads` | `SUPER_ADMIN` (`ads:manage`) |
| Custom Running Text | `http://localhost:3000/admin/settings` | `SUPER_ADMIN` / `EDITOR` (`settings:manage`) |
| Manajemen Admin | `http://localhost:3000/admin/users` | `SUPER_ADMIN` (`admin:manage`) |
| Audit Log | `http://localhost:3000/admin/logs` | `SUPER_ADMIN` (`audit:read`) |

---

## Perintah NPM yang Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan Next.js development server |
| `npm run build` | Build produksi Next.js |
| `npm run start` | Menjalankan server produksi hasil build |
| `npm run typecheck` | Menjalankan `tsc --noEmit` (wajib 0 error) |
| `npm test` | Menjalankan 18 unit tests (RBAC, XSS, Magic-Bytes, Rate Limit, YouTube, Ads, Settings) |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Menjalankan migrasi Prisma di development |
| `npm run db:deploy` | Menjalankan migrasi Prisma di produksi |
| `npm run db:seed` | Seed akun `SUPER_ADMIN` dan 9 artikel contoh |
| `npm run db:studio` | Membuka Prisma Studio |

---

## Matriks Role & Permission (RBAC/PBAC)

| Role | Permissions |
| :--- | :--- |
| `SUPER_ADMIN` | `article:read`, `article:create`, `article:edit`, `article:publish`, `article:reject`, `article:delete`, `admin:manage`, `audit:read`, `settings:manage`, `ads:manage` |
| `EDITOR` | `article:read`, `article:create`, `article:edit`, `article:publish`, `article:reject`, `settings:manage` |
| `STAFF` | `article:read`, `article:create` |

---

## Deployment Produksi & Konfigurasi Nginx (`/media/`)

1. Atur `.env` produksi:
   * `NODE_ENV="production"`
   * `UPLOAD_DIR="/www/storage/media-berita"` (di luar folder aplikasi/build agar aman saat redeploy)
   * `MEDIA_PUBLIC_URL="/media"`
   * Isi `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY`.
2. Jalankan migrasi & build:
   ```bash
   npm ci
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   npm run build
   npm run start
   ```
3. Konfigurasi **Nginx** untuk menyajikan `/media/` langsung dari `UPLOAD_DIR`:

```nginx
server {
    listen 443 ssl http2;
    server_name berita.domainanda.com;

    # Sajikan file gambar upload dari folder di luar public/
    location ^~ /media/ {
        alias /www/storage/media-berita/;
        autoindex off;
        access_log off;

        add_header X-Content-Type-Options "nosniff" always;
        add_header Cache-Control "public, max-age=31536000, immutable";

        location ~* \.(jpg|png|webp)$ {
            try_files $uri =404;
        }
        return 403;
    }

    # Reverse proxy ke Next.js
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## Dokumentasi Lainnya

* [AGENTS.md](./AGENTS.md) — Pedoman Clean Architecture, Clean Code, dan 20 Security Checklist QA/QC wajib.
* [CHANGELOG.md](./CHANGELOG.md) — Riwayat perubahan proyek dan hasil verifikasi QA/QC.
