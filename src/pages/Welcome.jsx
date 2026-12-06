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
import { useMusic, MusicButton } from '../lib/music'

/* Grid modul: ikon bisa di-drag. Ponsel 3 per baris (5 baris) dengan ikon besar, layar lebar 5 per baris */
function ModuleGrid() {
  return (
    <div className="mx-auto grid w-full max-w-[360px] grid-cols-3 gap-x-3 gap-y-5 sm:max-w-[480px] sm:grid-cols-5 sm:gap-x-3 sm:gap-y-5">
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
          <img src={m.icon} alt="" draggable="false" width="64" height="64" className="pointer-events-none h-12 w-12 object-contain sm:h-11 sm:w-11" />
          <span className="t-med mt-2 text-xs leading-tight max-sm:text-[13px]">{m.name}</span>
        </motion.div>
      ))}
    </div>
  )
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
    <svg viewBox="0 0 150 84" width="150" height="84" className="block h-[46px] w-[82px] shrink-0 overflow-visible md:h-[84px] md:w-[150px]" aria-hidden="true">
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
      {/* blur sejak pesawat masuk, memudar bersama pesawat yang pergi */}
      <motion.div initial={{ opacity: 0 }}
        animate={phase === 'out' ? { opacity: 0, transition: { duration: 2.2, ease: [0.55, 0, 0.75, 0.2] } } : { opacity: 1, transition: { duration: 0.6 } }}
        onClick={phase === 'out' ? undefined : close}
        className={`absolute inset-0 bg-charcoal/10 backdrop-blur-[3px] md:backdrop-blur-[5px] ${phase === 'out' ? 'pointer-events-none' : 'pointer-events-auto'}`} />
      <motion.div
        initial={{ x: '-110vw', y: 0, rotate: 0 }}
        animate={
          phase === 'in' ? { x: 0, y: 0, transition: { duration: 2.6, ease: [0.22, 1, 0.36, 1] } }
          : phase === 'hold' ? { x: 0, y: [0, -8, 0], transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' } }
          : { x: '110vw', y: 0, transition: { duration: 2.2, ease: [0.55, 0, 0.75, 0.2] } }
        }
        onAnimationComplete={() => { if (phase === 'in') setPhase('hold'); else if (phase === 'out') { setPhase('done'); onDone?.() } }}
        className="relative flex items-center px-3 md:px-4"
      >
        {/* bendera hijau bergelombang seperti di balon udara */}
        <motion.div
          animate={{ skewY: [-2.5, 2.5, -2.5], scaleX: [0.98, 1.01, 0.98] }}
          transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '100% 50%' }}
          className="pointer-events-auto relative w-[min(64vw,440px)] min-w-0 py-4 pl-9 pr-5 text-left text-white drop-shadow-[0_14px_24px_rgba(43,34,51,0.25)] md:w-auto md:max-w-[440px] md:py-7 md:pl-14 md:pr-8"
        >
          <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M0 4 Q100 -6 200 4 T400 4 L400 96 Q300 106 200 96 T0 96 L34 50 Z" fill="#62BE9A" />
            <rect x="395" y="0" width="5" height="100" fill="#2B2233" />
          </svg>
          <div className="relative">
            <p className="t-bold text-[15px] leading-snug md:text-2xl">Selamat datang, wahai terkasih</p>
            <p className="t-med mt-1.5 text-xs leading-relaxed opacity-95 md:mt-2 md:text-[15px]">Semoga hari ini kita saling menguatkan, saling memaafkan, dan terus bertumbuh dalam cinta.</p>
          </div>
        </motion.div>
        {/* tali */}
        <svg viewBox="0 0 40 40" width="40" height="40" className="block h-7 w-5 shrink-0 md:h-10 md:w-10" aria-hidden="true">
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
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:gap-4 md:px-10 md:py-6">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-white max-sm:hidden">
            <motion.span animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 1.2, repeat: Infinity }}><Heart size={20} fill="currentColor" /></motion.span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="t-bold text-[15px] md:text-base">Bagaimana harimu hari ini, sayang?</p>
            <p className="t-light mt-1 text-[13px] leading-relaxed opacity-95 sm:text-sm">
              Semoga lelahmu hari ini menjadi pahala dan berbuah kebaikan. Apa pun yang sedang kamu hadapi, kamu tidak sendirian, kita hadapi berdua. Tetap semangat, ya. Terima kasih sudah menjadi pasangan terbaik yang selalu mendampingi, dalam suka maupun duka.
            </p>
          </div>
          <button type="button" onClick={onClose}
            className="t-bold shrink-0 cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm text-rose-dark max-sm:w-full sm:self-center shadow-[0_8px_20px_-8px_rgba(43,34,51,0.35)] hover:brightness-105 active:scale-95">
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
  const song = useMusic()
  const [noteOpen, setNoteOpen] = useState(false)
  const [burst, setBurst] = useState(false)
  return (
    <>
    <WelcomePlane onDone={() => setNoteOpen(true)} />
    <LoveNote open={noteOpen} onClose={() => { setNoteOpen(false); setBurst(true) }} />
    <HeartBurst show={burst} onDone={() => setBurst(false)} />
    <main className="mx-auto grid min-h-screen max-w-6xl content-start items-center justify-center gap-6 px-5 pb-28 pt-6 md:content-center md:items-end md:grid-cols-[1.1fr_1fr] md:gap-12 md:px-10 md:py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="relative flex flex-col items-center">
        <motion.button
          type="button"
          onClick={onLogin}
          aria-label="Masuk"
          animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.92 }}
          className="relative z-10 -mb-6 cursor-pointer md:-mb-20"
        >
          <img src={balloonImg} alt="" draggable="false" width="192" height="202" className="pointer-events-none h-auto w-28 -translate-x-2 drop-shadow-[0_12px_20px_rgba(43,34,51,0.15)] sm:w-44 md:w-64 md:-translate-x-6" />
        </motion.button>
        <div className="relative w-full max-w-[380px] md:max-w-[680px]">
          <img src={sceneImg} alt="Suami berpeci dan istri berkerudung berdiri di jalan menuju Makkah, dengan bus, pohon, awan, dan uang berguguran" width="760" height="516" className="h-auto w-full" />
          <button
            type="button"
            onClick={song.toggle}
            disabled={!song.ready}
            aria-label={song.playing && song.enabled ? 'Matikan lagu' : 'Putar lagu'}
            aria-pressed={song.playing && song.enabled}
            className="group absolute left-[83.2%] top-[10.9%] flex aspect-square w-[8.5%] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full disabled:cursor-wait"
          >
            <span className="flex h-[70%] w-[70%] items-center justify-center text-charcoal transition group-hover:scale-110 group-active:scale-95">
              {song.playing && song.enabled ? <Pause className="h-3/5 w-3/5" fill="currentColor" strokeWidth={0} /> : <Play className="ml-[8%] h-3/5 w-3/5" fill="currentColor" strokeWidth={0} />}
            </span>
          </button>
          {song.playing && song.enabled && song.track === 0 && <Karaoke song={song} lyrics={LYRICS} />}
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="mx-auto w-full max-w-[480px]">
        <div className="text-center md:text-left">
          <div>
            <h1 translate="no" className="t-bold text-[28px] leading-tight sm:text-4xl md:text-5xl">Assalamu&rsquo;alaikum</h1>
            <figure className="mt-2.5 sm:mt-4">
              <blockquote className="t-light text-sm leading-relaxed opacity-80 sm:text-[15px]">
                &ldquo;Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.&rdquo;{' '}
                <cite className="whitespace-nowrap not-italic">(QS. Ar-Rum: 21)</cite>
              </blockquote>
            </figure>
          </div>
        </div>
        {/* Tombol masuk yang jelas (selain mengetuk balon) */}
        <div className="mt-6 hidden md:block">
          <Button onClick={onLogin} className="w-full" icon={ArrowRight}>Masuk atau daftar</Button>
        </div>
        <div className="mt-7 md:mt-10">
          <ModuleGrid />
        </div>
      </motion.div>
    </main>
    {/* Ponsel: tombol utama menempel di bawah seperti aplikasi */}
    <div className="app-tabbar fixed inset-x-0 bottom-0 z-30 px-5 pt-3 md:hidden">
      <Button onClick={onLogin} className="h-11 w-full text-sm" icon={ArrowRight}>Masuk atau daftar</Button>
    </div>
    </>
  )
}

