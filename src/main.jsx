import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { StoreProvider } from './store/store.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { MusicProvider } from './lib/music.jsx'
import { purgeFirebase } from './lib/purgeFirebase.js'
import { registerApp } from './lib/pwa.js'

purgeFirebase()
registerApp()

// iPhone/iPad memperbesar layar saat isian bertulisan < 16px difokus. maximum-scale=1 mencegahnya;
// di iOS pinch-zoom tetap bisa, jadi hanya dipasang di iOS (Android tidak auto-zoom dan tetap bebas di-zoom)
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
  const vp = document.querySelector('meta[name=viewport]')
  if (vp && !/maximum-scale/.test(vp.content)) vp.content += ', maximum-scale=1'
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <StoreProvider>
        <MusicProvider>
          <App />
        </MusicProvider>
      </StoreProvider>
    </ErrorBoundary>
  </StrictMode>,
)
