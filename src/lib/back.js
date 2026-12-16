/* Tombol / gerakan "kembali" di ponsel: menutup lapisan teratas (jendela, halaman, modul), bukan keluar dari aplikasi.
 * Setiap lapisan yang terbuka punya satu langkah riwayat browser. Kedalaman dicatat di history.state.fh. */
import { useEffect, useRef } from 'react'

const layers = [] // lapisan terbuka, dari bawah ke atas
let depth = history.state?.fh ?? 0
let moving = false // history.go() milik kita sendiri sedang berjalan
let timer

function sync() {
  if (moving) return
  const want = layers.length
  while (depth < want) { depth += 1; history.pushState({ ...history.state, fh: depth }, '') }
  if (depth > want) { moving = true; history.go(want - depth) }
}
// ditunda sesaat: jendela yang ditutup lalu langsung digantikan jendela lain tidak mengubah riwayat
const later = () => { clearTimeout(timer); timer = setTimeout(sync, 0) }

window.addEventListener('popstate', (e) => {
  depth = e.state?.fh ?? 0
  if (moving) { moving = false; return later() }
  for (const l of layers.slice(depth).reverse()) l.current?.()
  later()
})

/** Selama `open`, tombol kembali memanggil `onBack`. Angka = jumlah langkah yang bisa dimundurkan satu per satu. */
export function useBack(open, onBack) {
  const n = Number(open)
  const fn = useRef(onBack)
  fn.current = onBack
  useEffect(() => {
    if (!n) return
    for (let i = 0; i < n; i++) layers.push(fn)
    later()
    return () => { for (let i = layers.length - 1; i >= 0; i--) if (layers[i] === fn) layers.splice(i, 1); later() }
  }, [n])
}
