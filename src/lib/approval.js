/* Persetujuan bersama.
 * Hal penting (koleksi tertentu, atau nominal ≥ batas) perlu disetujui pasangan sebelum berlaku.
 * Status ditulis di record: item.review = {
 *   status: 'pending' | 'revision' | 'approved' | 'rejected' | 'cancelled',
 *   action: 'create' | 'update' | 'delete',
 *   by, at, reason, proposed?, decidedBy?, decidedAt?,
 *   log: [{ who, act, note, at }]
 * }
 * Tanpa pasangan yang sudah bergabung, semua langsung tersimpan (tidak ada yang bisa menyetujui).
 */
import { COLLECTIONS } from '../data/modules'
import { rupiah, fmtDate } from './utils'
import { USERS } from '../data/constants'

// Koleksi Pra-nikah yang ikut aturan persetujuan
const EXTRA = {
  transactions: { title: 'Anggaran Pra-nikah', singular: 'pembayaran', primary: 'title', module: 'premarital', page: 'budget', free: ['walletId'],
    fields: [{ k: 'title', label: 'Keterangan' }, { k: 'amount', label: 'Nominal', type: 'money' }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'status', label: 'Status' }] },
  engagement_costs: { title: 'Biaya Lamaran', singular: 'biaya lamaran', primary: 'title', module: 'premarital', page: 'lamaran', free: ['walletId'],
    fields: [{ k: 'title', label: 'Keterangan' }, { k: 'amount', label: 'Nominal', type: 'money' }, { k: 'date', label: 'Tanggal', type: 'date' }, { k: 'status', label: 'Status' }] },
  engagement_gifts: { title: 'Hantaran Lamaran', singular: 'hantaran', primary: 'name', module: 'premarital', page: 'lamaran', free: ['walletId', 'boughtAt'],
    fields: [{ k: 'name', label: 'Nama' }, { k: 'price', label: 'Harga', type: 'money' }, { k: 'qty', label: 'Jumlah' }] },
  vendors: { title: 'Vendor', singular: 'vendor', primary: 'name', module: 'premarital', page: 'vendors', free: ['status', 'payDue'],
    fields: [{ k: 'name', label: 'Nama' }, { k: 'price', label: 'Harga', type: 'money' }, { k: 'status', label: 'Status' }, { k: 'contact', label: 'Kontak' }] },
}

export const DEFAULT_APPROVAL = { enabled: true, threshold: 1000000, cols: ['fin_debts', 'fin_assets', 'fin_insurance', 'goals', 'legacy'] }
export const approvalCfg = (settings) => ({ ...DEFAULT_APPROVAL, ...(settings?.approval ?? {}) })

/** Info koleksi untuk persetujuan; null = koleksi tidak ikut aturan */
export function colInfo(col) {
  const def = COLLECTIONS[col] ?? EXTRA[col]
  if (!def) return null
  return { ...def, money: def.fields.filter((f) => f.type === 'money').map((f) => f.k) }
}
export const REVIEW_COLS = [...Object.keys(COLLECTIONS), ...Object.keys(EXTRA)]

/** Alasan perlu persetujuan, atau null */
export function needsReview(col, rec, settings) {
  const cfg = approvalCfg(settings)
  if (!cfg.enabled) return null
  const info = colInfo(col)
  if (!info) return null
  if (cfg.cols.includes(col)) return `${info.title} termasuk keputusan penting`
  // Bukan keputusan uang keluar: atur dompet & pindah dana antar dompet sendiri tidak perlu persetujuan
  if (info.review === false) return null
  if (col === 'fin_tx' && rec?.type === 'Pindah dana') return null
  const max = Math.max(0, ...info.money.map((k) => Number(rec?.[k]) || 0))
  if (cfg.threshold > 0 && max >= cfg.threshold) return `Nominal ${rupiah(max)} (≥ ${rupiah(cfg.threshold)})`
  return null
}

/** Kunci yang tidak perlu persetujuan saat diubah (centang selesai, catatan persetujuan, dll.) */
// status vendor ikut berubah otomatis saat pembayaran tercatat, jadi tidak perlu persetujuan terpisah
export const freeKeys = (col) => new Set(['review', 'approvals', 'completedBy', 'completedAt', COLLECTIONS[col]?.done, ...(EXTRA[col]?.free ?? [])].filter(Boolean))

export const OPEN = new Set(['pending', 'revision'])
export const isOpen = (rv) => !!rv && OPEN.has(rv.status)
/** Bisa meninjau: orang tua (kepala keluarga / pasangan) selain pengaju */
export const canReview = (rv, user) => !!rv && rv.status === 'pending' && rv.by !== user && (user === 'p1' || user === 'p2')
/** Pengajuan yang masih perlu perhatian pengajunya */
export const isMine = (rv, user) => !!rv && rv.by === user && (OPEN.has(rv.status) || (rv.status === 'rejected' && rv.action === 'create'))

export const ACTION_LABEL = { create: 'Menambah', update: 'Mengubah', delete: 'Menghapus' }
export const STATUS = {
  pending: { label: 'Menunggu persetujuan', color: '#6B6B70' },
  revision: { label: 'Perlu revisi', color: '#C9303E' },
  rejected: { label: 'Ditolak', color: '#B23A48' },
  approved: { label: 'Disetujui', color: 'var(--ac)' },
}

export function titleOf(col, item, data) {
  const info = colInfo(col)
  const v = item?.[info?.primary]
  if (info?.fields.find((f) => f.k === info.primary)?.type === 'child') return data?.children?.find((c) => c.id === v)?.name ?? 'Anak'
  return String(v ?? '').slice(0, 80) || info?.singular || 'catatan'
}

/** Tampilkan nilai kolom untuk perbandingan lama → baru */
export function showValue(field, v, data) {
  if (v === '' || v == null || (Array.isArray(v) && !v.length)) return '—'
  switch (field?.type) {
    case 'money': return rupiah(Number(v) || 0)
    case 'date': return fmtDate(v, { day: 'numeric', month: 'short', year: 'numeric' })
    case 'bool': return v ? 'Ya' : 'Tidak'
    case 'who': return USERS[v]?.name ?? v
    case 'child': return data?.children?.find((c) => c.id === v)?.name ?? '—'
    case 'wallet': return data?.fin_wallets?.find((w) => w.id === v)?.name ?? '—'
    case 'files': return `${v.length} file`
    default: return String(v)
  }
}
export function diffOf(col, item, proposed, data) {
  const info = colInfo(col)
  return Object.keys(proposed ?? {}).map((k) => {
    const field = info?.fields.find((f) => f.k === k) ?? { k, label: k }
    return { k, label: field.label, from: showValue(field, item[k], data), to: showValue(field, proposed[k], data) }
  }).filter((d) => d.from !== d.to)
}
