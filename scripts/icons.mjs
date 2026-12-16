/* Membuat ikon aplikasi & favicon (public/icons) dari model rumah 3D. Cara menjalankan sama dengan scripts/art.mjs:
 *   ART_MODULES=/tmp/art/node_modules node scripts/icons.mjs */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const here = path.dirname(fileURLToPath(import.meta.url))
const mods = process.env.ART_MODULES
const { chromium } = createRequire(path.join(mods, 'x.js'))('playwright-core')
const out = path.join(here, '..', 'public', 'icons')
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
await p.route('http://art.local/**', (r) => {
  const u = decodeURIComponent(new URL(r.request().url()).pathname)
  if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module" src="/models.js"></script>' })
  return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(u === '/models.js' ? path.join(here, 'models.js') : path.join(mods, u)) })
})
await p.goto('http://art.local/')
await p.waitForFunction('window.ready', null, { timeout: 20000 })
const house = await p.evaluate(() => window.scenery('house-day', 900, 900))
// [berkas, ukuran, sudut membulat, lebar rumah]
for (const [file, size, radius, w] of [['icon-512', 512, 0.22, 0.8], ['icon-192', 192, 0.22, 0.8], ['maskable-512', 512, 0, 0.62], ['apple-touch-icon', 180, 0, 0.8], ['favicon', 64, 0.24, 0.94]]) {
  const url = await p.evaluate(async ([src, n, r, k]) => {
    const im = new Image(); im.src = src; await im.decode()
    const c = new OffscreenCanvas(n, n), g = c.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.beginPath(); g.roundRect(0, 0, n, n, n * r); g.clip()
    const bg = g.createLinearGradient(0, 0, 0, n); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, '#CFF3DC'); g.fillStyle = bg; g.fillRect(0, 0, n, n)
    g.drawImage(im, n * (1 - k) / 2, n * (1 - k) / 2, n * k, n * k)
    const a = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())
    let s = ''; for (const x of a) s += String.fromCharCode(x); return btoa(s)
  }, [house, size, radius, w])
  fs.writeFileSync(path.join(out, `${file}.png`), Buffer.from(url, 'base64'))
}
await b.close()
