import {
  Wallet, PiggyBank, CreditCard, HandHeart, ShieldCheck, Landmark, Target, Brush, UtensilsCrossed, ShoppingBasket,
  ReceiptText, CalendarDays, Baby, Stethoscope, Ruler, Syringe, School, Star, FileText, Phone, ScrollText, Heart,
  MessageCircleHeart, CalendarHeart, Activity, Pill, Wrench, Boxes, Car, BookOpen, BookMarked, Sparkles, Users, Coins, Plane, Luggage, Gamepad2, Trophy, Handshake, NotebookPen,
} from 'lucide-react'
import premarital from '../assets/icons/premarital.svg'
import finance from '../assets/icons/finance.svg'
import goals from '../assets/icons/goals.svg'
import operations from '../assets/icons/operations.svg'
import kids from '../assets/icons/kids.svg'
import vault from '../assets/icons/vault.svg'
import marriage from '../assets/icons/marriage.svg'
import health from '../assets/icons/health.svg'
import home from '../assets/icons/home.svg'
import faith from '../assets/icons/faith.svg'
import circle from '../assets/icons/circle.svg'
import travel from '../assets/icons/travel.svg'
import games from '../assets/icons/games.svg'
import conflict from '../assets/icons/conflict.svg'
import diary from '../assets/icons/diary.svg'
import world from '../assets/icons/world.png'

export const WORLD_ICON = world

const opt = (...a) => a
const WEEKDAYS = opt('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu')

/* ── Definisi koleksi (dipakai mesin halaman generik) ──────────────────
 * fields: { k, label, type, options?, req?, wide? }
 *   type: text | textarea | number | money | date | time | select | who | bool | child | tel | files
 * primary: kunci judul · date: tanggal untuk urutan & pengingat · done: kunci boolean centang
 * amount: kunci nominal untuk dijumlah · progress: [kunciSaatIni, kunciTarget]
 */
