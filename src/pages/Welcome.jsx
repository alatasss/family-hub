import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Gem, ListChecks, Wallet, Users, ArrowRight, Eye, EyeOff, ArrowLeft, Heart, Play, Pause } from 'lucide-react'
import { useStore } from '../store/store'
import { Button, Field } from '../components/ui'
import { MODULES } from '../data/modules'
import sceneImg from '../assets/icons/scene.svg'
import balloonImg from '../assets/icons/balloon.svg'
import { LYRICS } from '../data/lyrics'
import { cx } from '../lib/utils'

/* Grid modul: ikon bisa di-drag */
function ModuleGrid() {
  return (
    <div className="mx-auto grid w-full max-w-[480px] grid-cols-5 gap-x-2 gap-y-5 sm:gap-x-3">
      {MODULES.map((m, i) => (
        <motion.div
          key={m.id}
          drag
          dragMomentum={false}
          whileHover={{ scale: 1.1 }}
          whileDrag={{ scale: 1.15, zIndex: 20 }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 + i * 0.05 }}
          className="flex cursor-grab touch-none select-none flex-col items-center text-center active:cursor-grabbing"
        >
          <img src={m.icon} alt="" draggable="false" width="64" height="64" className="pointer-events-none h-9 w-9 object-contain sm:h-11 sm:w-11" />
          <span className="t-med mt-2 text-[11px] leading-tight sm:text-xs">{m.name}</span>
        </motion.div>
      ))}
    </div>
  )
}

/* Musik latar dari YouTube: diputar lewat tombol di matahari */
const SONG_ID = 'qzv9YqrTqFQ'
const SONG_START = 145 // mulai dari menit 2:25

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

function useSong(videoId) {
  const holder = useRef(null)
  const player = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const justUnmuted = useRef(false)
  useEffect(() => {
    let alive = true
    let fallback
    loadYouTubeApi().then((YT) => {
      if (!alive || !holder.current) return
      player.current = new YT.Player(holder.current, {
        videoId,
        width: 1,
        height: 1,
        playerVars: { autoplay: 1, controls: 0, start: SONG_START, playsinline: 1 },
        events: {
          onReady: (e) => {
            if (!alive) return
            setReady(true)
            const p = e.target
            p.unMute(); p.setVolume(100); p.playVideo() // coba putar otomatis dengan suara
            // kalau browser menolak, putar tanpa suara dulu; suara menyala di interaksi pertama
            fallback = setTimeout(() => {
              if (alive && p.getPlayerState() !== YT.PlayerState.PLAYING) { p.mute(); p.playVideo() }
            }, 700)
          },
          onStateChange: (e) => {
            if (!alive) return
            // selesai: ulangi lagi dari 2:25
            if (e.data === YT.PlayerState.ENDED) { e.target.seekTo(SONG_START, true); e.target.playVideo() }
            setPlaying(e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING)
          },
        },
      })
    })
    // Browser sering memblokir suara otomatis: putar pada interaksi pertama pengguna
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll']
    const kick = () => {
      events.forEach((ev) => window.removeEventListener(ev, kick, true))
      const p = player.current
      if (!p?.getPlayerState) return
      const isPlaying = p.getPlayerState() === window.YT?.PlayerState?.PLAYING
      if (p.isMuted?.() || !isPlaying) {
        p.unMute(); p.playVideo()
        justUnmuted.current = true // klik pertama di tombol matahari jangan malah menjeda
        setTimeout(() => { justUnmuted.current = false }, 400)
      }
    }
    events.forEach((ev) => window.addEventListener(ev, kick, { capture: true, passive: true }))
    return () => { alive = false; clearTimeout(fallback); events.forEach((ev) => window.removeEventListener(ev, kick, true)); player.current?.destroy?.() }
  }, [videoId])
  const toggle = () => {
    const p = player.current
    if (!p?.playVideo) return
    if (justUnmuted.current) return
    if (playing) p.pauseVideo()
    else p.playVideo()
  }
  const getTime = () => player.current?.getCurrentTime?.() ?? 0
  return { holder, playing, ready, toggle, getTime }
}

