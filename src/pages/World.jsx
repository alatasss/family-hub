/* Beranda: pemandangan keluarga → tiga modul utama → modul lain → dompet → agenda dekat → suasana hati → target.
 * Sedikit kata: angka menempel di gambarnya. */
import { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion, useInView } from 'framer-motion'
import { ArrowLeftRight, ArrowRight, Eye, EyeOff, Plus, ReceiptText } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader } from '../components/ui'
import { Cell } from '../components/ios'
import { HomeScene } from '../components/Scene'
import { CountUp } from '../components/Dash'
import { openReviewCenter, useInbox, useReviews } from '../components/Review'
import { MODULES } from '../data/modules'
import { ART, COL_IMG } from '../data/illus'
import { isLive, isIncome, isExpense, walletStats } from '../lib/finance'
import { getReminders } from '../lib/collections'
import { glance, dayDiff, progressOf, short } from '../lib/glance'
import { rupiahShort, isoDay, cx } from '../lib/utils'
import { locale } from '../lib/i18n'
import { prefs } from '../store/adapter'

export const whenLabel = (d) => { const n = dayDiff(d); return n < -1 ? `Terlewat ${-n} hari` : n === -1 ? 'Terlewat kemarin' : n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : `${n} hari lagi` }
const artOf = (r) => COL_IMG[r.col] ?? ART[r.module]

/** Baris agenda: tanggal di kiri, judul & waktunya di kanan */
export function AgendaRow({ r, onOpen }) {
  return (
    <Cell tx title={r.title} sub={<><span className={cx(r.overdue && 'text-sun-dark')}>{whenLabel(r.when)}</span>{r.time ? ` · ${r.time}` : ''}</>} onClick={onOpen}
      right={<img src={artOf(r)} alt="" className="h-8 w-8 shrink-0" />} chevron={false}
      lead={<span className={cx('flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[12px]', r.overdue ? 'bg-sun/20 text-sun-dark' : 'bg-[var(--wash)] text-rose-dark')}>
        <span className="t-med text-[10px] uppercase leading-none">{new Date(`${r.when}T00:00`).toLocaleDateString(locale(), { month: 'short' })}</span>
        <span className="t-bold mt-0.5 text-[18px] leading-none tabular-nums">{Number(r.when.slice(8))}</span>
      </span>} />
  )
}

/** Kartu modul utama, mendatar: gambar di kiri, nama + dua baris informasi di kanan. Lencana kuning hanya bila ada yang terlewat. */
function BigTile({ m, g, i, reduce, onClick }) {
  return (
    <motion.button type="button" onClick={onClick} className="card square relative flex h-[82px] min-w-0 cursor-pointer items-center gap-2.5 px-3 text-left max-[350px]:gap-2 max-[350px]:px-2"
      initial={reduce ? false : { y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.28, ease: 'easeOut', delay: i * 0.04 }} whileTap={reduce ? undefined : { scale: 0.97 }}>
      <img src={m.icon} alt="" draggable="false" style={{ animationDelay: `${i * 0.5}s` }} className="icon-hop h-[50px] w-[50px] shrink-0 drop-shadow-[0_4px_4px_rgba(24,18,48,.14)] max-[350px]:h-[42px] max-[350px]:w-[42px]" />
      <span className="min-w-0 flex-1">
        <span className="t-med block truncate text-[12px] leading-[1.3] text-[var(--label2)]">{m.short ?? m.name}</span>
        <span className="t-bold block truncate text-[16px] leading-[1.25] tabular-nums max-[350px]:text-[14px]">{g.main}</span>
        <span translate={g.tx ? 'no' : undefined} className="t-med block truncate text-[12px] leading-[1.3] text-rose-dark max-[350px]:text-[11px]">{g.sub}</span>
      </span>
      {g.late > 0 && <span className="t-bold absolute -right-[5px] -top-[8px] rounded-full bg-sun px-1.5 py-[3.5px] text-[10.5px] leading-none text-[#2A1E00] ring-2 ring-[var(--card)]">{g.late} telat</span>}
    </motion.button>
  )
}