export const COLLECTIONS = {
  // Keuangan
  fin_tx: { title: 'Arus Kas', singular: 'transaksi', icon: Wallet, primary: 'title', date: 'date', amount: 'amount',
    fields: [{ k: 'title', label: 'Keterangan', type: 'text', req: true }, { k: 'type', label: 'Jenis', type: 'select', options: opt('Pengeluaran', 'Pemasukan') },
      { k: 'category', label: 'Kategori', type: 'select', options: opt('Gaji', 'Usaha', 'Makan', 'Belanja Rumah', 'Transport', 'Tagihan', 'Pendidikan', 'Kesehatan', 'Sedekah', 'Hiburan', 'Lainnya') },
      { k: 'amount', label: 'Nominal', type: 'money', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'who', label: 'Oleh', type: 'who' }, { k: 'note', label: 'Catatan', type: 'textarea', wide: true }, { k: 'files', label: 'Struk / bukti', type: 'files' }],
    empty: 'Catat pemasukan & pengeluaran.' },
  fin_accounts: { title: 'Tabungan', singular: 'tabungan', icon: PiggyBank, primary: 'name', amount: 'balance', progress: ['balance', 'target'],
    fields: [{ k: 'name', label: 'Nama', type: 'text', req: true }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('Dana Darurat', 'Tabungan', 'Investasi', 'Pendidikan Anak', 'Haji/Umrah') },
      { k: 'balance', label: 'Saldo', type: 'money' }, { k: 'target', label: 'Target', type: 'money' }],
    empty: 'Mulai dari dana darurat 3–6× pengeluaran.' },
  fin_debts: { title: 'Cicilan', singular: 'cicilan', icon: CreditCard, primary: 'name', date: 'due', amount: 'remaining',
    fields: [{ k: 'name', label: 'Nama', type: 'text', req: true }, { k: 'total', label: 'Pinjaman', type: 'money' }, { k: 'remaining', label: 'Sisa', type: 'money' },
      { k: 'monthly', label: 'Per bulan', type: 'money' }, { k: 'due', label: 'Jatuh tempo', type: 'date' }],
    empty: 'Belum ada cicilan.' },
  fin_zis: { title: 'Zakat & Sedekah', singular: 'catatan', icon: HandHeart, primary: 'title', date: 'date', amount: 'amount',
    fields: [{ k: 'title', label: 'Untuk', type: 'text', req: true }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('Zakat Mal', 'Zakat Fitrah', 'Sedekah', 'Infak', 'Wakaf', 'Kurban') },
      { k: 'amount', label: 'Nominal', type: 'money' }, { k: 'date', label: 'Tanggal', type: 'date' }],
    empty: 'Catat zakat & sedekah.' },
  fin_insurance: { title: 'Asuransi', singular: 'polis', icon: ShieldCheck, primary: 'name', date: 'renew', amount: 'premium',
    fields: [{ k: 'name', label: 'Nama polis', type: 'text', req: true }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('Kesehatan', 'Jiwa', 'BPJS', 'Kendaraan', 'Rumah', 'Pendidikan') },
      { k: 'provider', label: 'Penyedia', type: 'text' }, { k: 'premium', label: 'Premi/bulan', type: 'money' }, { k: 'renew', label: 'Perpanjangan', type: 'date' }, { k: 'files', label: 'Polis / kartu', type: 'files' }],
    empty: 'Simpan polis & kartu BPJS.' },
  fin_assets: { title: 'Aset', singular: 'aset', icon: Landmark, primary: 'name', amount: 'value',
    fields: [{ k: 'name', label: 'Nama aset', type: 'text', req: true }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('Properti', 'Kendaraan', 'Emas', 'Saham/Reksadana', 'Lainnya') }, { k: 'value', label: 'Nilai', type: 'money' }, { k: 'files', label: 'Bukti kepemilikan', type: 'files' }],
    empty: 'Catat aset keluarga.' },
  // Goals
  goals: { title: 'Target', singular: 'target', icon: Target, primary: 'title', date: 'deadline', progress: ['current', 'target'],
    fields: [{ k: 'title', label: 'Target', type: 'text', req: true }, { k: 'category', label: 'Kategori', type: 'select', options: opt('Rumah', 'Kendaraan', 'Pendidikan', 'Haji/Umrah', 'Liburan', 'Usaha', 'Lainnya') },
      { k: 'target', label: 'Target', type: 'money' }, { k: 'current', label: 'Terkumpul', type: 'money' }, { k: 'deadline', label: 'Tenggat', type: 'date' }, { k: 'who', label: 'PJ', type: 'who' }],
    empty: 'Tulis satu mimpi besar keluarga.' },
  // Operasional
  chores: { title: 'Tugas Rumah', singular: 'tugas', icon: Brush, primary: 'title', done: 'done',
    fields: [{ k: 'title', label: 'Tugas', type: 'text', req: true }, { k: 'who', label: 'Dikerjakan', type: 'who' }, { k: 'freq', label: 'Frekuensi', type: 'select', options: opt('Harian', 'Mingguan', 'Bulanan') }, { k: 'day', label: 'Hari', type: 'select', options: WEEKDAYS }, { k: 'done', label: 'Selesai', type: 'bool' }],
    empty: 'Bagi tugas rumah dengan adil.' },
  meals: { title: 'Menu', singular: 'menu', icon: UtensilsCrossed, primary: 'menu',
    fields: [{ k: 'day', label: 'Hari', type: 'select', options: WEEKDAYS }, { k: 'meal', label: 'Waktu', type: 'select', options: opt('Sarapan', 'Makan siang', 'Makan malam') }, { k: 'menu', label: 'Menu', type: 'text', req: true }],
    empty: 'Rencanakan menu seminggu.' },
  groceries: { title: 'Belanja', singular: 'barang', icon: ShoppingBasket, primary: 'item', done: 'bought',
    fields: [{ k: 'item', label: 'Barang', type: 'text', req: true }, { k: 'qty', label: 'Jumlah', type: 'text' }, { k: 'bought', label: 'Sudah dibeli', type: 'bool' }],
    empty: 'Daftar belanja kosong.' },
  bills: { title: 'Tagihan', singular: 'tagihan', icon: ReceiptText, primary: 'name', date: 'due', amount: 'amount', done: 'paid',
    fields: [{ k: 'name', label: 'Tagihan', type: 'text', req: true }, { k: 'amount', label: 'Nominal', type: 'money' }, { k: 'due', label: 'Jatuh tempo', type: 'date' }, { k: 'repeat', label: 'Berulang', type: 'select', options: opt('Bulanan', 'Tahunan', 'Sekali') }, { k: 'paid', label: 'Lunas', type: 'bool' }, { k: 'files', label: 'Bukti bayar', type: 'files' }],
    empty: 'Listrik, air, internet, SPP.' },
  family_events: { title: 'Agenda', singular: 'acara', icon: CalendarDays, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Acara', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'time', label: 'Jam', type: 'time' }, { k: 'who', label: 'Untuk', type: 'who' }, { k: 'location', label: 'Tempat', type: 'text' }],
    empty: 'Belum ada agenda.' },
  // Anak
  children: { title: 'Profil', singular: 'anak', icon: Baby, primary: 'name', date: 'birth',
    fields: [{ k: 'name', label: 'Nama', type: 'text', req: true }, { k: 'birth', label: 'Tanggal lahir', type: 'date' }, { k: 'gender', label: 'Jenis kelamin', type: 'select', options: opt('Laki-laki', 'Perempuan') }, { k: 'note', label: 'Catatan', type: 'textarea', wide: true }, { k: 'files', label: 'Foto / akta', type: 'files' }],
    empty: 'Tambah profil anak.' },
  pregnancy: { title: 'Kehamilan', singular: 'catatan', icon: Stethoscope, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Pemeriksaan', type: 'text', req: true }, { k: 'week', label: 'Minggu ke-', type: 'number' }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'note', label: 'Hasil', type: 'textarea', wide: true }, { k: 'files', label: 'Foto USG / hasil', type: 'files' }],
    empty: 'Kontrol, USG, dan vitamin.' },
  growth: { title: 'Pertumbuhan', singular: 'pengukuran', icon: Ruler, primary: 'child', date: 'date',
    fields: [{ k: 'child', label: 'Anak', type: 'child', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'weight', label: 'Berat (kg)', type: 'number' }, { k: 'height', label: 'Tinggi (cm)', type: 'number' }],
    empty: 'Berat & tinggi tiap bulan.' },
  immunization: { title: 'Imunisasi', singular: 'imunisasi', icon: Syringe, primary: 'vaccine', date: 'date', done: 'done',
    fields: [{ k: 'vaccine', label: 'Vaksin', type: 'text', req: true }, { k: 'child', label: 'Anak', type: 'child' }, { k: 'date', label: 'Jadwal', type: 'date' }, { k: 'done', label: 'Sudah', type: 'bool' }],
    empty: 'Jadwal dari buku KIA.' },
  school: { title: 'Sekolah', singular: 'catatan', icon: School, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Kegiatan', type: 'text', req: true }, { k: 'child', label: 'Anak', type: 'child' }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'amount', label: 'Biaya', type: 'money' }, { k: 'files', label: 'Rapor / bukti', type: 'files' }],
    empty: 'Kegiatan, rapor, dan biaya.' },
  milestones: { title: 'Momen', singular: 'momen', icon: Star, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Momen', type: 'text', req: true }, { k: 'child', label: 'Anak', type: 'child' }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'note', label: 'Cerita', type: 'textarea', wide: true }, { k: 'files', label: 'Foto', type: 'files' }],
    empty: 'Abadikan momen pertama si kecil.' },
  // Brankas
  documents: { title: 'Dokumen', singular: 'dokumen', icon: FileText, primary: 'name', date: 'expiry',
    fields: [{ k: 'name', label: 'Dokumen', type: 'text', req: true }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('KTP', 'KK', 'Akta Lahir', 'Buku Nikah', 'Paspor', 'SIM', 'BPJS', 'Polis', 'Sertifikat', 'Ijazah', 'Lainnya') },
      { k: 'holder', label: 'Pemilik', type: 'text' }, { k: 'number', label: 'Nomor', type: 'text' }, { k: 'location', label: 'Disimpan di', type: 'text' }, { k: 'expiry', label: 'Berlaku s.d.', type: 'date' }, { k: 'files', label: 'File / scan', type: 'files' }],
    empty: 'Unggah KTP, KK, akta, dan lainnya.' },
  contacts: { title: 'Kontak', singular: 'kontak', icon: Phone, primary: 'name',
    fields: [{ k: 'name', label: 'Nama', type: 'text', req: true }, { k: 'relation', label: 'Hubungan', type: 'text' }, { k: 'phone', label: 'Telepon', type: 'tel' }, { k: 'note', label: 'Catatan', type: 'text' }],
    empty: 'Dokter, keluarga, tetangga.' },
  legacy: { title: 'Wasiat', singular: 'wasiat', icon: ScrollText, primary: 'title',
    fields: [{ k: 'title', label: 'Judul', type: 'text', req: true }, { k: 'content', label: 'Isi', type: 'textarea', wide: true }, { k: 'files', label: 'Dokumen', type: 'files' }],
    empty: 'Amanah & pesan untuk keluarga.' },
  // Pernikahan
  date_nights: { title: 'Date Night', singular: 'rencana', icon: Heart, primary: 'title', date: 'date', done: 'done',
    fields: [{ k: 'title', label: 'Rencana', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'place', label: 'Tempat', type: 'text' }, { k: 'done', label: 'Sudah', type: 'bool' }],
    empty: 'Jadwalkan waktu berdua.' },
  checkins: { title: 'Check-in', singular: 'check-in', icon: MessageCircleHeart, primary: 'grateful', date: 'date',
    fields: [{ k: 'date', label: 'Tanggal', type: 'date' }, { k: 'mood', label: 'Perasaan', type: 'select', options: opt('Sangat baik', 'Baik', 'Biasa', 'Lelah', 'Berat') }, { k: 'who', label: 'Dari', type: 'who' },
      { k: 'grateful', label: 'Yang disyukuri', type: 'textarea', wide: true, req: true }, { k: 'discuss', label: 'Ingin dibahas', type: 'textarea', wide: true }],
    empty: '15 menit seminggu untuk saling mendengar.' },
  anniversaries: { title: 'Hari Spesial', singular: 'tanggal', icon: CalendarHeart, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Hari', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }],
    empty: 'Anniversary & tanggal penting.' },
  // Kesehatan
  health_records: { title: 'Rekam Medis', singular: 'rekam medis', icon: Activity, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Catatan', type: 'text', req: true }, { k: 'person', label: 'Untuk', type: 'text' }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('Kontrol', 'Lab', 'Rawat Inap', 'Gigi', 'Mata', 'Lainnya') }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'note', label: 'Hasil', type: 'textarea', wide: true }, { k: 'files', label: 'Hasil lab / resep', type: 'files' }],
    empty: 'Riwayat berobat & hasil lab.' },
  medications: { title: 'Obat', singular: 'obat', icon: Pill, primary: 'name', date: 'until',
    fields: [{ k: 'name', label: 'Obat', type: 'text', req: true }, { k: 'person', label: 'Untuk', type: 'text' }, { k: 'schedule', label: 'Aturan pakai', type: 'text' }, { k: 'until', label: 'Sampai', type: 'date' }],
    empty: 'Jadwal obat & vitamin.' },
  // Rumah
  maintenance: { title: 'Perawatan', singular: 'perawatan', icon: Wrench, primary: 'title', date: 'date', amount: 'cost', done: 'done',
    fields: [{ k: 'title', label: 'Pekerjaan', type: 'text', req: true }, { k: 'date', label: 'Jadwal', type: 'date' }, { k: 'cost', label: 'Biaya', type: 'money' }, { k: 'done', label: 'Selesai', type: 'bool' }, { k: 'files', label: 'Nota', type: 'files' }],
    empty: 'Servis AC, toren, dan lainnya.' },
  inventory: { title: 'Inventaris', singular: 'barang', icon: Boxes, primary: 'item',
    fields: [{ k: 'item', label: 'Barang', type: 'text', req: true }, { k: 'location', label: 'Lokasi', type: 'text' }, { k: 'qty', label: 'Jumlah', type: 'number' }, { k: 'note', label: 'Catatan', type: 'text' }, { k: 'files', label: 'Nota / garansi', type: 'files' }],
    empty: 'Barang & kartu garansi.' },
  vehicles: { title: 'Kendaraan', singular: 'kendaraan', icon: Car, primary: 'name', date: 'service',
    fields: [{ k: 'name', label: 'Kendaraan', type: 'text', req: true }, { k: 'plate', label: 'Plat nomor', type: 'text' }, { k: 'service', label: 'Servis', type: 'date' }, { k: 'tax', label: 'Pajak s.d.', type: 'date' }, { k: 'files', label: 'STNK / BPKB', type: 'files' }],
    empty: 'Servis & pajak kendaraan.' },
  // Ibadah
  worship_goals: { title: 'Target Ibadah', singular: 'target', icon: Sparkles, primary: 'title', progress: ['current', 'target'],
    fields: [{ k: 'title', label: 'Target', type: 'text', req: true }, { k: 'period', label: 'Periode', type: 'select', options: opt('Harian', 'Mingguan', 'Bulanan', 'Ramadan') }, { k: 'current', label: 'Tercapai', type: 'number' }, { k: 'target', label: 'Target', type: 'number' }, { k: 'who', label: 'Untuk', type: 'who' }],
    empty: 'Tilawah, salat, puasa sunnah.' },
  memorization: { title: 'Hafalan', singular: 'hafalan', icon: BookMarked, primary: 'title', progress: ['current', 'target'],
    fields: [{ k: 'title', label: 'Surah / doa', type: 'text', req: true }, { k: 'person', label: 'Oleh', type: 'text' }, { k: 'current', label: 'Dihafal', type: 'number' }, { k: 'target', label: 'Total ayat', type: 'number' }],
    empty: 'Progres hafalan keluarga.' },
  study: { title: 'Kajian', singular: 'kajian', icon: BookOpen, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Tema', type: 'text', req: true }, { k: 'teacher', label: 'Pemateri', type: 'text' }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'note', label: 'Catatan', type: 'textarea', wide: true }, { k: 'files', label: 'Materi', type: 'files' }],
    empty: 'Rangkuman kajian.' },
  prayers: { title: 'Doa', singular: 'doa', icon: HandHeart, primary: 'title',
    fields: [{ k: 'title', label: 'Doa', type: 'text', req: true }, { k: 'text', label: 'Bacaan', type: 'textarea', wide: true }],
    empty: 'Doa harian keluarga.' },
  // Silsilah keluarga
  relatives: { title: 'Silsilah', singular: 'kerabat', icon: Users, primary: 'name', date: 'birthday',
    fields: [{ k: 'name', label: 'Nama', type: 'text', req: true }, { k: 'relation', label: 'Hubungan', type: 'text' }, { k: 'side', label: 'Dari pihak', type: 'who' }, { k: 'phone', label: 'Telepon', type: 'tel' }, { k: 'birthday', label: 'Ulang tahun', type: 'date' }],
    empty: 'Kerabat & hari istimewanya.' },
  arisan: { title: 'Arisan', singular: 'agenda', icon: Coins, primary: 'name', date: 'date', amount: 'amount',
    fields: [{ k: 'name', label: 'Nama', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'amount', label: 'Iuran', type: 'money' }, { k: 'note', label: 'Catatan', type: 'text' }],
    empty: 'Arisan & temu keluarga.' },
  // Liburan
  trips: { title: 'Perjalanan', singular: 'perjalanan', icon: Plane, primary: 'title', date: 'start', amount: 'budget', done: 'done',
    fields: [{ k: 'title', label: 'Tujuan', type: 'text', req: true }, { k: 'start', label: 'Berangkat', type: 'date' }, { k: 'end', label: 'Pulang', type: 'date' },
      { k: 'budget', label: 'Anggaran', type: 'money' }, { k: 'stay', label: 'Penginapan', type: 'text' }, { k: 'done', label: 'Berangkat', type: 'bool' }, { k: 'note', label: 'Itinerary', type: 'textarea', wide: true }, { k: 'files', label: 'Tiket / booking', type: 'files' }],
    empty: 'Tujuan, tanggal, anggaran.' },
  packing: { title: 'Bawaan', singular: 'barang', icon: Luggage, primary: 'item', done: 'done',
    fields: [{ k: 'item', label: 'Barang', type: 'text', req: true }, { k: 'trip', label: 'Perjalanan', type: 'text' }, { k: 'who', label: 'Milik', type: 'who' }, { k: 'done', label: 'Dikemas', type: 'bool' }],
    empty: 'Biar tidak ada yang tertinggal.' },
  // Games
  games: { title: 'Koleksi', singular: 'permainan', icon: Gamepad2, primary: 'name',
    fields: [{ k: 'name', label: 'Permainan', type: 'text', req: true }, { k: 'kind', label: 'Jenis', type: 'select', options: opt('Papan', 'Kartu', 'Tebak-tebakan', 'Luar ruangan', 'Edukasi', 'Digital') },
      { k: 'players', label: 'Pemain', type: 'text' }, { k: 'age', label: 'Usia', type: 'text' }, { k: 'note', label: 'Cara main', type: 'textarea', wide: true }],
    empty: 'Permainan favorit keluarga.' },
  game_nights: { title: 'Jadwal Main', singular: 'sesi', icon: Trophy, primary: 'game', date: 'date',
    fields: [{ k: 'game', label: 'Permainan', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'winner', label: 'Pemenang', type: 'text' }, { k: 'note', label: 'Cerita', type: 'textarea', wide: true }],
    empty: 'Jadwal main & juaranya.' },
  // Catatan konflik
  conflicts: { title: 'Konflik', singular: 'konflik', icon: Handshake, primary: 'title', date: 'date', done: 'resolved',
    fields: [{ k: 'title', label: 'Masalah', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'topic', label: 'Topik', type: 'select', options: opt('Keuangan', 'Komunikasi', 'Pengasuhan', 'Keluarga besar', 'Pekerjaan rumah', 'Waktu bersama', 'Lainnya') },
      { k: 'feeling', label: 'Perasaan', type: 'textarea', wide: true }, { k: 'agreement', label: 'Kesepakatan', type: 'textarea', wide: true }, { k: 'resolved', label: 'Selesai', type: 'bool' }],
    empty: 'Masalah, perasaan, kesepakatan.' },
  // Diary
  diary: { title: 'Harian', singular: 'catatan', icon: NotebookPen, primary: 'title', date: 'date',
    fields: [{ k: 'title', label: 'Judul', type: 'text', req: true }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'mood', label: 'Suasana hati', type: 'select', options: opt('Senang', 'Bersyukur', 'Biasa', 'Lelah', 'Sedih', 'Kesal') },
      { k: 'who', label: 'Penulis', type: 'who' }, { k: 'text', label: 'Cerita', type: 'textarea', wide: true }, { k: 'files', label: 'Foto', type: 'files' }],
    empty: 'Cerita kecil hari ini.' },
}

