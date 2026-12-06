/* Musik latar dari YouTube. Pemutar dipasang sekali di tingkat aplikasi,
   jadi lagu tetap berjalan saat berpindah halaman. Pilihan mematikan & lagu terakhir disimpan di perangkat.
   Playlist diputar berurutan; selesai lagu terakhir kembali ke awal. */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Music, VolumeX, Play, Pause, SkipBack, SkipForward, ListMusic } from 'lucide-react'
import { prefs } from '../store/adapter'
import { cx } from './utils'

/** start = detik mulai (lagu pertama dari 2:25, sesuai lirik karaoke di halaman pembuka) */
export const PLAYLIST = [
  { id: 'qzv9YqrTqFQ', title: 'Kita Lewati Berdua', artist: 'Overnight', start: 145 },
  { id: 'BRPaF-O-3rE', title: 'Akad', artist: 'Payung Teduh', start: 0 },
  { id: 'qo2jyP5Y6jw', title: 'Teman Hidup', artist: 'Tulus', start: 0 },
  { id: 'B034xjmW0-Q', title: 'Bermuara', artist: 'Rizky Febian & Mahalini', start: 0 },
  { id: 'SnQo-zlxHbw', title: 'Janji Suci', artist: 'Yovie & Nuno', start: 0 },
]
export const SONG_START = PLAYLIST[0].start
const validTrack = (i) => (Number.isInteger(i) && i >= 0 && i < PLAYLIST.length ? i : 0)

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
// lagu menyala: muat API YouTube sedini mungkin. Lagu dimatikan: jangan muat apa pun (YouTube berat, bikin lag) sampai tombol putar ditekan
if (typeof window !== 'undefined' && prefs.get('music', true)) loadYouTubeApi()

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
  const [track, setTrack] = useState(() => validTrack(prefs.get('music-track', 0)))
  const trackRef = useRef(track)
  const errors = useRef(0) // lagu yang gagal diputar berturut-turut (mis. diblokir pemilik video)
  const [want, setWant] = useState(enabled) // pemutar baru dibuat bila lagu menyala / tombol putar ditekan

  useEffect(() => {
    if (!want) return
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
        videoId: PLAYLIST[trackRef.current].id,
        width: 1,
        height: 1,
        playerVars: { autoplay: enabledRef.current ? 1 : 0, controls: 0, start: PLAYLIST[trackRef.current].start, playsinline: 1 },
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
            if (e.data === YT.PlayerState.PLAYING) errors.current = 0
            // selesai: lanjut ke lagu berikutnya
            if (e.data === YT.PlayerState.ENDED) goRef.current(trackRef.current + 1, true)
            setPlaying(e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING)
          },
          // video tidak bisa diputar di sini: lewati, tapi jangan berputar terus kalau semua gagal
          onError: () => { if (alive && ++errors.current < PLAYLIST.length) goRef.current(trackRef.current + 1, enabledRef.current) },
        },
      })
    })
    return () => { alive = false; clearTimeout(fallback); off(); player.current?.destroy?.() }
  }, [want])

  const remember = (on) => { enabledRef.current = on; setEnabled(on); prefs.set('music', on) }
  /** Pindah lagu; autoplay=false cukup menyiapkan lagunya */
  const go = (i, autoplay = true) => {
    const n = ((i % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length
    trackRef.current = n; setTrack(n); prefs.set('music-track', n)
    const p = player.current
    if (!p?.loadVideoById) { if (autoplay) { remember(true); wantSound.current = true; setWant(true) } return }
    const song = { videoId: PLAYLIST[n].id, startSeconds: PLAYLIST[n].start }
    if (autoplay) { remember(true); if (wantSound.current) { p.unMute(); p.setVolume(100) } p.loadVideoById(song) } else p.cueVideoById(song)
  }
  const goRef = useRef(go)
  goRef.current = go
  const play = () => { const p = player.current; if (!p?.playVideo) { remember(true); wantSound.current = true; setWant(true); return } remember(true); p.unMute(); p.setVolume(100); p.playVideo() }
  const stop = () => { const p = player.current; remember(false); p?.pauseVideo?.() }
  const toggle = () => {
    if (justUnmuted.current) return
    if (playing && !player.current?.isMuted?.()) stop()
    else play()
  }
  const getTime = () => player.current?.getCurrentTime?.() ?? 0
  // belum dimuat: tombol tetap bisa ditekan untuk mulai memuat
  const value = { playing, ready: ready || !want, enabled, toggle, play, stop, getTime, track, song: PLAYLIST[track], playlist: PLAYLIST, playTrack: (i) => go(i, true), next: () => go(track + 1, true), prev: () => go(track - 1, true) }

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden" aria-hidden="true"><div ref={holder} /></div>
    </Ctx.Provider>
  )
}

