# AGENTS.md — Pedoman Arsitektur, Clean Code, QA/QC & Keamanan

Dokumen ini adalah aturan wajib bagi setiap developer maupun AI agent yang bekerja pada repository **Portal Berita** (`Next.js App Router + TypeScript + Prisma + PostgreSQL + Auth.js v5`).

---

## 1. Aturan Arsitektur (Clean Architecture — Layered / Ports & Adapters)

Setiap perubahan kode **wajib** menghormati arah dependensi berikut:

```text
Presentation / Delivery (src/app/, src/components/, src/actions/, src/middleware.ts)
        │
        ▼
Application / Use-Cases (src/services/)
        │
        ▼
Data Access / Repositories (src/repositories/) + Infrastructure Ports (src/lib/)
        │
        ▼
Database / External Systems (Prisma PostgreSQL, Local/S3 Storage, Turnstile)
```

### Larangan & Kewajiban Layer:
1. **Dilarang memanggil `prisma.*` langsung** dari `src/app/` (Pages & API Routes), `src/actions/`, atau `src/components/`. Semua query database wajib melewati `src/repositories/`.
2. **Semua aturan bisnis wajib berada di `src/services/`** (`article.service.ts`, `admin.service.ts`). Service tidak boleh bergantung pada objek Next.js (`NextResponse`, `FormData`, `revalidatePath`, `redirect`).
3. **Server Actions (`src/actions/`) dan API Routes (`src/app/api/`) adalah adapter tipis**:
   * Baris pertama setiap Server Action/API terproteksi **wajib** memanggil `requirePermission("<permission>")`.
   * Panggil Service → jalankan `revalidatePath(...)` jika mutasi berhasil → kembalikan respons terstruktur (`ActionResult` / `NextResponse`).
4. **Storage & Rate Limiter wajib lewat abstraksi**:
   * Upload/hapus media hanya lewat `getStorageProvider()` (`src/lib/storage/index.ts`), **jangan** menulis file langsung ke `public/`.
   * Rate limiting lewat `checkRateLimit()` (`src/lib/security/rate-limit.ts`).
5. **RBAC/PBAC Terpusat**:
   * **Jangan pernah** menulis `if (role === "SUPER_ADMIN")` di komponen, halaman, action, atau service.
   * Gunakan `hasPermission(role, permission)` (UI/domain) dan `requirePermission(permission)` / `requirePagePermission(permission)` (server).

---

## 2. Standar Clean Code

* **TypeScript Strict:** Dilarang menggunakan `any` tanpa alasan kuat; `npx tsc --noEmit` wajib 0 error.
* **Validasi End-to-End:** Semua input eksternal (FormData, JSON, query params) wajib divalidasi dengan skema Zod di `src/lib/security/sanitize.ts`.
* **Single Responsibility & DRY:** Ekstrak helper bersama (`src/lib/format.ts`, `src/services/errors.ts`) daripada menyalin pola berulang.
* **Resource Cleanup (Atomicity):** Jika upload file berhasil tetapi operasi database gagal, file orphan **wajib** dihapus kembali (`deleteImage`).
* **Explicit Select:** Repository selalu menggunakan `select` eksplisit agar field sensitif (seperti `passwordHash`) tidak pernah bocor ke layer atas.

---

## 3. Wajib Update `CHANGELOG.md` di Setiap Perubahan

Setiap kali menyelesaikan perubahan fitur, perbaikan bug, refactor, atau hardening keamanan, **wajib** menambahkan entri baru di [CHANGELOG.md](./CHANGELOG.md) mengikuti format **Keep a Changelog**:

* Kelompokkan di bawah `Added`, `Changed`, `Fixed`, `Removed`, atau `Security`.
* Cantumkan tanggal (`YYYY-MM-DD`), ringkasan perubahan yang jelas, dan file utama yang terdampak.
* Sertakan hasil verifikasi QA/QC (`tsc --noEmit`, `npm test`, security check).

---

## 4. Protokol QA & QC Wajib Sebelum Menyelesaikan Tugas

Sebelum menyatakan tugas selesai, agent **wajib** menjalankan pemeriksaan berikut:

### A. Quality Assurance (Fungsional & Teknis)
1. **Typecheck:** `npx tsc --noEmit` lulus dengan **0 error**.
2. **Unit Tests:** `npm test` lulus **100%** (tambahkan test baru bila menambah logic keamanan, RBAC, atau service kritikal).
3. **Alur End-to-End & Edge Cases:**
   * Publik tanpa login hanya bisa membaca `PUBLISHED` dan mengirim berita (dipaksa `PENDING`).
   * Admin nonaktif (`isActive: false`) langsung kehilangan akses.
   * Cache ISR ter-invalidasi (`revalidatePath`) setelah Publish, Edit, Reject, atau Delete.
