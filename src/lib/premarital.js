/* Satu sumber hitungan Pra-nikah supaya semua halaman sinkron:
 * - Anggaran pernikahan = biaya yang dicatat + vendor yang sudah dipesan + seserahan
 * - Pembayaran yang ditautkan ke vendor mengurangi sisa tagihan vendor itu (tidak dihitung dua kali)
 * - Seserahan yang sudah dibeli otomatis tercatat di kategori "Mahar & Seserahan"
 * - Lamaran punya anggaran sendiri */
import { BUDGET_CATEGORIES } from '../data/constants'
import { isLive } from './finance'

export const PAID = ['DP', 'Lunas']
export const BOOKED = ['Booking', 'Lunas']
export const TX_STATUS = ['Rencana', 'DP', 'Lunas']
const num = (v) => Number(v) || 0
const sum = (list, f) => list.reduce((s, x) => s + num(f(x)), 0)
export const isPaid = (t) => PAID.includes(t.status ?? 'Lunas')

/** Pembayaran tercatat untuk satu vendor */
export function vendorPayments(data, vendorId) {
  const list = (data.transactions ?? []).filter((t) => isLive(t) && t.vendorId === vendorId)
  return { paid: sum(list.filter(isPaid), (t) => t.amount), planned: sum(list.filter((t) => !isPaid(t)), (t) => t.amount), count: list.length }
}

/** Anggaran pernikahan per kategori: alokasi, sudah dibayar, perkiraan total */
export function weddingBudget(data) {
  const tx = (data.transactions ?? []).filter(isLive)
  const vendors = (data.vendors ?? []).filter((v) => isLive(v) && BOOKED.includes(v.status))
  const ses = (data.seserahan ?? []).filter(isLive)
  const alloc = data.budget?.allocations ?? {}
  const rows = BUDGET_CATEGORIES.map((c) => {
    const t = tx.filter((x) => x.category === c.id)
    const paidTx = sum(t.filter(isPaid), (x) => x.amount)
    const planTx = sum(t.filter((x) => !isPaid(x)), (x) => x.amount)
    // sisa nilai vendor terpesan yang belum tercatat lewat pembayaran tertaut
    const vendorRest = sum(vendors.filter((v) => v.category === c.id), (v) => Math.max(0, num(v.price) - sum(t.filter((x) => x.vendorId === v.id), (x) => x.amount)))
    const sesBought = c.id === 'mahar' ? sum(ses.filter((i) => i.bought), (i) => i.price) : 0
    const sesLeft = c.id === 'mahar' ? sum(ses.filter((i) => !i.bought), (i) => i.price) : 0
    const plan = num(alloc[c.id])
    const paid = paidTx + sesBought
    const estimate = paid + planTx + vendorRest + sesLeft
    return { ...c, plan, paid, estimate, toPay: estimate - paid, overPaid: plan > 0 && paid > plan, overEst: plan > 0 && estimate > plan }
  })
  const allocSum = sum(rows, (r) => r.plan)
  // total = jumlah alokasi (otomatis); total lama yang diketik manual hanya dipakai bila belum ada alokasi
  const total = allocSum || num(data.budget?.total)
  const paid = sum(rows, (r) => r.paid)
  const estimate = sum(rows, (r) => r.estimate)
  return { rows, total, allocSum, paid, estimate, toPay: estimate - paid, left: total - paid }
}

/** Seserahan yang sudah dibeli, ditampilkan sebagai baris otomatis di daftar biaya */
export const autoSeserahanRows = (data) => (data.seserahan ?? []).filter((i) => isLive(i) && i.bought && num(i.price) > 0)
  .map((i) => ({ id: `ses-${i.id}`, auto: 'seserahan', title: `${i.type === 'Mahar' ? 'Mahar' : 'Seserahan'}: ${i.name}`, category: 'mahar', amount: num(i.price), status: 'Lunas', payer: i.buyer, date: String(i.completedAt ?? i.createdAt ?? '').slice(0, 10) }))

/* ── Lamaran ── */
export const ENG_CATS = [
  { id: 'cincin', name: 'Cincin' },
  { id: 'hantaran', name: 'Hantaran' },
  { id: 'konsumsi', name: 'Konsumsi' },
  { id: 'busana', name: 'Busana & rias' },
  { id: 'dekorasi', name: 'Dekorasi' },
  { id: 'dokumentasi', name: 'Dokumentasi' },
  { id: 'transport', name: 'Transportasi' },
  { id: 'tempat', name: 'Sewa tempat' },
  { id: 'lain', name: 'Lain-lain' },
]

