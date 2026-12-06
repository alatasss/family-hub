import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { StoreProvider } from './store/store.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { MusicProvider } from './lib/music.jsx'
import { purgeFirebase } from './lib/purgeFirebase.js'

purgeFirebase()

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
