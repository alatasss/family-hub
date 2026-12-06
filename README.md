# Family Hub

Dari pra-nikah sampai keluarga dengan anak. Dasar putih, aksen pink pastel, ikon Bauhaus (PNG buatan sendiri di `src/assets/icons`, dibuat ulang dengan `python3 tools/gen-icons.py src/assets/icons`).

Alur: halaman pembuka → masuk / daftar (ada akun sementara `demo@familyhub.id` / `demo1234`) → isi data keluarga → **Beranda** (planet berputar, satu pulau per modul) → modul.

## Modul
Pra-nikah · Keuangan · Goals · Operasional · Anak · Brankas · Pernikahan · Kesehatan · Rumah · Ibadah · Lingkar Keluarga.

Modul selain Pra-nikah dibangun dari definisi data di `src/data/modules.js` (`COLLECTIONS` + `MODULES`). Menambah fitur cukup menambah koleksi di sana: form, daftar, pencarian, dan pengingat ikut otomatis.

## Fitur lintas modul
Pencarian global (Ctrl/Cmd + K), pengingat 7/30 hari (jatuh tempo, ulang tahun, dokumen kedaluwarsa), feed aktivitas, persetujuan berdua, anggota keluarga dengan akses terbatas (mis. anak), kode undangan, mode gelap, responsif.

## Menjalankan
```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # hasil di dist/
npm run build:single   # satu file HTML di dist-single/
```

## Mengganti nama aplikasi
Ubah `APP_NAME` dan `APP_TAGLINE` di `src/data/constants.js`.

## Supabase: login dan sinkronisasi
1. Salin `.env.example` menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan anon key (atau publishable key) dari Project Settings → API. Jangan gunakan `service_role` di browser.
2. Jalankan isi [`supabase/schema.sql`](./supabase/schema.sql) sekali di Supabase SQL Editor untuk membuat tabel, RPC, RLS, bucket privat, dan publikasi Realtime.
3. Aktifkan Email dan Google di Authentication → Providers. Tambahkan `http://localhost:5173` serta URL produksi ke Authentication → URL Configuration.
4. Restart `npm run dev`. Tanpa konfigurasi Supabase, aplikasi tetap memakai mode demo lokal.

Autentikasi, keluarga, undangan, sinkronisasi realtime, dan lampiran menggunakan Supabase. Data keluarga baru dimulai kosong; data Firebase lama tidak dimigrasikan. Lampiran diunggah ke bucket privat `family-files`.

## Data
- `src/store/adapter.js` menyediakan penyimpanan localStorage saat Supabase tidak dikonfigurasi.
- `src/store/cloud.js` menangani penyimpanan dan sinkronisasi realtime Supabase per keluarga.
- `src/data/seed.js` adalah struktur data kosong awal.

## Struktur
- `src/pages/Welcome.jsx`: halaman pembuka dan halaman masuk/daftar
- `src/pages/Setup.jsx`: isi data pasangan, pilih profil, dan halaman Pengaturan
- `src/pages/`: Beranda, Checklist, Anggaran, Daftar Tamu, Vendor, Kalender, Moodboard, Mahar & Seserahan, Catatan Bersama, Aktivitas
- `src/components/`: komponen kaca (Glass, Modal, Toast, Confetti, dll.) dan layout