/** Modul lain: gambar 3D + nama dalam satu kartu putih */
function SmallTile({ art, label, alert, onClick, i, reduce }) {
  return (
    <motion.button type="button" initial={reduce ? false : { y: 16, scale: 0.6, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 340, damping: 17, delay: 0.12 + i * 0.05 }} onClick={onClick} aria-label={alert ? `${label}, ada yang terlewat` : label} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 active:brightness-90">
      <span className="relative flex h-8 w-8 items-center justify-center">
        <img src={art} alt="" draggable="false" className="icon-hop h-full w-full" style={{ animationDelay: `${1.5 + i * 0.35}s` }} />
        {alert && <i aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-sun ring-2 ring-[var(--card)]" />}
      </span>
      <span className="t-med w-full truncate text-center text-[12px] leading-[1.3] max-[350px]:text-[10.5px] max-[350px]:tracking-tight">{label}</span>
    </motion.button>
  )
}

/** Dompet: saldo (bisa disembunyikan) dan tiga hal yang paling sering dilakukan */
function Purse({ total, income, expense, hide, onHide, onEnter, can, reduce }) {
  const act = (I, label, onClick) => (
    <button type="button" onClick={onClick} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 transition active:scale-90">
      <span className="flex h-8 w-8 items-center justify-center rounded-[11px] bg-[var(--solid)] text-white"><I size={19} strokeWidth={2.6} aria-hidden="true" /></span>
      <span className="t-med w-full truncate text-center text-[12px] leading-[1.3] max-[350px]:text-[10.5px] max-[350px]:tracking-tight">{label}</span>
    </button>
  )
  return (
    <section aria-label="Dompet" className="card grid h-[82px] grid-cols-5 items-center px-1 max-[350px]:px-0" style={{ backgroundImage: 'radial-gradient(150px 90px at 0 0, var(--wash), transparent), radial-gradient(170px 100px at 100% 100%, var(--wash), transparent)' }}>
      <div className={cx('min-w-0 pl-2', can('operations') ? 'col-span-2' : 'col-span-3')}>
        <button type="button" onClick={onHide} aria-label={hide ? 'Tampilkan saldo' : 'Sembunyikan saldo'} className="-my-2 flex cursor-pointer items-center gap-1.5 py-2 text-[var(--label2)]"><img src={ART.finance} alt="" className="h-[22px] w-[22px]" />{hide ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}</button>
        <button type="button" onClick={() => onEnter('finance')} aria-label="Buka Keuangan" className="block w-full cursor-pointer text-left active:opacity-60">
          <span className={cx('t-bold block truncate text-[18px] leading-tight tabular-nums', total < 0 && !hide && 'text-sun-dark')}>{hide ? 'Rp ••••' : <CountUp value={total} fmt={rupiahShort} reduce={reduce} />}</span>
          <span className="t-med block truncate text-[12px] leading-tight tabular-nums text-[var(--label2)]">{hide ? '••••' : income || expense ? `+${short(income)}  −${short(expense)}` : 'Bulan ini'}</span>
        </button>
      </div>
      {act(Plus, 'Catat', () => onEnter('finance', 'fin_tx', { new: true }))}
      {act(ArrowLeftRight, 'Pindah', () => onEnter('finance', 'fin_wallets', { new: true, tab: 'move' }))}
      {can('operations') && act(ReceiptText, 'Tagihan', () => onEnter('operations', 'bills'))}
    </section>
  )
}

const Title = ({ children, art }) => <h2 className="spark t-bold text-[16px]"><span className="flex items-center gap-1.5">{art && <img src={art} alt="" className="h-5 w-5" />}{children}</span></h2>

/** Kartu agenda: gambar, judul, lalu sisa harinya */
function DueCard({ r, onClick }) {
  return (
    <button type="button" onClick={onClick} className="card flex w-[172px] shrink-0 cursor-pointer snap-start flex-col p-3 text-left transition active:scale-[.97]" style={r.overdue ? { backgroundImage: 'linear-gradient(200deg, transparent 60%, rgba(255,194,26,.22))' } : undefined}>
      <span className="flex items-center gap-2.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--wash)]"><img src={artOf(r)} alt="" className="h-9 w-9" /></span>
        <span translate="no" className="t-bold line-clamp-2 text-[14px] leading-tight">{r.title}</span>
      </span>
      <i className="dashes my-2.5 block w-full" />
      <span className="flex items-center justify-between gap-2">
        <span className={cx('t-med truncate text-[13px]', r.overdue ? 'text-sun-dark' : 'text-rose-dark')}>{whenLabel(r.when)}</span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--fill)]"><ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" /></span>
      </span>
    </button>
  )
}

