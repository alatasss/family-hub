import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const SITE = 'https://famcenter.vercel.app'
const build = Date.now().toString(36)

/* Layar pembuka sebelum JavaScript selesai dimuat: langit fajar, warna awal Splash.
 * React menggantinya begitu aplikasi siap (lihat Splash di components/Story.jsx). */
const BOOT = '<div class="boot"></div>'
const BOOT_CSS = '.boot{position:fixed;inset:0;background:linear-gradient(#6EC3FF,#F6E3B4 48%,#FFC861 75%)}'

/** Jadikan web ini aplikasi yang bisa dipasang: tag di <head>, layar pembuka, dan daftar berkas untuk service worker */
const pwa = () => ({
  name: 'family-hub-pwa',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => ({
      html: html
        .replace(/<link rel="icon"[\s\S]*?<\/svg>' \/>/, '<link rel="icon" type="image/png" href="/icons/favicon.png?v=3" />')
        .replace('initial-scale=1.0"', 'initial-scale=1.0, viewport-fit=cover"')
        .replace('<meta name="theme-color" content="#B76E79" />', '<meta name="theme-color" content="#6EC3FF" />')
        .replace('<div id="root"></div>', `<div id="root">${BOOT}</div>`),
      tags: [
        { tag: 'link', attrs: { rel: 'manifest', href: '/manifest.webmanifest' }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png?v=3' }, injectTo: 'head' },
        // pratinjau saat tautan dibagikan (WhatsApp, Telegram, dll.); alamat gambar harus lengkap
        ...[['og:type', 'website'], ['og:site_name', 'Family Hub'], ['og:title', 'Family Hub'], ['og:description', 'Rencana, uang, dan keputusan keluarga di satu tempat.'], ['og:image', `${SITE}/icons/share.png?v=3`], ['og:image:width', '600'], ['og:image:height', '600'], ['og:url', SITE]].map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })),
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Family Hub' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'format-detection', content: 'telephone=no' }, injectTo: 'head' },
        { tag: 'style', children: BOOT_CSS, injectTo: 'head' },
      ],
    }),
  },
  writeBundle(opts, bundle) {
    const files = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !f.endsWith('.map')).map((f) => `/${f}`)
    files.push('/manifest.webmanifest', '/icons/icon-192.png')
    const sw = readFileSync('public/sw.js', 'utf8')
      .replace("/*__BUILD__*/'dev'", JSON.stringify(build))
      .replace('/*__FILES__*/[]', JSON.stringify(files))
    writeFileSync(join(opts.dir, 'sw.js'), sw)
  },
})

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), pwa()],
  // nomor versi dipakai untuk menawarkan muat ulang saat ada versi baru; kosong di mode dev
  define: { __BUILD__: JSON.stringify(command === 'build' ? build : '') },
}))
