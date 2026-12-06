// Terjemahan antarmuka Indonesia ⇄ English.
// Teks sumber tetap Bahasa Indonesia; saat bahasa = 'en', penerjemah DOM menukar teks
// yang cocok (persis atau lewat pola) dan mengembalikannya saat kembali ke 'id'.
// Isi yang diketik pengguna tidak ikut diterjemahkan kecuali kebetulan sama persis dengan frasa antarmuka.
import { useEffect, useState } from 'react'

const KEY = 'aw-pref-lang'
export const LANGS = [{ id: 'id', label: 'ID', name: 'Bahasa Indonesia' }, { id: 'en', label: 'EN', name: 'English' }]
export const getLang = () => { try { return JSON.parse(localStorage.getItem(KEY)) || 'id' } catch { return 'id' } }
export const locale = () => (getLang() === 'en' ? 'en-GB' : 'id-ID')

const listeners = new Set()
export function setLang(l) {
  localStorage.setItem(KEY, JSON.stringify(l))
  document.documentElement.lang = l
  apply()
  listeners.forEach((f) => f(l))
}
export function useLang() {
  const [l, set] = useState(getLang)
  useEffect(() => { listeners.add(set); return () => listeners.delete(set) }, [])
  return [l, setLang]
}

/* ── Kamus frasa persis ───────────────────────────────────────── */
const D = {
  // Umum & navigasi
  'Selamat pagi': 'Good morning', 'Selamat siang': 'Good afternoon', 'Selamat sore': 'Good evening', 'Selamat malam': 'Good night', 'dari': 'of', 'Foto atau PDF · maks': 'Photo or PDF · max',
  'Belum ada isi': 'Empty', 'Belum ada grafik': 'No chart yet', 'Muncul setelah transaksi pertama dicatat.': 'Appears after the first transaction.', 'Tidak ada yang mendesak': 'Nothing urgent', 'Perkiraan zakat mal:': 'Estimated wealth zakat:', '2,5% dari tabungan, bila mencapai nisab (85 g emas) & haul 1 tahun.': '2.5% of savings, once it reaches nisab (85 g gold) for one lunar year.',
  'Belum selesai': 'Not done', 'Belum lunas': 'Unpaid', 'Belum': 'Not yet', 'Belum dibeli': 'Not bought', 'Butuh persetujuan berdua': 'Needs both to approve', 'Tidak perlu persetujuan': 'No approval needed', 'Persetujuan berdua': 'Joint approval', 'Tulis di sini…': 'Write here…', 'Belum berangkat': 'Not departed', 'Belum dikemas': 'Not packed',
  'Profil saya': 'My profile', 'Nama lengkap': 'Full name', 'WhatsApp': 'WhatsApp', 'Kota': 'City', 'Mis. Bandung': 'e.g. Bandung', 'Tentang aku': 'About me', 'Satu kalimat tentang dirimu': 'One sentence about yourself', 'Unggah foto': 'Upload photo', 'Ganti foto': 'Change photo', 'JPG atau PNG, dipotong persegi otomatis.': 'JPG or PNG, cropped square automatically.', 'Tanggal akad': 'Ceremony date', 'Mis. Seperangkat alat salat & emas 10 g': 'e.g. Prayer set & 10 g gold', 'Data pernikahan disimpan': 'Wedding details saved', 'Keluarga': 'Family', 'Unggah logo': 'Upload logo', 'Ganti logo': 'Change logo', 'Tampil di header Dashboard.': 'Shown in the Dashboard header.', 'Alamat rumah': 'Home address', 'Jalan, kota, kode pos': 'Street, city, postcode', 'Motto keluarga': 'Family motto', 'Mis. Sakinah, mawaddah, warahmah': 'e.g. Peace, love and mercy', 'Data keluarga disimpan': 'Family details saved', 'Preferensi': 'Preferences', 'Terang': 'Light', 'Gelap': 'Dark', 'Data & akun': 'Data & account', 'Cadangkan data': 'Back up data', 'Unduh semua catatan (.json)': 'Download all records (.json)', 'Pulihkan data': 'Restore data', 'Dari file cadangan': 'From a backup file', 'Akhiri sesi di perangkat ini': 'End the session on this device', 'Tidak bisa dibatalkan': 'Cannot be undone', 'Semua catatan di semua modul akan dihapus permanen.': 'Every record in every module will be deleted permanently.', 'Cadangan diunduh': 'Backup downloaded', 'Data dipulihkan': 'Data restored', 'File cadangan tidak valid': 'Invalid backup file', 'Kirim undangan': 'Send invitation', 'Kirim lewat': 'Send via', 'Salin tautan': 'Copy link', 'Bagikan': 'Share', 'Tautan undangan disalin': 'Invite link copied', 'Batalkan': 'Cancel', 'Undang anggota': 'Invite member', 'Ubah anggota': 'Edit member', 'Akses hanya ke modul yang dipilih': 'Access to selected modules only', 'Akses penuh ke semua modul': 'Full access to every module', 'Buat & kirim': 'Create & send', 'Setelah dibuat, pilih kirim lewat WhatsApp, Email, SMS, atau Telegram.': 'After creating, send it via WhatsApp, Email, SMS or Telegram.', 'Undangan dibuat': 'Invitation created', 'Undangan dikirim lewat aplikasi pilihanmu. Penerima mendaftar dengan tautan/kode; pasangan mendapat akses penuh, anggota lain hanya modul yang kamu pilih.': 'Invitations are sent through the app you choose. Recipients sign up with the link/code; partners get full access, other members only the modules you pick.', 'Nama pasangan': 'Partner name', 'Orang tua': 'Parent', 'Mertua': 'In-law', 'Saudara': 'Sibling', 'Asisten rumah tangga': 'Housekeeper',
  'Sen': 'Mon', 'Sel': 'Tue', 'Rab': 'Wed', 'Kam': 'Thu', 'Jum': 'Fri', 'Sab': 'Sat', 'Min': 'Sun',
  'Kembali': 'Back', 'Kembali ke Dashboard': 'Back to Dashboard', 'Tambah': 'Add', 'Tambah cepat': 'Quick add', 'Ubah': 'Edit', 'Hapus': 'Delete', 'Simpan': 'Save', 'Batal': 'Cancel', 'Tutup': 'Close',
  'Lihat': 'View', 'Unduh': 'Download', 'Unduh lampiran': 'Download attachments', 'Ekspor': 'Export', 'Ekspor CSV': 'Export CSV', 'Cari': 'Search', 'Cari…': 'Search…', 'Cari (Ctrl+K)': 'Search (Ctrl+K)',
  'Cari di Family Hub': 'Search Family Hub', 'Cari di semua modul': 'Search all modules', 'Tidak ditemukan.': 'Nothing found.', 'Semua': 'All', 'Lainnya': 'Other', 'Lain-lain': 'Others', 'Lebih': 'More',
  'Memuat…': 'Loading…', 'Muat ulang': 'Reload', 'Ya': 'Yes', 'Opsional': 'Optional', 'Status': 'Status', 'Total': 'Total', 'Tersimpan': 'Saved', 'Dihapus': 'Deleted', 'Dicatat': 'Recorded',
  'Notifikasi': 'Notifications', 'Tidak ada notifikasi': 'No notifications', 'Pengingat': 'Reminders', 'Aktivitas': 'Activity', 'Menu akun': 'Account menu', 'Keluar': 'Log out', 'Masuk': 'Log in',
  'Mode gelap': 'Dark mode', 'Mode terang': 'Light mode', 'Bahasa': 'Language', 'Profil': 'Profile', 'Profil & pengaturan': 'Profile & settings', 'Pengaturan & anggota': 'Settings & members',
  'Navigasi utama': 'Main navigation', 'Navigasi bawah': 'Bottom navigation', 'Modul': 'Modules', 'Ringkasan': 'Overview', 'Beranda': 'Home', 'Tampilan': 'View', 'Akun': 'Account',
  'Ganti nama keluarga': 'Rename family', 'Nama keluarga': 'Family name', 'Nama keluarga disimpan': 'Family name saved', 'Hapus logo': 'Remove logo', 'Logo keluarga diperbarui': 'Family logo updated',
  'Pilih file gambar': 'Choose an image file', 'Gambar tidak bisa dibaca': 'Image could not be read', 'Kamu sudah keluar': 'You are logged out', 'Terlewat': 'Overdue', 'Selesai': 'Done', 'Sudah': 'Done',
  // Dashboard
  'Saldo bulan ini': 'Balance this month', 'Tabungan': 'Savings', 'Agenda 7 hari': '7-day agenda', 'Tagihan': 'Bills', 'Progres target': 'Goal progress', 'Target ibadah': 'Worship goals',
  'Belum ada tabungan': 'No savings yet', 'Semua sesuai jadwal': 'All on schedule', 'Semua lunas': 'All paid', 'Belum ada target': 'No goals yet', 'Agenda terdekat': 'Upcoming agenda',
  'Aktivitas terbaru': 'Recent activity', 'Belum ada agenda 30 hari ke depan.': 'No agenda in the next 30 days.', 'Belum ada aktivitas.': 'No activity yet.', 'Belum ada aktivitas': 'No activity yet',
  'Tidak ada agenda 7 hari ke depan. Waktunya istirahat bersama.': 'No agenda in the next 7 days. Time to rest together.',
  // Modul
  'Pra-nikah': 'Premarital', 'Keuangan': 'Finance', 'Goals': 'Goals', 'Operasional': 'Household', 'Anak': 'Kids', 'Brankas': 'Vault', 'Pernikahan': 'Marriage', 'Kesehatan': 'Health', 'Rumah': 'Home',
  'Ibadah': 'Worship', 'Silsilah': 'Family tree', 'Liburan': 'Travel', 'Games': 'Games', 'Konflik': 'Conflicts', 'Catatan Konflik': 'Conflict notes', 'Diary': 'Diary',
  'Persiapan menuju akad.': 'Preparing for the wedding.', 'Kas, tabungan, cicilan, aset.': 'Cash, savings, loans, assets.', 'Mimpi keluarga + tenggat.': 'Family dreams + deadlines.',
  'Tugas, menu, belanja, tagihan.': 'Chores, meals, shopping, bills.', 'Tumbuh kembang & sekolah.': 'Growth & school.', 'Dokumen, kontak, wasiat.': 'Documents, contacts, will.',
  'Date night & check-in.': 'Date nights & check-ins.', 'Rekam medis & obat.': 'Medical records & medicine.', 'Perawatan & kendaraan.': 'Maintenance & vehicles.', 'Target, hafalan, kajian.': 'Goals, memorization, study.',
  'Kerabat & silaturahmi.': 'Relatives & gatherings.', 'Rencana & bawaan.': 'Plans & packing.', 'Permainan & jadwal main.': 'Games & play dates.', 'Catat & selesaikan bersama.': 'Note it & solve it together.',
  'Cerita & suasana hati.': 'Stories & moods.',
  // Koleksi
  'Arus Kas': 'Cash Flow', 'Cicilan': 'Loans', 'Zakat & Sedekah': 'Zakat & Charity', 'Asuransi': 'Insurance', 'Aset': 'Assets', 'Target': 'Goals', 'Tugas Rumah': 'Chores', 'Menu': 'Meals', 'Belanja': 'Shopping',
  'Agenda': 'Agenda', 'Kehamilan': 'Pregnancy', 'Pertumbuhan': 'Growth', 'Imunisasi': 'Immunization', 'Sekolah': 'School', 'Momen': 'Moments', 'Dokumen': 'Documents', 'Kontak': 'Contacts', 'Wasiat': 'Will',
  'Date Night': 'Date Night', 'Check-in': 'Check-in', 'Hari Spesial': 'Special Days', 'Rekam Medis': 'Medical Records', 'Obat': 'Medicine', 'Perawatan': 'Maintenance', 'Inventaris': 'Inventory', 'Kendaraan': 'Vehicles',
  'Target Ibadah': 'Worship Goals', 'Hafalan': 'Memorization', 'Kajian': 'Study', 'Doa': 'Prayers', 'Arisan': 'Gatherings', 'Perjalanan': 'Trips', 'Bawaan': 'Packing', 'Koleksi': 'Collection', 'Jadwal Main': 'Play Dates', 'Harian': 'Journal',
  'Catat pemasukan & pengeluaran.': 'Record income & expenses.', 'Mulai dari dana darurat 3–6× pengeluaran.': 'Start with an emergency fund of 3–6× expenses.', 'Belum ada cicilan.': 'No loans yet.',
  'Catat zakat & sedekah.': 'Record zakat & charity.', 'Simpan polis & kartu BPJS.': 'Keep policies & BPJS cards.', 'Catat aset keluarga.': 'Record family assets.', 'Tulis satu mimpi besar keluarga.': 'Write one big family dream.',
  'Bagi tugas rumah dengan adil.': 'Share chores fairly.', 'Rencanakan menu seminggu.': 'Plan a week of meals.', 'Daftar belanja kosong.': 'Shopping list is empty.', 'Listrik, air, internet, SPP.': 'Electricity, water, internet, tuition.',
  'Belum ada agenda.': 'No agenda yet.', 'Tambah profil anak.': 'Add a child profile.', 'Kontrol, USG, dan vitamin.': 'Check-ups, ultrasounds, vitamins.', 'Berat & tinggi tiap bulan.': 'Weight & height each month.',
  'Jadwal dari buku KIA.': 'Schedule from the health book.', 'Kegiatan, rapor, dan biaya.': 'Activities, reports, fees.', 'Abadikan momen pertama si kecil.': 'Capture your little one’s firsts.',
  'Unggah KTP, KK, akta, dan lainnya.': 'Upload IDs, family card, certificates and more.', 'Dokter, keluarga, tetangga.': 'Doctors, family, neighbours.', 'Amanah & pesan untuk keluarga.': 'Trusts & messages for the family.',
  'Jadwalkan waktu berdua.': 'Schedule time together.', '15 menit seminggu untuk saling mendengar.': '15 minutes a week to listen to each other.', 'Anniversary & tanggal penting.': 'Anniversaries & important dates.',
  'Riwayat berobat & hasil lab.': 'Treatment history & lab results.', 'Jadwal obat & vitamin.': 'Medicine & vitamin schedule.', 'Servis AC, toren, dan lainnya.': 'AC service, water tank and more.', 'Barang & kartu garansi.': 'Items & warranty cards.',
  'Servis & pajak kendaraan.': 'Vehicle service & tax.', 'Tilawah, salat, puasa sunnah.': 'Recitation, prayer, voluntary fasting.', 'Progres hafalan keluarga.': 'Family memorization progress.', 'Rangkuman kajian.': 'Study summaries.',
  'Doa harian keluarga.': 'Daily family prayers.', 'Kerabat & hari istimewanya.': 'Relatives & their special days.', 'Arisan & temu keluarga.': 'Gatherings & family meetups.', 'Tujuan, tanggal, anggaran.': 'Destination, dates, budget.',
  'Biar tidak ada yang tertinggal.': 'So nothing gets left behind.', 'Permainan favorit keluarga.': 'Family favourite games.', 'Jadwal main & juaranya.': 'Play dates & winners.', 'Masalah, perasaan, kesepakatan.': 'Issue, feelings, agreement.',
  'Cerita kecil hari ini.': 'Little stories of today.',
  // Label field
  'Keterangan': 'Description', 'Jenis': 'Type', 'Kategori': 'Category', 'Nominal': 'Amount', 'Tanggal': 'Date', 'Oleh': 'By', 'Catatan': 'Notes', 'Nama': 'Name', 'Saldo': 'Balance', 'Pinjaman': 'Loan', 'Sisa': 'Remaining',
  'Per bulan': 'Monthly', 'Jatuh tempo': 'Due', 'Untuk': 'For', 'Nama polis': 'Policy name', 'Penyedia': 'Provider', 'Premi/bulan': 'Premium/month', 'Perpanjangan': 'Renewal', 'Nama aset': 'Asset name', 'Nilai': 'Value',
  'Terkumpul': 'Collected', 'Tenggat': 'Deadline', 'PJ': 'Owner', 'Tugas': 'Task', 'Dikerjakan': 'Done by', 'Frekuensi': 'Frequency', 'Hari': 'Day', 'Waktu': 'Time', 'Barang': 'Item', 'Jumlah': 'Quantity',
  'Lunas': 'Paid', 'Berulang': 'Repeats', 'Acara': 'Event', 'Jam': 'Time', 'Tempat': 'Place', 'Tanggal lahir': 'Date of birth', 'Jenis kelamin': 'Gender', 'Pemeriksaan': 'Check-up', 'Minggu ke-': 'Week', 'Hasil': 'Result',
  'Berat (kg)': 'Weight (kg)', 'Tinggi (cm)': 'Height (cm)', 'Vaksin': 'Vaccine', 'Jadwal': 'Schedule', 'Kegiatan': 'Activity', 'Biaya': 'Cost', 'Cerita': 'Story', 'Pemilik': 'Owner', 'Nomor': 'Number', 'Disimpan di': 'Stored at',
  'Berlaku s.d.': 'Valid until', 'Hubungan': 'Relationship', 'Telepon': 'Phone', 'Judul': 'Title', 'Isi': 'Content', 'Rencana': 'Plan', 'Perasaan': 'Feeling', 'Dari': 'From', 'Yang disyukuri': 'Grateful for', 'Ingin dibahas': 'To discuss',
  'Aturan pakai': 'Dosage', 'Sampai': 'Until', 'Pekerjaan': 'Job', 'Lokasi': 'Location', 'Plat nomor': 'Plate number', 'Servis': 'Service', 'Pajak s.d.': 'Tax until', 'Periode': 'Period', 'Tercapai': 'Achieved',
  'Surah / doa': 'Surah / prayer', 'Dihafal': 'Memorized', 'Total ayat': 'Total verses', 'Tema': 'Topic', 'Pemateri': 'Speaker', 'Bacaan': 'Recitation', 'Dari pihak': 'Side', 'Ulang tahun': 'Birthday', 'Iuran': 'Dues',
  'Tujuan': 'Destination', 'Berangkat': 'Departed', 'Pulang': 'Return', 'Anggaran': 'Budget', 'Penginapan': 'Stay', 'Itinerary': 'Itinerary', 'Milik': 'Belongs to', 'Dikemas': 'Packed',
  'Permainan': 'Game', 'Pemain': 'Players', 'Usia': 'Age', 'Cara main': 'How to play', 'Pemenang': 'Winner', 'Masalah': 'Issue', 'Topik': 'Topic', 'Kesepakatan': 'Agreement', 'Suasana hati': 'Mood', 'Penulis': 'Author',
  'Lampiran': 'Attachments', 'File / scan': 'File / scan', 'Struk / bukti': 'Receipt', 'Polis / kartu': 'Policy / card', 'Bukti kepemilikan': 'Proof of ownership', 'Bukti bayar': 'Payment proof',
  'Foto / akta': 'Photo / certificate', 'Foto USG / hasil': 'Ultrasound / result', 'Rapor / bukti': 'Report / proof', 'Foto': 'Photos', 'Hasil lab / resep': 'Lab result / prescription', 'Nota / garansi': 'Receipt / warranty',
  'STNK / BPKB': 'Vehicle papers', 'Nota': 'Receipt', 'Tiket / booking': 'Tickets / booking', 'Materi': 'Material',
  // Opsi
  'Pengeluaran': 'Expense', 'Pemasukan': 'Income', 'Gaji': 'Salary', 'Usaha': 'Business', 'Makan': 'Food', 'Belanja Rumah': 'Groceries', 'Transport': 'Transport', 'Pendidikan': 'Education', 'Sedekah': 'Charity', 'Hiburan': 'Entertainment',
  'Dana Darurat': 'Emergency Fund', 'Dana darurat': 'Emergency fund', 'Investasi': 'Investment', 'Pendidikan Anak': 'Kids’ Education', 'Haji/Umrah': 'Hajj/Umrah', 'Zakat Mal': 'Wealth Zakat', 'Zakat Fitrah': 'Zakat al-Fitr', 'Infak': 'Donation', 'Wakaf': 'Endowment', 'Kurban': 'Qurban',
  'Jiwa': 'Life', 'Properti': 'Property', 'Emas': 'Gold', 'Saham/Reksadana': 'Stocks/Funds', 'Harian': 'Daily', 'Mingguan': 'Weekly', 'Bulanan': 'Monthly', 'Tahunan': 'Yearly', 'Sekali': 'Once',
  'Senin': 'Monday', 'Selasa': 'Tuesday', 'Rabu': 'Wednesday', 'Kamis': 'Thursday', 'Jumat': 'Friday', 'Sabtu': 'Saturday', 'Minggu': 'Sunday', 'Sarapan': 'Breakfast', 'Makan siang': 'Lunch', 'Makan malam': 'Dinner',
  'Laki-laki': 'Male', 'Perempuan': 'Female', 'Akta Lahir': 'Birth Certificate', 'Buku Nikah': 'Marriage Book', 'Paspor': 'Passport', 'Sertifikat': 'Certificate', 'Ijazah': 'Diploma', 'Polis': 'Policy',
  'Sangat baik': 'Great', 'Baik': 'Good', 'Biasa': 'Okay', 'Lelah': 'Tired', 'Berat': 'Hard', 'Senang': 'Happy', 'Bersyukur': 'Grateful', 'Sedih': 'Sad', 'Kesal': 'Upset', 'Kontrol': 'Check-up', 'Lab': 'Lab',
  'Rawat Inap': 'Inpatient', 'Gigi': 'Dental', 'Mata': 'Eyes', 'Ramadan': 'Ramadan', 'Papan': 'Board', 'Kartu': 'Cards', 'Tebak-tebakan': 'Guessing', 'Luar ruangan': 'Outdoor', 'Edukasi': 'Educational', 'Digital': 'Digital',
  'Komunikasi': 'Communication', 'Pengasuhan': 'Parenting', 'Keluarga besar': 'Extended family', 'Pekerjaan rumah': 'Housework', 'Waktu bersama': 'Time together', 'Berdua': 'Both',
  // Pra-nikah
  'Persiapan Pra-nikah': 'Wedding Preparation', 'Checklist': 'Checklist', 'Tamu': 'Guests', 'Vendor': 'Vendors', 'Kalender': 'Calendar', 'Moodboard': 'Moodboard', 'Seserahan': 'Gifts', 'Mahar': 'Dowry',
  'Menuju akad': 'Until the wedding', 'Persiapan': 'Preparation', 'Tamu hadir': 'Guests attending', 'Tanggal belum diatur': 'Date not set', 'Belum ada tugas': 'No tasks yet', 'Belum diatur': 'Not set',
  'Atur tanggal pernikahan untuk hitung mundur': 'Set the wedding date to start the countdown', 'Tugas minggu ini': 'This week’s tasks', 'Jadwal terdekat': 'Upcoming schedule', 'Doa & kutipan hari ini': 'Today’s prayer & quote',
  'Aktivitas pra-nikah': 'Premarital activity', 'Belum ada jadwal.': 'No schedule yet.', 'Belum ada tugas.': 'No tasks yet.', 'Belum mulai': 'Not started', 'Belum Mulai': 'Not Started', 'Sedang proses': 'In progress', 'Proses': 'In progress',
  'Terlambat': 'Late', 'Menunggu dikerjakan': 'Waiting', 'Dikerjakan sekarang': 'In progress now', 'Semua tepat waktu': 'All on time', 'Lewat tenggat': 'Past due', 'Total anggaran': 'Total budget', 'Terpakai': 'Spent', 'Kontribusi': 'Contribution',
  'Masih aman': 'Still on track', 'Melebihi anggaran': 'Over budget', 'Atur total dulu': 'Set a total first', 'Rencana keseluruhan': 'Overall plan', 'Alokasi anggaran': 'Budget allocation', 'Per kategori': 'By category',
  'Rencana vs realisasi': 'Plan vs actual', 'Transaksi': 'Transactions', 'Atur': 'Set', 'Atur Anggaran': 'Set Budget', 'Catat Transaksi': 'Add Transaction', 'Catat transaksi': 'Add transaction', 'Belum ada transaksi': 'No transactions yet',
  'Belum ada angka': 'No figures yet', 'Alokasi belum diatur. Tentukan total & pembagian per kategori.': 'No allocation yet. Set a total & split by category.', 'Catat setiap DP dan pelunasan.': 'Record every deposit and final payment.',
  'Grafik muncul setelah alokasi atau transaksi pertama dicatat.': 'The chart appears after the first allocation or transaction.', 'Semua kategori': 'All categories', 'Venue': 'Venue', 'Katering': 'Catering', 'Busana': 'Attire', 'Dekorasi': 'Decoration', 'Dokumentasi': 'Photo & video', 'Undangan': 'Invitations', 'Cincin': 'Rings',
  'Tamu Baru': 'New Guest', 'Tambah tamu': 'Add guest', 'Cari nama atau nomor…': 'Search name or number…', 'Tidak ada tamu yang cocok': 'No matching guests', 'Ubah filter atau tambahkan tamu baru.': 'Change the filter or add a new guest.', 'Semua RSVP': 'All RSVPs',
  'Total vendor': 'Total vendors', 'Survei & nego': 'Survey & negotiation', 'Dibooking': 'Booked', 'Nilai booking': 'Booking value', 'Masih dipertimbangkan': 'Still considering', 'Total harga vendor terpilih': 'Total of chosen vendors',
  'Vendor Baru': 'New Vendor', 'Tambah vendor': 'Add vendor', 'Belum ada vendor': 'No vendors yet', 'Catat vendor yang sedang kalian survei.': 'Record the vendors you are surveying.', 'Bandingkan Vendor': 'Compare Vendors', 'Simpan, nilai, bandingkan': 'Save, rate, compare',
  'Semua jadwal': 'All schedules', 'Bulan ini': 'This month', '7 hari ke depan': 'Next 7 days', 'Berikutnya': 'Next', 'Tercatat di kalender': 'In the calendar', 'Jadwal Baru': 'New Event', 'Tidak ada jadwal': 'No schedule',
  'Hari yang tenang. Mau tambahkan sesuatu?': 'A quiet day. Add something?', 'Fitting, vendor, akad, resepsi': 'Fittings, vendors, ceremony, reception', 'Bulan berikutnya': 'Next month', 'Bulan sebelumnya': 'Previous month',
  'Inspirasi': 'Inspiration', 'Disukai berdua': 'Liked by both', 'Tag terpakai': 'Tags used', 'Tersimpan di papan': 'Saved on the board', 'Kalian kompak': 'You’re in sync', 'Yang kamu sukai': 'Your likes', 'Kategori inspirasi': 'Inspiration categories',
  'Tambah Inspirasi': 'Add Inspiration', 'Tambah inspirasi': 'Add inspiration', 'Belum ada inspirasi di sini': 'No inspiration here yet', 'Simpan gambar yang bikin kalian berdua berbinar.': 'Save images that make you both smile.', 'Dekorasi, gaun, kue, warna': 'Decor, dresses, cakes, colours',
  'Mahar & barang seserahan': 'Dowry & wedding gifts', 'Total estimasi': 'Estimated total', 'Sudah dibeli': 'Bought', 'Sisa belanja': 'Left to buy', 'Barang Baru': 'New Item', 'Tambah barang': 'Add item', 'Daftar masih kosong': 'The list is empty', 'Mulai catat mahar dan isi seserahan.': 'Start listing the dowry and gifts.',
  'Semua catatan': 'All notes', 'Ide': 'Ideas', 'Pesan pasangan': 'Partner messages', 'Penting': 'Important', 'Ide persiapan': 'Preparation ideas', 'Untuk satu sama lain': 'For each other', 'Jangan sampai lupa': 'Don’t forget',
  'Ide, pesan, hal penting': 'Ideas, messages, essentials', 'Tulis catatan…': 'Write a note…', 'Tempel catatan': 'Pin note', 'Papan masih kosong': 'The board is empty', 'Tempel ide pertama kalian di sini.': 'Pin your first idea here.', 'Pesan untuk Pasangan': 'Message for Partner',
  'Tugas Baru': 'New Task', 'Tambah tugas': 'Add task', 'Mulai catat langkah persiapan kalian.': 'Start listing your preparation steps.', 'List': 'List', 'Kanban': 'Kanban', 'Pasangan': 'Partner',
  // Profil
  'Profil & pernikahan': 'Profile & wedding', 'Nama kamu': 'Your name', 'Peran kamu': 'Your role', 'Tanggal pernikahan / akad': 'Wedding date', 'Jam akad': 'Ceremony time', 'Tempat akad': 'Ceremony venue', 'Tempat resepsi': 'Reception venue',
  'Simpan profil': 'Save profile', 'Profil disimpan': 'Profile saved', 'Hapus semua data': 'Delete all data', 'Mengosongkan semua catatan di semua modul. Tidak bisa dibatalkan.': 'Clears every record in every module. This cannot be undone.',
  'Ya, hapus semuanya': 'Yes, delete everything', 'Anggota keluarga': 'Family members', 'Undang': 'Invite', 'Undang anak': 'Invite child', 'Undang pasangan': 'Invite partner', 'Undang anak / keluarga': 'Invite child / family',
  'Akun pemilik dibuat': 'Owner account created', 'Lengkapi profil': 'Complete profile', 'Boleh diisi nanti': 'Can be filled later', 'Batalkan undangan': 'Cancel invitation', 'Kirim via WhatsApp': 'Send via WhatsApp',
  'Kode undangan': 'Invite code', 'Kode undangan disalin': 'Invite code copied', 'Menunggu': 'Pending', 'Bergabung': 'Joined', 'Gabung': 'Join', 'Gabung keluarga': 'Join family', 'Peran': 'Role', 'Modul yang boleh dibuka': 'Modules they can open',
  'Calon Suami': 'Groom-to-be', 'Calon Istri': 'Bride-to-be', 'Suami': 'Husband', 'Istri': 'Wife', 'Calon Pengantin Wanita': 'Bride-to-be', 'Calon Pengantin Pria': 'Groom-to-be',
  'Yang diundang membuat akun sendiri lalu memasukkan kode. Pasangan mendapat akses penuh; anak & keluarga hanya modul yang kamu pilih.': 'Invitees create their own account and enter the code. Partners get full access; children & family only the modules you choose.',
  // Lampiran & hapus
  'Klik atau seret file ke sini': 'Click or drop files here', 'Menyimpan…': 'Saving…', 'Hapus data?': 'Delete this item?', 'File tidak ditemukan di perangkat ini': 'File not found on this device', 'Gagal menyimpan file': 'Could not save the file',
  'Tidak ada yang mendesak.': 'Nothing urgent.', 'Pengingat 30 hari': '30-day reminders', 'Arus kas 6 bulan': '6-month cash flow', 'Kesehatan keuangan': 'Financial health', 'Kekayaan bersih': 'Net worth', 'Sisa cicilan': 'Remaining loans',
  'Grafik muncul setelah transaksi pertama dicatat di Arus Kas.': 'The chart appears after the first Cash Flow entry.', 'Pemasukan bulan ini': 'Income this month', 'Pengeluaran bulan ini': 'Expenses this month', 'Selisih': 'Difference',
}

