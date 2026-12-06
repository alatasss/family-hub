// Build satu file HTML (untuk pratinjau/hosting statis sederhana): npm run build:single
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist-single', chunkSizeWarningLimit: 3000, assetsInlineLimit: 100000000 },
})
