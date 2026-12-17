# Portal Berita (Next.js App Router + Prisma + PostgreSQL)

Pondasi portal berita **production-ready** dengan arsitektur **Clean Architecture (Layered / Ports & Adapters)**, **RBAC + Permission-Based Access Control (PBAC)** terpusat, **Defense-in-Depth Security**, **Audit Logging**, dan **Storage Abstraction**.

---

## Fitur Utama

* **Publik (Tanpa Login):**
  * Membaca berita terpublikasi (`PUBLISHED`) di `/` dan `/berita/[slug]` dengan **ISR** + on-demand `revalidatePath`.
  * Mengirim berita melalui `/kirim-berita` tanpa akun — semua kiriman publik **dipaksa berstatus `PENDING`** di sisi backend.
* **Multi-Admin (`/admin`):**
  * Autentikasi Auth.js v5 (`Credentials` + `bcryptjs`), cookie `HttpOnly`/`Secure`/`SameSite=Lax`, dan verifikasi live `isActive === true` ke PostgreSQL.
  * Moderasi berita: filter `PENDING`/`PUBLISHED`/`REJECTED`, ACC/Publish, Reject dengan catatan, Edit, Hapus (termasuk file gambar), dan Upload berita manual.
  * Manajemen akun admin & role (`/admin/users`) serta Audit Log aktivitas (`/admin/logs`).
* **Keamanan Berlapis:**
  * Rate limiting per IP (maks. 5 kiriman/jam → `429 Too Many Requests`).
  * Dukungan **Cloudflare Turnstile** (aktif otomatis saat `TURNSTILE_SECRET_KEY` diisi).
  * Validasi gambar ketat: ekstensi + MIME + **magic-bytes** (`JPEG`/`PNG`/`WEBP`) + maks. 2 MB + rename UUID di luar `public/`.
  * Sanitasi HTML anti-XSS (`isomorphic-dompurify`) dan validasi Zod end-to-end.

---

## Prasyarat

* **Node.js** ≥ 20.x
* **PostgreSQL** ≥ 14.x (lokal atau Docker)
* **npm** ≥ 10.x

---

## Panduan Menjalankan Secara Lokal

### 1. Install Dependencies

```bash
npm install
```

### 2. Konfigurasi Environment Variable

Salin file template `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu sesuaikan isi `.env`:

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

### 3. Generate Prisma Client, Migrasi Database & Seed `SUPER_ADMIN`

Pastikan PostgreSQL sudah berjalan dan database `news_portal` tersedia, lalu jalankan:

```bash
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
```

### 4. Jalankan Server Development

```bash
npm run dev
```

Buka di browser:

| Halaman | URL | Akses |
| :--- | :--- | :--- |
| Beranda Berita | `http://localhost:3000` | Publik |
| Form Kirim Berita | `http://localhost:3000/kirim-berita` | Publik (tanpa login) |
| Login Admin | `http://localhost:3000/admin/login` | Admin |
| Dashboard Moderasi | `http://localhost:3000/admin` | Admin (`article:read`) |
| Manajemen Admin | `http://localhost:3000/admin/users` | `SUPER_ADMIN` (`admin:manage`) |
| Audit Log | `http://localhost:3000/admin/logs` | `SUPER_ADMIN` (`audit:read`) |

Login awal menggunakan `SEED_SUPER_ADMIN_EMAIL` dan `SEED_SUPER_ADMIN_PASSWORD` dari `.env`.

---

## Perintah NPM yang Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan Next.js development server |
| `npm run build` | Build produksi Next.js |
| `npm run start` | Menjalankan server produksi hasil build |
| `npm run typecheck` | Menjalankan `tsc --noEmit` (wajib 0 error) |
| `npm test` | Menjalankan unit test (RBAC, XSS, Magic-Bytes, Rate Limit) |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Menjalankan migrasi Prisma di development |
| `npm run db:deploy` | Menjalankan migrasi Prisma di produksi |
| `npm run db:seed` | Seed akun `SUPER_ADMIN` awal |
| `npm run db:studio` | Membuka Prisma Studio |

---

## Matriks Role & Permission (RBAC/PBAC)

| Role | Permissions |
| :--- | :--- |
| `SUPER_ADMIN` | `article:read`, `article:create`, `article:edit`, `article:publish`, `article:reject`, `article:delete`, `admin:manage`, `audit:read` |
| `EDITOR` | `article:read`, `article:create`, `article:edit`, `article:publish`, `article:reject` |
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