4. **Review Diff & Cleanliness:** Tidak ada file sampah, `console.log` debug tertinggal, atau kode mati.

### B. Quality Control — 20 Security Checklist Wajib Website

Periksa seluruh 20 poin keamanan berikut setiap kali ada perubahan yang menyentuh auth, input, API, storage, database, atau konfigurasi:

1. **Broken Access Control (Server-Side RBAC/PBAC):** Setiap Server Action, API Route, dan Admin Page terproteksi memanggil `requirePermission()` / `requirePagePermission()` di server—bukan hanya menyembunyikan UI.
2. **Authentication & Session Hardening:** Password di-hash (`bcryptjs` cost ≥ 12), sesi menggunakan cookie `HttpOnly`, `Secure` (prod), `SameSite=Lax`, dan status `isActive` diverifikasi ulang ke database.
3. **SQL Injection Prevention:** Semua query memakai Prisma ORM parameterized queries; dilarang interpolasi string pada `$queryRawUnsafe`.
4. **XSS (Cross-Site Scripting) Prevention:** Seluruh konten HTML/rich-text disanitasi dengan `isomorphic-dompurify` (`sanitizeArticleHtml`) dengan allowlist ketat sebelum disimpan/dirender.
5. **CSRF (Cross-Site Request Forgery) Protection:** Gunakan Server Actions (origin-checked) dan cookie `SameSite=Lax`; dilarang melakukan mutasi state pada HTTP `GET`.
6. **Mass Assignment / Over-Posting Prevention:** Validasi semua input via Zod dan whitelist field saat menulis ke DB (contoh: endpoint publik selalu memaksa `status: PENDING` di server).
7. **IDOR (Insecure Direct Object Reference) Prevention:** Setiap akses resource publik wajib menyaring `status: PUBLISHED` di repository; mutasi admin wajib memverifikasi hak akses & kepemilikan/aturan (mis. admin tidak bisa menonaktifkan atau menurunkan role dirinya sendiri).
8. **File Upload Security (Magic-Bytes + MIME + Size + UUID):** Cek ekstensi, tipe MIME, **magic-bytes asli** (JPEG/PNG/WEBP), batas ukuran ≤ 2 MB, dan ganti nama file menjadi UUID acak.
9. **Path Traversal Prevention:** File upload disimpan di `UPLOAD_DIR` di luar `public/`, nama file divalidasi dengan regex ketat, dan path diverifikasi tetap berada di dalam `UPLOAD_DIR`.
10. **Rate Limiting & Brute-Force Protection:** Endpoint publik dibatasi per IP (`checkRateLimit` → `429 Too Many Requests` + `Retry-After`) dan arsitektur siap migrasi ke Redis untuk multi-instance.
11. **Anti-Bot / Spam Protection:** Form publik mendukung verifikasi Cloudflare Turnstile (`verifyTurnstileToken`) yang aktif otomatis saat `TURNSTILE_SECRET_KEY` diisi.
12. **HTTP Security Headers:** Pastikan header keamanan (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `HSTS` di produksi/Nginx) terkonfigurasi dengan benar.
13. **Secrets & Environment Hygiene:** Tidak ada API key, password, atau `AUTH_SECRET` yang di-hardcode atau ter-commit ke Git (`.env` wajib di `.gitignore`, template hanya di `.env.example`).
14. **Sensitive Data Exposure Prevention:** `passwordHash`, detail internal DB, dan stack trace tidak pernah dikirim ke klien/browser.
15. **SSRF (Server-Side Request Forgery) Prevention:** Dilarang melakukan `fetch()` ke URL dari input user; hanya panggil endpoint eksternal yang di-hardcode/dipercaya (seperti Cloudflare Turnstile).
16. **Open Redirect Prevention:** Validasi `callbackUrl` atau parameter redirect agar hanya mengizinkan relative path internal (tolak `//evil.com` atau URL eksternal).
17. **Audit Logging & Non-Repudiation:** Setiap aksi penting admin (`ARTICLE_*`, `ADMIN_*`) tercatat di tabel `AuditLog` (siapa, aksi, target, metadata, waktu) tanpa mencatat rahasia/password.
18. **Dependency & Supply Chain Security:** Periksa kerentanan dependensi (`npm audit`), pertahankan `package-lock.json`, dan hindari library mencurigakan/tidak terawat.
19. **Safe Error Handling & Fail-Safe Defaults:** Default-deny pada semua pengecekan izin; error 500 hanya mengembalikan pesan generik ke klien; rollback file/state jika transaksi gagal.
20. **HTTPS / TLS & Infrastructure Hardening:** Produksi wajib HTTPS (TLS di Nginx), direktori `/media/` menonaktifkan `autoindex` serta eksekusi skrip, dan proses aplikasi berjalan dengan prinsip least-privilege.
