# Backend Leksika — Cloudflare Workers + D1 + R2

Backend pengganti Supabase. Selalu aktif (tidak pernah pause), gratis, dan file PDF disimpan di
Cloudflare R2. Upload & baca file dilakukan lewat Worker (binding R2), jadi **tidak perlu langkah
manual di dashboard** untuk development lokal.

## Arsitektur

| Komponen | Teknologi | Fungsi |
|---|---|---|
| API + Auth | Cloudflare Workers | REST API + auth email/password (JWT HS256) |
| Database | Cloudflare D1 (SQLite) | `users`, `books`, `user_library`, `reading_progress` |
| File (PDF/cover) | Cloudflare R2 | Disimpan via binding `BUCKET`, disajikan via `GET /api/files/:key` |

Autentikasi dibangun sendiri tanpa dependency: password di-hash **PBKDF2-SHA256 (100.000 iterasi
+ pepper)**, sesi memakai **JWT HS256**.

## ✅ Yang SUDAH disiapkan (status saat ini)

- Akun Cloudflare: `fatiahalzahraa@gmail.com` (login wrangler sudah aktif).
- Database D1 `leksika-db` sudah dibuat (`dcb4b35b-6854-4cb5-a30d-200da2be6d83`), skema sudah diterapkan (lokal & remote).
- Secret `JWT_SECRET` & `PASSWORD_PEPPER` sudah di-set (remote) dan ada di `backend/.dev.vars` (lokal).
- Akun admin sudah di-seed: **email `fatiahalzahraa@gmail.com` / password `Fatiah_2003`**.
- `wrangler.toml` sudah terisi `database_id` dan `ADMIN_EMAILS`.

Yang BELUM: tidak ada — semua sudah siap. Backend **sudah live** di
`https://leksika-api.fatiahalzahraa.workers.dev` (bucket R2 `leksika-books` sudah dibuat).

---

## ▶️ Cara menjalankan DI LOKAL (paling penting — tidak butuh deploy)

Buka **dua** terminal di VS Code.

**Terminal 1 — backend** (folder `backend/`):
```bash
cd "C:\Project-Fatiah\Project Pribadi\leksika-shelf-glow-main\backend"
npx wrangler dev
```
Tunggu sampai muncul `Ready on http://localhost:8787`.

**Terminal 2 — frontend** (folder root project):
```bash
cd "C:\Project-Fatiah\Project Pribadi\leksika-shelf-glow-main"
npm run dev
```
Buka http://localhost:8080.

> Pastikan `VITE_API_URL=http://localhost:8787` ada di file `.env` (sudah di-set sebelumnya).
> Kalau `.env` belum ada baris itu, tambahkan manual.

### Login (lokal)

- **Admin**: buka http://localhost:8080/admin → email `fatiahalzahraa@gmail.com`, password `Fatiah_2003`.
- **User baru**: buka http://localhost:8080/login → tab **Daftar** → isi nama, email, password (min 6 karakter).

"Username" = email. Tidak ada akun bawaan selain admin yang sudah di-seed.

---

## ☁️ Deploy ke produksi (sekali saja)

Blokir satu-satunya: **R2 belum diaktifkan di akun Cloudflare-mu**. Aktifkan dulu:

**Cara aktifkan R2 (sekali saja):**

1. Buka https://dash.cloudflare.com → login dengan akunmu.
2. Menu kiri → **R2** (atau **Storage & databases → R2 Object Storage**).
3. Klik tombol **"Enable R2"** / **"Get Started"** / **"Purchase R2 Plan"**.
4. Cloudflare minta **metode pembayaran** (kartu/PayPal) — wajib untuk aktivasi, tapi free tier
   tetap **$0** (kamu hanya ditagih kalau melewati kuota 10 GB/bulan).
5. Isi & **Confirm**. Setelah itu halaman R2 menampilkan tombol **"Create bucket"** = R2 aktif.

Setelah R2 aktif, jalankan di folder `backend/`:
   ```bash
   npx wrangler r2 bucket create leksika-books
   npx wrangler deploy
   ```
3. Catat URL Worker yang keluar (bentuk `https://leksika-api.fatiahalzahraa.workers.dev`).
4. Di file `.env` root project, set `VITE_API_URL=https://leksika-api.fatiahalzahraa.workers.dev`,
   lalu deploy frontend ke Vercel (atau `npm run build` + upload ke hostmu).

> Secret & skema database & akun admin di sisi remote **sudah** siap — setelah R2 aktif, cukup
> dua perintah di atas.

---

## 🔐 Akun admin & user

- Admin ditentukan dari `ADMIN_EMAILS` di `wrangler.toml` (saat ini `fatiahalzahraa@gmail.com`).
- User yang emailnya **tidak** ada di `ADMIN_EMAILS` tetap bisa daftar & membaca, tapi operasi
  tambah/edit/hapus buku ditolak (`Akses ditolak: bukan admin`).
- Lupa password admin? Seed ulang (lihat di bawah), atau hapus lalu daftar ulang.

### Seed ulang akun admin (opsional)

```bash
cd backend
set -a; source .dev.vars; set +a   # penting: export pepper ke proses node
SQL=$(node scripts/seed-admin.mjs "fatiahalzahraa@gmail.com" "Fatiah_2003" "Fatiah Al Zahra")
npx wrangler d1 execute leksika-db --local  --command "$SQL"
npx wrangler d1 execute leksika-db --remote --command "$SQL"
```

> ⚠️ Jangan lupa `set -a ... set +a`: tanpa itu, `PASSWORD_PEPPER` tidak ter-export ke proses
> node dan hash yang dihasilkan akan salah (login gagal).

---

## Endpoint API

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/auth/signup` | — | Daftar `{email, password, full_name}` |
| POST | `/api/auth/login` | — | Masuk `{email, password}` |
| GET | `/api/auth/me` | Bearer | Info user |
| GET | `/api/books` | — | Daftar buku |
| GET | `/api/books/:id` | — | Detail buku |
| GET/POST/DELETE | `/api/library(/:bookId)` | Bearer | Koleksi pribadi |
| GET | `/api/progress` | Bearer | Semua progres + statistik |
| GET/PUT | `/api/progress/:bookId` | Bearer | Progres per buku |
| POST | `/api/uploads?type=&filename=` | Bearer + admin | Upload file (body mentah) |
| GET/HEAD | `/api/files/:key` | — | Ambil file (mendukung Range) |
| POST/PUT/DELETE | `/api/books(/:id)` | Bearer + admin | CRUD buku (admin) |

## Progres membaca (logika)

Saat membaca, frontend mengirim **set halaman yang pernah dibuka** (`visited_pages`) + `last_page`.
Backend menggabungkannya (union) lalu menghitung `pages_read`, `remaining_pages`, `completed`,
`percentage`. Ini menghilangkan double-count saat user maju-mundur halaman.

## Batasan free plan

- Workers free: 100.000 request/hari, **10 ms CPU/request**. Hash password (PBKDF2 100k) ±20 ms —
  aman untuk trafik personal; kalau login sering *Error 1102* di beban tinggi, upgrade Workers Paid ($5/bln).
- Upload file lewat Worker dibatasi ~100 MB (limit body Workers). Untuk PDF >100 MB, upgrade ke
  presigned upload R2 (S3 API) — di luar cakupan setup ini.
- R2 free: 10 GB/bulan, egress gratis. D1 free: 5 GB, 5 juta baris dibaca/hari.
