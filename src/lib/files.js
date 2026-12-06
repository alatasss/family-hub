// Lampiran disimpan di Supabase Storage, bucket privat family-files, path {familyId}/files/{id}.
// Catatan hanya menyimpan metadata: { id, name, size, type, cloud: true, fid }.
import { supabase } from './supabase'

let scope = null // id keluarga aktif
export const setFileScope = (fid) => { scope = fid }
const bucket = () => supabase.storage.from('family-files')
const pathOf = (meta) => `${meta.fid}/files/${meta.id}`
export const MAX_FILE = 15 * 1024 * 1024 // 15 MB per file

export async function saveFile(file) {
  if (!scope) throw new Error('Keluarga belum terhubung.')
  if (file.size > MAX_FILE) throw new Error(`${file.name} lebih dari 15 MB.`)
  const id = 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  const meta = { id, name: file.name, size: file.size, type: file.type || 'application/octet-stream', cloud: true, fid: scope }
  const { error } = await bucket().upload(pathOf(meta), file, { contentType: meta.type, upsert: false })
  if (error) throw new Error(`Gagal mengunggah ${file.name}: ${error.message}`)
  return meta
}
export async function getFile(meta) {
  if (!meta?.fid) return null // lampiran lama dari sebelum Supabase
  const { data, error } = await bucket().download(pathOf(meta))
  return error ? null : data
}
export async function deleteFile(meta) {
  if (!meta?.fid) return
  const { error } = await bucket().remove([pathOf(meta)])
  if (error) throw error
}
export async function deleteFiles(list) {
  const results = await Promise.allSettled((list ?? []).map(deleteFile))
  const failed = results.filter((r) => r.status === 'rejected')
  if (failed.length) console.warn(`${failed.length} lampiran gagal dihapus dari Supabase`, failed)
  return failed.length === 0
}

export async function downloadFile(meta, got) {
  const blob = got ?? await getFile(meta)
  if (!blob) return false
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: meta.name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return true
}
// Hanya jenis berkas yang tidak bisa menjalankan skrip yang dibuka di tab baru.
// Blob URL berasal dari origin aplikasi: file HTML/SVG/XML yang dibuka langsung bisa mencuri sesi login.
const SAFE_VIEW = /^(image\/(png|jpe?g|gif|webp|avif|bmp|heic|heif)|application\/pdf|text\/plain|text\/csv|audio\/[\w.+-]+|video\/[\w.+-]+)$/i
export async function openFile(meta) {
  const blob = await getFile(meta)
  if (!blob) return false
  const type = (blob.type || meta.type || '').split(';')[0].trim()
  if (!SAFE_VIEW.test(type)) return downloadFile(meta, blob)
  const url = URL.createObjectURL(new Blob([blob], { type }))
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return true
}

export const fmtSize = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`)

/** Unduh data sebagai CSV (Excel-friendly, pemisah ;) */
export function downloadCSV(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '﻿' + rows.map((r) => r.map(esc).join(';')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