/* ── Pola dinamis ─────────────────────────────────────────────── */
const UNIT = { catatan: ['note', 'notes'], tugas: ['task', 'tasks'], transaksi: ['transaction', 'transactions'], undangan: ['invitation', 'invitations'], vendor: ['vendor', 'vendors'], jadwal: ['event', 'events'], inspirasi: ['inspiration', 'inspirations'], barang: ['item', 'items'], hari: ['day', 'days'], orang: ['person', 'people'], dokumen: ['document', 'documents'], kontak: ['contact', 'contacts'], wasiat: ['will', 'wills'], tabungan: ['saving', 'savings'], cicilan: ['loan', 'loans'], polis: ['policy', 'policies'], aset: ['asset', 'assets'], target: ['goal', 'goals'], menu: ['meal', 'meals'], tagihan: ['bill', 'bills'], acara: ['event', 'events'], agenda: ['agenda', 'agenda'], anak: ['child', 'children'], momen: ['moment', 'moments'], obat: ['medicine', 'medicines'], perawatan: ['task', 'tasks'], kendaraan: ['vehicle', 'vehicles'], hafalan: ['surah', 'surahs'], kajian: ['study', 'studies'], doa: ['prayer', 'prayers'], kerabat: ['relative', 'relatives'], perjalanan: ['trip', 'trips'], permainan: ['game', 'games'], sesi: ['session', 'sessions'], konflik: ['conflict', 'conflicts'], rencana: ['plan', 'plans'], tanggal: ['date', 'dates'], pengukuran: ['measurement', 'measurements'], imunisasi: ['vaccine', 'vaccines'], 'rekam medis': ['record', 'records'], 'check-in': ['check-in', 'check-ins'] }
const unit = (n, u) => { const x = UNIT[u]; return x ? (Number(n) === 1 ? x[0] : x[1]) : u }
const GREET = { 'Selamat pagi': 'Good morning', 'Selamat siang': 'Good afternoon', 'Selamat sore': 'Good evening', 'Selamat malam': 'Good night' }
const P = [
  [/^(\d+) (catatan|tugas|transaksi|undangan|vendor|jadwal|inspirasi|barang|hari|orang|dokumen|kontak|wasiat|tabungan|cicilan|polis|aset|target|menu|tagihan|acara|agenda|anak|momen|obat|perawatan|kendaraan|hafalan|kajian|doa|kerabat|perjalanan|permainan|sesi|konflik|rencana|tanggal|pengukuran|imunisasi|rekam medis|check-in)$/, (m) => `${m[1]} ${unit(m[1], m[2])}`],
  [/^Belum ada (.+)$/, (m) => `No ${UNIT[m[1]] ? UNIT[m[1]][1] : tr(m[1]) ?? m[1]} yet`],
  [/^Tambah (.+)$/, (m) => `Add ${UNIT[m[1]]?.[0] ?? tr(m[1])?.toLowerCase() ?? m[1]}`],
  [/^Ubah (.+)$/, (m) => `Edit ${UNIT[m[1]]?.[0] ?? m[1]}`],
  [/^(\d+) modul · (.+)$/, (m) => `${m[1]} modules · ${tr(m[2]) ?? m[2]}`],
  [/^Nama pasangan \((.+)\)$/, (m) => `Partner name (${(tr(m[1][0].toUpperCase() + m[1].slice(1)) ?? m[1]).toLowerCase()})`],
  [/^Untuk (.+) · kode (.+)$/, (m) => `For ${m[1]} · code ${m[2]}`],
  [/^Modul yang boleh dibuka · (\d+)$/, (m) => `Allowed modules · ${m[1]}`],
  [/^(.+) · (\d+) modul$/, (m) => `${tr(m[1]) ?? m[1]} · ${m[2]} modules`],
  [/^(\d+) dari (\d+) tugas$/, (m) => `${m[1]} of ${m[2]} tasks`],
  [/^(\d+) dari (\d+) selesai$/, (m) => `${m[1]} of ${m[2]} done`],
  [/^Dari (\d+) orang$/, (m) => `Of ${m[1]} people`],
  [/^Dibooking dari (\d+)$/, (m) => `Booked of ${m[1]}`],
  [/^Dibeli dari (\d+) barang$/, (m) => `Bought of ${m[1]} items`],
  [/^(Selamat (?:pagi|siang|sore|malam)), (.+)$/, (m) => `${GREET[m[1]]}, ${m[2]}`],
  [/^Assalamu.alaikum, (.+)$/, (m) => `Assalamu’alaikum, ${m[1]}`],
  [/^Masuk (.+) · Keluar (.+)$/, (m) => `In ${m[1]} · Out ${m[2]}`],
  [/^Masuk sebagai (.+)$/, (m) => `Signed in as ${m[1]}`],
  [/^Ada (\d+) agenda dalam 7 hari ke depan(?:, (\d+) terlewat)?\.$/, (m) => `${m[1]} agenda item${m[1] === '1' ? '' : 's'} in the next 7 days${m[2] ? `, ${m[2]} overdue` : ''}.`],
  [/^(\d+) terlewat$/, (m) => `${m[1]} overdue`],
  [/^(\d+) belum selesai$/, (m) => `${m[1]} not done`],
  [/^(.+) · (\d+) belum selesai$/, (m) => `${m[1]} · ${m[2]} not done`],
  [/^(\d+) (\w+(?: \w+)?) · (.+)$/, (m) => `${m[1]} ${unit(m[1], m[2])} · ${m[3]}`],
  [/^(\d+) undangan · (\d+) orang · (\d+) hadir$/, (m) => `${m[1]} invitations · ${m[2]} people · ${m[3]} attending`],
  [/^(\d+) undangan · (\d+) hadir$/, (m) => `${m[1]} invitations · ${m[2]} attending`],
  [/^(\d+) target keluarga$/, (m) => `${m[1]} family goals`],
  [/^(\d+) target ibadah$/, (m) => `${m[1]} worship goals`],
  [/^(\d+) pos tabungan$/, (m) => `${m[1]} savings`],
  [/^Belum dibayar · (.+)$/, (m) => `Unpaid · ${m[1]}`],
  [/^Terpakai dari (.+)$/, (m) => `Spent of ${m[1]}`],
  [/^(\d+) kategori$/, (m) => `${m[1]} categories`],
  [/^(\d+) sudah lunas$/, (m) => `${m[1]} fully paid`],
  [/^(\d+) disematkan$/, (m) => `${m[1]} pinned`],
  [/^(\d+) barang lagi$/, (m) => `${m[1]} more items`],
  [/^(\d+)% terbeli$/, (m) => `${m[1]}% bought`],
  [/^(\d+)% dari anggaran$/, (m) => `${m[1]}% of budget`],
  [/^Favorit (.+)$/, (m) => `${m[1]}’s favourites`],
  [/^(.+) ditambahkan$/, (m) => `${tr(m[1]) ?? m[1]} added`],
  [/^Cari (.+)…$/, (m) => `Search ${UNIT[m[1]]?.[1] ?? m[1]}…`],
  [/^Foto atau PDF · maks (.+) per file$/, (m) => `Photo or PDF · max ${m[1]} per file`],
  [/^“(.+)” beserta lampirannya akan dihapus permanen\.$/, (m) => `“${m[1]}” and its attachments will be deleted permanently.`],
  [/^baru saja$/, () => 'just now'],
  [/^(\d+) (menit|jam|hari) lalu$/, (m) => `${m[1]} ${{ menit: 'min', jam: 'h', hari: 'd' }[m[2]]} ago`],
  [/^kemarin$/, () => 'yesterday'],
]

