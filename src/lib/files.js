// Penyimpanan file lampiran.
// Mode cloud (Supabase): bucket privat family-files di {fid}/files/{id}.
// Mode lokal / gagal unggah: IndexedDB di perangkat ini.
// Catatan hanya menyimpan metadata: { id, name, size, type, cloud? }.
import { supabase, supabaseEnabled } from './supabase'

let scope = null // id keluarga aktif
export const setFileScope = (fid) => { scope = fid }
const cloudPath = (meta) => `${meta.fid}/files/${meta.id}`
const cloudBucket = 'family-files'
const DB = 'family-hub-files'
const STORE = 'files'
export const MAX_FILE = 15 * 1024 * 1024 // 15 MB per file

let dbp
const db = () => (dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE)
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
}))
const tx = async (mode, fn) => {
  const d = await db()
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode)
    const out = fn(t.objectStore(STORE))
    t.oncomplete = () => res(out?.result)
    t.onerror = () => rej(t.error)
  })
}

export async function saveFile(file) {
  const id = 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  const meta = { id, name: file.name, size: file.size, type: file.type || 'application/octet-stream' }
  if (supabaseEnabled && scope) {
    try {
      const { error } = await supabase.storage.from(cloudBucket).upload(`${scope}/files/${id}`, file, {
        contentType: meta.type,
        upsert: false,
      })
      if (error) throw error
      return { ...meta, cloud: true, fid: scope }
    } catch (e) { console.warn('Unggah ke Cloud Storage gagal, disimpan di perangkat', e) }
  }
  await tx('readwrite', (s) => s.put(file, id))
  return meta
}
export const getFile = async (meta) => {
  if (meta.cloud && supabaseEnabled) {
    try {
      const { data, error } = await supabase.storage.from(cloudBucket).download(cloudPath(meta))
      if (error) throw error
      return data
    } catch { return null }
  }
  return tx('readonly', (s) => s.get(meta.id))
}
export const deleteFile = async (meta) => {
  if (meta.cloud && supabaseEnabled) {
    const { error } = await supabase.storage.from(cloudBucket).remove([cloudPath(meta)])
    if (error) throw error
    return
  }
  await tx('readwrite', (s) => s.delete(meta.id))
}
export async function deleteFiles(list) {
  const results = await Promise.allSettled((list ?? []).map(deleteFile))
  const failed = results.filter((result) => result.status === 'rejected')
  if (failed.length) console.warn(`${failed.length} lampiran gagal dihapus dari Supabase atau perangkat lokal`, failed)
  return failed.length === 0
}

export async function downloadFile(meta) {
  const blob = await getFile(meta)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: meta.name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return true
}
export async function openFile(meta) {
  const blob = await getFile(meta)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return true
}
export async function fileURL(meta) {
  const blob = await getFile(meta)
  return blob ? URL.createObjectURL(blob) : null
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
