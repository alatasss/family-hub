/* Sebelum masuk: Masuk / Daftar, kata sandi baru, dan pesan penuh layar. Bentuknya melanjutkan onboarding: latar bersih dan dua pita.
 * Letter = surat untuk pasangan (pesawat, adegan, lagu, dan karaoke), dibuka dari tab Akun. */
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Eye, EyeOff, Heart, Play, Pause } from 'lucide-react'
import { useStore } from '../store/store'
import { Story } from '../components/Story'
import { LYRICS } from '../data/lyrics'
import { cx } from '../lib/utils'
import { prefs } from '../store/adapter'
import { useMusic } from '../lib/music'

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
    <div aria-live="polite" className="pointer-events-none flex flex-col items-center text-center">
      <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="t-bold relative whitespace-nowrap text-sm md:text-lg">
        <span>{line.text}</span>
        <span className="absolute inset-y-0 left-0 overflow-hidden text-sun" style={{ width: `${pct}%` }} aria-hidden="true">{line.text}</span>
      </motion.p>
      {next && <p className="t-med mt-0.5 whitespace-nowrap text-xs opacity-75 md:text-sm">{next.text}</p>}
    </div>
  )
}

/* Popup sambutan: pesawat terbang dari kiri bawah ke kanan atas membawa bendera ucapan */