/** Tombol lagu di header: membuka playlist kecil (putar/jeda, sebelumnya/berikutnya, pilih lagu) */
export function MusicButton({ className }) {
  const m = useMusic()
  const btn = useRef(null)
  const panel = useRef(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const W = 288
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = btn.current?.getBoundingClientRect()
      if (!r) return
      const left = Math.min(Math.max(8, r.right - W), innerWidth - W - 8)
      const below = innerHeight - r.bottom > 380 || r.top < innerHeight / 2
      setPos(below ? { left, top: r.bottom + 8 } : { left, bottom: innerHeight - r.top + 8 })
    }
    place()
    const out = (e) => { if (!panel.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false) }
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    addEventListener('resize', place); document.addEventListener('pointerdown', out); document.addEventListener('keydown', key)
    return () => { removeEventListener('resize', place); document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', key) }
  }, [open])
  if (!m) return null
  const on = m.playing && m.enabled
  const ctl = 'flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition hover:bg-rose/10 disabled:cursor-wait disabled:opacity-50'
  return (
    <>
      <button ref={btn} type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}
        aria-label={on ? `Playlist, sedang diputar: ${m.song.title}` : 'Playlist lagu'} title={on ? `${m.song.title} · ${m.song.artist}` : 'Playlist lagu'}
        className={cx('relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-charcoal/5 dark:hover:bg-white/10', on ? 'text-[#3E9C78]' : 'opacity-70 hover:opacity-100', className)}>
        {on ? <Music size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
        {on && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-[#62BE9A]" aria-hidden="true" />}
      </button>
      {createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div ref={panel} role="dialog" aria-label="Playlist lagu" data-floating
              initial={{ opacity: 0, y: pos.top != null ? -6 : 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.15 }}
              style={{ position: 'fixed', width: W, ...pos }}
              className="z-[90] overflow-hidden rounded-2xl border border-rose/12 bg-white text-left text-charcoal shadow-[0_24px_60px_-20px_rgba(150,90,90,0.35)] dark:border-white/10 dark:bg-[#141417] dark:text-white">
              <div className="flex items-center gap-3 border-b border-charcoal/8 px-4 py-3 dark:border-white/10">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#62BE9A]/15 text-[#3E9C78]"><ListMusic size={18} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] opacity-60">{on ? 'Sedang diputar' : 'Lagu terpilih'}</span>
                  <span className="t-bold block truncate text-sm" translate="no">{m.song.title}</span>
                  <span className="block truncate text-xs opacity-65" translate="no">{m.song.artist}</span>
                </span>
              </div>
              <div className="flex items-center justify-center gap-2 py-2">
                <button type="button" onClick={m.prev} disabled={!m.ready} aria-label="Lagu sebelumnya" className={ctl}><SkipBack size={17} fill="currentColor" aria-hidden="true" /></button>
                <button type="button" onClick={m.toggle} disabled={!m.ready} aria-label={on ? 'Jeda lagu' : 'Putar lagu'} aria-pressed={on}
                  className="rose-grad flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white shadow-sm transition hover:scale-105 disabled:cursor-wait disabled:opacity-50">
                  {on ? <Pause size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Play size={18} fill="currentColor" strokeWidth={0} className="ml-0.5" aria-hidden="true" />}
                </button>
                <button type="button" onClick={m.next} disabled={!m.ready} aria-label="Lagu berikutnya" className={ctl}><SkipForward size={17} fill="currentColor" aria-hidden="true" /></button>
              </div>
              <ol aria-label="Daftar lagu" className="max-h-64 overflow-y-auto border-t border-charcoal/8 p-1.5 dark:border-white/10">
                {m.playlist.map((s, i) => {
                  const cur = i === m.track
                  return (
                    <li key={s.id}>
                      <button type="button" onClick={() => m.playTrack(i)} disabled={!m.ready} aria-current={cur ? 'true' : undefined}
                        className={cx('flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition disabled:cursor-wait', cur ? 'bg-rose/10' : 'hover:bg-charcoal/5 dark:hover:bg-white/5')}>
                        <span className={cx('w-4 shrink-0 text-center text-xs tabular-nums', cur ? 'text-rose' : 'opacity-50')}>{cur && on ? <Music size={13} className="mx-auto animate-pulse" aria-hidden="true" /> : i + 1}</span>
                        <span className="min-w-0 flex-1" translate="no">
                          <span className={cx('block truncate text-[13px]', cur ? 't-bold text-rose-dark' : 't-med')}>{s.title}</span>
                          <span className="block truncate text-[11px] opacity-60">{s.artist}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