function tr(s) {
  if (s in D) return D[s]
  for (const [re, fn] of P) { const m = s.match(re); if (m) return fn(m) }
  return null
}
export const t = (s) => (getLang() === 'en' ? tr(s) ?? s : s)

/* ── Penerjemah DOM ──────────────────────────────────────────── */
const ORIG = new WeakMap() // Text node → teks asli
const ATTR = ['placeholder', 'aria-label', 'title']
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT'])
let busy = false

function doText(node) {
  if (node.parentElement?.closest('[translate="no"]')) return
  const cur = node.nodeValue
  const prev = ORIG.get(node)
  // React mengganti isi → simpan sebagai asli yang baru
  const orig = prev && (cur === prev.out) ? prev.src : cur
  if (getLang() !== 'en') { if (prev && cur === prev.out) node.nodeValue = prev.src; ORIG.delete(node); return }
  // <option> tanpa value: kunci value ke teks asli agar data tidak ikut berubah bahasa
  const par = node.parentNode
  if (par?.tagName === 'OPTION' && !par.hasAttribute('value')) par.setAttribute('value', orig)
  const trimmed = orig.trim()
  if (!trimmed || !/[A-Za-z]/.test(trimmed)) return
  const out = tr(trimmed)
  if (out == null) { ORIG.delete(node); return }
  const full = orig.replace(trimmed, out)
  ORIG.set(node, { src: orig, out: full })
  if (cur !== full) node.nodeValue = full
}
function doEl(el) {
  for (const a of ATTR) {
    if (!el.hasAttribute(a)) continue
    const key = `data-i18n-${a}`
    const cur = el.getAttribute(a)
    const src0 = el.getAttribute(key)
    const src = src0 != null && cur === tr(src0) ? src0 : cur
    if (getLang() !== 'en') {
      if (src0 != null) { if (cur === tr(src0)) el.setAttribute(a, src0); el.removeAttribute(key) }
      continue
    }
    const o = tr(src)
    if (o != null) { el.setAttribute(key, src); if (cur !== o) el.setAttribute(a, o) }
    else if (src0 != null) el.removeAttribute(key)
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root)
  if (root.nodeType !== 1 || SKIP.has(root.tagName) && root.tagName !== 'SELECT') return
  doEl(root)
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === 1 && (n.getAttribute('translate') === 'no' || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'TEXTAREA' || n.isContentEditable) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  })
  let n
  while ((n = it.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n)
}
export function apply() {
  if (!document.body) return
  busy = true
  try { walk(document.body) } finally { busy = false }
}
let started = false
export function startTranslator() {
  if (started) return
  started = true
  document.documentElement.lang = getLang()
  const mo = new MutationObserver((list) => {
    if (busy || getLang() !== 'en') return
    busy = true
    try {
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target)
        else if (m.type === 'attributes') doEl(m.target)
        else m.addedNodes.forEach(walk)
      }
    } finally { busy = false }
  })
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR })
  apply()
}