/* Lirik karaoke: baris aktif tersorot pelan-pelan mengikuti waktu lagu */
function Karaoke({ song, lyrics }) {
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!song.playing || !lyrics.length) return
    let raf
    const tick = () => { setNow(song.getTime()); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [song.playing, lyrics.length])
  if (!lyrics.length) return null
  let i = -1
  for (let k = 0; k < lyrics.length; k++) if (lyrics[k].t <= now) i = k
  if (i < 0) return null
  const line = lyrics[i]
  const next = lyrics[i + 1]
  const end = next ? next.t : line.t + 4
  const pct = Math.min(100, Math.max(0, ((now - line.t) / Math.max(0.5, end - line.t - 0.3)) * 100))
  return (
    <div aria-live="polite" className="pointer-events-none absolute bottom-full right-0 mb-2 flex max-w-[60%] flex-col items-end text-right">
      <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="t-bold relative whitespace-nowrap text-sm md:text-lg">
        <span className="opacity-30">{line.text}</span>
        <span className="absolute inset-y-0 left-0 overflow-hidden text-rose" style={{ width: `${pct}%` }} aria-hidden="true">{line.text}</span>
      </motion.p>
      {next && <p className="t-med mt-0.5 whitespace-nowrap text-xs opacity-40 md:text-sm">{next.text}</p>}
    </div>
  )
}

/* Popup sambutan: pesawat terbang dari kiri bawah ke kanan atas membawa bendera ucapan */

function PlaneShape() {
  return (
    <svg viewBox="0 0 150 84" width="150" height="84" className="block h-[64px] w-[114px] shrink-0 overflow-visible md:h-[84px] md:w-[150px]" aria-hidden="true">
      {/* ekor */}
      <path d="M10 14 Q12 10 17 10 H24 L40 38 H14 Z" fill="#FF8B94" />
      <path d="M6 40 H40 L36 49 H12 Q6 49 6 44 Z" fill="#F26B78" />
      {/* badan */}
      <path d="M12 38 Q12 30 28 30 H100 Q124 30 130 46 Q124 62 100 62 H32 Q14 62 12 50 Z" fill="#62BE9A" />
      <path d="M26 55 H112" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      {/* kokpit & jendela */}
      <path d="M92 33 H100 Q115 33 121 44 H92 Q89 44 89 41 V36 Q89 33 92 33 Z" fill="#FFD3B6" />
      <path d="M96 36 Q104 36 108 41" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.8" />
      <circle cx="44" cy="42" r="3.4" fill="#fff" /><circle cx="56" cy="42" r="3.4" fill="#fff" /><circle cx="68" cy="42" r="3.4" fill="#fff" /><circle cx="80" cy="42" r="3.4" fill="#fff" />
      {/* sayap */}
      <path d="M50 49 Q70 45 92 49 L80 74 Q72 79 62 74 Z" fill="#FF8B94" />
      <path d="M58 50 L64 74" stroke="#F26B78" strokeWidth="2" strokeLinecap="round" />
      {/* hidung & baling-baling */}
      <circle cx="130" cy="46" r="6" fill="#2B2233" />
      <motion.g style={{ transformOrigin: '137px 46px' }} animate={{ scaleY: [1, 0.15, 1] }} transition={{ duration: 0.18, repeat: Infinity, ease: 'linear' }}>
        <ellipse cx="137" cy="46" rx="3" ry="20" fill="#2B2233" />
        <ellipse cx="137" cy="46" rx="1.2" ry="18" fill="#FFD3B6" opacity="0.7" />
      </motion.g>
      <circle cx="137" cy="46" r="3" fill="#F2C14E" />
    </svg>
  )
}

