/* Onboarding sebagai percakapan. Family Hub menyapa duluan, satu kalimat pada satu waktu; kamu membalas
 * dengan mengetuk atau mengetik, dan balasanmu naik menjadi gelembung di atas pesan berikutnya.
 *  - Intro     : 5 slide sebelum masuk (sekali per perangkat). Nama & tahap keluarga dibawa ke pendaftaran dan penyiapan.
 *  - JoinChat  : akun belum punya keluarga → buat baru atau gabung dengan kode.
 *  - SetupChat : tepat setelah bergabung. Setiap jawaban langsung tersimpan sebagai data sungguhan. */
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ArrowUp, Check, ChevronLeft, LogOut, Plus, Share, SquarePlus } from 'lucide-react'
import { useStore } from '../store/store'
import { prefs } from '../store/adapter'
import { inkOf, Story } from '../components/Story'
import { ART } from '../data/illus'
import { SendInvite } from './Setup'
import { APP_NAME } from '../data/constants'
import { MODULES, moduleById } from '../data/modules'
import { locale, t } from '../lib/i18n'
import { cx } from '../lib/utils'
import { useBack } from '../lib/back'
import { enableNotify, notifyState } from '../lib/notify'
import { install, isIOS, isStandalone, pwaState, usePwa } from '../lib/pwa'

const firstName = (s) => String(s ?? '').trim().split(/\s+/)[0] ?? ''
/** Isi {n} = ", Nama" (kosong bila belum ada nama), {x} = nilai lain. Diterjemahkan sebelum diisi. */
const fill = (s, v = {}) => t(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
const comma = (name) => (name ? `, ${name}` : '')

/** Tinggi layar yang benar-benar terlihat: menyusut saat keyboard ponsel terbuka */
function useVisible() {
  const read = () => ({ h: window.visualViewport?.height ?? window.innerHeight, top: window.visualViewport?.offsetTop ?? 0 })
  const [v, setV] = useState(read)
  useEffect(() => {
    const vv = window.visualViewport
    const f = () => setV(read())
    vv?.addEventListener('resize', f); vv?.addEventListener('scroll', f); window.addEventListener('resize', f)
    return () => { vv?.removeEventListener('resize', f); vv?.removeEventListener('scroll', f); window.removeEventListener('resize', f) }
  }, [])
  return v
}

/* ── Kerangka percakapan ──────────────────────────────────────── */
/** Pesan Family Hub: titik-titik mengetik, lalu kata demi kata. Baris pertama besar, sisanya keterangan. */
function Message({ lines, onDone }) {
  const reduce = useReducedMotion()
  const [typing, setTyping] = useState(!reduce)
  const words = lines.map((l) => l.split(' '))
  const total = words.flat().length
  useEffect(() => {
    if (reduce) { onDone(); return }
    const a = setTimeout(() => setTyping(false), 620)
    const b = setTimeout(onDone, 620 + total * 38 + 180)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  let n = 0
  return (
    <div translate="no">
      <p className="sr-only" aria-live="polite">{lines.join(' ')}</p>
      <div aria-hidden="true">
        {typing ? (
          <span className="flex h-9 items-center gap-1.5">{[0, 1, 2].map((i) => <i key={i} className="ob-dot h-1.5 w-1.5 rounded-full bg-[var(--solid)]" style={{ animationDelay: `${i * 0.14}s` }} />)}</span>
        ) : words.map((ws, li) => (
          <p key={li} className={li ? 'mt-1.5 text-[15px] leading-relaxed text-[var(--label2)]' : 't-bold text-[26px] leading-tight sm:text-[30px]'}>
            {ws.map((w, i) => { const d = n++ * 0.038; return <motion.span key={i} className="inline-block whitespace-pre" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: d }}>{w}{i < ws.length - 1 ? ' ' : ''}</motion.span> })}
          </p>
        ))}
      </div>
    </div>
  )
}

/** Balasan siap ketuk. Setelah diketuk, ia melayang naik menjadi gelembung balasan (layoutId sama). */
const Reply = ({ children, label, primary, icon: Icon, className, ...p }) => (
  <motion.button type="button" layoutId={`reply-${label ?? children}`} whileTap={{ scale: 0.97 }} {...p}
    className={cx('t-med flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-7 py-2.5 text-center text-[15px] leading-snug disabled:cursor-default disabled:opacity-50',
      primary ? 'bg-[var(--solid)] text-white' : 'bg-[var(--wash)] text-[var(--tint)]', className)}>
    {Icon && <Icon size={18} aria-hidden="true" />}<span translate="no">{t(children)}</span>
  </motion.button>
)
const Quiet = ({ children, ...p }) => <button type="button" {...p} className="t-med block min-h-11 cursor-pointer text-[15px] active:opacity-50 text-[var(--label2)]">{children}</button>

/** Kotak ketik dengan tombol kirim, seperti aplikasi pesan */
function Composer({ value, onChange, onSend, label, disabled, className, ...p }) {
  const ref = useRef(null)
  // layar sentuh: jangan langsung membuka keyboard; biarkan pesannya terbaca dulu
  useEffect(() => { if (window.matchMedia('(pointer: fine)').matches) ref.current?.focus() }, [])
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (String(value).trim()) onSend() }} className="flex w-full max-w-[290px] items-center gap-2 rounded-full bg-[var(--fill)] p-1.5 pl-5 focus-within:ring-2 focus-within:ring-[var(--solid)]">
      <input ref={ref} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={label} autoComplete="off" enterKeyHint="send" {...p}
        className={cx('h-11 min-w-0 flex-1 bg-transparent text-base leading-[2.75rem] outline-none placeholder:overflow-visible placeholder:text-[var(--label2)]', className)} />
      <button type="submit" disabled={disabled || !String(value).trim()} aria-label="Kirim" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--solid)] text-white transition disabled:cursor-default disabled:opacity-35"><ArrowUp size={20} aria-hidden="true" /></button>
    </form>
  )
}