/* ── Modul (pulau di World) ───────────────────────────────────── */
export const MODULES = [
  { id: 'premarital', name: 'Pra-nikah', desc: 'Persiapan menuju akad.', icon: premarital },
  { id: 'finance', name: 'Keuangan', desc: 'Kas, tabungan, cicilan, aset.', icon: finance, cols: ['fin_tx', 'fin_accounts', 'fin_debts', 'fin_zis', 'fin_insurance', 'fin_assets'] },
  { id: 'goals', name: 'Goals', desc: 'Mimpi keluarga + tenggat.', icon: goals, cols: ['goals'] },
  { id: 'operations', name: 'Operasional', desc: 'Tugas, menu, belanja, tagihan.', icon: operations, cols: ['chores', 'meals', 'groceries', 'bills', 'family_events'] },
  { id: 'kids', name: 'Anak', desc: 'Tumbuh kembang & sekolah.', icon: kids, cols: ['children', 'pregnancy', 'growth', 'immunization', 'school', 'milestones'] },
  { id: 'vault', name: 'Brankas', desc: 'Dokumen, kontak, wasiat.', icon: vault, cols: ['documents', 'contacts', 'legacy'] },
  { id: 'marriage', name: 'Pernikahan', desc: 'Date night & check-in.', icon: marriage, cols: ['date_nights', 'checkins', 'anniversaries'] },
  { id: 'health', name: 'Kesehatan', desc: 'Rekam medis & obat.', icon: health, cols: ['health_records', 'medications'] },
  { id: 'home', name: 'Rumah', desc: 'Perawatan & kendaraan.', icon: home, cols: ['maintenance', 'inventory', 'vehicles'] },
  { id: 'faith', name: 'Ibadah', desc: 'Target, hafalan, kajian.', icon: faith, cols: ['worship_goals', 'memorization', 'study', 'prayers'] },
  { id: 'circle', name: 'Silsilah', short: 'Silsilah', desc: 'Kerabat & silaturahmi.', icon: circle, cols: ['relatives', 'arisan'] },
  { id: 'travel', name: 'Liburan', desc: 'Rencana & bawaan.', icon: travel, cols: ['trips', 'packing'] },
  { id: 'games', name: 'Games', desc: 'Permainan & jadwal main.', icon: games, cols: ['games', 'game_nights'] },
  { id: 'conflict', name: 'Catatan Konflik', short: 'Konflik', desc: 'Catat & selesaikan bersama.', icon: conflict, cols: ['conflicts'] },
  { id: 'diary', name: 'Diary', desc: 'Cerita & suasana hati.', icon: diary, cols: ['diary'] },
]
export const moduleById = (id) => MODULES.find((m) => m.id === id)


export const ALL_COLLECTION_KEYS = Object.keys(COLLECTIONS)