function WelcomePlane({ onDone }) {
  const [phase, setPhase] = useState('wait') // selalu muncul setiap halaman ini dibuka
  useEffect(() => {
    const t = setTimeout(() => setPhase('in'), 3000) // muncul setelah 3 detik
    return () => clearTimeout(t)
  }, [])
  const close = () => setPhase('out')
  useEffect(() => {
    if (phase !== 'hold') return
    const t = setTimeout(close, 10000) // diam di tengah 10 detik
    return () => clearTimeout(t)
  }, [phase])
  if (phase === 'wait' || phase === 'done') return null
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden" role="dialog" aria-modal="true" aria-label="Ucapan selamat datang">
      <AnimatePresence>
        {(phase === 'in' || phase === 'hold') && ( // blur sejak pesawat mulai masuk
          <motion.div key="dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}
            className="pointer-events-auto absolute inset-0 bg-charcoal/10 backdrop-blur-[5px]" />
        )}
      </AnimatePresence>
      <motion.div
        initial={{ x: '-110vw', y: 0, rotate: 0 }}
        animate={
          phase === 'in' ? { x: 0, y: 0, transition: { duration: 2.6, ease: [0.22, 1, 0.36, 1] } }
          : phase === 'hold' ? { x: 0, y: [0, -8, 0], transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' } }
          : { x: '110vw', y: 0, transition: { duration: 2.2, ease: [0.55, 0, 0.75, 0.2] } }
        }
        onAnimationComplete={() => { if (phase === 'in') setPhase('hold'); else if (phase === 'out') { setPhase('done'); onDone?.() } }}
        className="relative flex items-center px-4"
      >
        {/* bendera hijau bergelombang seperti di balon udara */}
        <motion.div
          animate={{ skewY: [-2.5, 2.5, -2.5], scaleX: [0.98, 1.01, 0.98] }}
          transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '100% 50%' }}
          className="pointer-events-auto relative min-w-0 max-w-[min(72vw,440px)] py-7 pl-14 pr-8 text-left text-white drop-shadow-[0_18px_30px_rgba(43,34,51,0.28)]"
        >
          <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M0 4 Q100 -6 200 4 T400 4 L400 96 Q300 106 200 96 T0 96 L34 50 Z" fill="#62BE9A" />
            <rect x="392" y="0" width="8" height="100" fill="#2B2233" />
          </svg>
          <div className="relative">
            <p className="t-bold text-xl md:text-2xl">Selamat datang, wahai terkasih</p>
            <p className="t-med mt-2 text-sm leading-relaxed opacity-95 md:text-[15px]">Semoga hari ini kita saling menguatkan, saling memaafkan, dan terus bertumbuh dalam cinta.</p>
          </div>
        </motion.div>
        {/* tali */}
        <svg viewBox="0 0 40 40" width="40" height="40" className="block h-10 w-8 shrink-0 md:w-10" aria-hidden="true">
          <path d="M0 8 L40 20 M0 32 L40 20" stroke="#2B2233" strokeWidth="1.5" fill="none" />
        </svg>
        <PlaneShape />
      </motion.div>
    </div>
  )
}

/* Catatan kecil di bawah (gaya popup cookie) setelah pesawat pergi */
function LoveNote({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Pesan untuk pasangan"
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: { type: 'spring', stiffness: 220, damping: 24 } }}
          exit={{ y: 120, opacity: 0, transition: { duration: 0.3 } }}
          className="fixed inset-x-0 bottom-0 z-40 bg-rose text-white shadow-[0_-12px_40px_-15px_rgba(255,139,148,0.7)]"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center md:px-10 md:py-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
            <motion.span animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 1.2, repeat: Infinity }}><Heart size={20} fill="currentColor" /></motion.span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="t-bold text-[15px] md:text-base">Bagaimana harimu hari ini, sayang?</p>
            <p className="t-light mt-1 text-sm leading-relaxed opacity-95">
              Semoga lelahmu hari ini menjadi pahala dan berbuah kebaikan. Apa pun yang sedang kamu hadapi, kamu tidak sendirian, kita hadapi berdua. Tetap semangat, ya. Terima kasih sudah menjadi pasangan terbaik yang selalu mendampingi, dalam suka maupun duka.
            </p>
          </div>
          <button type="button" onClick={onClose}
            className="t-bold shrink-0 cursor-pointer self-end rounded-full bg-white px-5 py-2.5 text-sm text-rose-dark shadow-[0_8px_20px_-8px_rgba(43,34,51,0.35)] hover:brightness-105 active:scale-95 sm:self-center">
            Terima kasih juga
          </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* Hujan hati memenuhi layar setelah "Terima kasih juga" */
