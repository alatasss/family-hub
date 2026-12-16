/* Memotret model 3D (scripts/models.js) menjadi gambar di src/assets/art. Jalankan ulang hanya bila modelnya berubah.
 *   mkdir /tmp/art && cd /tmp/art && npm i three playwright-core
 *   ART_MODULES=/tmp/art/node_modules node scripts/art.mjs
 * Memakai Chrome yang terpasang. Hasilnya disimpan di repo; aplikasinya sendiri tidak memuat pustaka 3D. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const here = path.dirname(fileURLToPath(import.meta.url))
const mods = process.env.ART_MODULES
const { chromium } = createRequire(path.join(mods, 'x.js'))('playwright-core')
const out = path.join(here, '..', 'src', 'assets', 'art')
const only = process.argv[2]?.split(',')

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
p.on('pageerror', (e) => console.error(e.message))
p.on('console', (m) => m.type() === 'error' && console.error(m.text()))
await p.route('http://art.local/**', (r) => {
  const u = decodeURIComponent(new URL(r.request().url()).pathname)
  if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module" src="/models.js"></script>' })
  return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(u === '/models.js' ? path.join(here, 'models.js') : path.join(mods, u)) })
})
await p.goto('http://art.local/')
await p.waitForFunction('window.ready', null, { timeout: 20000 })
const names = await p.evaluate(async () => Object.keys((await import('/models.js')).ICONS))
const jobs = names.map((n) => [n, 'icon', 192])
for (const who of ['man', 'woman', 'boy', 'girl']) for (const part of ['body', 'arm', 'head', 'eyes']) jobs.push([`${who}-${part}`, 'person', 300])
jobs.push(['house-day', 'scenery', 420, 420], ['house-night', 'scenery', 420, 420], ['tree', 'scenery', 200, 270], ['cloud', 'scenery', 320, 160], ['sun', 'scenery', 170, 170], ['moon', 'scenery', 170, 170], ['cat', 'scenery', 150, 170], ['flower-a', 'scenery', 60, 84], ['flower-b', 'scenery', 60, 84], ['flower-c', 'scenery', 60, 84])
for (const m of ['senang', 'bersyukur', 'biasa', 'lelah', 'sedih']) jobs.push([`mood-${m}`, 'scenery', 156, 156])
if (!only) { fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }) }
let total = 0
for (const [name, fn, ...size] of jobs) {
  if (only && !only.includes(name)) continue
  const data = await p.evaluate(([f, n, s]) => window[f](n, ...s), [fn, name, size])
  const buf = Buffer.from(data.split(',')[1], 'base64')
  total += buf.length
  fs.writeFileSync(path.join(out, `${name}.webp`), buf)
}
await b.close()
console.log(`${only?.length ?? jobs.length} gambar, ${Math.round(total / 1024)} KB`)
