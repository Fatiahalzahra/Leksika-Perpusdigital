# Leksika — Perpustakaan Digital

> ⚠️ **Panduan backend lengkap (Cloudflare Workers + D1 + R2) ada di [`backend/README.md`](backend/README.md).**

## 1. Cara menjalankan (lokal)

Dua terminal:

```bash
# Terminal 1 — backend (folder backend/)
cd backend
npx wrangler dev            # tunggu "Ready on http://localhost:8787"

# Terminal 2 — frontend (folder root)
npm run dev                 # buka http://localhost:8080
```

## 2. Akun login (username & password)

| Peran | URL | Username (email) | Password |
|---|---|---|---|
| Admin | http://localhost:8080/admin | `fatiahalzahraa@gmail.com` | `Fatiah_2003` |

- **Admin** dipakai untuk upload / mengisi katalog ebook.
- **User baru** (pembaca) cukup buka `/login` → tab **Daftar** → isi nama, email, password sendiri (min 6 karakter).

> ⚠️ Kredensial admin di atas untuk **development lokal pribadi**. Kalau repo/situs ini mau
> dipublikasikan, ganti password admin dulu (cara seed ulang ada di `backend/README.md`).

## 3. Cara upload ebook (mengisi katalog)

1. Jalankan backend & frontend (langkah 1), lalu buka **http://localhost:8080/admin**.
2. Login pakai akun admin di atas.
3. Di panel **"Tambah Koleksi"** (sebelah kiri), isi:
   - **Judul Buku** (wajib)
   - **Penulis** (wajib)
   - **Sinopsis** (opsional)
   - **Kategori Utama** → pilih Fiksi / Non-Fiksi / Komik
   - **Sub-Kategori** → pilih genre (otomatis mengikuti kategori)
4. **Upload PDF**: klik kotak "Upload PDF" → pilih file PDF ebook-mu.
5. **Upload Cover**: klik kotak "Upload Cover" → pilih gambar sampul (JPG/PNG).
6. Klik tombol **"Publikasikan"** → tunggu notifikasi *"Buku baru berhasil dipublikasikan!"*.
7. Buku langsung muncul di daftar **Katalog** (kanan) dan otomatis tampil di Beranda & Katalog untuk dibaca.

**Mengedit buku**: klik ikon ✏️ di kanan daftar → ubah data → "Simpan Perubahan".
**Menghapus buku**: klik ikon 🗑️ → konfirmasi → buku + file PDF/cover ikut terhapus dari R2.

Catatan:
- File PDF & cover dikirim ke **Cloudflare R2** lewat backend — kamu **tidak perlu** upload manual lewat dashboard Cloudflare.
- Ukuran maksimal per PDF ±100 MB (limit body Workers free). PDF lebih besar → lihat `backend/README.md`.
- Jumlah halaman buku terisi **otomatis** saat pertama kali dibaca (diambil dari file PDF).

---

# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected iVn Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
