/* Penghubung otomatis antarbagian. Dijalankan setiap data berubah (lokal maupun dari pasangan lewat realtime).
 * Hasilnya deterministik (id tetap, tanpa waktu acak), jadi aman dijalankan berulang di dua perangkat sekaligus.
 *
 *  1. Pembayaran Pra-nikah yang memilih dompet → transaksi di Keuangan (Arus Kas) & saldo dompet ikut berubah.
 *     Amplop dari tamu yang memilih dompet → pemasukan di Keuangan.
 *  2. Tugas Checklist tanpa tenggat → tenggat otomatis dari tanggal akad sesuai periodenya; ikut bergeser bila tanggal akad diubah.
 *  3. Vendor berharga per porsi / per undangan → harga dihitung dari daftar tamu.
 *  4. Setelah akad → tanggal pernikahan masuk Hari Spesial (anniversary tahunan) di modul Pernikahan.
 *  5. Tagihan berulang (bulanan / tahunan) yang sudah lunas → tagihan periode berikutnya dibuat otomatis.
 */
import { isLive } from './finance'
import { isPaid } from './premarital'
import { isOpen } from './approval'
import { isoDay } from './utils'

const num = (v) => Number(v) || 0
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const NOTE = 'Otomatis dari Pra-nikah. Ubah atau hapus dari halaman asalnya.'

/* ── 1. Keuangan ─────────────────────────────── */
/** Sumber transaksi Keuangan dari Pra-nikah: [koleksi, syarat tercatat, bentuk transaksi] */
const MONEY_LINKS = [
  ['transactions', (x) => isPaid(x), (x) => ({ title: `Pernikahan: ${x.title}`, type: 'Pengeluaran', amount: num(x.amount), date: x.date, who: x.payer })],
  ['engagement_costs', (x) => isPaid(x), (x) => ({ title: `Lamaran: ${x.title}`, type: 'Pengeluaran', amount: num(x.amount), date: x.date, who: x.payer })],
  ['engagement_gifts', (x) => x.bought, (x) => ({ title: `Hantaran: ${x.name}`, type: 'Pengeluaran', amount: num(x.price), date: x.boughtAt || String(x.createdAt ?? '').slice(0, 10), who: x.buyer })],
  ['seserahan', (x) => x.bought, (x) => ({ title: `${x.type === 'Mahar' ? 'Mahar' : 'Seserahan'}: ${x.name}`, type: 'Pengeluaran', amount: num(x.price), date: x.boughtAt || String(x.completedAt ?? x.createdAt ?? '').slice(0, 10), who: x.buyer })],
  ['gifts_received', (x) => x.kind !== 'Barang', (x) => ({ title: `${x.kind === 'Transfer' ? 'Transfer' : 'Amplop'} dari ${x.from}`, type: 'Pemasukan', amount: num(x.amount), date: x.date, who: x.receivedBy })],
]
export const linkId = (col, id) => `link-${col}-${id}`
export const LINK_COLS = MONEY_LINKS.map(([c]) => c)

function financeLinks(data) {
  const wallets = new Set((data.fin_wallets ?? []).map((w) => w.id))
  const want = new Map()
  for (const [col, ok, shape] of MONEY_LINKS) {
    for (const x of data[col] ?? []) {
      if (!isLive(x) || !x.walletId || !wallets.has(x.walletId) || !ok(x)) continue
      const s = shape(x)
      if (s.amount <= 0) continue
      const id = linkId(col, x.id)
      want.set(id, {
        ...s,
        id, link: { col, id: x.id }, wallet: x.walletId, auto: true,
        category: s.type === 'Pemasukan' ? 'Hadiah' : 'Pernikahan',
        date: s.date || String(x.createdAt ?? '').slice(0, 10),
        who: s.who === 'berdua' ? 'berdua' : s.who || x.createdBy,
        createdBy: x.createdBy, createdAt: x.createdAt, note: NOTE,
      })
    }
  }
  const cur = data.fin_tx ?? []
  let changed = false
  const out = []
  for (const t of cur) {
    if (!t.link) { out.push(t); continue }
    const w = want.get(t.id)
    if (!w) { changed = true; continue } // sumbernya dihapus / belum dibayar / dompet dilepas
    want.delete(t.id)
    const next = { ...t, ...w }
    if (!same(next, t)) changed = true
    out.push(next)
  }
  if (want.size) { changed = true; out.unshift(...want.values()) }
  return changed ? out : null
}

/* ── 2. Tenggat Checklist dari tanggal akad ─────────────────────────────── */
// tenggat = akhir rentang periodenya (sebelum periode berikutnya mulai)
const PERIOD_DUE = { '12b': { m: 6 }, '6b': { m: 3 }, '3b': { m: 1 }, '1b': { d: 7 }, '1m': { d: 1 }, h: { d: 0 } }
export function periodDue(period, wedding, today = isoDay(new Date())) {
  const o = PERIOD_DUE[period]
  if (!o || !wedding) return null
  const d = new Date(`${wedding}T00:00`)
  if (o.m) d.setMonth(d.getMonth() - o.m)
  if (o.d) d.setDate(d.getDate() - o.d)
  const due = isoDay(d)
  return due < today ? today : due // periodenya sudah lewat: kerjakan sekarang
}