/** Satu layar percakapan: ilustrasi · balasan terakhir · pesan · pilihan jawaban */
function Talk({ id, stage, scene, tall, lines, reply, progress, dots = SLIDES, onBack, onSkip, skip = 'Lewati', error, children }) {
  const { h, top } = useVisible()
  const [ready, setReady] = useState('')
  useEffect(() => { document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = '' } }, [])
  const small = h < 520 // keyboard terbuka / layar sangat pendek
  return (
    <MotionConfig reducedMotion="user">
      <div className="ob fixed inset-x-0 z-20 flex flex-col" style={{ top, height: h }}>
        <Story {...stage} scene={scene} tall={tall} h={Math.round(52 + (small ? h * 0.2 : Math.min(h * (tall ? (h < 660 ? 0.32 : 0.47) : h < 660 ? 0.22 : 0.3), tall ? 440 : 280)))}>
          {/* di atas langit: kembali · titik kemajuan · lewati */}
          <header className="absolute inset-x-0 top-[env(safe-area-inset-top)] mx-auto flex h-[52px] max-w-xl items-center justify-between px-3 transition-colors duration-700" style={{ color: inkOf(scene) }}>
            <button type="button" onClick={onBack} aria-label="Kembali" className={cx('flex h-11 w-14 cursor-pointer items-center pl-2 active:opacity-50', !onBack && 'invisible')}><ChevronLeft size={24} strokeWidth={2.4} aria-hidden="true" /></button>
            <div className="flex items-center gap-2" role="progressbar" aria-label="Kemajuan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              {Array.from({ length: dots }, (_, i) => <motion.i key={i} className="h-1.5 w-1.5 rounded-full bg-current" initial={false} animate={{ opacity: progress * dots > i + 0.01 ? 1 : 0.28, scale: Math.ceil(progress * dots - 0.01) === i + 1 ? 1.35 : 1 }} />)}
            </div>
            <button type="button" onClick={onSkip} className={cx('t-med h-11 min-w-14 cursor-pointer px-2 text-right text-[15px] active:opacity-50', !onSkip && 'invisible')}>{skip}</button>
          </header>
        </Story>
        <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col overflow-y-auto overflow-x-hidden px-5 no-scrollbar">
          <div className="flex min-h-9 shrink-0 justify-end">
            <AnimatePresence mode="popLayout">
              {reply && <motion.span key={reply} layoutId={`reply-${reply}`} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} translate="no" className="t-med max-w-[80%] self-start truncate rounded-[18px] rounded-br-md bg-[var(--solid)] px-4 py-2 text-sm text-white">{t(reply)}</motion.span>}
            </AnimatePresence>
          </div>
          <div className="mt-3 shrink-0"><Message key={id} lines={lines} onDone={() => setReady(id)} /></div>
          {error && <p role="alert" className="mt-3 rounded-2xl bg-blush/10 px-4 py-2.5 text-sm text-blush-dark">{error}</p>}
          <div className="shrink-0 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
            {ready === id && <motion.div key={id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex flex-wrap items-center gap-x-5 gap-y-2">{children}</motion.div>}
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}

/* ── 1. Perkenalan ────────────────────────────────────────────── */
// Kalimatnya dikembangkan dari teks yang sudah ada di aplikasi: ucapan di pesawat & catatan untuk pasangan (Welcome.jsx),
// kutipan (constants.js), dan aturan persetujuan (Setup.jsx).
const STAGES = [['nikah', 'Persiapan menuju akad', 'premarital'], ['baru', 'Baru menikah', 'date_nights'], ['anak', 'Sudah punya anak', 'kids']]
const INTRO = {
  hello: ['Assalamu’alaikum.', 'Aku Family Hub, menemani dari pra-nikah sampai keluarga dengan anak. Siapa nama panggilanmu?'],
  again: ['Assalamu’alaikum.', 'Aku Family Hub, menemani dari pra-nikah sampai keluarga dengan anak.'],
  stage: ['Selamat datang{t}.', 'Semoga hari ini kita saling menguatkan dan terus bertumbuh dalam cinta. Keluargamu sedang di tahap mana?'],
  nikah: ['Tetap semangat{n}!', 'Persiapan terbaik adalah yang dikerjakan berdua, dengan sabar dan saling percaya. Checklist, anggaran, dan tamu kita bereskan satu per satu.'],
  baru: ['Kamu tidak sendirian{n}.', 'Apa pun yang sedang kamu hadapi, kita hadapi berdua, dalam suka maupun duka. Mulai dari keuangan yang jelas untuk kalian.'],
  anak: ['Semoga lelahmu berbuah kebaikan{n}.', 'Tumbuh kembang, sekolah, dan imunisasi anak tersimpan di sini, supaya kalian lebih tenang mendampinginya.'],
  agree: ['Hal penting, disetujui berdua.', 'Pasanganmu bisa menyetujui, meminta revisi, atau menolak sebelum sebuah keputusan berlaku.'],
  start: ['Terus bertumbuh dalam cinta.', 'Sakinah, mawaddah, warahmah, dimulai dari satu catatan kecil hari ini. Gratis, tanpa kartu kredit.'],
}
const SLIDES = 5 // sapaan · tahap keluarga · semangat · putuskan berdua · mulai
const CHEER = { nikah: 'Bismillah', baru: 'Kita hadapi berdua', anak: 'Aamiin' }

let introAt = null // bertahan saat bahasa diganti (seluruh tampilan dipasang ulang)
/** onDone('signup' | 'login' | null). `replay`: diputar ulang dari Pengaturan oleh `name` */
export function Intro({ onDone, replay, name: known = '' }) {
  const [s, setS] = useState(() => introAt ?? { path: ['hello'], replies: [], name: known || prefs.get('kenalan', {}).name || '', family: '' })
  useEffect(() => { introAt = s }, [s])
  const step = s.path.at(-1)
  const go = (next, reply, patch = {}) => setS((c) => ({ ...c, ...patch, path: [...c.path, next], replies: [...c.replies, reply] }))
  const back = () => setS((c) => ({ ...c, path: c.path.slice(0, -1), replies: c.replies.slice(0, -1) }))
  useBack(s.path.length - 1, back)
  const end = (to) => {
    introAt = null
    if (!replay) prefs.set('kenalan', { name: s.name.trim(), stage: s.family })
    onDone(to)
  }
  const name = firstName(s.name)
  return (
    <Talk id={step} tall lines={INTRO[step === 'hello' && replay ? 'again' : step].map((l) => fill(l, { n: comma(name), t: comma(name || t('wahai terkasih')) }))} reply={s.replies.at(-1)} progress={s.path.length / SLIDES}
      scene={step} stage={{ family: s.family }}
      onBack={s.path.length > 1 ? back : undefined} onSkip={step === 'start' ? undefined : () => end(replay ? null : 'signup')}>
      {step === 'hello' && (replay ? <Reply primary onClick={() => go('stage', 'Wa’alaikumsalam')}>Wa’alaikumsalam</Reply> : <>
        <Composer label="Nama panggilan" maxLength={40} autoComplete="given-name" value={s.name} onChange={(v) => setS({ ...s, name: v })} onSend={() => go('stage', s.name.trim())} />
        <Quiet onClick={() => go('stage', 'Nanti saja', { name: '' })}>Nanti saja</Quiet>
      </>)}
      {step === 'stage' && <div className="grid w-full grid-cols-3 gap-3">{STAGES.map(([id, label, img], i) => (
        <motion.button key={id} type="button" layoutId={`reply-${label}`} onClick={() => go(id, label, { family: id })} whileTap={{ scale: 0.95 }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20, delay: i * 0.07 }}
          className="t-med flex min-h-[124px] [@media(max-height:660px)]:min-h-[100px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] bg-[var(--card)] px-2 py-3 text-center text-[13px] leading-tight shadow-[0_2px_14px_rgba(0,60,30,.1)] dark:bg-[var(--fill)]">
          <img src={ART[img]} alt="" className="h-12 w-12 object-contain [@media(max-height:660px)]:h-9" /><span translate="no" className="flex min-h-8 items-center">{t(label)}</span>
        </motion.button>))}</div>}
      {CHEER[step] && <Reply primary onClick={() => go('agree', CHEER[step])}>{CHEER[step]}</Reply>}
      {step === 'agree' && <Reply primary onClick={() => go('start', 'Setuju')}>Setuju</Reply>}
      {step === 'start' && (replay ? <Reply primary onClick={() => end(null)}>Selesai</Reply> : <>
        <Reply primary onClick={() => end('signup')}>Buat akun</Reply>
        <Quiet onClick={() => end('login')}>Sudah punya akun? Masuk</Quiet>
      </>)}
    </Talk>
  )
}