/* tiap wajah punya gerak sendiri: melompat, mengangguk, melirik, terkulai, menunduk */
const MOODS = [
  { label: 'Senang', art: 'senang', say: 'Asyik, tularkan!', idle: { y: [0, -9, 0, -4, 0], scaleY: [0.94, 1.05, 0.95, 1.02, 0.94] }, t: 1.5 },
  { label: 'Bersyukur', art: 'bersyukur', say: 'Alhamdulillah', idle: { rotate: [-7, 7, -7], scale: [1, 1.05, 1] }, t: 2.6 },
  { label: 'Biasa', art: 'biasa', say: 'Semangat, ya', idle: { x: [0, -4, -4, 4, 4, 0] }, t: 3.4 },
  { label: 'Lelah', art: 'lelah', say: 'Istirahat, ya', idle: { rotate: [0, 12, 12, 0], y: [0, 3, 3, 0] }, t: 3.8 },
  { label: 'Sedih', art: 'sedih', say: 'Peluk dulu', idle: { y: [0, 4, 2, 4, 0], rotate: [0, -5, -3, -5, 0] }, t: 3 },
]
const moodOf = (label) => MOODS.find((m) => m.label === label) ?? MOODS[4]

/** Wajah yang bergerak; diam bila tidak terlihat atau pengguna memilih gerak minimal */
const Face = ({ m, live, className }) => <motion.img src={ART[`mood-${m.art}`]} alt="" draggable="false" className={cx('origin-bottom', className)} animate={live ? m.idle : { x: 0, y: 0, rotate: 0, scale: 1, scaleY: 1 }} transition={live ? { duration: m.t, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }} />

