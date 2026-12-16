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
  // Onboarding (pages/Onboarding.jsx). {n} = ", Nama", {t} = sapaan, {x}/{f}/{p}/{s} = nilai lain
  'Assalamu’alaikum.': 'Assalamu’alaikum.', 'wahai terkasih': 'dear one',
  'Aku Family Hub, menemani dari pra-nikah sampai keluarga dengan anak. Siapa nama panggilanmu?': 'I’m Family Hub, with you from before the wedding to life with children. What should I call you?',
  'Aku Family Hub, menemani dari pra-nikah sampai keluarga dengan anak.': 'I’m Family Hub, with you from before the wedding to life with children.',
  'Selamat datang{t}.': 'Welcome{t}.', 'Semoga hari ini kita saling menguatkan dan terus bertumbuh dalam cinta. Keluargamu sedang di tahap mana?': 'May we strengthen each other today and keep growing in love. Where is your family right now?',
  'Persiapan menuju akad': 'Preparing for the wedding', 'Baru menikah': 'Newly married', 'Sudah punya anak': 'We have children',
  'Tetap semangat{n}!': 'Keep going{n}!', 'Persiapan terbaik adalah yang dikerjakan berdua, dengan sabar dan saling percaya. Checklist, anggaran, dan tamu kita bereskan satu per satu.': 'The best preparation is done together, with patience and trust. We’ll sort out the checklist, budget and guests one at a time.',
  'Kamu tidak sendirian{n}.': 'You’re not alone{n}.', 'Apa pun yang sedang kamu hadapi, kita hadapi berdua, dalam suka maupun duka. Mulai dari keuangan yang jelas untuk kalian.': 'Whatever you’re facing, you face it together, in good times and hard ones. Start with finances you can both see clearly.',
  'Semoga lelahmu berbuah kebaikan{n}.': 'May your hard work bear good fruit{n}.', 'Tumbuh kembang, sekolah, dan imunisasi anak tersimpan di sini, supaya kalian lebih tenang mendampinginya.': 'Growth, school and vaccinations are all kept here, so you can be there for your children with peace of mind.',
  'Hal penting, disetujui berdua.': 'Important things, agreed together.', 'Pasanganmu bisa menyetujui, meminta revisi, atau menolak sebelum sebuah keputusan berlaku.': 'Your partner can approve, ask for changes or decline before a decision takes effect.',
  'Terus bertumbuh dalam cinta.': 'Keep growing in love.', 'Sakinah, mawaddah, warahmah, dimulai dari satu catatan kecil hari ini. Gratis, tanpa kartu kredit.': 'Sakinah, mawaddah, warahmah, starting with one small note today. Free, no credit card.',
  'Wa’alaikumsalam': 'Wa’alaikumsalam', 'Bismillah': 'Bismillah', 'Kita hadapi berdua': 'We face it together', 'Aamiin': 'Aamiin', 'Setuju': 'Approve', 'Nama panggilan': 'Nickname', 'Nanti saja': 'Later', 'Lewati': 'Skip', 'Kemajuan': 'Progress', 'Kirim': 'Send',
  'Buat akun': 'Create account', 'Sudah punya akun? Masuk': 'Already have an account? Log in', 'Putar perkenalan': 'Play the introduction', 'Selesai': 'Done',
  'Halo{n}.': 'Hello{n}.', 'Akunmu belum terhubung ke keluarga. Mau membuat keluarga baru, atau gabung dengan kode undangan?': 'Your account isn’t linked to a family yet. Create a new family, or join with an invite code?', 'Menyiapkan…': 'Setting up…', 'Pakai akun lain': 'Use another account',
  'Boleh lihat kodenya?': 'May I see the code?', 'Untuk pasangan, anak, atau keluarga yang diundang. Kodenya enam karakter.': 'For an invited partner, child or relative. The code has six characters.',
  'Undanganmu ketemu{n}.': 'Found your invitation{n}.', 'Sebentar, sedang menghubungkan ke keluargamu.': 'One moment, connecting you to your family.',
  'Keluarga dibuat{n}.': 'Family created{n}.', 'Kamu menjadi kepala keluarga. Nama apa yang mau tampil di Beranda?': 'You’re the head of the family. What name should appear on Home?', 'Keluarga {x}': 'The {x} family',
  'Selamat bergabung{n}!': 'Welcome aboard{n}!', 'Kamu sudah tergabung di {f}.': 'You’ve joined {f}.', 'Terima kasih sudah menjadi pasangan terbaik yang selalu mendampingi, dalam suka maupun duka.': 'Thank you for being the best partner, always there in good times and hard ones.',
  'Apa yang mau dirapikan dulu?': 'What would you like to sort out first?', 'Pilih sampai tiga. Pilihanmu tampil paling depan di Beranda.': 'Pick up to three. They’ll come first on Home.', 'Ini dulu': 'These first',
  'Kapan tanggal akadnya?': 'When is the ceremony?', 'Untuk hitung mundur dan info akad di Beranda. Boleh diisi nanti.': 'For the countdown and ceremony info on Home. You can fill it in later.', 'Belum ada': 'Not yet',
  'Siapa nama pasanganmu?': 'What is your partner’s name?', 'Pasangan mendapat akses penuh ke semua modul, supaya semuanya dikerjakan berdua.': 'Your partner gets full access to every module, so you do it all together.', 'Membuat undangan…': 'Creating invitation…',
  'Undangan dibuat.': 'Invitation created.', 'Kirim kode ini ke {p}. Hanya bisa dipakai sekali dan berlaku 14 hari.': 'Send this code to {p}. It works once and is valid for 14 days.', 'Lanjutkan': 'Continue',
  'Boleh aku mengingatkan?': 'May I remind you?', 'Notifikasi tagihan, tenggat, dan acara muncul di perangkat ini selama aplikasi terbuka.': 'Notifications for bills, deadlines and events appear on this device while the app is open.', 'Boleh, ingatkan aku': 'Yes, remind me', 'Belum dulu': 'Not now',
  'Pasang di layar utama.': 'Add to your home screen.', 'Sekali ketuk langsung terbuka, seperti aplikasi lain.': 'Opens with one tap, like any other app.', 'Pasang aplikasi': 'Install app', 'Sudah dipasang': 'Installed',
  'Ketuk tombol Bagikan di browser': 'Tap the Share button in your browser', 'Pilih “Tambah ke Layar Utama”': 'Choose “Add to Home Screen”', 'Ketuk Tambah, lalu buka dari layar utama': 'Tap Add, then open it from your home screen',
  'Kita mulai dari satu langkah kecil: {s}.': 'Let’s start with one small step: {s}.', 'Ayo, buka {x}': 'Let’s open {x}', 'Lihat Beranda dulu': 'See Home first',
  'menulis tugas pertama di checklist': 'write the first checklist task', 'mencatat dompet pertama': 'add your first wallet', 'menulis satu mimpi keluarga': 'write down one family dream', 'mencatat satu tagihan bulan ini': 'record one bill for this month', 'mengisi data anak': 'add your child’s details', 'mencatat obat rutin': 'record a regular medication', 'mencatat satu perawatan rumah': 'record one home repair', 'menulis satu target ibadah': 'set one worship goal', 'merencanakan satu waktu berdua': 'plan one date together',
  'Tidak ada internet. Tunggu tersambung lagi sebelum mencatat.': 'No internet. Wait until you’re back online before adding records.', 'Versi baru sudah siap.': 'A new version is ready.', 'Pasang di perangkat ini': 'Install on this device', 'Sudah terpasang di perangkat ini.': 'Already installed on this device.', 'Untuk memasang: ketuk Bagikan di browser, lalu “Tambah ke Layar Utama”.': 'To install: tap Share in your browser, then “Add to Home Screen”.', 'Aplikasi': 'App',
  // Laporan & ulasan
  'Ringkasan': 'Summary', 'Segera ditangani': 'Act now', 'Perlu diperhatikan': 'Needs attention', 'Berjalan baik': 'Going well', 'Rincian per modul': 'Details by module', 'Buka semua': 'Expand all', 'Tutup semua': 'Collapse all', 'Arsip': 'Archive', 'Otomatis': 'Automatic', 'Dokumen (HTML)': 'Document (HTML)', 'Tabel (CSV)': 'Table (CSV)', 'Terlalu banyak percobaan kode undangan. Coba lagi 15 menit lagi.': 'Too many invite code attempts. Try again in 15 minutes.',
  'Laporan': 'Reports', 'Pengaturan': 'Settings', 'Masuk atau daftar': 'Sign in or sign up', 'Lagu': 'Song', 'Kembali ke Beranda': 'Back to Home',
  'Laporan keluarga': 'Family report', 'Laporan & ulasan': 'Reports & reviews', 'Ulasan': 'Review', 'Minggu ini': 'This week', 'Tahun ini': 'This year', 'Laporan lengkap': 'Full report', 'Sorotan': 'Highlights', 'Tinjauan': 'Review', 'Arsip laporan': 'Report archive', 'Laporan otomatis': 'Automatic reports', 'Cetak / PDF': 'Print / PDF', 'Simpan laporan': 'Save report', 'Perbarui': 'Update', 'Periode ini': 'This period', 'Semua modul': 'All modules', 'periode berjalan': 'in progress', 'tersimpan': 'saved', 'Tandai sudah ditinjau': 'Mark as reviewed', 'belum ditinjau': 'not reviewed', 'Catatan & rencana tindak lanjut': 'Notes & follow-up plan', 'Simpan untuk ditinjau': 'Save for review', 'Aktivitas:': 'Activity:', 'otomatis': 'automatic', 'manual': 'manual', 'Segera': 'Urgent', 'Perhatikan': 'Watch', 'Rasio menabung': 'Savings rate', 'Total saldo dompet': 'Total wallet balance', 'Zakat & sedekah': 'Zakat & charity', 'Catatan baru': 'New records', 'Rata-rata progres': 'Average progress', 'Pengeluaran per kategori': 'Spending by category', 'Porsi': 'Share', 'Progres': 'Progress', 'Ulasan bulan ini: semua baik': 'This month: all good', 'Laporan diperbarui': 'Report updated', 'Laporan disimpan ke arsip': 'Report saved to archive', 'Ditandai sudah ditinjau': 'Marked as reviewed', 'Tidak ada catatan khusus.': 'Nothing notable.', 'Tidak ada hal mendesak. Pertahankan!': 'Nothing urgent. Keep it up!', 'Belum ada catatan di periode ini.': 'No records in this period yet.',
  // Dompet & kantong
  'Dompet & Kantong': 'Wallets & Pockets', 'dompet': 'wallet', 'Pindah dana': 'Transfer', 'Bagi pemasukan': 'Split income', 'Tambah dompet': 'Add wallet', 'Distribusi saldo': 'Balance distribution', 'Uang masuk': 'Money in', 'Uang keluar': 'Money out', 'Dipindah antar dompet': 'Moved between wallets', 'Jatah kantong terpakai': 'Pocket budget used', 'bulan ini': 'this month', 'Catat': 'Record', 'Pindah': 'Move', 'Belum ada dompet': 'No wallets yet', 'Tambah cepat:': 'Quick add:', 'Rekening bank': 'Bank account', 'Dompet tunai': 'Cash wallet', 'E-wallet': 'E-wallet', 'Kantong anggaran': 'Budget pocket', 'Kantong tabungan': 'Savings pocket', 'Rekening utama': 'Main account', 'Kantong belanja dapur': 'Groceries pocket', 'Kantong tagihan': 'Bills pocket', 'Kantong darurat': 'Emergency pocket', 'Saldo awal': 'Opening balance', 'Saldo per tanggal': 'Balance as of', 'Jatah / bulan': 'Monthly budget', 'Saldo minimum': 'Minimum balance', 'Nomor rekening / akun': 'Account number', 'Pemegang': 'Holder', 'Kegunaan / catatan': 'Purpose / notes', 'Dompet': 'Wallet', 'Ke dompet': 'To wallet', 'Dari dompet': 'From wallet', 'Masuk ke dompet': 'Into wallet', 'Dibayar dari dompet': 'Paid from wallet', 'Tanpa dompet': 'No wallet', 'Pilih dompet': 'Choose wallet', 'Dibagi ke': 'Split into', 'Isi sesuai jatah': 'Fill by budget', 'Kosongkan': 'Clear', 'Total dibagi': 'Total split', 'Bagi sekarang': 'Split now', 'Hapus dompet?': 'Delete wallet?', 'Dompet dihapus': 'Wallet deleted', 'Atur di Arus Kas': 'Fix in Cash Flow', 'Atur ke mana uang keluarga disimpan': 'Organise where the family money is kept', 'Dompet asal dan tujuan harus berbeda': 'Source and destination wallets must differ', 'Isi nominal untuk minimal satu kantong': 'Enter an amount for at least one pocket', 'Pilih dompet sumber': 'Choose a source wallet', 'Pindahkan dari satu dompet ke beberapa kantong sekaligus': 'Move from one wallet into several pockets at once', 'Bonus/THR': 'Bonus', 'Hasil investasi': 'Investment returns', 'Catat pemasukan, pengeluaran & pindah dana.': 'Record income, expenses & transfers.', 'Kas, dompet, tabungan, cicilan, aset.': 'Cash, wallets, savings, debts, assets.', 'Pisahkan uang ke rekening, dompet tunai, e-wallet, dan kantong anggaran.': 'Split money across accounts, cash, e-wallets and budget pockets.', 'menunggu': 'pending', 'Riwayat': 'History',
  // Persetujuan bersama
  'Kabar & persetujuan': 'News & approvals', 'Semua yang terjadi di keluarga, dan keputusan yang perlu disepakati': 'Everything happening in the family, and decisions to agree on', 'Perlu ditinjau': 'To review', 'Pengajuanku': 'My requests', 'Kabar': 'News', 'Buka': 'Open', 'Menunggu persetujuan': 'Awaiting approval', 'Perlu revisi': 'Needs revision', 'Ditolak': 'Rejected', 'Disetujui': 'Approved', 'Setuju': 'Approve', 'Minta revisi': 'Request revision', 'Tolak': 'Reject', 'Edit': 'Edit', 'Revisi & ajukan ulang': 'Revise & resubmit', 'Kirim permintaan revisi': 'Send revision request', 'Apa yang perlu diperbaiki?': 'What needs to be fixed?', 'Alasan menolak (opsional)': 'Reason for rejecting (optional)', 'Menunggu tinjauan.': 'Awaiting review.', 'Tidak ada yang perlu ditinjau': 'Nothing to review', 'Tidak ada pengajuan yang menunggu': 'No pending requests', 'Belum ada kabar dari anggota lain.': 'No news from other members yet.', 'menambah': 'adding', 'mengubah': 'changing', 'menghapus': 'deleting', 'Diajukan · menunggu persetujuan pasangan': 'Submitted · awaiting partner approval', 'Pengajuan dibatalkan': 'Request cancelled', 'Permintaan revisi dikirim': 'Revision request sent', 'Pengajuan ditolak': 'Request rejected', 'Masih menunggu persetujuan. Gunakan Setuju, Minta revisi, atau Tolak.': 'Still awaiting approval. Use Approve, Request revision or Reject.', 'Pengajuanmu masih menunggu. Batalkan dulu bila ingin mengubahnya.': 'Your request is still pending. Cancel it first to change it.', 'Aturan persetujuan': 'Approval rules', 'Wajib persetujuan': 'Require approval', 'Persetujuan aktif': 'Approval on', 'Persetujuan nonaktif': 'Approval off', 'Butuh persetujuan jika nominal ≥': 'Needs approval when amount ≥', 'Kosongkan atau 0 untuk menonaktifkan batas nominal.': 'Leave empty or 0 to disable the amount limit.', 'Aturan persetujuan disimpan': 'Approval rules saved', 'Hal penting baru berlaku setelah disetujui pasangan. Pasangan bisa menyetujui, meminta revisi, atau menolak; pengaju bisa mengedit atau membatalkan. Semua aktivitas lain tetap tercatat di Kabar.': 'Important items only take effect once your partner approves. Your partner can approve, request a revision or reject; the requester can edit or cancel. All other activity is still recorded in News.', 'Anggaran Pra-nikah': 'Premarital budget',
  // Kolom koleksi (detail)
  'Air': 'Water', 'Akad / dokumen': 'Contract / documents', 'Amanah': 'Trust', 'Apresiasi untuk pasangan': 'Appreciation for partner', 'Arti': 'Meaning', 'Asuransi s.d.': 'Insured until', 'Atas nama': 'Registered to', 'Autodebet': 'Auto-debit', 'Bacaan (latin)': 'Reading (Latin)', 'Bagian rumah': 'Part of the house', 'Bahan': 'Ingredients', 'Bank / platform': 'Bank / platform', 'Bayi & anak': 'Baby & kids', 'Bengkel langganan': 'Regular workshop', 'Bentuk': 'Format', 'Berat ibu (kg)': 'Mother\'s weight (kg)', 'Berat janin (gram)': 'Fetal weight (g)', 'Bukti': 'Proof', 'Bukti / buku KIA': 'Proof / MCH book', 'Buku': 'Book', 'Bumbu & dapur': 'Spices & pantry', 'Bunga (% / tahun)': 'Interest (% / year)', 'Camilan': 'Snack', 'Cara bayar': 'Payment method', 'Daging & ikan': 'Meat & fish', 'Dapur': 'Kitchen', 'Darurat': 'Emergency', 'Deposito': 'Time deposit', 'Diagnosis': 'Diagnosis', 'Diangkat oleh': 'Raised by', 'Dihafal (ayat)': 'Memorised (verses)', 'Dipegang oleh': 'Held by', 'Diresepkan oleh': 'Prescribed by', 'Disalurkan lewat': 'Given through', 'Ditanggung': 'Covered by', 'Diterbitkan oleh': 'Issued by', 'Dokter': 'Doctor', 'Dokter / bidan / RS': 'Doctor / midwife / hospital', 'Dokter anak': 'Paediatrician', 'Domisili': 'Lives in', 'Dosis': 'Dose', 'Dosis ke-': 'Dose no.', 'Dress code / bawaan': 'Dress code / what to bring', 'Durasi': 'Duration', 'Elektronik': 'Electronics', 'Evaluasi pada': 'Review on', 'Faskes / RS': 'Clinic / hospital', 'Garansi s.d.': 'Warranty until', 'Giliran kita': 'Our turn', 'Guru / murajaah dengan': 'Teacher / review partner', 'Guru / wali kelas': 'Teacher / homeroom', 'Harga beli': 'Purchase price', 'Hari keluarga': 'Family day', 'Hasil & saran': 'Results & advice', 'Hobi / minat': 'Hobbies / interests', 'Hutang-piutang': 'Debts & receivables', 'ID pelanggan': 'Customer ID', 'Ide perayaan': 'Celebration idea', 'Jadwal berikutnya': 'Next schedule', 'Jam minum': 'Time to take', 'Jasa': 'Services', 'Kantor': 'Employer', 'Kapal': 'Ship', 'Kartu kredit': 'Credit card', 'Kebersihan': 'Cleaning', 'Kebutuhan masing-masing': 'Each person\'s needs', 'Keluhan / pemeriksaan': 'Complaint / check-up', 'Kenangan': 'Memory', 'Kereta': 'Train', 'Kesan': 'Impressions', 'Kilometer terakhir': 'Last odometer (km)', 'Kode booking': 'Booking code', 'Kontak agen': 'Agent contact', 'Kontrol berikutnya': 'Next check-up', 'Langganan': 'Subscription', 'Langkah & rencana': 'Steps & plan', 'Lingkar kepala (cm)': 'Head circumference (cm)', 'Listrik': 'Electricity', 'Lokasi / penyimpanan': 'Location / storage', 'Lomba': 'Competition', 'Manfaat & catatan': 'Benefits & notes', 'Medis': 'Medical', 'Merek / tipe': 'Brand / model', 'Metode': 'Method', 'Metode bayar': 'Payment method', 'Minuman': 'Drinks', 'Mobil': 'Car', 'Motor': 'Motorbike', 'Mulai': 'Start', 'Nama agen': 'Agent name', 'Niat / catatan': 'Intention / notes', 'Nilai sekarang': 'Current value', 'Nomor polis': 'Policy number', 'Nomor rekening': 'Account number', 'Pagi & petang': 'Morning & evening', 'Pakaian': 'Clothing', 'Pemberi pinjaman': 'Lender', 'Penanggung jawab': 'Person in charge', 'Pensiun': 'Retirement', 'Perabot': 'Furniture', 'Perkakas': 'Tools', 'Perkiraan harga': 'Estimated price', 'Perlengkapan mandi': 'Toiletries', 'Pertama kali': 'First time', 'Pesan': 'Message', 'Pesawat': 'Plane', 'Pinjaman pribadi': 'Personal loan', 'Porsi (orang)': 'Servings (people)', 'Premi / bulan': 'Premium / month', 'Prestasi': 'Achievement', 'Pribadi': 'Self-paid', 'Prioritas': 'Priority', 'Rangkuman': 'Summary', 'Rapat orang tua': 'Parent meeting', 'Rapor': 'Report card', 'Reaksi / catatan': 'Reaction / notes', 'Rekaman': 'Recording', 'Rekening / dompet': 'Account / wallet', 'Rencana minggu depan': 'Next week\'s plan', 'Rendah': 'Low', 'Resep / tautan': 'Recipe / link', 'Ruangan / area': 'Room / area', 'Saksi': 'Witness', 'Satuan (mis. halaman)': 'Unit (e.g. pages)', 'Sayur & buah': 'Fruit & veg', 'Sedang': 'Medium', 'Sekolah / kelas': 'School / grade', 'Sepeda': 'Bicycle', 'Servis berikutnya': 'Next service', 'Setoran / bulan': 'Deposit / month', 'Setoran rutin / bulan': 'Monthly deposit', 'Sisa stok': 'Stock left', 'Sisa tenor (bulan)': 'Remaining term (months)', 'Sosial': 'Social', 'Sudah berangkat': 'Departed', 'Sumber': 'Source', 'Syukur hari ini': 'Today\'s gratitude', 'Tahun': 'Year', 'Tanggal beli': 'Purchase date', 'Tanggal ditulis': 'Date written', 'Tanggal perolehan': 'Acquisition date', 'Tanggal terbit': 'Issue date', 'Target dana': 'Target amount', 'Target tercapai': 'Target date', 'Tekanan darah': 'Blood pressure', 'Teks Arab': 'Arabic text', 'Telepon lain': 'Other phone', 'Tempat / faskes': 'Place / clinic', 'Tempat / tautan': 'Place / link', 'Tempat ukur': 'Measured at', 'Tertanggung': 'Insured person', 'Tetangga': 'Neighbours', 'Tidur': 'Sleep', 'Tinggi': 'High', 'Toko': 'Store', 'Toko / pihak': 'Store / party', 'Transportasi': 'Transport', 'Tuan rumah / tempat': 'Host / venue', 'Tukang / vendor': 'Handyman / vendor', 'Tunai': 'Cash', 'Uang pertanggungan': 'Sum insured', 'Ujian': 'Exam', 'Untuk keluhan': 'For', 'Usia saat itu': 'Age at the time', 'Yang memasak': 'Cooked by', 'Yang merencanakan': 'Planned by', 'Zakat Profesi': 'Income zakat',
  // Profil, anggota & undangan (Supabase)
  'Kepala keluarga': 'Head of family', 'Identitas': 'Identity', 'Belum diundang': 'Not invited', 'Kode baru': 'New code', 'Undang lagi': 'Invite again', 'Keluarkan': 'Remove', 'Ya, keluarkan': 'Yes, remove', 'Ya, hapus': 'Yes, delete', 'Data pernikahan': 'Wedding details', 'Ubah data pernikahan': 'Edit wedding details', 'Untuk hitung mundur & info akad': 'For the countdown & ceremony info', 'Golongan darah': 'Blood type', 'Rhesus': 'Rhesus', 'Positif (+)': 'Positive (+)', 'Negatif (−)': 'Negative (−)', 'Alergi': 'Allergies', 'Catatan medis': 'Medical notes', 'Kontak darurat': 'Emergency contact', 'Nomor lain': 'Other number', 'Bahasa cinta': 'Love language', 'Kata-kata': 'Words', 'Hadiah': 'Gifts', 'Bantuan': 'Acts of service', 'Sentuhan': 'Touch', 'Ukuran baju': 'Clothing size', 'Ukuran sepatu': 'Shoe size', 'Hobi': 'Hobbies', 'Makanan favorit': 'Favourite food', 'Nama panggilan': 'Nickname', 'Tempat lahir': 'Place of birth', 'Pendidikan terakhir': 'Highest education', 'Instansi / perusahaan': 'Organisation / company', 'Alamat': 'Address', 'Instagram': 'Instagram', 'Pilih': 'Select', 'Lahir': 'Born', 'Satu-dua kalimat tentang dirimu': 'A sentence or two about yourself', 'Hanya anggota keluargamu yang bisa melihat profil ini.': 'Only your family members can see this profile.', 'Isi nama lengkap': 'Enter your full name', 'Belum menulis tentang dirinya.': 'Has not written about themselves yet.', 'Profil belum diisi.': 'Profile not filled in yet.', 'Lihat profil': 'View profile', 'Ukuran baju / sepatu': 'Clothing / shoe size', 'Keluarga dibuat': 'Family created', 'Pasangan bergabung': 'Partner joined', 'Menunggu pasangan': 'Waiting for partner', 'Kirim undangan ke pasangan': 'Send invitation to partner', 'Kirim': 'Send', 'Undangan dibatalkan': 'Invitation cancelled', 'Anggota dikeluarkan': 'Member removed', 'Anggota dihapus': 'Member deleted', 'Akses akun ini ke keluarga akan dicabut.': 'This account\'s access to the family will be revoked.', 'Anggota dan undangannya akan dihapus.': 'The member and their invitation will be deleted.', 'Kode undangan dibuat server, hanya bisa dipakai sekali, dan berlaku 14 hari. Pasangan mendapat akses penuh; anggota lain hanya modul yang dipilih.': 'Invite codes are created by the server, single-use and valid for 14 days. Partners get full access; other members only the selected modules.', 'Setelah kode dibuat, kirim lewat WhatsApp, Email, SMS, atau Telegram.': 'Once the code is created, send it via WhatsApp, Email, SMS or Telegram.', 'Isi nama pasangan': 'Enter partner name', 'Membuat…': 'Creating…', 'Mengunggah…': 'Uploading…', 'Lupa kata sandi?': 'Forgot password?', 'Kata sandi baru': 'New password', 'Ulangi kata sandi': 'Repeat password', 'Simpan kata sandi': 'Save password', 'Lewati': 'Skip', 'Kata sandi diperbarui': 'Password updated', 'Terisi otomatis dari tautan undangan.': 'Filled in automatically from the invite link.', 'Isi jika kamu diundang pasangan atau keluarga. Kosongkan untuk membuat keluarga baru.': 'Fill in if your partner or family invited you. Leave empty to create a new family.', 'Data keluarga belum bisa dimuat': 'Family data could not be loaded', 'Periksa koneksi internet, lalu coba lagi.': 'Check your internet connection, then try again.', 'Coba lagi': 'Try again', 'Supabase belum terhubung': 'Supabase is not connected', 'Buat keluarga baru': 'Create a new family', 'Gabung dengan kode': 'Join with a code', 'Menghubungkan…': 'Connecting…', 'Selamat bergabung sebagai pasangan': 'Welcome, you joined as partner', 'Semua catatan dihapus': 'All records deleted',
  // Umum & navigasi
  'Selamat pagi': 'Good morning', 'Selamat siang': 'Good afternoon', 'Selamat sore': 'Good evening', 'Selamat malam': 'Good night', 'dari': 'of', 'Foto atau PDF · maks': 'Photo or PDF · max',
  'Belum ada isi': 'Empty', 'Belum ada grafik': 'No chart yet', 'Muncul setelah transaksi pertama dicatat.': 'Appears after the first transaction.', 'Tidak ada yang mendesak': 'Nothing urgent', 'Perkiraan zakat mal:': 'Estimated wealth zakat:', '2,5% dari tabungan, bila mencapai nisab (85 g emas) & haul 1 tahun.': '2.5% of savings, once it reaches nisab (85 g gold) for one lunar year.',
  'Belum selesai': 'Not done', 'Belum lunas': 'Unpaid', 'Belum': 'Not yet', 'Belum dibeli': 'Not bought', 'Butuh persetujuan berdua': 'Needs both to approve', 'Tidak perlu persetujuan': 'No approval needed', 'Persetujuan berdua': 'Joint approval', 'Tulis di sini…': 'Write here…', 'Belum berangkat': 'Not departed', 'Belum dikemas': 'Not packed',
  'Profil saya': 'My profile', 'Nama lengkap': 'Full name', 'WhatsApp': 'WhatsApp', 'Kota': 'City', 'Mis. Bandung': 'e.g. Bandung', 'Tentang aku': 'About me', 'Satu kalimat tentang dirimu': 'One sentence about yourself', 'Unggah foto': 'Upload photo', 'Ganti foto': 'Change photo', 'JPG atau PNG, dipotong persegi otomatis.': 'JPG or PNG, cropped square automatically.', 'Tanggal akad': 'Ceremony date', 'Mis. Seperangkat alat salat & emas 10 g': 'e.g. Prayer set & 10 g gold', 'Data pernikahan disimpan': 'Wedding details saved', 'Keluarga': 'Family', 'Unggah logo': 'Upload logo', 'Ganti logo': 'Change logo', 'Tampil di header Dashboard.': 'Shown in the Dashboard header.', 'Alamat rumah': 'Home address', 'Jalan, kota, kode pos': 'Street, city, postcode', 'Motto keluarga': 'Family motto', 'Mis. Sakinah, mawaddah, warahmah': 'e.g. Peace, love and mercy', 'Data keluarga disimpan': 'Family details saved', 'Preferensi': 'Preferences', 'Terang': 'Light', 'Gelap': 'Dark', 'Data & akun': 'Data & account', 'Cadangkan data': 'Back up data', 'Unduh semua catatan (.json)': 'Download all records (.json)', 'Pulihkan data': 'Restore data', 'Dari file cadangan': 'From a backup file', 'Akhiri sesi di perangkat ini': 'End the session on this device', 'Tidak bisa dibatalkan': 'Cannot be undone', 'Semua catatan di semua modul akan dihapus permanen.': 'Every record in every module will be deleted permanently.', 'Cadangan diunduh': 'Backup downloaded', 'Data dipulihkan': 'Data restored', 'File cadangan tidak valid': 'Invalid backup file', 'Kirim undangan': 'Send invitation', 'Kirim lewat': 'Send via', 'Salin tautan': 'Copy link', 'Bagikan': 'Share', 'Tautan undangan disalin': 'Invite link copied', 'Batalkan': 'Cancel', 'Undang anggota': 'Invite member', 'Ubah anggota': 'Edit member', 'Akses hanya ke modul yang dipilih': 'Access to selected modules only', 'Akses penuh ke semua modul': 'Full access to every module', 'Buat & kirim': 'Create & send', 'Setelah dibuat, pilih kirim lewat WhatsApp, Email, SMS, atau Telegram.': 'After creating, send it via WhatsApp, Email, SMS or Telegram.', 'Undangan dibuat': 'Invitation created', 'Undangan dikirim lewat aplikasi pilihanmu. Penerima mendaftar dengan tautan/kode; pasangan mendapat akses penuh, anggota lain hanya modul yang kamu pilih.': 'Invitations are sent through the app you choose. Recipients sign up with the link/code; partners get full access, other members only the modules you pick.', 'Nama pasangan': 'Partner name', 'Orang tua': 'Parent', 'Mertua': 'In-law', 'Saudara': 'Sibling', 'Asisten rumah tangga': 'Housekeeper',
  'Sen': 'Mon', 'Sel': 'Tue', 'Rab': 'Wed', 'Kam': 'Thu', 'Jum': 'Fri', 'Sab': 'Sat', 'Min': 'Sun',
  'Kembali': 'Back', 'Kembali ke Dashboard': 'Back to Dashboard', 'Tambah': 'Add', 'Tambah cepat': 'Quick add', 'Ubah': 'Edit', 'Hapus': 'Delete', 'Simpan': 'Save', 'Batal': 'Cancel', 'Tutup': 'Close',
  'Lihat': 'View', 'Unduh': 'Download', 'Unduh lampiran': 'Download attachments', 'Ekspor': 'Export', 'Ekspor CSV': 'Export CSV', 'Cari': 'Search', 'Cari…': 'Search…', 'Cari (Ctrl+K)': 'Search (Ctrl+K)',
  'Cari di Family Hub': 'Search Family Hub', 'Cari di semua modul': 'Search all modules', 'Tidak ditemukan.': 'Nothing found.', 'Semua': 'All', 'Lain-lain': 'Others', 'Lebih': 'More',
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
  'Terlambat': 'Late', 'Menunggu dikerjakan': 'Waiting', 'Dikerjakan sekarang': 'In progress now', 'Semua tepat waktu': 'All on time', 'Lewat tenggat': 'Past due', 'Total anggaran': 'Total budget', 'Harga': 'Price', 'Lamaran': 'Engagement', 'Hantaran': 'Engagement gifts', 'Detail acara': 'Event details', 'Atur anggaran': 'Set budget', 'Anggaran lamaran': 'Engagement budget', 'Anggaran per kategori': 'Budget by category', 'Sudah dibayar': 'Paid', 'Sisa anggaran': 'Budget left', 'Lebih anggaran': 'Over budget', 'Menuju lamaran': 'Until the engagement', 'Akan datang': 'Coming up', 'Semua pengingat': 'All reminders', '30 hari ke depan': 'Next 30 days', 'Tampilkan agenda keluarga': 'Show family agenda', 'Semua agenda keluarga': 'All family agenda', '1 bulan': '1 month', '6 bulan': '6 months', 'Agenda ke depan': 'Upcoming agenda', '6 bulan ini': 'These 6 months', '12 bulan ke depan': 'Next 12 months', 'Jadwal & acara': 'Schedules & events', 'Tugas & target': 'Tasks & goals', 'Tagihan & keuangan': 'Bills & finance', 'Kesehatan & anak': 'Health & kids', 'Keluarga & momen': 'Family & moments', 'Hari pernikahan': 'Wedding day', 'Konsumsi': 'Food & drinks', 'Busana & rias': 'Outfit & makeup', 'Sewa tempat': 'Venue rent', 'Tangkap Kata': 'Word Catch', 'Mulai main': 'Start game', 'Skor keluarga': 'Family scores', 'Kamus kata': 'Word dictionary', 'Level': 'Level', 'Campur semua': 'Mix all', 'Main lagi': 'Play again', 'Ganti level': 'Change level', 'Perlu diulang': 'Needs practice', 'Berhasil ditangkap': 'Caught', 'Dijeda': 'Paused', 'Lanjut': 'Resume', 'Suara nyala': 'Sound on', 'Suara mati': 'Sound off', 'Anak kecil': 'Young kids', 'Anak & remaja': 'Kids & teens', 'Dewasa': 'Adults', 'Main': 'Play', 'Kata': 'Words', 'Permainan selesai': 'Game over', 'Rekor baru!': 'New record!', 'Hewan': 'Animals', 'Buah': 'Fruits', 'Warna': 'Colours', 'Tumbuhan': 'Plants', 'Benda di rumah': 'Things at home', 'Kata kerja': 'Verbs', 'Terpakai': 'Spent', 'Kontribusi': 'Contribution',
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
  // Sapaan Beranda
  'Hari ini': 'Today', 'Semangat ya, kamu nggak sendirian': 'You’ve got this, you’re not alone', 'Pagi terasa lengkap ada kamu': 'Mornings are complete with you', 'Jangan lupa makan, ya': 'Don’t forget to eat', 'Pelan-pelan saja, kamu hebat': 'Take it slow, you’re doing great', 'Capekmu pasti terbayar': 'It will all be worth it', 'Pulang, ada yang menunggumu': 'Come home, someone is waiting', 'Terima kasih sudah berjuang hari ini': 'Thank you for today’s effort', 'Istirahat, besok kita lanjut lagi': 'Rest now, we go again tomorrow', 'Jatuh cinta lagi, tiap hari': 'Fall in love again, every day', 'Semangat ya, calon pengantin': 'You’ve got this, newlywed-to-be', 'Pelan-pelan, yang penting berdua': 'Take it slow, together', 'Sebentar lagi satu rumah': 'Soon under one roof', 'Semangat hari ini, ya!': 'Have a great day!', 'Cerita harimu, yuk': 'Tell us about your day', 'Mimpi indah, ya': 'Sweet dreams', 'Kamu kebanggaan keluarga': 'You make the family proud', 'Ada yang sayang kamu di sini': 'You are loved here', 'Aku di sini, ya': 'I’m right here', 'Makasih sudah jadi kamu': 'Thank you for being you', 'Kita tim terbaik': 'We’re the best team', 'Aku bangga sama kamu': 'I’m proud of you',
  // Kartu Beranda
  'Gimana harimu?': 'How was your day?', 'Asyik, tularkan!': 'Great, spread it!', 'Semangat, ya': 'Keep going', 'Istirahat, ya': 'Get some rest', 'Peluk dulu': 'Have a hug',
  'Total saldo': 'Total balance', 'Atur tanggal': 'Set a date', 'Lihat semua': 'See all', 'Mulai isi': 'Get started', 'Belum ada catatan': 'No records yet',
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
  [/^Sudah peluk (.+) pagi ini\?$/, (m) => `Hugged ${m[1]} this morning?`], [/^Kabari (.+), pasti senang$/, (m) => `Text ${m[1]}, it’ll mean a lot`], [/^Sebentar lagi ketemu (.+)$/, (m) => `You’ll see ${m[1]} soon`], [/^Peluk (.+) sebelum tidur$/, (m) => `Hug ${m[1]} before bed`],
  [/^(.+) beruntung punya kamu$/, (m) => `${m[1]} is lucky to have you`], [/^Bilang sayang ke (.+), yuk$/, (m) => `Tell ${m[1]} you love them`], [/^Rumah itu kamu dan (.+)$/, (m) => `Home is you and ${m[1]}`], [/^Doakan (.+) malam ini$/, (m) => `Pray for ${m[1]} tonight`], [/^(\d+) hari lagi bersama (.+)$/, (m) => `${m[1]} days until you and ${m[2]}`],
  [/^(\d+) hari lagi$/, (m) => `in ${m[1]} days`],
  [/^(\d+)% siap$/, (m) => `${m[1]}% ready`],
  [/^(\d+) telat$/, (m) => `${m[1]} late`],
  [/^Masuk (\d.*)$/, (m) => `In ${m[1]}`],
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
