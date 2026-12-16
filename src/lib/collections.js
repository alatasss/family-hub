import { COLLECTIONS, MODULES } from '../data/modules'
import { isoDay, rupiahShort } from './utils'
import { isLive } from './finance'
import { isPaid, vendorPayments } from './premarital'

// Koleksi catatan masa lalu (diurutkan terbaru dulu, bukan pengingat)
export const PAST_COLS = new Set(['fin_tx', 'checkins', 'milestones', 'growth', 'health_records', 'study', 'fin_zis', 'pregnancy', 'diary'])
// Tanggal yang berulang tiap tahun
export const ANNUAL = { relatives: 'birthday', anniversaries: 'date', children: 'birth' }
/** Tanggal tambahan di satu catatan yang juga perlu diingatkan: [kolom, label, bisa terlewat?]
 *  (mis. pajak & asuransi kendaraan, kontrol berikutnya). Yang "bisa terlewat" tetap muncul sampai tanggalnya diperbarui. */
export const EXTRA_DATES = {
  vehicles: [['tax', 'Pajak kendaraan', true, 'money'], ['insurance', 'Asuransi kendaraan', true, 'money']],
  health_records: [['next', 'Kontrol berikutnya', false]],
  pregnancy: [['next', 'Kontrol kehamilan', false]],
  maintenance: [['next', 'Perawatan berikutnya', true]],
  conflicts: [['review', 'Evaluasi konflik', false]],
  fin_accounts: [['deadline', 'Target tabungan', false, 'money']],
}

export const moduleOfCol = (col) => MODULES.find((m) => m.cols?.includes(col))

export function itemTitle(col, item, data) {
  const def = COLLECTIONS[col]
  const v = item[def.primary]
  if (def.fields.find((f) => f.k === def.primary)?.type === 'child') return data?.children?.find((c) => c.id === v)?.name ?? 'Anak'
  return String(v ?? '').slice(0, 80) || def.singular
}

const nextAnnual = (date) => {
  const d = new Date(date); const now = new Date(); now.setHours(0, 0, 0, 0)
  let n = new Date(now.getFullYear(), d.getMonth(), d.getDate())
  if (n < now) n = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate())
  return isoDay(n)
}

/* ── Agenda: semua tanggal yang diisi di aplikasi, dengan kategori warna ── */
export const AGENDA_KINDS = {
  wedding: { label: 'Pernikahan', color: 'var(--ac)' },
  lamaran: { label: 'Lamaran', color: 'var(--ac)' },
  event: { label: 'Jadwal & acara', color: 'var(--ac)' },
  task: { label: 'Tugas & target', color: 'var(--ac)' },
  money: { label: 'Tagihan & keuangan', color: 'var(--ac)' },
  health: { label: 'Kesehatan & anak', color: 'var(--ac)' },
  family: { label: 'Keluarga & momen', color: 'var(--ac)' },
  other: { label: 'Lain-lain', color: '#8E8E93' },
}
const COL_KIND = { family_events: 'event', school: 'event', meals: 'other', documents: 'other', legacy: 'other', contacts: 'other' }
const MOD_KIND = { finance: 'money', operations: 'task', kids: 'health', health: 'health', marriage: 'family', circle: 'family', travel: 'event', games: 'event', goals: 'task', faith: 'task', home: 'task', vault: 'other', conflict: 'other' }
const kindOf = (col, mod) => (col === 'bills' || col === 'arisan' ? 'money' : COL_KIND[col] ?? MOD_KIND[mod] ?? 'other')
const PREMARITAL_EVENT = { akad: 'Akad Nikah', resepsi: 'Resepsi', fitting: 'Fitting Baju', vendor: 'Pertemuan Vendor', prewedding: 'Foto Prewedding', pengajian: 'Pengajian', lain: 'Jadwal' }

/**
 * Semua agenda dalam rentang [from, to] (string YYYY-MM-DD).
 * overdue: sertakan juga item yang terlewat & belum selesai (untuk pengingat).
 * Bentuk item: { col, id, module, page, title, when, time, kind, label, done, overdue }
 */
