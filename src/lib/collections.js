import { COLLECTIONS, MODULES } from '../data/modules'
import { isoDay } from './utils'

// Koleksi catatan masa lalu (diurutkan terbaru dulu, bukan pengingat)
export const PAST_COLS = new Set(['fin_tx', 'checkins', 'milestones', 'growth', 'health_records', 'study', 'fin_zis', 'pregnancy'])
// Tanggal yang berulang tiap tahun
export const ANNUAL = { relatives: 'birthday', anniversaries: 'date', children: 'birth' }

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

/** Pengingat: item bertanggal yang lewat atau jatuh dalam `days` hari ke depan */
export function getReminders(data, { days = 14, modules } = {}) {
  const today = isoDay(new Date())
  const limit = isoDay(new Date(Date.now() + days * 864e5))
  const out = []
  for (const [col, def] of Object.entries(COLLECTIONS)) {
    if (PAST_COLS.has(col)) continue
    const mod = moduleOfCol(col)
    if (modules && mod && !modules.includes(mod.id)) continue
    const key = ANNUAL[col] ?? def.date
    if (!key) continue
    for (const it of data[col] ?? []) {
      if (!it[key]) continue
      if (def.done && it[def.done]) continue
      const when = ANNUAL[col] ? nextAnnual(it[key]) : it[key]
      if (when <= limit) out.push({ col, id: it.id, module: mod?.id, title: itemTitle(col, it, data), when, overdue: when < today, label: def.title })
    }
  }
  // Tugas pra-nikah
  if (!modules || modules.includes('premarital')) {
    for (const t of data.tasks ?? []) if (t.status !== 'done' && t.due && t.due <= limit) out.push({ col: 'tasks', id: t.id, module: 'premarital', title: t.title, when: t.due, overdue: t.due < today, label: 'Checklist Pra-nikah' })
  }
  return out.sort((a, b) => a.when.localeCompare(b.when))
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
  return out.slice(0, 40)
}
