import { locale } from './i18n'
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const rupiah = (n = 0) => {
  const v = Math.round(Number(n) || 0)
  return (v < 0 ? '−Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID')
}

export const rupiahShort = (n = 0) => {
  const raw = Number(n) || 0
  if (raw < 0) return '−' + rupiahShort(-raw)
  const v = raw
  if (v >= 1e9) return 'Rp ' + (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M'
  if (v >= 1e6) return 'Rp ' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt'
  if (v >= 1e3) return 'Rp ' + (v / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb'
  return rupiah(v)
}

export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString(locale(), opts) : '-'

export const timeAgo = (iso) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'baru saja'
  const m = Math.floor(s / 60); if (m < 60) return `${m} menit lalu`
  const h = Math.floor(m / 60); if (h < 24) return `${h} jam lalu`
  const d = Math.floor(h / 24); if (d < 30) return `${d} hari lalu`
  return fmtDate(iso)
}

export const isoDay = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const addDays = (n) => isoDay(new Date(Date.now() + n * 86400000))

export const cx = (...a) => a.filter(Boolean).join(' ')

export const downloadCSV = (filename, rows) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