export function getAgenda(data, { from, to, modules, overdue = false } = {}) {
  const out = []
  const allow = (m) => !modules || !m || modules.includes(m)
  const add = (x) => {
    if (x.when >= from && x.when <= to) out.push(x)
    else if (overdue && x.actionable && !x.done && x.when < from) out.push({ ...x, overdue: true })
  }
  for (const [col, def] of Object.entries(COLLECTIONS)) {
    // tanggal tambahan (berlaku juga untuk koleksi catatan masa lalu, mis. kontrol berikutnya di rekam medis)
    if (EXTRA_DATES[col]) {
      const mod = moduleOfCol(col)
      if (allow(mod?.id)) {
        for (const it of data[col] ?? []) {
          for (const [key, label, actionable, kind] of EXTRA_DATES[col]) {
            const raw = String(it[key] ?? '').slice(0, 10)
            if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) continue
            if (col === 'conflicts' && it.resolved) continue
            add({ col, id: it.id, module: mod?.id, page: col, title: `${label}: ${itemTitle(col, it, data)}`, when: raw, time: '', kind: kind ?? kindOf(col, mod?.id), label, done: false, actionable })
          }
        }
      }
    }
    if (PAST_COLS.has(col)) continue
    const mod = moduleOfCol(col)
    if (!allow(mod?.id)) continue
    const key = ANNUAL[col] ?? def.date
    if (!key) continue
    const kind = kindOf(col, mod?.id)
    for (const it of data[col] ?? []) {
      const raw = String(it[key] ?? '').slice(0, 10)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) continue
      const base = { col, id: it.id, module: mod?.id, page: col, title: itemTitle(col, it, data), kind, label: def.title, time: it.time || '' }
      if (ANNUAL[col]) {
        // anniversary otomatis dari tanggal akad: tahun pernikahannya sendiri sudah tampil sebagai "Akad nikah"
        for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) if (!(it.auto && y === Number(raw.slice(0, 4)))) add({ ...base, when: `${y}${raw.slice(4)}` })
      // acara tanpa tanda selesai (agenda, sekolah, jadwal main) yang sudah lewat bukan tunggakan
      } else add({ ...base, when: raw, done: def.done ? !!it[def.done] : false, actionable: !!def.done || kind !== 'event' })
    }
  }
  if (allow('premarital')) {
    const s = data.settings ?? {}
    // tanggal nikah dari pengaturan; tidak digandakan bila sudah ada jadwal "Akad" di hari yang sama
    if (s.weddingDate && !(data.events ?? []).some((ev) => ev.type === 'akad' && ev.date === s.weddingDate.slice(0, 10))) {
      const [d, t = ''] = s.weddingDate.split('T')
      add({ col: 'wedding', id: 'wedding', module: 'premarital', page: 'home', title: `Akad nikah${s.akadVenue ? ` · ${s.akadVenue}` : ''}`, when: d, time: t, kind: 'wedding', label: 'Hari pernikahan' })
    }
    const e = data.engagement ?? {}
    if (e.date) add({ col: 'lamaran', id: 'engagement', module: 'premarital', page: 'lamaran', title: `Lamaran${e.place ? ` · ${e.place}` : ''}`, when: e.date, time: e.time || '', kind: 'lamaran', label: 'Lamaran' })
    for (const ev of data.events ?? []) if (ev.date) add({ col: 'events', id: ev.id, module: 'premarital', page: 'calendar', title: ev.title, when: ev.date, time: ev.time || '', kind: ev.type === 'akad' || ev.type === 'resepsi' ? 'wedding' : 'event', label: PREMARITAL_EVENT[ev.type] ?? 'Jadwal', who: ev.who })
    for (const t of data.tasks ?? []) if (t.due) add({ col: 'tasks', id: t.id, module: 'premarital', page: 'checklist', title: t.title, when: t.due, kind: 'task', label: t.period === 'lamaran' ? 'Persiapan lamaran' : 'Checklist Pra-nikah', done: t.status === 'done', actionable: true })
    // uang: biaya yang belum dibayar (jatuh tempo) & tenggat pelunasan vendor
    for (const t of data.transactions ?? []) if (isLive(t) && !isPaid(t) && t.date) add({ col: 'transactions', id: t.id, module: 'premarital', page: 'budget', title: `Bayar: ${t.title} · ${rupiahShort(t.amount)}`, when: String(t.date).slice(0, 10), kind: 'money', label: 'Jatuh tempo biaya', done: false, actionable: true })
    for (const c of data.engagement_costs ?? []) if (isLive(c) && !isPaid(c) && c.date) add({ col: 'engagement_costs', id: c.id, module: 'premarital', page: 'lamaran', title: `Bayar (lamaran): ${c.title} · ${rupiahShort(c.amount)}`, when: String(c.date).slice(0, 10), kind: 'money', label: 'Jatuh tempo biaya lamaran', done: false, actionable: true })
    for (const v of data.vendors ?? []) {
      if (!isLive(v) || !v.payDue || v.status === 'Lunas') continue
      const rest = (Number(v.price) || 0) - vendorPayments(data, v.id).paid
      add({ col: 'vendors', id: v.id, module: 'premarital', page: 'vendors', title: `Pelunasan ${v.name}${rest > 0 ? ` · sisa ${rupiahShort(rest)}` : ''}`, when: String(v.payDue).slice(0, 10), kind: 'money', label: 'Tenggat pelunasan vendor', done: rest <= 0 && Number(v.price) > 0, actionable: true })
    }
  }
  return out.sort((a, b) => (a.when + (a.time || '')).localeCompare(b.when + (b.time || '')))
}