/* ── 2. Buat keluarga atau gabung ─────────────────────────────── */
const pendingCode = () => {
  const q = new URLSearchParams(location.search).get('invite')
  let p = null; try { p = sessionStorage.getItem('fh-invite') } catch { /* abaikan */ }
  return (q || p || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
}
/** Penyiapan hanya muncul untuk akun yang baru saja membuat / bergabung ke keluarga di perangkat ini */
const startSetup = (uid) => prefs.set('setup', { uid, path: [], replies: [] })
export const inSetup = (uid) => !!uid && prefs.get('setup', null)?.uid === uid

export function JoinChat() {
  const { session, signOut, joinByCode, createMyFamily } = useStore()
  const [code, setCode] = useState(pendingCode)
  const [step, setStep] = useState(() => (code.length === 6 ? 'auto' : 'join'))
  const [reply, setReply] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const auto = useRef(false)
  const run = async (fn) => {
    setErr(''); setBusy(true); startSetup(session.uid)
    try { await fn() } catch (e) { prefs.set('setup', null); setErr(e.message); setStep((s) => (s === 'auto' ? 'code' : s)) } finally { setBusy(false) }
  }
  // Datang dari tautan undangan: langsung disambungkan tanpa perlu mengetuk apa pun
  useEffect(() => {
    if (auto.current || step !== 'auto') return
    auto.current = true
    run(() => joinByCode(code))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => { setErr(''); setReply(''); setStep('join') }
  useBack(step === 'code', back)
  const name = firstName(session?.name || prefs.get('kenalan', {}).name)
  const lines = {
    join: ['Halo{n}.', 'Akunmu belum terhubung ke keluarga. Mau membuat keluarga baru, atau gabung dengan kode undangan?'],
    code: ['Boleh lihat kodenya?', 'Untuk pasangan, anak, atau keluarga yang diundang. Kodenya enam karakter.'],
    auto: ['Undanganmu ketemu{n}.', 'Sebentar, sedang menghubungkan ke keluargamu.'],
  }[step]
  return (
    <Talk id={step} lines={lines.map((l) => fill(l, { n: comma(name) }))} reply={reply} error={err} progress={0.1}
      scene={step === 'join' ? 'meet' : 'letter'} onBack={step === 'code' && !busy ? back : undefined}>
      {step === 'join' && <>
        <Reply primary disabled={busy} onClick={() => run(createMyFamily)}>{busy ? 'Menyiapkan…' : 'Buat keluarga baru'}</Reply>
        <Reply disabled={busy} onClick={() => { setErr(''); setReply('Gabung dengan kode'); setStep('code') }}>Gabung dengan kode</Reply>
      </>}
      {step === 'code' && <Composer label="Kode undangan" maxLength={6} autoCapitalize="characters" className="t-bold uppercase tracking-[0.25em] placeholder:font-normal placeholder:normal-case placeholder:tracking-normal" value={code} disabled={busy || code.length !== 6}
        onChange={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, ''))} onSend={() => code.length === 6 && !busy && run(() => joinByCode(code))} />}
      {step !== 'auto' && <p className="w-full pt-1 text-xs text-[var(--label2)]"><span translate="no">{session?.email}</span> · <button type="button" onClick={signOut} className="inline-flex min-h-8 cursor-pointer items-center gap-1 underline"><LogOut size={12} aria-hidden="true" /> Pakai akun lain</button></p>}
    </Talk>
  )
}

/* ── 3. Penyiapan ─────────────────────────────────────────────── */
const SUGGEST = { nikah: ['premarital', 'finance', 'goals'], baru: ['finance', 'marriage', 'operations'], anak: ['kids', 'finance', 'health'] }
const FOCUS = ['premarital', 'finance', 'goals', 'operations', 'kids', 'health', 'home', 'faith', 'marriage']
/** Langkah kecil pertama untuk tiap modul: [halaman, ajakan] */
const FIRST = {
  premarital: ['checklist', 'menulis tugas pertama di checklist'], finance: ['fin_wallets', 'mencatat dompet pertama'], goals: ['goals', 'menulis satu mimpi keluarga'],
  operations: ['bills', 'mencatat satu tagihan bulan ini'], kids: ['children', 'mengisi data anak'], health: ['medications', 'mencatat obat rutin'],
  home: ['maintenance', 'mencatat satu perawatan rumah'], faith: ['worship_goals', 'menulis satu target ibadah'], marriage: ['date_nights', 'merencanakan satu waktu berdua'],
}
const SCENE = { family: 'home', welcome: 'meet', focus: 'focus', wedding: 'wedding', partner: 'letter', invite: 'letter', notify: 'bell', install: 'phone', done: 'done' }
const SAY = {
  family: ['Keluarga dibuat{n}.', 'Kamu menjadi kepala keluarga. Nama apa yang mau tampil di Beranda?'],
  welcome: ['Selamat bergabung{n}!', 'Kamu sudah tergabung di {f}.'],
  partnerWelcome: ['Selamat bergabung{n}!', 'Terima kasih sudah menjadi pasangan terbaik yang selalu mendampingi, dalam suka maupun duka.'],
  focus: ['Apa yang mau dirapikan dulu?', 'Pilih sampai tiga. Pilihanmu tampil paling depan di Beranda.'],
  wedding: ['Kapan tanggal akadnya?', 'Untuk hitung mundur dan info akad di Beranda. Boleh diisi nanti.'],
  partner: ['Siapa nama pasanganmu?', 'Pasangan mendapat akses penuh ke semua modul, supaya semuanya dikerjakan berdua.'],
  invite: ['Undangan dibuat.', 'Kirim kode ini ke {p}. Hanya bisa dipakai sekali dan berlaku 14 hari.'],
  notify: ['Boleh aku mengingatkan?', 'Notifikasi tagihan, tenggat, dan acara muncul di perangkat ini selama aplikasi terbuka.'],
  install: ['Pasang di layar utama.', 'Sekali ketuk langsung terbuka, seperti aplikasi lain.'],
  done: ['Tetap semangat{n}!', 'Kita mulai dari satu langkah kecil: {s}.'],
}

const IosSteps = () => (
  <ol className="grid w-full gap-2 rounded-[16px] bg-[var(--wash)] p-4 text-sm">
    {[[Share, 'Ketuk tombol Bagikan di browser'], [SquarePlus, 'Pilih “Tambah ke Layar Utama”'], [Check, 'Ketuk Tambah, lalu buka dari layar utama']].map(([Icon, text], i) => (
      <li key={i} className="flex items-center gap-3"><Icon size={20} className="shrink-0 text-[var(--tint)]" aria-hidden="true" /><span>{text}</span></li>
    ))}
  </ol>
)

/** onDone(idModul?, halaman?) */
export function SetupChat({ onDone }) {
  const { data, user, me, session, setPath, invitePartner, roster, celebrate } = useStore()
  const { canInstall } = usePwa()
  const known = prefs.get('kenalan', {})
  const s = data.settings
  const head = user === 'p1', parent = user === 'p1' || user === 'p2'
  const [st, setSt] = useState(() => { const c = prefs.get('setup', {}); return { uid: session.uid, path: c.path?.length ? c.path : [head ? 'family' : 'welcome'], replies: c.replies ?? [] } })
  useEffect(() => { prefs.set('setup', st) }, [st]) // muat ulang / ganti bahasa: lanjut dari langkah yang sama
  const [family, setFamily] = useState(s.familyName ?? '')
  const [focus, setFocus] = useState(() => s.focus?.[user] ?? SUGGEST[known.stage] ?? [])
  const [date, setDate] = useState((s.weddingDate || '').split('T')[0])
  const [partner, setPartner] = useState(s.name2 ?? '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const step = st.path.at(-1)
  const name = firstName(session.name)
  const invite = roster.invites.find((i) => i.profile === 'p2')

  // langkah yang tidak berlaku dilewati: bukan orang tua, pasangan sudah bergabung, notifikasi / pemasangan tidak tersedia
  const applies = {
    focus: parent,
    wedding: parent && focus.includes('premarital') && !s.weddingDate,
    partner: head && !invite && !roster.members.some((m) => m.profile === 'p2'),
    invite: head && !!invite,
    notify: notifyState() === 'off',
    install: !isStandalone() && (pwaState().canInstall || isIOS()),
    done: true,
  }
  const ORDER = ['focus', 'wedding', 'partner', 'invite', 'notify', 'install', 'done']
  const next = (reply, over = {}) => {
    setErr('')
    const ok = { ...applies, ...over }
    const to = ORDER.slice(ORDER.indexOf(step) + 1).find((k) => ok[k])
    setSt((c) => ({ ...c, path: [...c.path, to], replies: [...c.replies, reply] }))
    if (to === 'done') celebrate()
  }
  const back = () => { setErr(''); setSt((c) => ({ ...c, path: c.path.slice(0, -1), replies: c.replies.slice(0, -1) })) }
  useBack(st.path.length - 1, back)
  const finish = (m, p) => { prefs.set('setup', null); prefs.set('kenalan', null); onDone(m, p) }

  const toggle = (id) => setFocus((f) => (f.includes(id) ? f.filter((x) => x !== id) : f.length < 3 ? [...f, id] : f))
  const saveFamily = (v) => { const n = v.trim(); setPath('settings', (x) => ({ ...x, familyName: n })); next(n) }
  const saveFocus = () => {
    setPath('settings', (x) => ({ ...x, focus: { ...x.focus, [user]: focus } }))
    next(focus.map((id) => t(moduleById(id).name)).join(', '))
  }
  const makeInvite = async () => {
    setErr(''); setBusy(true)
    try { await invitePartner({ name: partner }); next(partner.trim(), { invite: true }) } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  const askNotify = async () => { const r = await enableNotify(); next(r === 'on' ? 'Boleh, ingatkan aku' : 'Belum dulu') }

  const allowed = me.member ? me.modules : MODULES.map((m) => m.id)
  const pick = [...focus, ...allowed].find((id) => FIRST[id] && allowed.includes(id))
  const vars = { n: comma(name), f: s.familyName?.trim() || APP_NAME, p: firstName(s.name2) || partner, s: pick ? t(FIRST[pick][1]) : '' }
  const lines = step === 'done' && !pick ? [SAY.done[0]] : step === 'welcome' && user === 'p2' ? SAY.partnerWelcome : SAY[step]
  const at = ORDER.indexOf(step) + 1
  return (
    <Talk id={step} lines={lines.map((l) => fill(l, vars))} reply={st.replies.at(-1)} error={err} progress={0.15 + (at / ORDER.length) * 0.85}
      scene={SCENE[step]} stage={{ name: family, partner: step === 'invite' ? vars.p : partner, date, modules: focus }}
      onBack={st.path.length > 1 && !busy ? back : undefined} onSkip={step === 'done' ? undefined : () => finish()}>
      {step === 'family' && <>
        <Composer label="Nama keluarga" maxLength={40} value={family} onChange={setFamily} onSend={() => saveFamily(family)} />
        {name && !family && <Reply label="saran" onClick={() => saveFamily(fill('Keluarga {x}', { x: name }))}>{fill('Keluarga {x}', { x: name })}</Reply>}
        <Quiet onClick={() => next('Nanti saja')}>Nanti saja</Quiet>
      </>}
      {step === 'welcome' && <Reply primary onClick={() => next('Terima kasih juga')}>Terima kasih juga</Reply>}
      {step === 'focus' && <>
        <div className="mb-1 grid w-full grid-cols-3 gap-2">
          {FOCUS.map((id) => {
            const m = moduleById(id), on = focus.includes(id)
            return (
              <button key={id} type="button" aria-pressed={on} disabled={!on && focus.length === 3} onClick={() => toggle(id)}
                className={cx('relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-xs transition disabled:cursor-default disabled:opacity-40', on ? 't-bold bg-[var(--wash)] text-[var(--tint)]' : 't-med bg-[var(--fill)]')}>
                <img src={m.icon} alt="" className="h-8 w-8" />{m.name}
                {on && <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--solid)] text-white" aria-hidden="true"><Check size={10} strokeWidth={3.5} /></span>}
              </button>
            )
          })}
        </div>
        <Reply primary label="fokus" disabled={!focus.length} onClick={saveFocus}>Ini dulu</Reply>
      </>}
      {step === 'wedding' && <>
        <Composer type="date" label="Tanggal akad" value={date} onChange={setDate} onSend={() => {
          setPath('settings', (x) => ({ ...x, weddingDate: `${date}T08:00` }))
          next(new Date(`${date}T00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }))
        }} />
        <Quiet onClick={() => { setDate(''); next('Belum ada') }}>Belum ada</Quiet>
      </>}
      {step === 'partner' && <>
        <Composer label="Nama pasangan" maxLength={40} value={partner} disabled={busy} onChange={setPartner} onSend={makeInvite} />
        <Quiet disabled={busy} onClick={() => next('Nanti saja')}>{busy ? 'Membuat undangan…' : 'Nanti saja'}</Quiet>
      </>}
      {step === 'invite' && invite && <>
        <div className="w-full"><SendInvite invite={{ ...invite, partner: true }} family={s.familyName?.trim() || APP_NAME} /></div>
        <Reply primary onClick={() => next('Lanjutkan')}>Lanjutkan</Reply>
      </>}
      {step === 'notify' && <>
        <Reply primary onClick={askNotify}>Boleh, ingatkan aku</Reply>
        <Quiet onClick={() => next('Belum dulu')}>Belum dulu</Quiet>
      </>}
      {step === 'install' && (canInstall
        ? <><Reply primary icon={Plus} onClick={async () => next((await install()) ? 'Sudah dipasang' : 'Nanti saja')}>Pasang aplikasi</Reply><Quiet onClick={() => next('Nanti saja')}>Nanti saja</Quiet></>
        : <><IosSteps /><Reply primary onClick={() => next('Lanjutkan')}>Lanjutkan</Reply></>)}
      {step === 'done' && <>
        {pick && <Reply primary onClick={() => finish(pick, FIRST[pick][0])}>{fill('Ayo, buka {x}', { x: t(moduleById(pick).name) })}</Reply>}
        <Quiet onClick={() => finish()}>Lihat Beranda dulu</Quiet>
      </>}
    </Talk>
  )
}
