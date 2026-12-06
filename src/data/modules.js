import {
  Wallet, PiggyBank, CreditCard, HandHeart, ShieldCheck, Landmark, Target, Brush, UtensilsCrossed, ShoppingBasket,
  ReceiptText, CalendarDays, Baby, Stethoscope, Ruler, Syringe, School, Star, FileText, Phone, ScrollText, Heart,
  WalletCards, MessageCircleHeart, CalendarHeart, Activity, Pill, Wrench, Boxes, Car, BookOpen, BookMarked, Sparkles, Users, Coins, Plane, Luggage, Gamepad2, Trophy, Languages, Handshake, NotebookPen,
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
import { TRANSFER, INCOME_CATS, EXPENSE_CATS, WALLET_KINDS } from '../lib/finance'

const opt = (...a) => a
const WEEKDAYS = opt('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu')
const PAY = opt('Transfer', 'Tunai', 'Debit', 'Kartu kredit', 'E-wallet', 'QRIS', 'Autodebet')
const BLOOD = opt('', 'A', 'B', 'AB', 'O')
// Pembuat kolom singkat. more: true = detail (tampil di form, tidak di baris daftar)
const F = (k, label, type = 'text', x = {}) => ({ k, label, type, ...x })
const M = (k, label, type = 'text', x = {}) => ({ k, label, type, more: true, ...x })
const note = (label = 'Catatan') => F('note', label, 'textarea', { wide: true })
const files = (label) => F('files', label, 'files')

/* ── Definisi koleksi (dipakai mesin halaman generik) ──────────────────
 * fields: { k, label, type, options?, req?, wide?, more? }
 *   type: text | textarea | number | money | date | time | select | who | bool | child | tel | email | files
 * primary: kunci judul · date: tanggal untuk urutan & pengingat · done: kunci boolean centang
 * amount: kunci nominal untuk dijumlah · progress: [kunciSaatIni, kunciTarget]
 * Form otomatis mengisi penuh: kolom pendek berpasangan, sisa ganjil melebar.
 */
export const COLLECTIONS = {
  // Keuangan
  fin_tx: { title: 'Arus Kas', singular: 'transaksi', icon: Wallet, primary: 'title', date: 'date', amount: 'amount',
    fields: [F('title', 'Keterangan', 'text', { req: true }), F('type', 'Jenis', 'select', { options: opt('Pengeluaran', 'Pemasukan', TRANSFER) }),
      // kategori mengikuti jenis; tidak dipakai untuk pindah dana
      F('category', 'Kategori', 'select', { options: [...new Set([...EXPENSE_CATS, ...INCOME_CATS])], optionsFor: (f) => (f.type === 'Pemasukan' ? INCOME_CATS : EXPENSE_CATS), when: (f) => f.type !== TRANSFER }),
      F('amount', 'Nominal', 'money', { req: true }), F('date', 'Tanggal', 'date'),
      F('wallet', 'Dompet', 'wallet', { labelFor: (f) => (f.type === 'Pemasukan' ? 'Masuk ke dompet' : f.type === TRANSFER ? 'Dari dompet' : 'Dibayar dari dompet'), reqIf: (f) => f.type === TRANSFER }),
      F('to_wallet', 'Ke dompet', 'wallet', { req: true, when: (f) => f.type === TRANSFER }),
      M('method', 'Metode bayar', 'select', { options: PAY }), M('merchant', 'Toko / pihak', 'text', { when: (f) => f.type !== TRANSFER }),
      F('who', 'Oleh', 'who'), note(), files('Struk / bukti')],
    validate: (f) => (f.type === TRANSFER && f.wallet && f.wallet === f.to_wallet ? 'Dompet asal dan tujuan harus berbeda' : null),
    empty: 'Catat pemasukan, pengeluaran & pindah dana.' },
  fin_wallets: { title: 'Dompet & Kantong', singular: 'dompet', icon: WalletCards, primary: 'name', review: false,
    fields: [F('name', 'Nama', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: WALLET_KINDS }),
      F('opening', 'Saldo awal', 'money'), F('since', 'Saldo per tanggal', 'date'),
      F('budget', 'Jatah / bulan', 'money'), M('min', 'Saldo minimum', 'money'),
      M('bank', 'Bank / platform'), M('number', 'Nomor rekening / akun'),
      F('who', 'Pemegang', 'who'), note('Kegunaan / catatan')],
    empty: 'Pisahkan uang ke rekening, dompet tunai, e-wallet, dan kantong anggaran.' },
  fin_accounts: { title: 'Tabungan', singular: 'tabungan', icon: PiggyBank, primary: 'name', amount: 'balance', progress: ['balance', 'target'],
    fields: [F('name', 'Nama', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Dana Darurat', 'Tabungan', 'Investasi', 'Pendidikan Anak', 'Haji/Umrah', 'Pensiun') }),
      M('bank', 'Bank / platform'), M('number', 'Nomor rekening'), F('balance', 'Saldo', 'money'), F('target', 'Target', 'money'),
      M('monthly', 'Setoran rutin / bulan', 'money'), M('deadline', 'Target tercapai', 'date'), F('who', 'Penanggung jawab', 'who'), note()],
    empty: 'Mulai dari dana darurat 3–6× pengeluaran.' },
  fin_debts: { title: 'Cicilan', singular: 'cicilan', icon: CreditCard, primary: 'name', date: 'due', amount: 'remaining',
    fields: [F('name', 'Nama', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('KPR', 'Kendaraan', 'Kartu kredit', 'Pinjaman pribadi', 'Paylater', 'Lainnya') }),
      M('lender', 'Pemberi pinjaman'), F('total', 'Pinjaman', 'money'), F('remaining', 'Sisa', 'money'), F('monthly', 'Per bulan', 'money'),
      M('rate', 'Bunga (% / tahun)', 'number'), M('tenor', 'Sisa tenor (bulan)', 'number'), F('due', 'Jatuh tempo', 'date'), M('method', 'Cara bayar', 'select', { options: PAY }),
      note(), files('Akad / dokumen')],
    empty: 'Belum ada cicilan.' },
  fin_zis: { title: 'Zakat & Sedekah', singular: 'catatan', icon: HandHeart, primary: 'title', date: 'date', amount: 'amount',
    fields: [F('title', 'Untuk', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Zakat Mal', 'Zakat Fitrah', 'Zakat Profesi', 'Sedekah', 'Infak', 'Wakaf', 'Kurban') }),
      F('amount', 'Nominal', 'money'), F('date', 'Tanggal', 'date'), M('channel', 'Disalurkan lewat'), M('method', 'Metode', 'select', { options: PAY }),
      F('who', 'Dari', 'who'), note('Niat / catatan'), files('Bukti')],
    empty: 'Catat zakat & sedekah.' },
  fin_insurance: { title: 'Asuransi', singular: 'polis', icon: ShieldCheck, primary: 'name', date: 'renew', amount: 'premium',
    fields: [F('name', 'Nama polis', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Kesehatan', 'Jiwa', 'BPJS', 'Kendaraan', 'Rumah', 'Pendidikan') }),
      F('provider', 'Penyedia'), M('number', 'Nomor polis'), M('insured', 'Tertanggung'), F('premium', 'Premi / bulan', 'money'),
      M('coverage', 'Uang pertanggungan', 'money'), F('renew', 'Perpanjangan', 'date'), M('agent', 'Nama agen'), M('agent_phone', 'Kontak agen', 'tel'),
      note('Manfaat & catatan'), files('Polis / kartu')],
    empty: 'Simpan polis & kartu BPJS.' },
  fin_assets: { title: 'Aset', singular: 'aset', icon: Landmark, primary: 'name', amount: 'value',
    fields: [F('name', 'Nama aset', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Properti', 'Kendaraan', 'Emas', 'Saham/Reksadana', 'Deposito', 'Lainnya') }),
      F('value', 'Nilai sekarang', 'money'), M('price', 'Harga beli', 'money'), M('acquired', 'Tanggal perolehan', 'date'), M('owner', 'Atas nama'),
      M('location', 'Lokasi / penyimpanan'), note(), files('Bukti kepemilikan')],
    empty: 'Catat aset keluarga.' },
  // Goals
  goals: { title: 'Target', singular: 'target', icon: Target, primary: 'title', date: 'deadline', progress: ['current', 'target'],
    fields: [F('title', 'Target', 'text', { req: true }), F('category', 'Kategori', 'select', { options: opt('Rumah', 'Kendaraan', 'Pendidikan', 'Haji/Umrah', 'Liburan', 'Usaha', 'Lainnya') }),
      F('target', 'Target dana', 'money'), F('current', 'Terkumpul', 'money'), M('monthly', 'Setoran / bulan', 'money'), F('deadline', 'Tenggat', 'date'),
      M('priority', 'Prioritas', 'select', { options: opt('Tinggi', 'Sedang', 'Rendah') }), F('who', 'Penanggung jawab', 'who'), note('Langkah & rencana')],
    empty: 'Tulis satu mimpi besar keluarga.' },
  // Operasional
  chores: { title: 'Tugas Rumah', singular: 'tugas', icon: Brush, primary: 'title', done: 'done',
    fields: [F('title', 'Tugas', 'text', { req: true }), M('area', 'Ruangan / area'), F('freq', 'Frekuensi', 'select', { options: opt('Harian', 'Mingguan', 'Bulanan') }),
      F('day', 'Hari', 'select', { options: WEEKDAYS }), M('time', 'Jam', 'time'), F('done', 'Selesai', 'bool'), F('who', 'Dikerjakan', 'who'), note()],
    empty: 'Bagi tugas rumah dengan adil.' },
  meals: { title: 'Menu', singular: 'menu', icon: UtensilsCrossed, primary: 'menu',
    fields: [F('menu', 'Menu', 'text', { req: true }), F('day', 'Hari', 'select', { options: WEEKDAYS }), F('meal', 'Waktu', 'select', { options: opt('Sarapan', 'Makan siang', 'Makan malam', 'Camilan') }),
      M('portion', 'Porsi (orang)', 'number'), M('recipe', 'Resep / tautan', 'text', { wide: true }), F('who', 'Yang memasak', 'who'), F('ingredients', 'Bahan', 'textarea', { wide: true })],
    empty: 'Rencanakan menu seminggu.' },
  groceries: { title: 'Belanja', singular: 'barang', icon: ShoppingBasket, primary: 'item', done: 'bought',
    fields: [F('item', 'Barang', 'text', { req: true }), F('qty', 'Jumlah'), F('category', 'Kategori', 'select', { options: opt('Sayur & buah', 'Daging & ikan', 'Bumbu & dapur', 'Minuman', 'Kebersihan', 'Bayi & anak', 'Lainnya') }),
      M('price', 'Perkiraan harga', 'money'), M('store', 'Toko'), F('bought', 'Sudah dibeli', 'bool'), M('note', 'Catatan', 'text', { wide: true })],
    empty: 'Daftar belanja kosong.' },
  bills: { title: 'Tagihan', singular: 'tagihan', icon: ReceiptText, primary: 'name', date: 'due', amount: 'amount', done: 'paid',
    fields: [F('name', 'Tagihan', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Listrik', 'Air', 'Internet', 'Telepon', 'SPP', 'Iuran', 'Langganan', 'Lainnya') }),
      F('amount', 'Nominal', 'money'), F('due', 'Jatuh tempo', 'date'), F('repeat', 'Berulang', 'select', { options: opt('Bulanan', 'Tahunan', 'Sekali') }),
      M('customer', 'ID pelanggan'), M('method', 'Cara bayar', 'select', { options: PAY }), F('paid', 'Lunas', 'bool'), note(), files('Bukti bayar')],
    empty: 'Listrik, air, internet, SPP.' },
  family_events: { title: 'Agenda', singular: 'acara', icon: CalendarDays, primary: 'title', date: 'date',
    fields: [F('title', 'Acara', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Keluarga', 'Sekolah', 'Ibadah', 'Kesehatan', 'Sosial', 'Pekerjaan', 'Lainnya') }),
      F('date', 'Tanggal', 'date'), F('time', 'Jam', 'time'), F('location', 'Tempat'), M('dress', 'Dress code / bawaan'), F('who', 'Untuk', 'who'), note()],
    empty: 'Belum ada agenda.' },
  // Anak
  children: { title: 'Profil', singular: 'anak', icon: Baby, primary: 'name', date: 'birth',
    fields: [F('name', 'Nama lengkap', 'text', { req: true }), M('nickname', 'Nama panggilan'), F('birth', 'Tanggal lahir', 'date'), M('birthplace', 'Tempat lahir'),
      F('gender', 'Jenis kelamin', 'select', { options: opt('Laki-laki', 'Perempuan') }), M('blood', 'Golongan darah', 'select', { options: BLOOD }),
      M('school', 'Sekolah / kelas'), M('allergies', 'Alergi'), M('hobby', 'Hobi / minat'), M('doctor', 'Dokter anak'),
      note(), files('Foto / akta')],
    empty: 'Tambah profil anak.' },
  pregnancy: { title: 'Kehamilan', singular: 'catatan', icon: Stethoscope, primary: 'title', date: 'date',
    fields: [F('title', 'Pemeriksaan', 'text', { req: true }), F('week', 'Minggu ke-', 'number'), F('date', 'Tanggal', 'date'), M('place', 'Dokter / bidan / RS'),
      M('weight', 'Berat ibu (kg)', 'number'), M('bp', 'Tekanan darah'), M('baby', 'Berat janin (gram)', 'number'), M('next', 'Kontrol berikutnya', 'date'),
      note('Hasil & saran'), files('Foto USG / hasil')],
    empty: 'Kontrol, USG, dan vitamin.' },
  growth: { title: 'Pertumbuhan', singular: 'pengukuran', icon: Ruler, primary: 'child', date: 'date',
    fields: [F('child', 'Anak', 'child', { req: true }), F('date', 'Tanggal', 'date'), F('weight', 'Berat (kg)', 'number'), F('height', 'Tinggi (cm)', 'number'),
      M('head', 'Lingkar kepala (cm)', 'number'), M('place', 'Tempat ukur'), note()],
    empty: 'Berat & tinggi tiap bulan.' },
  immunization: { title: 'Imunisasi', singular: 'imunisasi', icon: Syringe, primary: 'vaccine', date: 'date', done: 'done',
    fields: [F('vaccine', 'Vaksin', 'text', { req: true }), F('child', 'Anak', 'child'), F('date', 'Jadwal', 'date'), M('dose', 'Dosis ke-', 'number'),
      M('place', 'Tempat / faskes'), F('done', 'Sudah', 'bool'), note('Reaksi / catatan'), files('Bukti / buku KIA')],
    empty: 'Jadwal dari buku KIA.' },
  school: { title: 'Sekolah', singular: 'catatan', icon: School, primary: 'title', date: 'date',
    fields: [F('title', 'Kegiatan', 'text', { req: true }), F('child', 'Anak', 'child'), F('kind', 'Jenis', 'select', { options: opt('Kegiatan', 'Ujian', 'Rapor', 'Biaya', 'Rapat orang tua', 'Lomba', 'Lainnya') }),
      F('date', 'Tanggal', 'date'), F('amount', 'Biaya', 'money'), M('teacher', 'Guru / wali kelas'), note(), files('Rapor / bukti')],
    empty: 'Kegiatan, rapor, dan biaya.' },
  milestones: { title: 'Momen', singular: 'momen', icon: Star, primary: 'title', date: 'date',
    fields: [F('title', 'Momen', 'text', { req: true }), F('child', 'Anak', 'child'), F('kind', 'Jenis', 'select', { options: opt('Pertama kali', 'Prestasi', 'Ulang tahun', 'Kenangan', 'Lainnya') }),
      F('date', 'Tanggal', 'date'), M('age', 'Usia saat itu'), M('place', 'Tempat'), note('Cerita'), files('Foto')],
    empty: 'Abadikan momen pertama si kecil.' },
  // Brankas
  documents: { title: 'Dokumen', singular: 'dokumen', icon: FileText, primary: 'name', date: 'expiry',
    fields: [F('name', 'Dokumen', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('KTP', 'KK', 'Akta Lahir', 'Buku Nikah', 'Paspor', 'SIM', 'BPJS', 'Polis', 'Sertifikat', 'Ijazah', 'NPWP', 'Lainnya') }),
      F('holder', 'Pemilik'), F('number', 'Nomor'), M('issuer', 'Diterbitkan oleh'), M('issued', 'Tanggal terbit', 'date'), F('expiry', 'Berlaku s.d.', 'date'),
      F('location', 'Disimpan di'), note(), files('File / scan')],
    empty: 'Unggah KTP, KK, akta, dan lainnya.' },
  contacts: { title: 'Kontak', singular: 'kontak', icon: Phone, primary: 'name',
    fields: [F('name', 'Nama', 'text', { req: true }), F('category', 'Kategori', 'select', { options: opt('Keluarga', 'Medis', 'Sekolah', 'Darurat', 'Tetangga', 'Jasa', 'Lainnya') }),
      F('relation', 'Hubungan'), F('phone', 'Telepon', 'tel'), M('phone2', 'Telepon lain', 'tel'), M('email', 'Email', 'email'),
      M('address', 'Alamat', 'text', { wide: true }), F('note', 'Catatan', 'textarea', { wide: true })],
    empty: 'Dokter, keluarga, tetangga.' },
  legacy: { title: 'Wasiat', singular: 'wasiat', icon: ScrollText, primary: 'title',
    fields: [F('title', 'Judul', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Wasiat', 'Pesan', 'Amanah', 'Hutang-piutang', 'Lainnya') }),
      F('for', 'Untuk'), M('date', 'Tanggal ditulis', 'date'), M('witness', 'Saksi'), M('keeper', 'Dipegang oleh'),
      F('content', 'Isi', 'textarea', { wide: true }), files('Dokumen')],
    empty: 'Amanah & pesan untuk keluarga.' },
  // Pernikahan
  date_nights: { title: 'Date Night', singular: 'rencana', icon: Heart, primary: 'title', date: 'date', done: 'done',
    fields: [F('title', 'Rencana', 'text', { req: true }), F('date', 'Tanggal', 'date'), M('time', 'Jam', 'time'), F('place', 'Tempat'),
      M('budget', 'Anggaran', 'money'), F('done', 'Sudah', 'bool'), F('who', 'Yang merencanakan', 'who'), note('Kesan'), files('Foto')],
    empty: 'Jadwalkan waktu berdua.' },
  checkins: { title: 'Check-in', singular: 'check-in', icon: MessageCircleHeart, primary: 'grateful', date: 'date',
    fields: [F('date', 'Tanggal', 'date'), F('mood', 'Perasaan', 'select', { options: opt('Sangat baik', 'Baik', 'Biasa', 'Lelah', 'Berat') }), F('who', 'Dari', 'who'),
      F('grateful', 'Yang disyukuri', 'textarea', { wide: true, req: true }), F('appreciate', 'Apresiasi untuk pasangan', 'textarea', { wide: true }),
      F('discuss', 'Ingin dibahas', 'textarea', { wide: true }), F('plan', 'Rencana minggu depan', 'textarea', { wide: true })],
    empty: '15 menit seminggu untuk saling mendengar.' },
  anniversaries: { title: 'Hari Spesial', singular: 'tanggal', icon: CalendarHeart, primary: 'title', date: 'date',
    fields: [F('title', 'Hari', 'text', { req: true }), F('date', 'Tanggal', 'date'), F('kind', 'Jenis', 'select', { options: opt('Anniversary', 'Ulang tahun', 'Hari keluarga', 'Lainnya') }),
      F('repeat', 'Berulang', 'select', { options: opt('Tahunan', 'Sekali') }), M('idea', 'Ide perayaan', 'text', { wide: true }), note()],
    empty: 'Anniversary & tanggal penting.' },
  // Kesehatan
  health_records: { title: 'Rekam Medis', singular: 'rekam medis', icon: Activity, primary: 'title', date: 'date',
    fields: [F('title', 'Keluhan / pemeriksaan', 'text', { req: true }), F('person', 'Untuk'), F('kind', 'Jenis', 'select', { options: opt('Kontrol', 'Lab', 'Rawat Inap', 'Gigi', 'Mata', 'Vaksin', 'Lainnya') }),
      F('date', 'Tanggal', 'date'), M('doctor', 'Dokter'), M('facility', 'Faskes / RS'), M('diagnosis', 'Diagnosis'), M('cost', 'Biaya', 'money'),
      M('next', 'Kontrol berikutnya', 'date'), M('insurance', 'Ditanggung', 'select', { options: opt('Pribadi', 'BPJS', 'Asuransi', 'Kantor') }),
      note('Hasil & saran'), files('Hasil lab / resep')],
    empty: 'Riwayat berobat & hasil lab.' },
  medications: { title: 'Obat', singular: 'obat', icon: Pill, primary: 'name', date: 'until',
    fields: [F('name', 'Obat', 'text', { req: true }), F('person', 'Untuk'), F('dose', 'Dosis'), F('schedule', 'Aturan pakai'),
      M('time', 'Jam minum'), M('start', 'Mulai', 'date'), F('until', 'Sampai', 'date'), M('stock', 'Sisa stok', 'number'),
      M('doctor', 'Diresepkan oleh'), M('purpose', 'Untuk keluhan'), note()],
    empty: 'Jadwal obat & vitamin.' },
  // Rumah
  maintenance: { title: 'Perawatan', singular: 'perawatan', icon: Wrench, primary: 'title', date: 'date', amount: 'cost', done: 'done',
    fields: [F('title', 'Pekerjaan', 'text', { req: true }), M('area', 'Bagian rumah'), F('date', 'Jadwal', 'date'), M('next', 'Jadwal berikutnya', 'date'),
      M('vendor', 'Tukang / vendor'), M('phone', 'Kontak', 'tel'), F('cost', 'Biaya', 'money'), F('done', 'Selesai', 'bool'), note(), files('Nota')],
    empty: 'Servis AC, toren, dan lainnya.' },
  inventory: { title: 'Inventaris', singular: 'barang', icon: Boxes, primary: 'item',
    fields: [F('item', 'Barang', 'text', { req: true }), F('category', 'Kategori', 'select', { options: opt('Elektronik', 'Perabot', 'Dapur', 'Pakaian', 'Perkakas', 'Lainnya') }),
      F('location', 'Lokasi'), F('qty', 'Jumlah', 'number'), M('brand', 'Merek / tipe'), M('price', 'Harga beli', 'money'), M('bought', 'Tanggal beli', 'date'),
      M('warranty', 'Garansi s.d.', 'date'), F('note', 'Catatan', 'textarea', { wide: true }), files('Nota / garansi')],
    empty: 'Barang & kartu garansi.' },
  vehicles: { title: 'Kendaraan', singular: 'kendaraan', icon: Car, primary: 'name', date: 'service',
    fields: [F('name', 'Kendaraan', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Mobil', 'Motor', 'Sepeda', 'Lainnya') }),
      F('plate', 'Plat nomor'), M('year', 'Tahun', 'number'), M('owner', 'Atas nama'), M('km', 'Kilometer terakhir', 'number'),
      F('service', 'Servis berikutnya', 'date'), F('tax', 'Pajak s.d.', 'date'), M('insurance', 'Asuransi s.d.', 'date'), M('workshop', 'Bengkel langganan'),
      note(), files('STNK / BPKB')],
    empty: 'Servis & pajak kendaraan.' },
  // Ibadah
  worship_goals: { title: 'Target Ibadah', singular: 'target', icon: Sparkles, primary: 'title', progress: ['current', 'target'],
    fields: [F('title', 'Target', 'text', { req: true }), F('period', 'Periode', 'select', { options: opt('Harian', 'Mingguan', 'Bulanan', 'Ramadan') }),
      F('current', 'Tercapai', 'number'), F('target', 'Target', 'number'), M('unit', 'Satuan (mis. halaman)'), M('start', 'Mulai', 'date'), F('who', 'Untuk', 'who'), note()],
    empty: 'Tilawah, salat, puasa sunnah.' },
  memorization: { title: 'Hafalan', singular: 'hafalan', icon: BookMarked, primary: 'title', progress: ['current', 'target'],
    fields: [F('title', 'Surah / doa', 'text', { req: true }), F('person', 'Oleh'), F('current', 'Dihafal (ayat)', 'number'), F('target', 'Total ayat', 'number'),
      M('start', 'Mulai', 'date'), M('teacher', 'Guru / murajaah dengan'), note()],
    empty: 'Progres hafalan keluarga.' },
  study: { title: 'Kajian', singular: 'kajian', icon: BookOpen, primary: 'title', date: 'date',
    fields: [F('title', 'Tema', 'text', { req: true }), F('teacher', 'Pemateri'), F('date', 'Tanggal', 'date'), F('kind', 'Bentuk', 'select', { options: opt('Offline', 'Online', 'Rekaman', 'Buku') }),
      M('place', 'Tempat / tautan', 'text', { wide: true }), note('Rangkuman'), files('Materi')],
    empty: 'Rangkuman kajian.' },
  prayers: { title: 'Doa', singular: 'doa', icon: HandHeart, primary: 'title',
    fields: [F('title', 'Doa', 'text', { req: true }), F('kind', 'Waktu', 'select', { options: opt('Harian', 'Pagi & petang', 'Makan', 'Tidur', 'Perjalanan', 'Lainnya') }),
      F('arabic', 'Teks Arab', 'textarea', { wide: true }), F('text', 'Bacaan (latin)', 'textarea', { wide: true }), F('meaning', 'Arti', 'textarea', { wide: true }), M('source', 'Sumber', 'text', { wide: true })],
    empty: 'Doa harian keluarga.' },
  // Silsilah keluarga
  relatives: { title: 'Silsilah', singular: 'kerabat', icon: Users, primary: 'name', date: 'birthday',
    fields: [F('name', 'Nama', 'text', { req: true }), F('relation', 'Hubungan'), F('phone', 'Telepon', 'tel'), F('birthday', 'Ulang tahun', 'date'),
      M('city', 'Domisili'), M('spouse', 'Nama pasangan'), F('side', 'Dari pihak', 'who'), note()],
    empty: 'Kerabat & hari istimewanya.' },
  arisan: { title: 'Arisan', singular: 'agenda', icon: Coins, primary: 'name', date: 'date', amount: 'amount',
    fields: [F('name', 'Nama', 'text', { req: true }), F('date', 'Tanggal', 'date'), M('time', 'Jam', 'time'), M('host', 'Tuan rumah / tempat'),
      F('amount', 'Iuran', 'money'), M('turn', 'Giliran kita'), F('note', 'Catatan', 'textarea', { wide: true })],
    empty: 'Arisan & temu keluarga.' },
  // Liburan
  trips: { title: 'Perjalanan', singular: 'perjalanan', icon: Plane, primary: 'title', date: 'start', amount: 'budget', done: 'done',
    fields: [F('title', 'Tujuan', 'text', { req: true }), M('transport', 'Transportasi', 'select', { options: opt('Pesawat', 'Kereta', 'Mobil', 'Bus', 'Kapal', 'Lainnya') }),
      F('start', 'Berangkat', 'date'), F('end', 'Pulang', 'date'), F('budget', 'Anggaran', 'money'), M('spent', 'Terpakai', 'money'),
      F('stay', 'Penginapan'), M('booking', 'Kode booking'), F('done', 'Sudah berangkat', 'bool'), note('Itinerary'), files('Tiket / booking')],
    empty: 'Tujuan, tanggal, anggaran.' },
  packing: { title: 'Bawaan', singular: 'barang', icon: Luggage, primary: 'item', done: 'done',
    fields: [F('item', 'Barang', 'text', { req: true }), F('trip', 'Perjalanan'), F('category', 'Kategori', 'select', { options: opt('Pakaian', 'Perlengkapan mandi', 'Obat', 'Dokumen', 'Elektronik', 'Anak', 'Lainnya') }),
      M('qty', 'Jumlah'), F('done', 'Dikemas', 'bool'), F('who', 'Milik', 'who')],
    empty: 'Biar tidak ada yang tertinggal.' },
  // Games
  games: { title: 'Koleksi', singular: 'permainan', icon: Gamepad2, primary: 'name',
    fields: [F('name', 'Permainan', 'text', { req: true }), F('kind', 'Jenis', 'select', { options: opt('Papan', 'Kartu', 'Tebak-tebakan', 'Luar ruangan', 'Edukasi', 'Digital') }),
      F('players', 'Pemain'), F('age', 'Usia'), M('duration', 'Durasi'), M('location', 'Disimpan di'), F('note', 'Cara main', 'textarea', { wide: true }), files('Foto')],
    empty: 'Permainan favorit keluarga.' },
  game_nights: { title: 'Jadwal Main', singular: 'sesi', icon: Trophy, primary: 'game', date: 'date',
    fields: [F('game', 'Permainan', 'text', { req: true }), F('date', 'Tanggal', 'date'), M('time', 'Jam', 'time'), M('place', 'Tempat'),
      M('players', 'Pemain'), F('winner', 'Pemenang'), note('Cerita'), files('Foto')],
    empty: 'Jadwal main & juaranya.' },
  // Catatan konflik
  conflicts: { title: 'Konflik', singular: 'konflik', icon: Handshake, primary: 'title', date: 'date', done: 'resolved',
    fields: [F('title', 'Masalah', 'text', { req: true }), F('date', 'Tanggal', 'date'), F('topic', 'Topik', 'select', { options: opt('Keuangan', 'Komunikasi', 'Pengasuhan', 'Keluarga besar', 'Pekerjaan rumah', 'Waktu bersama', 'Lainnya') }),
      M('review', 'Evaluasi pada', 'date'), F('who', 'Diangkat oleh', 'who'), F('feeling', 'Perasaan', 'textarea', { wide: true }), F('needs', 'Kebutuhan masing-masing', 'textarea', { wide: true }),
      F('agreement', 'Kesepakatan', 'textarea', { wide: true }), F('resolved', 'Selesai', 'bool', { wide: true })],
    empty: 'Masalah, perasaan, kesepakatan.' },
  // Diary
  diary: { title: 'Harian', singular: 'catatan', icon: NotebookPen, primary: 'title', date: 'date',
    fields: [F('title', 'Judul', 'text', { req: true }), F('date', 'Tanggal', 'date'), F('mood', 'Suasana hati', 'select', { options: opt('Senang', 'Bersyukur', 'Biasa', 'Lelah', 'Sedih', 'Kesal') }),
      M('place', 'Tempat'), F('who', 'Penulis', 'who'), F('text', 'Cerita', 'textarea', { wide: true }), F('gratitude', 'Syukur hari ini', 'textarea', { wide: true }), files('Foto')],
    empty: 'Cerita kecil hari ini.' },
}

/* ── Modul (pulau di World) ───────────────────────────────────── */
export const MODULES = [
  { id: 'premarital', name: 'Pra-nikah', desc: 'Persiapan menuju akad.', icon: premarital },
  { id: 'finance', name: 'Keuangan', desc: 'Kas, dompet, tabungan, cicilan, aset.', icon: finance, cols: ['fin_tx', 'fin_wallets', 'fin_accounts', 'fin_debts', 'fin_zis', 'fin_insurance', 'fin_assets'] },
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
  { id: 'games', name: 'Games', desc: 'Permainan & jadwal main.', icon: games, cols: ['games', 'game_nights'], pages: [{ id: 'word_catch', label: 'Tangkap Kata', icon: Languages }] },
  { id: 'conflict', name: 'Catatan Konflik', short: 'Konflik', desc: 'Catat & selesaikan bersama.', icon: conflict, cols: ['conflicts'] },
  { id: 'diary', name: 'Diary', desc: 'Cerita & suasana hati.', icon: diary, cols: ['diary'] },
]
export const moduleById = (id) => MODULES.find((m) => m.id === id)


export const ALL_COLLECTION_KEYS = Object.keys(COLLECTIONS)