/** Suasana hati: satu ketukan langsung tersimpan di Diary, lalu kartu menampilkan wajah hari ini dan 7 hari terakhir */
function MoodCard({ reduce, onOpen }) {
  const { data, user, add, celebrate } = useStore()
  const box = useRef(null)
  const seen = useInView(box, { amount: 0.3 })
  const live = seen && !reduce
  const [picked, setPicked] = useState(null) // sedang dirayakan, sebelum kartu berganti
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const mine = new Map((data.diary ?? []).filter((x) => x.mood && (x.who === user || x.createdBy === user)).map((x) => [String(x.date).slice(0, 10), x.mood]))
  const today = isoDay(new Date())
  const now = mine.get(today)
  const pick = (label) => {
    if (picked) return
    setPicked(label); navigator.vibrate?.(8)
    if (label === 'Senang' || label === 'Bersyukur') celebrate()
    add('diary', { title: `Hari ${label.toLowerCase()}`, date: today, mood: label, who: user }, 'mencatat suasana hati')
    timer.current = setTimeout(() => setPicked(null), reduce ? 300 : 1150)
  }
  const done = now && !picked
  const m = moodOf(now)
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d })
  return (
    <motion.section ref={box} aria-label="Suasana hati" className="card overflow-hidden" initial={false} animate={{ height: done ? 82 : 122 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
      <AnimatePresence mode="wait">
        {done ? (
          <motion.button key="done" type="button" onClick={onOpen} className="flex h-[80px] w-full cursor-pointer items-center gap-2.5 px-3 text-left active:opacity-70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.span className="block shrink-0" initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 13 }}><Face m={m} live={live} className="h-[50px] w-[50px]" /></motion.span>
            <span className="min-w-0 flex-1">
              <span className="t-med block truncate text-[12px] leading-[1.3] text-[var(--label2)]">Hari ini</span>
              <span className="t-bold block truncate text-[16px] leading-[1.25]">{now}</span>
              <span className="t-med block truncate text-[12px] leading-[1.3] text-rose-dark">{m.say}</span>
            </span>
            <span className="flex shrink-0 gap-1" aria-label="7 hari terakhir" role="img">
              {week.map((d, i) => { const w = mine.get(isoDay(d)); return (
                <span key={i} className={cx('flex w-[18px] flex-col items-center gap-1', i < 2 && 'max-[350px]:hidden')} aria-hidden="true">
                  <motion.span className="flex h-[18px] w-[18px] items-center justify-center" initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 16, delay: 0.12 + i * 0.05 }}>
                    {w ? <img src={ART[`mood-${moodOf(w).art}`]} alt="" className="h-full w-full" /> : <i className="h-1 w-1 rounded-full bg-[var(--dot)]" />}
                  </motion.span>
                  <span className={cx('text-[10px] leading-none', i === 6 ? 't-bold text-rose-dark' : 't-med text-[var(--label2)]')}>{d.toLocaleDateString(locale(), { weekday: 'narrow' })}</span>
                </span>
              ) })}
            </span>
          </motion.button>
        ) : (
          <motion.div key="ask" className="h-[120px] pt-3" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <p className="t-bold text-center text-[14px] leading-tight">{picked ? moodOf(picked).say : 'Gimana harimu?'}</p>
            <div className="mt-2 grid grid-cols-5 px-1 max-[350px]:px-0">
              {MOODS.map((x, i) => {
                const on = picked === x.label
                return (
                  <button key={x.label} type="button" onClick={() => pick(x.label)} aria-label={x.label} aria-pressed={on} className="relative flex min-w-0 cursor-pointer flex-col items-center gap-1 py-1 transition active:scale-90">
                    {/* muncul satu per satu; yang dipilih membesar, sisanya mengecil */}
                    <motion.span className="relative z-10 block" initial={reduce ? false : { scale: 0, y: 20 }} animate={!seen && !reduce ? { scale: 0, y: 20 } : { y: 0, scale: picked ? (on ? 1.28 : 0.7) : 1, opacity: picked && !on ? 0.3 : 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14, delay: picked ? 0 : i * 0.07 }}>
                      <Face m={x} live={live && (!picked || on)} className="h-11 w-11" />
                    </motion.span>
                    <span className={cx('t-med w-full truncate text-center text-[12px] leading-[1.3] transition-opacity max-[350px]:text-[10.5px]', picked && 'opacity-0')}>{x.label}</span>
                    {on && !reduce && Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <motion.img key={k} src={ART[`mood-${x.art}`]} alt="" className="pointer-events-none absolute left-1/2 top-[18px] -ml-2 h-4 w-4" initial={{ x: 0, y: 0, scale: 0, opacity: 1 }} animate={{ x: Math.cos(a) * 58, y: Math.sin(a) * 46, scale: [0.6, 1.15, 0.5], opacity: [1, 1, 0], rotate: 160 }} transition={{ duration: 0.85, ease: 'easeOut' }} /> })}
                  </button>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

/** Target: gambar, batang, persen */
function TargetRow({ art, label, tx, pct, onClick, i }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left active:opacity-60">
      <img src={art} alt="" className="h-9 w-9 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2"><span translate={tx ? 'no' : undefined} className="t-med truncate text-[14px]">{label}</span><span className="t-bold text-[14px] tabular-nums">{pct}%</span></span>
        <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--fill)]"><motion.span className="block h-full rounded-full bg-[linear-gradient(90deg,var(--ac-c),var(--ac))]" initial={{ width: 0 }} whileInView={{ width: `${Math.max(pct, 2)}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.1 * i, ease: [0.22, 1, 0.36, 1] }} /></span>
      </span>
    </button>
  )
}

export default function World({ onEnter, onTab, onSearch }) {
  const { data, me, user } = useStore()
  const reduce = useReducedMotion()
  const { toReview } = useReviews()
  const inbox = useInbox()

  const [hide, setHide] = useState(() => prefs.get('hide-money', false))
  // modul yang dipilih saat penyiapan tampil paling depan
  const focus = data.settings?.focus?.[user] ?? []
  const rank = (m) => { const i = focus.indexOf(m.id); return i < 0 ? focus.length : i }
  const allowed = (me?.member ? MODULES.filter((m) => me.modules.includes(m.id)) : [...MODULES]).sort((a, b) => rank(a) - rank(b))
  const ids = allowed.map((m) => m.id)
  const can = (id) => ids.includes(id)
  const upcoming = getReminders(data, { days: 30, modules: ids })
  const today = isoDay(new Date())
  const open = (r) => onEnter(r.module, r.page ?? r.col)
  const num = (v) => Number(v) || 0

  // uang bulan ini: pindah dana antar dompet dan usulan yang belum disetujui tidak dihitung
  const tx = (data.fin_tx ?? []).filter((x) => (x.date ?? '').startsWith(today.slice(0, 7)) && isLive(x))
  const income = tx.filter(isIncome).reduce((n, x) => n + num(x.amount), 0)
  const expense = tx.filter(isExpense).reduce((n, x) => n + num(x.amount), 0)

  // anak dari modul Anak, lalu anggota keluarga berperan Anak yang belum tercatat di sana
  const year = new Date().getFullYear()
  const born = data.children ?? []
  const names = new Set(born.map((c) => (c.name ?? '').trim().split(/\s+/)[0].toLowerCase()))
  const kids = [...born, ...(data.members ?? []).filter((m) => /anak/i.test(m.role ?? '') && !names.has((m.name ?? '').trim().split(/\s+/)[0].toLowerCase()))]
    .map((c, i) => [c.gender === 'Laki-laki' ? 'boy' : c.gender === 'Perempuan' ? 'girl' : ['girl', 'boy'][i % 2], c.birth ? Math.min(1, Math.max(0.15, (year - Number(String(c.birth).slice(0, 4))) / 12)) : 0.5])
  // taman: makin sering keluarga mencatat minggu ini, makin banyak bunganya
  const weekAgo = new Date(Date.now() - 6048e5).toISOString()
  const flowers = 2 + (data.activity ?? []).filter((a) => a.at > weekAgo).length

  // ── target ──
  const goals = can('goals') ? (data.goals ?? []).filter((g) => Number(g.target) > 0).slice(0, 3).map((g) => ({ art: ART.goals, label: g.title ?? g.name, tx: true, pct: Math.min(100, Math.round(num(g.current) / Number(g.target) * 100)), to: ['goals', 'goals'] })) : []
  const tasks = can('premarital') ? data.tasks ?? [] : []
  const worship = can('faith') ? progressOf(data.worship_goals) : null
  const targets = [
    tasks.length > 0 && { art: ART.premarital, label: 'Persiapan nikah', pct: Math.round(tasks.filter((x) => x.status === 'done').length / tasks.length * 100), to: ['premarital', 'checklist'] },
    worship != null && { art: ART.faith, label: 'Ibadah', pct: worship, to: ['faith', 'worship_goals'] },
    ...goals,
  ].filter(Boolean)

  const wedding = data.settings?.weddingDate ? dayDiff(data.settings.weddingDate) : 0
  const partner = me?.member ? '' : data.settings?.[user === 'p2' ? 'name1' : 'name2']?.trim().split(/\s+/)[0]
  const late = (id) => upcoming.some((r) => r.module === id && r.overdue)
  const small = allowed.slice(2, allowed.length > 7 ? 6 : 7)

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Beranda" />
      <HomeScene name={me?.short} partner={partner} kind={me?.member ? 'anak' : wedding > 0 ? 'pra' : 'nikah'} days={wedding} kids={kids} flowers={flowers} inbox={inbox} couple={['p1', 'p2']} onSearch={onSearch} onInbox={() => openReviewCenter(toReview.length ? 'review' : 'news')} />
      <div className="relative z-10 -mt-[74px] grid gap-3 md:mt-6">
        <section aria-label="Modul" className="grid gap-3">
          <div className={cx('grid gap-3', allowed.length > 1 && 'grid-cols-2')}>{allowed.slice(0, 2).map((m, i) => <BigTile key={m.id} m={m} g={glance(data, m, upcoming, { hide, income })} i={i} reduce={reduce} onClick={() => onEnter(m.id)} />)}</div>
          {small.length > 0 && <div className="card grid h-[82px] grid-cols-5 items-center px-1 max-[350px]:px-0">
            {small.map((m, i) => <SmallTile key={m.id} i={i} reduce={reduce} art={m.icon} label={m.short ?? m.name} alert={late(m.id)} onClick={() => onEnter(m.id)} />)}
            {allowed.length > 7 && <SmallTile i={small.length} reduce={reduce} art={ART.more} label="Lainnya" onClick={() => onTab('modules')} />}
          </div>}
        </section>
        {can('finance') && <Purse hide={hide} onHide={() => { prefs.set('hide-money', !hide); setHide(!hide) }} total={walletStats(data).total} income={income} expense={expense} onEnter={onEnter} can={can} reduce={reduce} />}
        {can('diary') && <MoodCard reduce={reduce} onOpen={() => onEnter('diary')} />}
        {upcoming.length > 0 && (
          <section className="mt-2 grid gap-3" aria-label="Segera">
            <Title art={ART.bell}>Segera</Title>
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-2.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
              {upcoming.slice(0, 6).map((r) => <DueCard key={r.col + r.id + r.when} r={r} onClick={() => open(r)} />)}
            </div>
          </section>
        )}
        {targets.length > 0 && (
          <section className="zigzag -mx-4 mt-2 grid gap-3 px-4 pb-6 pt-8 md:mx-0 md:rounded-b-[24px]" aria-label="Target">
            <Title art={ART.goals}>Target</Title>
            <div className="card py-1.5">{targets.slice(0, 4).map((x, i) => <TargetRow key={i} {...x} i={i} onClick={() => onEnter(...x.to)} />)}</div>
          </section>
        )}
      </div>
    </div>
  )
}
