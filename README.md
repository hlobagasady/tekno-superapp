# TeknoTemu PWA — Etalase Affiliate, Tools & Web Store, dan Desktop Admin

Progressive Web App (PWA) **Mobile-First** untuk publik + **Desktop Admin Panel** terpisah di `/admin`, dibangun dengan **React 18 + TypeScript + Tailwind CSS v4 + Vite PWA + Supabase (Auth, PostgreSQL RLS & Storage)** dan siap deploy ke **Vercel**.

## Struktur Fitur

### 1. Halaman Publik Mobile-First (`/`)
- **Beranda (`HomeView`)**: Sticky header + search bar, Hero Carousel interaktif (swipe, 3D tilt, story progress bar), filter kategori ikon bulat, Koleksi Pilihan (*WFH, Gaming, Mahasiswa*), katalog 2-kolom dengan `+ Banding` & pagination **Muat lagi**, serta kartu Solusi Digital.
- **Tools & Web (`ToolsStoreView`)**: Etalase khusus untuk menjual/membagikan **Tools & Aplikasi AI**, **Website & Sistem**, serta **Produk Digital & Template** (filter sub-tipe + Gratis + link order/unduh).
- **Bandingkan (`CompareView`)**: Bandingkan hingga **4 produk affiliate** berdampingan dengan highlight **Paling Hemat**, selisih harga (`Rp`), **Terlaris**, **Salin Ringkasan**, dan **Simpan Perbandingan**.
- **Tentang (`AboutView`)**: Profil TeknoTemu, layanan, dan informasi kontak (Email, WhatsApp, Instagram, Threads, Website) yang isinya bisa diedit langsung oleh Admin.
- **Detail Produk (`ProductDetailSheet`)**: Galeri multi-foto + video, spesifikasi lengkap, unduh dokumen lampiran, rekomendasi sejenis, dan tombol aksi.

### 2. Panel Admin Khusus Desktop (`/admin`)
- Akses lewat `http://localhost:5173/admin` (atau `https://domainmu.com/admin` di Vercel).
- **Wajib Login** via Supabase Auth (Email/Password atau Google OAuth) — tersedia tombol **Masuk Mode Demo Lokal** jika `.env.local` belum diisi.
- **Dashboard**: statistik katalog & status Cloud Sync.
- **Produk & Digital**: tabel desktop 1-baris toolbar (*Semua / Affiliate / Digital*, cari, status, kategori, **Unduh Template**, **Import Data** CSV + media), plus modal CRUD multi-foto (maks 12), video (`MP4/WebM`), dan dokumen (`PDF/DOCX/XLSX/ZIP/MD/TXT`).
- **Kategori & Koleksi**: Master Data 2-kolom berdampingan + upload gambar koleksi + proteksi hapus jika masih dipakai produk.
- **Tentang & Kontak**: editor halaman publik **Tentang** (nama brand, tagline, cerita, kontak, dan poin layanan).

---

## Menjalankan Secara Lokal

```powershell
npm.cmd install
npm.cmd run dev
```

- Halaman publik: `http://localhost:5173`
- Halaman admin desktop: `http://localhost:5173/admin`

Tanpa `.env.local`, aplikasi berjalan otomatis di **Local / Demo Mode** menggunakan `localStorage`.

---

## Konfigurasi Supabase (Auth, Database RLS & Storage)

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** lalu jalankan seluruh isi [`supabase/schema.sql`](./supabase/schema.sql).
   - Membuat tabel `categories`, `collections`, `products`, `compare_lists`, dan `site_settings`.
   - Mengaktifkan **Row Level Security (RLS)** + `GRANT` untuk role `anon` & `authenticated`.
   - Membuat bucket Storage `tekno-media` (gambar), `tekno-videos` (video), dan `tekno-docs` (dokumen) beserta policy-nya.
3. Salin `.env.example` menjadi `.env.local` dan isi kredensial dari **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. **Tips Testing Auth:** Jika belum memasang custom SMTP di Supabase, matikan sementara opsi **Confirm email** di **Authentication → Providers → Email** agar akun admin yang baru didaftarkan langsung bisa login.

---

## Deploy ke Vercel

1. Push folder project ini ke repository GitHub / GitLab / Bitbucket.
2. Buka [Vercel](https://vercel.com) → **Add New Project** → pilih repository tersebut (Framework Preset: **Vite**).
3. Di bagian **Environment Variables**, masukkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Klik **Deploy**.
   - File [`vercel.json`](./vercel.json) sudah mengatur SPA rewrite (`/(.*) -> /index.html`) agar route `/admin` bekerja normal saat di-refresh, serta header cache untuk `/sw.js` dan `/manifest.webmanifest`.
5. Setelah live, tambahkan URL produksi Vercel (misal `https://teknotemu.vercel.app`) ke **Supabase → Authentication → URL Configuration → Site URL & Redirect URLs** agar Google OAuth dan redirect auth berjalan lancar.
