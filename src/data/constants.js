import {
  Gem, Heart, Shirt, Cake, Mail, CalendarDays, Camera, Flower2, Wine, Building2,
  Music, Car, Gift, Wallet, Users, Clock, Sparkles, UtensilsCrossed, Palette, Package,
} from 'lucide-react'

export const APP_NAME = 'Family Hub'
export const APP_TAGLINE = 'Family Hub'

// Nama pasangan diisi saat pengisian data awal; objek ini diperbarui oleh store.
export const USERS = {
  p1: { id: 'p1', name: 'Pasangan 1', short: 'Pasangan 1', role: 'Calon Pengantin Pria', color: '#C9505C', initial: '1' },
  p2: { id: 'p2', name: 'Pasangan 2', short: 'Pasangan 2', role: 'Calon Pengantin Wanita', color: '#E8707B', initial: '2' },
  berdua: { id: 'berdua', name: 'Berdua', short: 'Berdua', role: 'Kalian berdua', color: '#FF8B94', initial: '♥' },
}
export function applyNames(settings = {}, members = []) {
  const n1 = settings.name1?.trim() || 'Saya'
  const n2 = settings.name2?.trim() || settings.partner?.name?.trim() || 'Pasangan'
  // Nama bawaan dipakai utuh agar tidak jadi "Pasangan & Pasangan"
  const short = (n, set) => (set ? n.split(/\s+/)[0] : n)
  Object.assign(USERS.p1, { name: n1, short: short(n1, settings.name1?.trim()), initial: n1 === 'Saya' ? '1' : n1[0].toUpperCase(), role: settings.role1 || 'Calon Pengantin Pria', photo: settings.profiles?.p1?.photo || '' })
  Object.assign(USERS.p2, { name: n2, short: short(n2, settings.name2?.trim() || settings.partner?.name?.trim()), initial: n2 === 'Pasangan' ? '2' : n2[0].toUpperCase(), role: settings.role2 || 'Calon Pengantin Wanita', photo: settings.profiles?.p2?.photo || '' })
  USERS.berdua.role = `${n1} & ${n2}`
  // Anggota tambahan (mis. anak) dengan akses terbatas
  for (const k of Object.keys(USERS)) if (k.startsWith('m_')) delete USERS[k]
  for (const m of members) {
    const nm = m.name?.trim() || 'Anggota'
    USERS[m.id] = { id: m.id, name: nm, short: nm.split(/\s+/)[0], initial: nm[0].toUpperCase(), role: m.role || 'Anak', color: '#FF8B94', photo: m.photo || '', modules: m.modules ?? [], member: true }
  }
}

export const PERIODS = [
  { id: '12b', label: '12 Bulan Sebelum' },
  { id: '6b', label: '6 Bulan Sebelum' },
  { id: '3b', label: '3 Bulan Sebelum' },
  { id: '1b', label: '1 Bulan Sebelum' },
  { id: '1m', label: '1 Minggu Sebelum' },
  { id: 'h', label: 'Hari H' },
]

export const TASK_STATUS = [
  { id: 'todo', label: 'Belum Mulai', color: '#CFA9B9' },
  { id: 'doing', label: 'Proses', color: '#FFD3B6' },
  { id: 'done', label: 'Selesai', color: '#FF8B94' },
]

export const PRIORITIES = {
  tinggi: { label: 'Tinggi', color: '#D95F6B' },
  sedang: { label: 'Sedang', color: '#FFAAA5' },
  rendah: { label: 'Rendah', color: '#E8707B' },
}

export const BUDGET_CATEGORIES = [
  { id: 'venue', name: 'Venue', icon: Building2 },
  { id: 'katering', name: 'Katering', icon: UtensilsCrossed },
  { id: 'busana', name: 'Busana', icon: Shirt },
  { id: 'dekorasi', name: 'Dekorasi', icon: Flower2 },
  { id: 'dokumentasi', name: 'Dokumentasi', icon: Camera },
  { id: 'undangan', name: 'Undangan', icon: Mail },
  { id: 'mahar', name: 'Mahar & Seserahan', icon: Gift },
  { id: 'hiburan', name: 'Hiburan', icon: Music },
  { id: 'cincin', name: 'Cincin', icon: Gem },
  { id: 'lain', name: 'Lain-lain', icon: Package },
]

export const TONES = ['pink', 'peach', 'butter', 'mint', 'sky', 'lilac']
export const CATEGORY_TONE = Object.fromEntries(BUDGET_CATEGORIES.map((c, i) => [c.id, TONES[i % TONES.length]]))
export const CATEGORY_ICON = Object.fromEntries(BUDGET_CATEGORIES.map((c) => [c.id, c.icon]))
export const categoryName = (id) => BUDGET_CATEGORIES.find((c) => c.id === id)?.name ?? id

export const CHART_COLORS = ['#FF8B94', '#A8E6CF', '#FFD3B6', '#FFAAA5', '#DCEDC1', '#E8707B', '#6CC4A1', '#F5B08A', '#9CC97A', '#C9505C']

export const GUEST_CATEGORIES = ['Keluarga Pria', 'Keluarga Wanita', 'Teman', 'Rekan Kerja']
export const RSVP = ['Hadir', 'Tidak', 'Belum']

export const VENDOR_STATUS = ['Survei', 'Negosiasi', 'Booking', 'Lunas']

export const EVENT_TYPES = {
  fitting: { label: 'Fitting Baju', icon: Shirt },
  vendor: { label: 'Pertemuan Vendor', icon: Users },
  prewedding: { label: 'Foto Prewedding', icon: Camera },
  pengajian: { label: 'Pengajian', icon: Sparkles },
  akad: { label: 'Akad Nikah', icon: Gem },
  resepsi: { label: 'Resepsi', icon: Wine },
  lain: { label: 'Lainnya', icon: CalendarDays },
}

export const MOOD_TAGS = ['Dekorasi', 'Gaun', 'Kue', 'Tema Warna', 'Venue', 'Bunga', 'Undangan']

export const NOTE_TYPES = {
  ide: { label: 'Ide', tone: 'butter' },
  pesan: { label: 'Pesan untuk Pasangan', tone: 'pink' },
  penting: { label: 'Penting', tone: 'sky' },
}

export const QUOTES = [
  { text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.', source: 'QS. Ar-Rum: 21' },
  { text: 'Baarakallahu laka wa baaraka ‘alaika wa jama‘a bainakumaa fii khair.', source: 'Doa untuk pengantin — HR. Abu Dawud' },
  { text: 'Mereka adalah pakaian bagimu, dan kamu pun adalah pakaian bagi mereka.', source: 'QS. Al-Baqarah: 187' },
  { text: 'Rabbana hab lana min azwajina wa dzurriyyatina qurrata a‘yun.', source: 'QS. Al-Furqan: 74' },
  { text: 'Cinta bukan tentang saling menatap, tetapi melihat ke arah yang sama, bersama-sama.', source: 'Antoine de Saint-Exupéry' },
  { text: 'Persiapan terbaik adalah yang dikerjakan berdua, dengan sabar dan saling percaya.', source: 'Untuk kalian berdua' },
]

export { Heart, Cake, Car, Wallet, Clock, Gift, Palette }