/** Pengingat: agenda yang terlewat (belum selesai) atau jatuh dalam `days` hari ke depan */
export function getReminders(data, { days = 14, modules } = {}) {
  const today = isoDay(new Date())
  const limit = isoDay(new Date(Date.now() + days * 864e5))
  return getAgenda(data, { from: today, to: limit, modules, overdue: true })
    .filter((x) => !x.done)
    .sort((a, b) => a.when.localeCompare(b.when))
}

/** Pencarian global di semua koleksi */
export function searchAll(data, q) {
  const s = q.trim().toLowerCase(); if (s.length < 2) return []
  const out = []
  const scan = (col, items, label, module, keys) => {
    for (const it of items ?? []) {
      const text = keys.map((k) => it[k]).filter((v) => typeof v === 'string').join(' ').toLowerCase()
      if (text.includes(s)) out.push({ col, id: it.id, module, label, title: col in COLLECTIONS ? itemTitle(col, it, data) : (it.title ?? it.name ?? it.text ?? '').slice(0, 80) })
    }
  }
  for (const [col, def] of Object.entries(COLLECTIONS)) scan(col, data[col], def.title, moduleOfCol(col)?.id, def.fields.filter((f) => ['text', 'textarea', 'select'].includes(f.type)).map((f) => f.k))
  scan('tasks', data.tasks, 'Checklist Pra-nikah', 'premarital', ['title', 'notes'])
  scan('guests', data.guests, 'Daftar Tamu', 'premarital', ['name', 'phone'])
  scan('vendors', data.vendors, 'Vendor', 'premarital', ['name', 'notes'])
  scan('notes', data.notes, 'Catatan Bersama', 'premarital', ['text'])
  scan('seserahan', data.seserahan, 'Mahar & Seserahan', 'premarital', ['name'])
  scan('engagement_costs', data.engagement_costs, 'Biaya Lamaran', 'premarital', ['title'])
  scan('engagement_gifts', data.engagement_gifts, 'Hantaran Lamaran', 'premarital', ['name'])
  scan('rundown', data.rundown, 'Rundown hari H', 'premarital', ['title', 'pic', 'place', 'notes'])
  scan('gifts_received', data.gifts_received, 'Amplop & hadiah', 'premarital', ['from', 'item', 'notes'])
  return out.slice(0, 40)
}
