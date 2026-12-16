# Family Hub

Dari pra-nikah sampai keluarga dengan anak. Dasar putih, aksen pink pastel, mode gelap hitam pekat, ikon ilustrasi SVG di `src/assets/icons`.

Alur: perkenalan → masuk / daftar → penyiapan keluarga → **Beranda** (planet berputar, satu pulau per modul) → modul.

## Modul
Pra-nikah · Keuangan · Goals · Operasional · Anak · Brankas · Pernikahan · Kesehatan · Rumah · Ibadah · Silsilah · Liburan · Games · Konflik · Diary.

Modul selain Pra-nikah dibangun dari definisi data di `src/data/modules.js` (`COLLECTIONS` + `MODULES`). Menambah fitur cukup menambah koleksi di sana: form, daftar, pencarian, dan pengingat ikut otomatis.

## Fitur lintas modul
Pencarian global (Ctrl/Cmd + K), pengingat 7/30 hari (jatuh tempo, ulang tahun, dokumen kedaluwarsa), feed aktivitas, persetujuan berdua, anggota keluarga dengan akses terbatas (mis. anak), kode undangan, mode gelap, responsif.

- **Dompet & kantong** (Keuangan): saldo per dompet, pindah dana, bagi pemasukan sesuai jatah, batas saldo minimum (`src/lib/finance.js`).
- **Ulasan & laporan**: setiap ringkasan modul punya ulasan (mis. "jauh dari target"); laporan mingguan/bulanan/tahunan dibuat otomatis saat periode berakhir atau disimpan manual, bisa ditinjau berdua, diberi catatan, dan diunduh sebagai HTML, PDF (cetak), atau CSV (`src/lib/insights.js`, `src/lib/reports.js`).

## Aplikasi ponsel (PWA)
Web ini bisa dipasang ke layar utama ponsel dan terbuka tanpa bilah browser. Perlu HTTPS (atau `localhost`) dan hasil `npm run build`; di `npm run dev` penyimpanan offline sengaja dimatikan.

- **Pasang**: Android/Chrome lewat tombol *Pasang aplikasi* di penyiapan atau Pengaturan → Preferensi; iPhone lewat Bagikan → *Tambah ke Layar Utama*.
- **Offline**: aplikasi tetap terbuka, tetapi data keluarga hanya dimuat saat ada internet. Data Supabase tidak pernah disimpan oleh service worker (`public/sw.js`).
- **Notifikasi** hanya muncul selama aplikasi terbuka; belum ada push dari server.
- Tag PWA di `<head>`, layar pembuka, dan daftar berkas service worker disisipkan saat build oleh `vite.config.js`. Nama, warna, dan ikon ada di `public/manifest.webmanifest` dan `public/icons/`.
- **Tombol kembali** ponsel menutup jendela / halaman teratas lewat `useBack` (`src/lib/back.js`).

## Onboarding
Percakapan di `src/pages/Onboarding.jsx`, ilustrasi dan layar pembukanya di `src/components/Story.jsx`; ikon aplikasi dibuat oleh `scripts/icons.mjs`.
1. **Perkenalan (5 slide)**, sekali per perangkat: salam & nama → tahap keluarga → semangat sesuai tahap → disetujui berdua → mulai. Bisa diputar ulang dari Pengaturan → Preferensi.
2. **Buat keluarga / gabung dengan kode**. Tautan undangan langsung tersambung.
3. **Penyiapan**, hanya untuk akun yang baru bergabung: nama keluarga, tiga modul utama (tampil paling depan di Beranda), tanggal akad, undangan pasangan, notifikasi, pasang aplikasi. Semua jawaban tersimpan sebagai data sungguhan.

Teksnya ada di `INTRO` dan `SAY`; terjemahan Inggris di bagian *Onboarding* pada `src/lib/i18n.js`.

## Menjalankan
```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # hasil di dist/
npm run build:single   # satu file HTML di dist-single/
```

## Mengganti nama aplikasi
Ubah `APP_NAME` di `src/data/constants.js`.

## Supabase: login dan sinkronisasi
1. Salin `.env.example` menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan anon key (atau publishable key) dari Project Settings → API. Jangan gunakan `service_role` di browser.
2. Jalankan isi [`supabase/schema.sql`](./supabase/schema.sql) sekali di Supabase SQL Editor untuk membuat tabel, RPC, RLS, bucket privat, dan publikasi Realtime.
3. Aktifkan Email di Authentication → Providers. Untuk Google, aktifkan provider dan isi OAuth Client ID/Secret. Authorized redirect URI di Google Cloud: `https://qlvteqlikwiwtiruruac.supabase.co/auth/v1/callback`.
4. Di Authentication → URL Configuration, izinkan `http://localhost:5173/**`, `http://127.0.0.1:5173/**`, serta URL produksi dengan `/**`. Pola ini menjaga kode undangan tetap terbawa saat redirect konfirmasi email/OAuth. Jika konfirmasi email aktif, konfirmasi email sebelum masuk.
5. Setelah login, buat keluarga baru atau gabung dengan kode undangan. Data keluarga mulai tersimpan dan tersinkron setelah akun terhubung ke keluarga.
6. Restart `npm run dev`. Aplikasi hanya berjalan dengan Supabase; tanpa konfigurasi, muncul layar "Supabase belum terhubung".

Autentikasi, keluarga, undangan, sinkronisasi realtime, dan lampiran menggunakan Supabase. Data keluarga baru dimulai kosong. Lampiran diunggah ke bucket privat `family-files`.

## Data
- `src/store/adapter.js` hanya menyimpan preferensi tampilan (tema) di perangkat.
- `src/store/cloud.js` menangani penyimpanan dan sinkronisasi realtime Supabase per keluarga.
- `src/data/seed.js` adalah struktur data kosong awal.

## Struktur
- `src/pages/Welcome.jsx`: halaman pembuka dan halaman masuk/daftar
- `src/pages/Onboarding.jsx`: perkenalan, buat / gabung keluarga, dan penyiapan
- `src/pages/Setup.jsx`: halaman Pengaturan (profil, keluarga, anggota, preferensi)
- `src/pages/`: Beranda (World), ringkasan modul, koleksi generik (`Collection.jsx`), Dompet, Laporan, dan halaman Pra-nikah (Checklist, Anggaran, Tamu, Vendor, Kalender, Moodboard, Seserahan, Catatan)
- `src/components/`: komponen kaca (Glass, Modal, Toast, Confetti, dll.) dan layout

## Keamanan
- Semua tabel memakai RLS; tulis data hanya lewat RPC `security definer` dengan `search_path` kosong. Kunci `service_role` tidak pernah dipakai di browser; `.env.local` tidak ikut di-commit.
- `save_family_state` menolak data > 20 MB, > 300 kunci, atau nama kunci tidak valid. Anggota terbatas (mis. anak) tidak bisa mengubah pengaturan, hak akses, atau menghapus koleksi, walau memanggil API langsung.
- Kode undangan dibatasi 20 percobaan per 15 menit per akun (anti tebak kode). Kolom profil dibatasi panjangnya; foto harus `data:image/…`.
- Lampiran tersimpan di bucket privat per keluarga. Hanya gambar/PDF/teks/audio/video yang dibuka di tab; jenis lain (HTML, SVG, dll.) selalu diunduh agar tidak bisa menjalankan skrip.
- Header keamanan (CSP, anti-clickjacking, HSTS, nosniff) ada di `vercel.json` (Vercel) dan `public/_headers` (Netlify / Cloudflare Pages).
- Setelah memperbarui kode, jalankan ulang `supabase/schema.sql` di SQL Editor (aman dijalankan berulang).