function PlaneShape() {
  return (
    <svg viewBox="0 0 150 84" width="150" height="84" className="block h-[46px] w-[82px] shrink-0 overflow-visible md:h-[84px] md:w-[150px]" aria-hidden="true">
      {/* ekor */}
      <path d="M10 14 Q12 10 17 10 H24 L40 38 H14 Z" fill="#FFC21A" />
      <path d="M6 40 H40 L36 49 H12 Q6 49 6 44 Z" fill="#F2A100" />
      {/* badan */}
      <path d="M12 38 Q12 30 28 30 H100 Q124 30 130 46 Q124 62 100 62 H32 Q14 62 12 50 Z" fill="#2BD46F" />
      <path d="M26 55 H112" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      {/* kokpit & jendela */}
      <path d="M92 33 H100 Q115 33 121 44 H92 Q89 44 89 41 V36 Q89 33 92 33 Z" fill="#E3F8EA" />
      <path d="M96 36 Q104 36 108 41" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.8" />
      <circle cx="44" cy="42" r="3.4" fill="#fff" /><circle cx="56" cy="42" r="3.4" fill="#fff" /><circle cx="68" cy="42" r="3.4" fill="#fff" /><circle cx="80" cy="42" r="3.4" fill="#fff" />
      {/* sayap */}
      <path d="M50 49 Q70 45 92 49 L80 74 Q72 79 62 74 Z" fill="#FFC21A" />
      <path d="M58 50 L64 74" stroke="#F2A100" strokeWidth="2" strokeLinecap="round" />
      {/* hidung & baling-baling */}
      <circle cx="130" cy="46" r="6" fill="#2B2233" />
      <motion.g style={{ transformOrigin: '137px 46px' }} animate={{ scaleY: [1, 0.15, 1] }} transition={{ duration: 0.18, repeat: Infinity, ease: 'linear' }}>
        <ellipse cx="137" cy="46" rx="3" ry="20" fill="#2B2233" />
        <ellipse cx="137" cy="46" rx="1.2" ry="18" fill="#E3F8EA" opacity="0.7" />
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
            <path d="M0 4 Q100 -6 200 4 T400 4 L400 96 Q300 106 200 96 T0 96 L34 50 Z" fill="#2BD46F" />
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
          className="fixed inset-x-0 bottom-0 z-40 bg-[#0B5C33] text-white shadow-[0_-12px_40px_-15px_rgba(0,0,0,.4)]"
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
            className="t-bold shrink-0 cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm text-rose-dark max-sm:w-full sm:self-center active:scale-95">
            Terima kasih juga
          </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* Hujan hati memenuhi layar setelah "Terima kasih juga" */
const HEART_COLORS = ['#FFC21A', '#FFE38F', '#8FE8AE', '#00883A']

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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/20 backdrop-blur-[6px]" />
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

/* Surat untuk pasangan */
export function Letter({ onClose }) {
  const song = useMusic()
  const [noteOpen, setNoteOpen] = useState(false)
  const [burst, setBurst] = useState(false)
  const on = song.playing && song.enabled
  return (
    <div className="ob min-h-screen">
      <WelcomePlane onDone={() => setNoteOpen(true)} />
      <LoveNote open={noteOpen} onClose={() => { setNoteOpen(false); setBurst(true) }} />
      <HeartBurst show={burst} onDone={() => setBurst(false)} />
      <Story scene="start" tall h={Math.round(Math.min(400, window.innerHeight * 0.46))}>
        {/* lagu & lirik di langit malam */}
        <div className="absolute inset-x-5 top-[calc(env(safe-area-inset-top)+14px)] flex min-h-11 flex-col items-center gap-2 text-white">
          <button type="button" onClick={song.toggle} disabled={!song.ready} aria-label={on ? 'Matikan lagu' : 'Putar lagu'} aria-pressed={on}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-[#00883A] transition active:scale-95 disabled:cursor-wait">
            {on ? <Pause size={20} fill="currentColor" strokeWidth={0} /> : <Play size={20} className="ml-0.5" fill="currentColor" strokeWidth={0} />}
          </button>
          {on && song.track === 0 && <Karaoke song={song} lyrics={LYRICS} />}
        </div>
      </Story>
      <main className="relative z-10 mx-auto flex max-w-xl flex-col items-center px-5 pb-12">
        <h1 translate="no" className="t-bold mt-4 text-[28px] leading-tight">Assalamu&rsquo;alaikum</h1>
        <blockquote className="mt-3 text-center text-base leading-relaxed text-[var(--label2)]">
          &ldquo;Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.&rdquo;{' '}
          <cite className="whitespace-nowrap not-italic">(QS. Ar-Rum: 21)</cite>
        </blockquote>
        <button type="button" onClick={onClose} className={cx(PRIMARY, 'mt-8 max-w-sm')}>Selesai</button>
      </main>
    </div>
  )
}

/* ── Kerangka layar sebelum masuk ─────────────────────────────── */
const PRIMARY = 't-med flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[var(--solid)] px-6 text-[17px] text-white transition active:scale-[.98] disabled:opacity-60'
const SOFT = 't-med flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[var(--fill)] px-6 text-[17px] transition active:scale-[.98] disabled:opacity-60'

function Screen({ scene, name, title, sub, children }) {
  const [vh] = useState(() => window.innerHeight)
  return (
    <div className="ob flex min-h-screen flex-col">
      <Story scene={scene} name={name} h={Math.round(Math.min(290, Math.max(180, vh * 0.31)))} />
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <h1 className="t-bold text-[28px] leading-[1.15]">{title}</h1>
        {sub && <p className="mt-1 text-[15px] leading-snug text-[var(--label2)]">{sub}</p>}
        {children}
      </main>
    </div>
  )
}

/** Pesan satu layar: belum terhubung, gagal memuat */
export const Notice = ({ scene, title, actions = [], children }) => (
  <Screen scene={scene} title={title} sub={children}>
    <div className="mt-auto grid gap-2.5 pt-8">{actions.map(([label, fn], i) => <button key={label} type="button" onClick={fn} className={i ? SOFT : PRIMARY}>{label}</button>)}</div>
  </Screen>
)

/** Satu baris isian: label di kiri, ketikan di kanan, seperti formulir di Pengaturan iPhone */
const Line = ({ label, children }) => (
  <label className="flex min-h-[54px] items-center pl-4 [&+label]:border-t-[.5px] [&+label]:border-[var(--line)]">
    <span className="w-[104px] shrink-0 text-[17px]">{label}</span>{children}
  </label>
)
const FIELD = 'h-[54px] min-w-0 flex-1 bg-transparent pr-4 text-[17px] outline-none placeholder:text-[#6B6B70] dark:placeholder:text-[#8E8E93]'
const Fields = ({ children }) => <div className="overflow-hidden rounded-[16px] bg-[var(--fill)] focus-within:ring-2 focus-within:ring-[var(--solid)]">{children}</div>
const Eyes = ({ show, onClick }) => (
  <button type="button" onClick={onClick} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[var(--label2)]">{show ? <EyeOff size={19} /> : <Eye size={19} />}</button>
)
const Err = ({ children }) => <p role="alert" className="rounded-[16px] bg-blush/10 px-4 py-3 text-[15px] leading-snug text-blush-dark">{children}</p>

/* Masuk / Daftar */
export function AuthPage({ initialMode = 'login', initialError = '' }) {
  const { signIn, signUp, signInWithGoogle, resetPassword, toast } = useStore()
  const [mode, setMode] = useState(initialMode)
  const inviteFromLink = (new URLSearchParams(location.search).get('invite') ?? '').trim().toUpperCase().slice(0, 6)
  const [f, setF] = useState(() => ({ name: prefs.get('kenalan', {})?.name ?? '', email: '', password: '', code: inviteFromLink }))
  const [show, setShow] = useState(false)
  const [err, setErr] = useState(initialError)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const login = mode === 'login'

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
    if (login) return run(() => { keepCode(); return signIn(f) })
    run(() => {
      const code = keepCode()
      if (inviteFromLink && !code) throw new Error('Kode undangan wajib diisi untuk bergabung dengan keluarga.')
      return signUp({ ...f, code })
    }, { emailConfirmation: true })
  }
  const google = () => run(async () => {
    const code = keepCode()
    if (!login && inviteFromLink && !code) throw new Error('Kode undangan wajib diisi untuk bergabung dengan keluarga.')
    return signInWithGoogle({ inviteCode: code })
  })
  const forgot = async () => {
    setErr(''); setNotice(''); setBusy(true)
    try { await resetPassword(f.email); setNotice('Tautan untuk membuat kata sandi baru sudah dikirim ke email Anda. Periksa juga folder spam.') }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  return (
    <Screen scene={login ? 'meet' : 'home'} name={login ? '' : f.name.trim()} title={login ? 'Masuk' : 'Buat akun'} sub={login ? 'Selamat datang kembali.' : 'Gratis, tanpa kartu kredit.'}>
      <form onSubmit={submit} className="mt-4 grid gap-3" noValidate>
        <Fields>
          {!login && <Line label="Nama"><input className={FIELD} autoComplete="name" value={f.name} onChange={set('name')} /></Line>}
          <Line label="Email"><input className={FIELD} type="email" inputMode="email" autoCapitalize="none" autoComplete="email" placeholder="nama@email.com" value={f.email} onChange={set('email')} /></Line>
          <Line label="Kata sandi"><input className={cx(FIELD, '!pr-0')} type={show ? 'text' : 'password'} autoComplete={login ? 'current-password' : 'new-password'} placeholder={login ? '' : 'Minimal 6 karakter'} value={f.password} onChange={set('password')} /><Eyes show={show} onClick={(e) => { e.preventDefault(); setShow(!show) }} /></Line>
        </Fields>
        {!login && <>
          <Fields>
            <Line label="Undangan"><input className={cx(FIELD, 'uppercase', f.code && 't-bold tracking-[0.2em]')} aria-label="Kode undangan" maxLength={6} required={!!inviteFromLink} autoCapitalize="characters" autoComplete="off" placeholder="ABC234" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} /></Line>
          </Fields>
          <p className="px-4 text-[13px] leading-snug text-[var(--label2)]">{inviteFromLink ? 'Terisi otomatis dari tautan undangan.' : 'Isi jika kamu diundang pasangan atau keluarga. Kosongkan untuk membuat keluarga baru.'}</p>
        </>}
        {login && <button type="button" disabled={busy} onClick={forgot} className="min-h-9 cursor-pointer justify-self-end px-1 text-[15px] text-rose-dark active:opacity-50 disabled:opacity-60">Lupa kata sandi?</button>}
        {err && <Err>{err}</Err>}
        {notice && <p role="status" className="rounded-[16px] bg-[var(--solid)]/10 px-4 py-3 text-[15px] leading-snug text-rose-dark">{notice}</p>}
        <button type="submit" disabled={busy} className={cx(PRIMARY, 'mt-1')}>{busy ? 'Memproses…' : login ? 'Masuk' : 'Daftar'}</button>
        <button type="button" disabled={busy} onClick={google} className={SOFT}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Lanjut dengan Google
        </button>
      </form>
      <p className="mt-auto flex items-center justify-center gap-1.5 pt-6 text-[15px] text-[var(--label2)]">
        <span>{login ? 'Belum punya akun?' : 'Sudah punya akun?'}</span>
        <button type="button" onClick={() => { setMode(login ? 'signup' : 'login'); setErr(''); setNotice('') }} className="t-med min-h-11 cursor-pointer text-rose-dark active:opacity-50">{login ? 'Daftar' : 'Masuk'}</button>
      </p>
    </Screen>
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
    <Screen scene="lock" title="Kata sandi baru" sub={<>Untuk akun <span translate="no">{session?.email}</span></>}>
      <form onSubmit={submit} className="mt-4 grid gap-3" noValidate>
        <Fields>
          <Line label="Sandi baru"><input className={cx(FIELD, '!pr-0')} type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Minimal 6 karakter" value={pw} onChange={(e) => setPw(e.target.value)} /><Eyes show={show} onClick={(e) => { e.preventDefault(); setShow(!show) }} /></Line>
          <Line label="Ulangi"><input className={FIELD} type={show ? 'text' : 'password'} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Line>
        </Fields>
        {err && <Err>{err}</Err>}
        <button type="submit" disabled={busy} className={cx(PRIMARY, 'mt-1')}>{busy ? 'Menyimpan…' : 'Simpan kata sandi'}</button>
        <button type="button" onClick={cancelRecovery} className="min-h-11 cursor-pointer text-[15px] text-[var(--label2)]">Lewati</button>
      </form>
    </Screen>
  )
}
