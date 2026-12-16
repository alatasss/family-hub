/* Service worker: membuat aplikasi bisa dipasang, terbuka cepat, dan tetap terbuka saat offline.
 * Hanya berkas aplikasi (HTML, JS, CSS, ikon) yang disimpan. Data keluarga dari Supabase TIDAK pernah disimpan di sini.
 * Dua penanda di bawah diisi saat build oleh vite.config.js; di mode dev tidak ada yang disimpan. */
const BUILD = /*__BUILD__*/'dev'
const FILES = /*__FILES__*/[]
const CACHE = `fh-${BUILD}`

self.addEventListener('install', (e) => {
  self.skipWaiting()
  if (BUILD === 'dev') return
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    await c.add(new Request('/', { cache: 'reload' }))
    await Promise.allSettled(FILES.map((f) => c.add(f)))
  })())
})

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('fh-') && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
  // halaman yang masih memakai versi lama menampilkan tawaran muat ulang
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'fh-build', build: BUILD })
})()))

/** Halaman: jaringan dulu supaya selalu versi terbaru; jaringan lambat / offline → salinan tersimpan */
async function page(req) {
  const cache = await caches.open(CACHE)
  const saved = await cache.match('/', { ignoreVary: true })
  const net = fetch(req).then((r) => {
    if (r.ok && r.headers.get('content-type')?.includes('text/html')) cache.put('/', r.clone())
    return r
  })
  if (!saved) return net
  const slow = new Promise((ok) => setTimeout(() => ok(saved), 4000))
  return Promise.race([net.catch(() => saved), slow])
}
/** Berkas bernama hash / ikon: isinya tidak berubah, jadi ambil dari simpanan dulu */
async function file(req) {
  const hit = await caches.match(req, { ignoreVary: true }) // sebagian server mengirim "Vary: Origin" yang membuat salinan tidak cocok
  if (hit) return hit
  const r = await fetch(req)
  if (r.ok && r.type === 'basic') (await caches.open(CACHE)).put(req, r.clone())
  return r
}

self.addEventListener('fetch', (e) => {
  if (BUILD === 'dev' || e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  if (url.origin !== self.location.origin) return // Supabase, font, YouTube: langsung ke jaringan
  if (e.request.mode === 'navigate') return e.respondWith(page(e.request))
  if (/^\/(assets|icons)\//.test(url.pathname)) e.respondWith(file(e.request))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('/'))))
})
