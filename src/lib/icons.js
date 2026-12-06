/* Versi diam dari ikon ilustrasi.
 * Ikon SVG beranimasi digambar ulang setiap frame; bila puluhan tampil sekaligus, halaman jadi berat.
 * Tampilkan versi diam secara default, dan versi bergerak hanya saat disorot / aktif. */
// Hanya ikon modul & koleksi; ilustrasi besar halaman pembuka tidak perlu versi diam.
const urls = import.meta.glob(['../assets/icons/*.svg', '../assets/icons/col/*.svg', '../assets/icons/pre/*.svg', '!**/scene.svg', '!**/balloon.svg', '!**/couple.svg'], { eager: true, import: 'default' })
const raws = import.meta.glob(['../assets/icons/*.svg', '../assets/icons/col/*.svg', '../assets/icons/pre/*.svg', '!**/scene.svg', '!**/balloon.svg', '!**/couple.svg'], { eager: true, import: 'default', query: '?raw' })

const rawOf = new Map(Object.keys(urls).map((k) => [urls[k], raws[k]]))
const cache = new Map()

/** URL ikon versi diam (tanpa animasi); bukan ikon ilustrasi → dikembalikan apa adanya */
export function stillOf(src) {
  if (!src) return src
  if (cache.has(src)) return cache.get(src)
  const raw = rawOf.get(src)
  const out = raw && raw.includes('<style>')
    ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(raw.replace('<style>', '<style>*{animation:none!important}'))
    : src
  cache.set(src, out)
  return out
}