function taskDues(data, today) {
  const wedding = String(data.settings?.weddingDate ?? '').slice(0, 10)
  if (!wedding || wedding < today) return null
  let changed = false
  const out = (data.tasks ?? []).map((t) => {
    if (t.status === 'done' || isOpen(t.review) || !PERIOD_DUE[t.period]) return t
    // otomatis hanya bila tenggat kosong, atau tenggat otomatis yang belum diubah manual dan tanggal akadnya berubah
    const auto = t.autoDue && t.due === t.autoDueValue
    if (t.due && !(auto && t.autoDueFor !== wedding)) return t
    const due = periodDue(t.period, wedding, today)
    if (!due) return t
    changed = true
    return { ...t, due, autoDue: true, autoDueValue: due, autoDueFor: wedding }
  })
  return changed ? out : null
}

/* ── 3. Harga vendor dari daftar tamu ─────────────────────────────── */
export const PRICE_UNITS = { pax: 'per orang (porsi)', undangan: 'per undangan' }
export function guestCounts(data) {
  const g = (data.guests ?? []).filter(isLive)
  const coming = g.filter((x) => x.rsvp !== 'Tidak')
  return { pax: coming.reduce((s, x) => s + (num(x.pax) || 1), 0), undangan: g.length }
}
function vendorPrices(data) {
  const counts = guestCounts(data)
  let changed = false
  const out = (data.vendors ?? []).map((v) => {
    if (!PRICE_UNITS[v.unit] || !num(v.unitPrice) || isOpen(v.review)) return v
    const qty = counts[v.unit]
    const price = num(v.unitPrice) * qty + num(v.basePrice)
    if (price === num(v.price) && v.qty === qty) return v
    changed = true
    return { ...v, price, qty }
  })
  return changed ? out : null
}

/* ── 4. Anniversary setelah akad ─────────────────────────────── */
function anniversary(data, today) {
  const wedding = String(data.settings?.weddingDate ?? '').slice(0, 10)
  if (!wedding || wedding > today) return null
  const list = data.anniversaries ?? []
  const id = 'ann-wedding'
  const cur = list.find((a) => a.id === id)
  const want = { id, title: 'Hari pernikahan', date: wedding, kind: 'Anniversary', repeat: 'Tahunan', auto: true, note: 'Otomatis dari tanggal akad di Pra-nikah.' }
  if (cur && cur.date === wedding) return null
  // sudah dicatat manual di tanggal yang sama: jangan digandakan
  if (!cur && list.some((a) => String(a.date ?? '').slice(0, 10) === wedding)) return null
  return cur ? list.map((a) => (a.id === id ? { ...a, date: wedding } : a)) : [{ ...want, createdBy: 'p1', createdAt: `${wedding}T00:00:00.000Z` }, ...list]
}

/* ── 5. Tagihan berulang ─────────────────────────────── */
/** Tanggal + n bulan; tanggal 31 menjadi akhir bulan bila bulan tujuan lebih pendek */
export function addMonths(iso, n) {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(y, m - 1 + n, 1)
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()
  return isoDay(new Date(t.getFullYear(), t.getMonth(), Math.min(d, last)))
}
const STEP = { Bulanan: 1, Tahunan: 12 }
function recurringBills(data, today) {
  const bills = data.bills ?? []
  const add = []
  for (const b of bills) {
    const due = String(b.due ?? '').slice(0, 10)
    if (!b.paid || !STEP[b.repeat] || !/^\d{4}-\d{2}-\d{2}$/.test(due) || !isLive(b)) continue
    const series = b.seriesId || b.id
    // hanya tagihan terakhir dalam rangkaian yang memicu tagihan berikutnya
    if (bills.some((x) => (x.seriesId || x.id) === series && String(x.due ?? '') > due)) continue
    let next = addMonths(due, STEP[b.repeat])
    // tagihan lama yang sudah lama lunas: lompat ke periode terakhir, jangan menumpuk tagihan terlewat
    while (addMonths(next, STEP[b.repeat]) <= today) next = addMonths(next, STEP[b.repeat])
    const id = `${series}~${next}`
    if (bills.some((x) => x.id === id) || add.some((x) => x.id === id)) continue
    // eslint-disable-next-line no-unused-vars
    const { review, files, completedAt, completedBy, ...rest } = b
    add.push({ ...rest, id, seriesId: series, due: next, paid: false, auto: true, createdAt: `${due}T00:00:00.000Z` })
  }
  return add.length ? [...add, ...bills] : null
}

/** Terapkan semua penghubung. Mengembalikan objek data yang sama bila tidak ada yang berubah. */
export function reconcileLinks(data, today = isoDay(new Date())) {
  if (!data) return data
  const patch = {}
  const vendors = vendorPrices(data)
  if (vendors) patch.vendors = vendors
  const tasks = taskDues(data, today)
  if (tasks) patch.tasks = tasks
  const fin = financeLinks(data)
  if (fin) patch.fin_tx = fin
  const ann = anniversary(data, today)
  if (ann) patch.anniversaries = ann
  const bills = recurringBills(data, today)
  if (bills) patch.bills = bills
  return Object.keys(patch).length ? { ...data, ...patch } : data
}