export function engagementStats(data) {
  const e = data.engagement ?? {}
  const costs = (data.engagement_costs ?? []).filter(isLive)
  const gifts = (data.engagement_gifts ?? []).filter(isLive)
  const alloc = e.alloc ?? {}
  const allocSum = ENG_CATS.reduce((s, c) => s + num(alloc[c.id]), 0)
  const budget = allocSum || num(e.budget)
  const per = Object.fromEntries(ENG_CATS.map((c) => [c.id, { alloc: num(alloc[c.id]), spent: 0, planned: 0 }]))
  for (const c of costs) { const r = per[c.category] ?? per.lain; if (isPaid(c)) r.spent += num(c.amount); else r.planned += num(c.amount) }
  for (const g of gifts) { if (g.bought) per.hantaran.spent += num(g.price); else per.hantaran.planned += num(g.price) }
  const spent = Object.values(per).reduce((s, r) => s + r.spent, 0)
  const planned = Object.values(per).reduce((s, r) => s + r.planned, 0)
  const days = e.date ? Math.ceil((new Date(`${e.date}T00:00`) - new Date(new Date().toDateString())) / 864e5) : null
  const tasks = (data.tasks ?? []).filter((t) => t.period === 'lamaran')
  return { e, costs, gifts, per, budget, allocSum, spent, planned, left: budget - spent, days, tasks, tasksDone: tasks.filter((t) => t.status === 'done').length }
}

/** Tugas baru untuk Checklist (dipakai Checklist & Lamaran supaya bentuknya sama) */
export const newTask = (f) => ({ title: '', period: '6b', category: 'lain', assignee: 'berdua', due: '', priority: 'sedang', status: 'todo', notes: '', needsApproval: false, approvals: { p1: false, p2: false }, ...f })

/* ── Gabungan Pra-nikah: pernikahan + lamaran (dipakai Beranda & Anggaran supaya angkanya sama) ── */
export function premaritalMoney(data) {
  const wb = weddingBudget(data)
  const eg = engagementStats(data)
  const budget = wb.total + eg.budget
  const paid = wb.paid + eg.spent
  const estimate = wb.estimate + eg.spent + eg.planned
  // kontribusi per orang: semua yang sudah dibayar / dibeli
  const by = { p1: 0, p2: 0, berdua: 0 }
  const put = (who, v) => { by[who in by ? who : 'berdua'] += num(v) }
  for (const t of (data.transactions ?? []).filter(isLive)) if (isPaid(t)) put(t.payer, t.amount)
  for (const c of eg.costs) if (isPaid(c)) put(c.payer, c.amount)
  for (const g of eg.gifts) if (g.bought) put(g.buyer, g.price)
  for (const i of (data.seserahan ?? []).filter(isLive)) if (i.bought) put(i.buyer, i.price)
  return { wb, eg, budget, paid, estimate, toPay: Math.max(0, estimate - paid), left: budget - paid, by }
}

/** Biaya lamaran & hantaran yang dibeli, sebagai baris di daftar biaya halaman Anggaran */
export const lamaranRows = (data) => [
  ...(data.engagement_costs ?? []).filter(isLive).map((c) => ({ ...c, id: `lam-${c.id}`, auto: 'lamaran', title: `Lamaran: ${c.title}`, category: 'lamaran' })),
  ...(data.engagement_gifts ?? []).filter((g) => isLive(g) && g.bought && num(g.price) > 0)
    .map((g) => ({ id: `han-${g.id}`, auto: 'lamaran', title: `Hantaran: ${g.name}`, category: 'lamaran', amount: num(g.price), status: 'Lunas', payer: g.buyer, date: g.boughtAt || String(g.createdAt ?? '').slice(0, 10) })),
]

/** Tagihan Pra-nikah yang belum dibayar: rencana biaya, biaya lamaran, dan sisa harga vendor yang sudah dibooking */
export function premaritalDues(data) {
  const out = []
  const tx = (data.transactions ?? []).filter(isLive)
  for (const t of tx) if (!isPaid(t)) out.push({ title: t.title, amount: num(t.amount), when: t.date || '' })
  for (const c of (data.engagement_costs ?? []).filter(isLive)) if (!isPaid(c)) out.push({ title: `Lamaran: ${c.title}`, amount: num(c.amount), when: c.date || '' })
  for (const v of (data.vendors ?? []).filter((x) => isLive(x) && BOOKED.includes(x.status))) {
    const rest = num(v.price) - sum(tx.filter((x) => x.vendorId === v.id), (x) => x.amount) // rencana tertaut sudah dihitung di atas
    if (rest > 0) out.push({ title: `Pelunasan ${v.name}`, amount: rest, when: v.payDue || '' })
  }
  return { items: out, total: sum(out, (x) => x.amount) }
}

/** Kunci data Pra-nikah (untuk menghitung isi modul) */
export const PREMARITAL_LISTS = ['tasks', 'transactions', 'guests', 'vendors', 'events', 'moodboard', 'seserahan', 'notes', 'engagement_costs', 'engagement_gifts', 'rundown', 'gifts_received']
