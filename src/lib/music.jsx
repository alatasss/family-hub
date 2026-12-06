/* Musik latar dari YouTube. Pemutar dipasang sekali di tingkat aplikasi,
   jadi lagu tetap berjalan saat berpindah halaman. Pilihan mematikan disimpan di perangkat. */
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Music, VolumeX } from 'lucide-react'
import { prefs } from '../store/adapter'
import { cx } from './utils'

const SONG_ID = 'qzv9YqrTqFQ'
export const SONG_START = 145 // mulai dari menit 2:25

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!window.__ytApiPromise) {
    window.__ytApiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT) }
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(tag)
    })
  }
  return window.__ytApiPromise
}
// mulai muat API YouTube sedini mungkin, supaya lagu siap begitu halaman tampil
if (typeof window !== 'undefined') loadYouTubeApi()

const Ctx = createContext(null)
export const useMusic = () => useContext(Ctx)

export function MusicProvider({ children }) {
  const holder = useRef(null)
  const player = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [enabled, setEnabled] = useState(() => prefs.get('music', true)) // false = dimatikan pengguna
  const enabledRef = useRef(enabled)
  const justUnmuted = useRef(false)
  const wantSound = useRef(false) // pengguna sudah berinteraksi: suara boleh menyala

  useEffect(() => {
    let alive = true
    let fallback
    const events = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend']
    const off = () => events.forEach((ev) => window.removeEventListener(ev, kick, true))
    const withSound = (p) => { p.unMute(); p.setVolume(100); p.playVideo() }
    // Browser memblokir suara otomatis sampai ada interaksi: nyalakan suara di interaksi pertama
    function kick() {
      wantSound.current = true
      const p = player.current
      if (!p?.getPlayerState) return // player belum siap: onReady yang menyalakan
      off()
      if (!enabledRef.current) return
      const isPlaying = p.getPlayerState() === window.YT?.PlayerState?.PLAYING
      if (p.isMuted?.() || !isPlaying) {
        withSound(p)
        justUnmuted.current = true // klik pertama di tombol lagu jangan malah menjeda
        setTimeout(() => { justUnmuted.current = false }, 400)
      }
    }
    events.forEach((ev) => window.addEventListener(ev, kick, { capture: true, passive: true }))
    loadYouTubeApi().then((YT) => {
      if (!alive || !holder.current) return
      const muteFallback = (p) => { if (alive && enabledRef.current && !wantSound.current) { p.mute(); p.playVideo() } }
      player.current = new YT.Player(holder.current, {
        videoId: SONG_ID,
        width: 1,
        height: 1,
        playerVars: { autoplay: enabledRef.current ? 1 : 0, controls: 0, start: SONG_START, playsinline: 1 },
        events: {
          onReady: (e) => {
            if (!alive) return
            setReady(true)
            const p = e.target
            if (!enabledRef.current) { p.pauseVideo(); off(); return }
            if (wantSound.current || navigator.userActivation?.hasBeenActive) { wantSound.current = true; off() }
            withSound(p) // coba putar otomatis dengan suara
            // ditolak browser: putar tanpa suara dulu, suara menyala di interaksi pertama
            fallback = setTimeout(() => {
              const st = p.getPlayerState()
              if (st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) muteFallback(p)
            }, 1500)
          },
          onAutoplayBlocked: (e) => muteFallback(e.target),
          onStateChange: (e) => {
            if (!alive) return
            // selesai: ulangi lagi dari 2:25
            if (e.data === YT.PlayerState.ENDED) { e.target.seekTo(SONG_START, true); e.target.playVideo() }
            setPlaying(e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING)
          },
        },
      })
    })
    return () => { alive = false; clearTimeout(fallback); off(); player.current?.destroy?.() }
  }, [])

  const remember = (on) => { enabledRef.current = on; setEnabled(on); prefs.set('music', on) }
  const play = () => { const p = player.current; if (!p?.playVideo) return; remember(true); p.unMute(); p.setVolume(100); p.playVideo() }
  const stop = () => { const p = player.current; remember(false); p?.pauseVideo?.() }
  const toggle = () => {
    if (justUnmuted.current) return
    if (playing && !player.current?.isMuted?.()) stop()
    else play()
  }
  const getTime = () => player.current?.getCurrentTime?.() ?? 0
  const value = { playing, ready, enabled, toggle, play, stop, getTime }

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden" aria-hidden="true"><div ref={holder} /></div>
    </Ctx.Provider>
  )
}

/** Tombol lagu: matikan / nyalakan musik latar, tampil di header semua halaman */
export function MusicButton({ className }) {
  const m = useMusic()
  if (!m) return null
  const on = m.playing && m.enabled
  return (
    <button type="button" onClick={m.toggle} disabled={!m.ready} aria-pressed={on}
      aria-label={on ? 'Matikan lagu' : 'Putar lagu'} title={on ? 'Matikan lagu' : 'Putar lagu'}
      className={cx('relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-charcoal/5 disabled:cursor-wait disabled:opacity-50 dark:hover:bg-white/10', on ? 'text-[#3E9C78]' : 'opacity-70 hover:opacity-100', className)}>
      {on ? <Music size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
      {on && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-[#62BE9A]" aria-hidden="true" />}
    </button>
  )
}
