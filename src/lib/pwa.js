/* Sisi "aplikasi ponsel": pemasangan ke layar utama, versi baru, status internet, dan warna bilah status. */
import { useSyncExternalStore } from 'react'

// Build satu berkas (vite.single.config.js) tidak mengisi __BUILD__: di sana service worker tidak dipakai
const BUILD = typeof __BUILD__ === 'undefined' ? '' : __BUILD__

export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () => !!window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

let prompt = null // tawaran pasang dari Chrome / Edge / Samsung Internet
let state = { canInstall: false, installed: isStandalone(), update: false, online: navigator.onLine }
const subs = new Set()
const put = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()) }
const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
/** { canInstall, installed, update, online } */
export const usePwa = () => useSyncExternalStore(subscribe, () => state)
export const pwaState = () => state

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; put({ canInstall: true }) })
window.addEventListener('appinstalled', () => { prompt = null; put({ canInstall: false, installed: true }) })
window.addEventListener('online', () => put({ online: true }))
window.addEventListener('offline', () => put({ online: false }))

/** Tampilkan dialog pasang bawaan browser. true = dipasang */
export async function install() {
  if (!prompt) return false
  const p = prompt
  prompt = null // dialog hanya bisa dipakai sekali
  put({ canInstall: false })
  p.prompt()
  const { outcome } = await p.userChoice
  return outcome === 'accepted'
}

export function registerApp() {
  if (!BUILD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'fh-build' && e.data.build !== BUILD) put({ update: true })
  })
  const start = () => navigator.serviceWorker.register('/sw.js').then((reg) => {
    // aplikasi yang dipasang jarang dimuat ulang: cek versi baru saat dibuka lagi, paling sering sejam sekali
    let last = Date.now()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 36e5) return
      last = Date.now()
      reg.update().catch(() => {})
    })
  }).catch(() => { /* tanpa service worker aplikasi tetap jalan seperti biasa */ })
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}

/* Warna bilah status ponsel (jam & baterai): menyambung dengan bagian paling atas layar.
 * Layar berlangit "memegang" warnanya selama tampil; yang terakhir dibuka menang. Tanpa langit: warna latar biasa. */
let plain = '#FFFFFF'
const skies = []
const paint = () => {
  const sky = skies.at(-1)?.color
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sky ?? plain)
  document.documentElement.style.backgroundColor = sky ?? ''
}
/** inApp = di dalam aplikasi (gelap sedikit berbeda dari onboarding) */
export const setBarColor = (dark, inApp) => { plain = dark ? (inApp ? '#0B0F0C' : '#09090B') : '#FFFFFF'; paint() }
/** Pegang warna langit; mengembalikan fungsi untuk melepasnya */
export const holdSky = (color) => {
  const me = { color }
  skies.push(me); paint()
  return () => { const i = skies.indexOf(me); if (i >= 0) { skies.splice(i, 1); paint() } }
}
