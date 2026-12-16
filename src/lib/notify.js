/* Notifikasi perangkat untuk pengingat agenda (tagihan, tenggat, acara) di semua modul.
 * Dicek saat data berubah dan tiap 15 menit selama aplikasi terbuka (termasuk di tab latar).
 * Setiap pengingat hanya dikirim sekali per perangkat. Pilihan aktif disimpan per perangkat. */
import { getReminders } from './collections'
import { prefs } from '../store/adapter'
import { isoDay } from './utils'

export const notifySupported = () => typeof window !== 'undefined' && 'Notification' in window
/** 'on' | 'off' | 'denied' | 'unsupported' */
export function notifyState() {
  if (!notifySupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return Notification.permission === 'granted' && prefs.get('notify', false) ? 'on' : 'off'
}

let regPromise
const swReg = () => {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null)
  regPromise ??= navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null)
  return regPromise
}

async function show(title, body, tag) {
  const reg = await swReg()
  if (reg?.showNotification) return reg.showNotification(title, { body, tag, lang: 'id', icon: '/icons/icon-192.png', badge: '/icons/badge-96.png' })
  try { new Notification(title, { body, tag, lang: 'id' }) } catch { /* perangkat tanpa dukungan */ }
}

export async function enableNotify() {
  if (!notifySupported()) return 'unsupported'
  const p = await Notification.requestPermission()
  if (p === 'granted') {
    prefs.set('notify', true)
    await show('Notifikasi aktif', 'Pengingat tagihan, tenggat, dan acara keluarga akan muncul di perangkat ini.', 'fh-on')
  }
  return notifyState()
}
export const disableNotify = () => { prefs.set('notify', false); return notifyState() }

const MAX_AT_ONCE = 4
/** Kirim pengingat yang terlewat, hari ini, atau besok yang belum pernah dikirim di perangkat ini */
export function checkReminders(data, modules) {
  if (!data || notifyState() !== 'on') return
  const today = isoDay(new Date())
  const tomorrow = isoDay(new Date(Date.now() + 864e5))
  const old = isoDay(new Date(Date.now() - 45 * 864e5))
  const sent = Object.fromEntries(Object.entries(prefs.get('notified', {})).filter(([, d]) => d >= old))
  const fresh = getReminders(data, { days: 1, modules }).filter((x) => !sent[`${x.col}:${x.id}:${x.when}`])
  if (!fresh.length) return
  fresh.forEach((x) => { sent[`${x.col}:${x.id}:${x.when}`] = today })
  prefs.set('notified', sent)
  const label = (x) => (x.overdue ? 'Terlewat' : x.when === today ? 'Hari ini' : x.when === tomorrow ? 'Besok' : x.when)
  fresh.slice(0, MAX_AT_ONCE).forEach((x) => show(`${label(x)}: ${x.title}`, `${x.label}${x.time ? ` · ${x.time}` : ''}`, `${x.col}:${x.id}:${x.when}`))
  if (fresh.length > MAX_AT_ONCE) show(`${fresh.length - MAX_AT_ONCE} pengingat lainnya`, 'Buka Family Hub untuk melihat semua pengingat.', 'fh-more')
}