/* Masuk / Daftar */
export function AuthPage({ initialMode = 'login', initialError = '', onBack }) {
  const { signIn, signUp, signInWithGoogle, resetPassword, toast } = useStore()
  const [mode, setMode] = useState(initialMode)
  const inviteFromLink = (new URLSearchParams(location.search).get('invite') ?? '').trim().toUpperCase().slice(0, 6)
  const [f, setF] = useState(() => ({ name: '', email: '', password: '', code: inviteFromLink }))
  const [show, setShow] = useState(false)
  const [err, setErr] = useState(initialError)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  // Kode undangan disimpan sementara; setelah masuk, akun otomatis bergabung dengan kode ini
  const keepCode = () => {
    const code = f.code.trim().toUpperCase()
    if (code && code.length !== 6) throw new Error('Kode undangan terdiri dari 6 karakter.')
    try { if (code) sessionStorage.setItem('fh-invite', code); else sessionStorage.removeItem('fh-invite') } catch { /* abaikan */ }
    return code
  }
  const run = async (fn, { emailConfirmation = false } = {}) => {
    setErr(''); setNotice(''); setBusy(true)
    try {
      const s = await fn()
      if (s?.name) toast(`Selamat datang, ${s.name}`)
      else if (emailConfirmation) setNotice(`Akun dibuat. Buka email dari kami dan klik tautan konfirmasi untuk masuk.${f.code.trim() ? ' Setelah itu kamu otomatis bergabung dengan kode undangan.' : ''} Periksa juga folder spam.`)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  const submit = (e) => {
    e.preventDefault()
    if (mode === 'login') return run(() => { keepCode(); return signIn(f) })
    run(() => {
      const code = keepCode()
      if (inviteFromLink && !code) throw new Error('Kode undangan wajib diisi untuk bergabung dengan keluarga.')
      return signUp({ ...f, code })
    }, { emailConfirmation: true })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-start px-4 py-5 sm:justify-center sm:px-5 sm:py-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex w-full flex-col">
        <div className="rounded-3xl bg-white p-5 shadow-[0_20px_50px_-25px_rgba(98,190,154,0.6)] ring-1 ring-[#62BE9A]/20 md:p-6 dark:bg-white/5 dark:ring-white/10">
          <div className="flex items-center justify-between">
            <button onClick={onBack} className="t-med inline-flex cursor-pointer items-center gap-1.5 text-sm text-rose-dark transition hover:opacity-75"><ArrowLeft size={16} /> Kembali</button>
            <MusicButton />
          </div>
          <h1 className="t-bold mt-4 text-[28px] leading-tight sm:mt-5 sm:text-[34px]">{mode === 'login' ? 'Masuk' : 'Buat akun'}</h1>
          <p className="t-light mt-2 text-[15px] opacity-75">{mode === 'login' ? 'Selamat datang kembali.' : 'Gratis, tanpa kartu kredit.'}</p>
          <div className="mb-5 mt-6 grid grid-cols-2 rounded-2xl bg-[#62BE9A]/12 p-1" role="tablist">
            {[['login', 'Masuk'], ['signup', 'Daftar']].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setErr(''); setNotice('') }}
                className={cx('t-med rounded-xl py-2 text-sm transition cursor-pointer', mode === id ? 'bg-[#62BE9A] text-white shadow-sm' : 'text-[#3E9C78] hover:bg-[#62BE9A]/10')}>{label}</button>
            ))}
          </div>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            {mode === 'signup' && <Field label="Nama"><input className="input" autoComplete="name" value={f.name} onChange={set('name')} /></Field>}
            {mode === 'signup' && <Field label="Kode undangan" req={!!inviteFromLink} hint={inviteFromLink ? 'Terisi otomatis dari tautan undangan.' : 'Isi jika kamu diundang pasangan atau keluarga. Kosongkan untuk membuat keluarga baru.'}>
              <input className="input t-bold uppercase tracking-[0.25em]" maxLength={6} required={!!inviteFromLink} placeholder="ABC234" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} />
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
            {mode === 'login' && (
              <button type="button" disabled={busy} className="t-med -mt-2 w-fit cursor-pointer justify-self-end text-xs text-[#3E9C78] hover:underline disabled:opacity-60"
                onClick={async () => {
                  setErr(''); setNotice(''); setBusy(true)
                  try { await resetPassword(f.email); setNotice('Tautan untuk membuat kata sandi baru sudah dikirim ke email Anda. Periksa juga folder spam.') }
                  catch (e) { setErr(e.message) } finally { setBusy(false) }
                }}>Lupa kata sandi?</button>
            )}
            {err && <p role="alert" className="tone-pink tone-bg tone-fg rounded-xl px-3 py-2 text-sm">{err}</p>}
            {notice && <p role="status" className="rounded-xl bg-[#62BE9A]/12 px-3 py-2 text-sm text-[#287A5A] dark:text-[#A8E6CF]">{notice}</p>}
            <button type="submit" disabled={busy} className="t-med flex h-12 cursor-pointer items-center justify-center rounded-xl bg-[#62BE9A] text-sm text-white shadow-[0_10px_24px_-10px_rgba(98,190,154,0.95)] transition hover:brightness-105 active:brightness-95 disabled:opacity-60">
              {busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}
            </button>
          </form>
          <div className="my-4 flex items-center gap-3 text-xs opacity-60"><span className="h-px flex-1 bg-current opacity-30" />atau<span className="h-px flex-1 bg-current opacity-30" /></div>
          <button type="button" disabled={busy} onClick={() => run(async () => {
            const code = keepCode()
            if (mode === 'signup' && inviteFromLink && !code) throw new Error('Kode undangan wajib diisi untuk bergabung dengan keluarga.')
            return signInWithGoogle({ inviteCode: code })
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

/* Dibuka dari tautan "Lupa kata sandi" di email: buat kata sandi baru */
export function NewPassword() {
  const { updatePassword, cancelRecovery, session } = useStore()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (pw.length < 6) return setErr('Kata sandi minimal 6 karakter.')
    if (pw !== pw2) return setErr('Konfirmasi kata sandi belum sama.')
    setBusy(true)
    try { await updatePassword(pw) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8">
      <div className="rounded-3xl bg-white p-5 shadow-[0_20px_50px_-25px_rgba(98,190,154,0.6)] ring-1 ring-[#62BE9A]/20 md:p-6 dark:bg-white/5 dark:ring-white/10">
        <h1 className="t-bold text-[30px] leading-tight">Kata sandi baru</h1>
        <p className="t-light mt-2 text-[15px] opacity-75">Untuk akun <span translate="no">{session?.email}</span></p>
        <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
          <Field label="Kata sandi baru">
            <div className="relative">
              <input className="input !pr-11" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-[#3E9C78] opacity-70 hover:opacity-100">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>
          <Field label="Ulangi kata sandi"><input className="input" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          {err && <p role="alert" className="tone-pink tone-bg tone-fg rounded-xl px-3 py-2 text-sm">{err}</p>}
          <button type="submit" disabled={busy} className="t-med flex h-12 cursor-pointer items-center justify-center rounded-xl bg-[#62BE9A] text-sm text-white shadow-[0_10px_24px_-10px_rgba(98,190,154,0.95)] transition hover:brightness-105 disabled:opacity-60">
            {busy ? 'Menyimpan…' : 'Simpan kata sandi'}
          </button>
          <button type="button" onClick={cancelRecovery} className="t-med cursor-pointer text-xs opacity-60 hover:opacity-100">Lewati</button>
        </form>
      </div>
    </div>
  )
}