const HEART_COLORS = ['#FF8B94', '#F26B78', '#FFAAA5', '#62BE9A', '#FFD3B6', '#D95F6B']

function HeartBurst({ show, onDone }) {
  const [hearts] = useState(() =>
    Array.from({ length: 90 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: 24 + Math.random() * 64,
      rotate: -30 + Math.random() * 60,
      delay: Math.random() * 0.7,
      color: HEART_COLORS[i % HEART_COLORS.length],
    })),
  )
  useEffect(() => {
    if (!show) return
    const t = setTimeout(() => onDone?.(), 1400 + 3000) // muncul ~1,4 detik, lalu tahan 3 detik
    return () => clearTimeout(t)
  }, [show])
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="burst" initial={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(10px)', transition: { duration: 0.7 } }}
          className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-rose/20 backdrop-blur-[6px]" />
          <motion.div initial={{ scale: 0, filter: 'blur(16px)' }} animate={{ scale: [0, 1.25, 1], filter: 'blur(0px)' }} transition={{ duration: 0.8, ease: 'easeOut' }}
            className="absolute inset-0 flex items-center justify-center">
            <motion.span animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 0.9, repeat: Infinity, delay: 0.8 }}>
              <Heart className="h-48 w-48 text-rose drop-shadow-[0_20px_40px_rgba(255,139,148,0.6)] md:h-72 md:w-72" fill="currentColor" strokeWidth={0} />
            </motion.span>
          </motion.div>
          {hearts.map((h) => (
            <motion.span
              key={h.id}
              className="absolute"
              style={{ left: `${h.left}%`, top: `${h.top}%`, color: h.color }}
              initial={{ scale: 0, opacity: 0, rotate: h.rotate, x: '-50%', y: '-50%', filter: 'blur(12px)' }}
              animate={{ scale: [0, 1.2, 1], opacity: 1, filter: 'blur(0px)', y: ['-50%', '-50%', '-62%', '-50%'] }}
              transition={{ scale: { duration: 0.7, delay: h.delay, ease: 'easeOut' }, opacity: { duration: 0.5, delay: h.delay }, filter: { duration: 0.7, delay: h.delay }, y: { duration: 2.4, delay: h.delay + 0.7, repeat: Infinity, ease: 'easeInOut' } }}
            >
              <Heart style={{ width: h.size, height: h.size }} fill="currentColor" strokeWidth={0} />
            </motion.span>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* Halaman pembuka */
export function Splash({ onLogin }) {
  const song = useSong(SONG_ID)
  const [noteOpen, setNoteOpen] = useState(false)
  const [burst, setBurst] = useState(false)
  return (
    <>
    <WelcomePlane onDone={() => setNoteOpen(true)} />
    <LoveNote open={noteOpen} onClose={() => { setNoteOpen(false); setBurst(true) }} />
    <HeartBurst show={burst} onDone={() => setBurst(false)} />
    <main className="mx-auto grid min-h-screen max-w-6xl content-center items-center justify-center gap-10 px-6 py-10 md:items-end md:grid-cols-[1.1fr_1fr] md:gap-12 md:px-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="relative flex flex-col items-center">
        <motion.button
          type="button"
          onClick={onLogin}
          aria-label="Masuk"
          animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.92 }}
          className="relative z-10 -mb-10 cursor-pointer md:-mb-20"
        >
          <img src={balloonImg} alt="" draggable="false" width="192" height="202" className="pointer-events-none h-auto w-44 -translate-x-2 drop-shadow-[0_12px_20px_rgba(43,34,51,0.15)] md:w-64 md:-translate-x-6" />
        </motion.button>
        <div className="relative w-full max-w-[380px] md:max-w-[680px]">
          <img src={sceneImg} alt="Suami berpeci dan istri berkerudung berdiri di jalan menuju Makkah, dengan bus, pohon, awan, dan uang berguguran" width="760" height="516" className="h-auto w-full" />
          <button
            type="button"
            onClick={song.toggle}
            disabled={!song.ready}
            aria-label={song.playing ? 'Jeda lagu' : 'Putar lagu'}
            aria-pressed={song.playing}
            className="group absolute left-[83.2%] top-[10.9%] flex aspect-square w-[8.5%] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full disabled:cursor-wait"
          >
            <span className="flex h-[70%] w-[70%] items-center justify-center text-charcoal transition group-hover:scale-110 group-active:scale-95">
              {song.playing ? <Pause className="h-3/5 w-3/5" fill="currentColor" strokeWidth={0} /> : <Play className="ml-[8%] h-3/5 w-3/5" fill="currentColor" strokeWidth={0} />}
            </span>
          </button>
          {song.playing && <Karaoke song={song} lyrics={LYRICS} />}
          <div className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden" aria-hidden="true"><div ref={song.holder} /></div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="mx-auto w-full max-w-[480px]">
        <div className="text-left">
          <div>
            <h1 className="t-bold text-4xl md:text-5xl">Ali&rsquo;s Family</h1>
            <figure className="mt-4">
              <blockquote className="t-light text-[15px] leading-relaxed opacity-80">
                &ldquo;Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.&rdquo;{' '}
                <cite className="t-med whitespace-nowrap text-xs not-italic opacity-75">(QS. Ar-Rum: 21)</cite>
              </blockquote>
            </figure>
          </div>
        </div>
        <div className="mt-10">
          <ModuleGrid />
        </div>
      </motion.div>
    </main>
    </>
  )
}

/* Masuk / Daftar */
export function AuthPage({ initialMode = 'login', onBack }) {
  const { signIn, signUp, signInWithGoogle, toast, joinWithCode, checkInvite, checkInviteAsync, cloud } = useStore()
  const [mode, setMode] = useState(initialMode)
  const inviteFromLink = new URLSearchParams(location.search).get('invite')?.trim() ?? ''
  const [f, setF] = useState(() => ({ name: '', email: '', password: '', code: inviteFromLink.toUpperCase().slice(0, 6) }))
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const run = async (fn, { emailConfirmation = false } = {}) => {
    setErr(''); setNotice(''); setBusy(true)
    try {
      const s = await fn()
      if (s) toast(`Selamat datang, ${s.name}`)
      else if (emailConfirmation) setNotice(`Akun berhasil didaftarkan. Konfirmasi lewat tautan di email sebelum masuk. Data keluarga tersimpan setelah Anda membuat atau bergabung ke keluarga.${f.code.trim() ? ' Kode undangan akan tetap terisi setelah konfirmasi.' : ''}`)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      if (mode === 'login') return signIn(f)
      // Daftar dengan kode undangan: cek dulu kodenya, lalu gabung setelah akun dibuat
      const code = f.code.trim().toUpperCase()
      if (inviteFromLink && code.length < 4) throw new Error('Kode undangan wajib diisi untuk bergabung dengan keluarga.')
      if (code && code.length < 4) throw new Error('Kode undangan minimal 4 karakter.')
      if (cloud) {
        // Mode cloud: kode dipakai setelah akun dibuat, di layar "Gabung dengan kode" (sudah terisi otomatis)
        if (code) { try { sessionStorage.setItem('fh-invite', code) } catch { /* abaikan */ } }
        return signUp({ ...f, code })
      }
      if (code && !checkInvite(code)) throw new Error('Kode undangan tidak ditemukan atau sudah dipakai.')
      const s = await signUp(f)
      if (code) joinWithCode(code, f.email, f.name)
      return s
    }, { emailConfirmation: mode === 'signup' && cloud })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex w-full flex-col">
        <div className="rounded-3xl bg-white p-5 shadow-[0_20px_50px_-25px_rgba(98,190,154,0.6)] ring-1 ring-[#62BE9A]/20 md:p-6 dark:bg-white/5 dark:ring-white/10">
          <button onClick={onBack} className="t-med inline-flex cursor-pointer items-center gap-1.5 text-sm text-rose-dark transition hover:opacity-75"><ArrowLeft size={16} /> Kembali</button>
          <h1 className="t-bold mt-5 text-[34px] leading-tight">{mode === 'login' ? 'Masuk' : 'Buat akun'}</h1>
          <p className="t-light mt-2 text-[15px] opacity-75">{mode === 'login' ? 'Selamat datang kembali.' : 'Gratis, tanpa kartu kredit.'}</p>
          <div className="mb-5 mt-6 grid grid-cols-2 rounded-2xl bg-[#62BE9A]/12 p-1" role="tablist">
            {[['login', 'Masuk'], ['signup', 'Daftar']].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setErr(''); setNotice('') }}
                className={cx('t-med rounded-xl py-2 text-sm transition cursor-pointer', mode === id ? 'bg-[#62BE9A] text-white shadow-sm' : 'text-[#3E9C78] hover:bg-[#62BE9A]/10')}>{label}</button>
            ))}
          </div>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            {mode === 'signup' && <Field label="Nama"><input className="input" autoComplete="name" value={f.name} onChange={set('name')} /></Field>}
            {mode === 'signup' && <Field label={inviteFromLink ? 'Kode undangan (wajib)' : 'Kode undangan (jika bergabung dengan keluarga)'} req={!!inviteFromLink} hint="Kosongkan hanya jika membuat keluarga baru.">
              <input className="input t-bold uppercase tracking-[0.25em]" maxLength={6} required={!!inviteFromLink} placeholder={inviteFromLink ? 'Wajib diisi' : 'Kosongkan untuk keluarga baru'} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
            </Field>}
            <Field label="Email"><input className="input" type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
            <Field label="Kata sandi">
              <div className="relative">
                <input className="input !pr-11" type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#3E9C78] opacity-70 hover:opacity-100 cursor-pointer">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            {err && <p role="alert" className="tone-pink tone-bg tone-fg rounded-xl px-3 py-2 text-sm">{err}</p>}
            {notice && <p role="status" className="rounded-xl bg-[#62BE9A]/12 px-3 py-2 text-sm text-[#287A5A] dark:text-[#A8E6CF]">{notice}</p>}
            <button type="submit" disabled={busy} className="t-med flex h-12 cursor-pointer items-center justify-center rounded-xl bg-[#62BE9A] text-sm text-white shadow-[0_10px_24px_-10px_rgba(98,190,154,0.95)] transition hover:brightness-105 active:brightness-95 disabled:opacity-60">
              {busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}
            </button>
          </form>
          <div className="my-4 flex items-center gap-3 text-xs opacity-60"><span className="h-px flex-1 bg-current opacity-30" />atau<span className="h-px flex-1 bg-current opacity-30" /></div>
          <button type="button" disabled={busy} onClick={() => run(async () => {
            const inviteCode = f.code.trim().toUpperCase()
            if (mode === 'signup' && inviteFromLink && inviteCode.length < 4) throw new Error('Kode undangan wajib diisi untuk bergabung dengan keluarga.')
            if (inviteCode && inviteCode.length < 4) throw new Error('Kode undangan minimal 4 karakter.')
            if (inviteCode) { try { sessionStorage.setItem('fh-invite', inviteCode) } catch { /* abaikan */ } }
            return signInWithGoogle({ inviteCode })
          })}
            className="t-med flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-sm ring-1 ring-[#62BE9A]/30 transition hover:bg-[#62BE9A]/5 disabled:opacity-60 dark:bg-white/5">
            <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Lanjut dengan Google
          </button>
        </div>
      </motion.div>
    </div>
  )
}
