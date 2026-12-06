import { useEffect, useRef, useState } from 'react'
import { stillOf } from '../lib/icons'
import { motion, animate, AnimatePresence } from 'framer-motion'
import { History, ChevronUp, LayoutGrid } from 'lucide-react'
import { moduleById } from '../data/modules'
import { USERS } from '../data/constants'
import { cx, timeAgo } from '../lib/utils'
import { TitleIcon } from './ui'
import { SEQ_HUES, hueVars } from '../lib/palette'

/* Komponen bersama untuk Dashboard & Beranda modul: kartu beraksen warna, panel ringkas, info label */

/** Angka yang berhitung naik saat muncul / berubah */
export function CountUp({ value, fmt, reduce }) {
  const [shown, setShown] = useState(reduce ? value : 0)
  const from = useRef(reduce ? value : 0)
  useEffect(() => {
    if (reduce) { setShown(value); return }
    const c = animate(from.current, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { from.current = v; setShown(v) } })
    return () => c.stop()
  }, [value, reduce])
  return fmt(shown)
}

/** Kartu ringkasan: tiap kartu punya warna aksen sendiri (s.hue, atau bergantian), angka berhitung, bar mengisi */
export function StatCard({ s, i, reduce, onOpen }) {
  const Tag = onOpen ? motion.button : motion.div
  const hue = s.hue ?? SEQ_HUES[i % SEQ_HUES.length]
  return (
    <Tag type={onOpen ? 'button' : undefined} onClick={onOpen ?? undefined} style={hueVars(hue)}
      initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 + i * 0.06, type: 'spring', stiffness: 240, damping: 22 }}
      whileHover={reduce ? undefined : { y: -3 }} whileTap={onOpen && !reduce ? { scale: 0.98 } : undefined}
      className={cx('glass hue-wash hue-edge hue-lift group @container relative flex h-full w-full min-w-0 flex-col overflow-hidden p-3 text-left sm:p-3.5 transition-shadow', onOpen && 'cursor-pointer')}>
      <span className="relative flex min-w-0 items-center gap-2">
        {s.img
          ? <img src={stillOf(s.img)} alt="" aria-hidden="true" className="h-7 w-7 shrink-0 sm:h-9 sm:w-9 @max-[135px]:hidden" draggable="false" />
          : <span className="hue-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/70 dark:bg-white/10 @max-[135px]:hidden"><s.icon size={16} strokeWidth={1.9} aria-hidden="true" /></span>}
        <span className="hue-text t-med truncate text-xs">{s.label}</span>
        {s.alert && <span className="relative ml-auto flex h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blush opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-blush" /></span>}
      </span>
      <span className="hue-ink t-bold relative mt-2 truncate text-xl leading-none sm:mt-2.5 sm:text-2xl"><CountUp value={s.num} fmt={s.fmt} reduce={reduce} /></span>
      <span className="relative mt-auto pt-1.5 sm:pt-2">
        {s.pct != null && (
          <span className="mb-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
            <motion.span className="hue-bar block h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${s.pct}%` }} transition={{ delay: 0.3 + i * 0.06, duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
          </span>
        )}
        <span className={cx('block truncate text-[11px]', s.alert ? 'hue-alert t-med' : 'hue-text opacity-90')}>{s.sub}</span>
      </span>
    </Tag>
  )
}

/** Ubin ikon ilustrasi: ukuran ikon & teks sama di Dashboard dan semua modul */
export function IconTile({ icon, label, title, count, unit = 'catatan', badges = [], i = 0, reduce, onClick, hue, className }) {
  return (
    <motion.button type="button" onClick={onClick} title={title} style={hue ? hueVars(hue) : undefined}
      initial={reduce ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12 + i * 0.03, type: 'spring', stiffness: 260, damping: 22 }}
      whileHover={reduce ? undefined : { y: -3 }}
      className={cx('glass glass-hover group relative flex min-h-0 min-w-0 cursor-pointer flex-col items-center justify-center p-2.5 text-center max-sm:aspect-square max-sm:!rounded-xl max-sm:px-0.5 max-sm:py-2', hue && 'hue-lift', className)}>
      {/* di ponsel (4 kolom): ikon 32px + nama kecil; angka jadi lencana di sudut, pengingat jadi titik */}
      {badges.length > 0 && (
        <span aria-hidden="true" className={cx('absolute left-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-white sm:hidden dark:ring-[#131316]', badges[0].tone === 'alert' ? 'bg-blush' : 'bg-[#F2A774]')} />
      )}
      {count != null && (
        <span aria-label={`${count} ${unit}`} title={`${count} ${unit}`}
          className={cx('t-bold absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] leading-none tabular-nums sm:right-2 sm:top-2 sm:h-5 sm:min-w-5 sm:px-1.5 sm:text-[11px]',
            count ? (hue ? 'hue-soft hue-ink' : 'bg-[#62BE9A]/15 text-[#3E9C78]') : 'bg-charcoal/6 text-charcoal/45 dark:bg-white/8 dark:text-white/45')}>
          {count > 99 ? '99+' : count}
        </span>
      )}
      {/* diam secara default, bergerak saat disorot / difokus */}
      <img src={stillOf(icon)} alt="" width="48" height="48" className="h-8 w-8 group-hover:hidden group-focus-visible:hidden sm:h-12 sm:w-12" draggable="false" />
      <img src={icon} alt="" width="48" height="48" className="hidden h-8 w-8 group-hover:block group-focus-visible:block sm:h-12 sm:w-12" draggable="false" loading="lazy" />
      <span className="t-bold mt-2 w-full truncate text-[13px] max-sm:mt-1 max-sm:text-[10px] max-sm:leading-tight">{label}</span>
      {badges.length > 0 && (
        <span className="mt-1.5 hidden w-full sm:flex flex-nowrap items-center justify-center gap-1 overflow-hidden">
          {badges.map((b, k) => (
            <span key={k} className={cx('t-med min-w-0 truncate whitespace-nowrap rounded-full px-2 py-0.5 text-[11px]',
              b.tone === 'alert' ? 'bg-blush-dark text-white' : b.tone === 'pink' ? (hue ? 'hue-soft hue-ink' : 'bg-rose/12 text-rose-dark') : 'bg-[#62BE9A]/12 text-[#3E9C78]', k === 0 && 'shrink-0')}>{b.text}</span>
          ))}
        </span>
      )}
    </motion.button>
  )
}

/** Ponsel: grid ubin dibatasi 2 baris (4 kolom). Ubin terakhir "Lainnya" membuka/menutup sisanya. */
export const MOBILE_TILES = 7
export const MoreTile = ({ open, hidden, onClick }) => (
  <button type="button" onClick={onClick} aria-expanded={open}
    className="glass flex aspect-square cursor-pointer flex-col items-center justify-center !rounded-xl px-0.5 py-2 text-center sm:!hidden">
    <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-rose/10 text-rose-dark dark:text-[#7FD3B0]">{open ? <ChevronUp size={20} aria-hidden="true" /> : <LayoutGrid size={20} aria-hidden="true" />}</span>
    <span className="t-bold mt-1 text-[10px] leading-tight">{open ? 'Tutup' : `Lainnya · ${hidden}`}</span>
  </button>
)

/** Untuk aktivitas lama yang belum menyimpan modul: tebak dari kata kuncinya */
const GUESS = [
  ['premarital', /checklist|tamu|vendor|seserahan|moodboard|anggaran|pra-nikah|undangan|lamaran|hantaran/i],
  ['finance', /transaksi|tabungan|cicilan|zakat|sedekah|asuransi|aset|kas/i],
  ['goals', /target keluarga|goal/i],
  ['operations', /tagihan|belanja|menu|tugas rumah|acara/i],
  ['kids', /anak|imunisasi|sekolah|kehamilan|tumbuh/i],
  ['vault', /dokumen|kontak|wasiat/i],
  ['marriage', /date night|check-in|hari spesial/i],
  ['health', /kesehatan|obat|vitamin/i],
  ['home', /perawatan|inventaris|kendaraan/i],
  ['faith', /ibadah|hafalan|kajian|doa/i],
  ['circle', /silsilah|kerabat|arisan|silaturahmi/i],
  ['travel', /liburan|perjalanan|bawaan/i],
  ['games', /permainan|main bersama|game/i],
  ['conflict', /konflik/i],
  ['diary', /diary|catatan harian/i],
]
const PAGE_OF = { tasks: 'checklist', transactions: 'budget', events: 'calendar' }
export const pageOf = (col) => (!col || col === 'settings' ? undefined : PAGE_OF[col] ?? col)
export const guessModule = (text = '') => moduleById(GUESS.find(([, re]) => re.test(text))?.[0])

/** Label info bulat (1 baris) */
export function InfoPill({ icon: Icon, tone = 'green', children, className }) {
  const tones = {
    green: 'bg-[#62BE9A]/12 text-[#3E9C78]',
    pink: 'bg-rose/12 text-rose-dark',
    peach: 'bg-[#FFD3B6]/45 text-[#B5653A] dark:bg-[#FFD3B6]/15 dark:text-[#FFD3B6]',
  }
  return (
    <p className={cx('t-med inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', tones[tone], className)}>
      {Icon && <Icon size={14} className="shrink-0" aria-hidden="true" />}
      <span className="truncate">{children}</span>
    </p>
  )
}

/** Panel ringkas dengan judul kecil (gaya sama dengan CardTitle) dan isi yang bisa di-scroll */
export function Panel({ icon: Icon, img, title, tone = 'pink', right, children, className, label }) {
  return (
    <section className={cx('glass flex max-h-80 min-h-0 flex-col p-3.5 sm:p-4 md:max-h-none', className)} aria-label={label ?? title}>
      <div className="mb-2.5 flex shrink-0 items-center gap-2">
        <h2 className="t-bold flex min-w-0 items-center gap-2 text-sm">
          <TitleIcon icon={Icon} img={img} tone={tone} />
          <span className="truncate">{title}</span>
        </h2>
        {right && <span className="card-action -my-1 ml-auto">{right}</span>}
      </div>
      {children}
    </section>
  )
}

/** Ponsel: badge sapaan bergantian satu per satu (geser naik seperti notifikasi). Berhenti saat disentuh/difokus. */
export function PillTicker({ items, reduce }) {
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  const holdT = useRef(null)
  useEffect(() => () => clearTimeout(holdT.current), [])
  const n = items.length
  useEffect(() => {
    if (n < 2 || hold || reduce) return
    const t = setInterval(() => setI((x) => (x + 1) % n), 3500)
    return () => clearInterval(t)
  }, [n, hold, reduce])
  if (!n) return null
  // gerak dikurangi: tampil berjajar dan bisa digeser, tanpa pergantian otomatis
  if (reduce) return <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 sm:hidden">{items}</div>
  const cur = items[i % n]
  return (
    <div className="flex h-8 items-center gap-2 overflow-hidden sm:hidden" onPointerDown={() => { setHold(true); clearTimeout(holdT.current); holdT.current = setTimeout(() => setHold(false), 6000) }} onFocus={() => setHold(true)} onBlur={() => setHold(false)} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur.key} className="flex min-w-0" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>{cur}</motion.div>
      </AnimatePresence>
      {n > 1 && (
        <span className="ml-auto flex shrink-0 gap-1" aria-hidden="true">
          {items.map((x, k) => <span key={x.key} className={cx('h-1.5 rounded-full transition-all', k === i % n ? 'w-3 bg-[#2FA37A]' : 'w-1.5 bg-charcoal/15 dark:bg-white/20')} />)}
        </span>
      )}
    </div>
  )
}

export const PILL = 't-med inline-flex h-7 min-w-0 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[11px] transition hover:brightness-95 sm:h-8 sm:px-3 sm:text-xs'
export const PILL_OK = 'bg-[#62BE9A]/12 text-[#2F7D5E] dark:text-[#7FD3B0]'
export const PILL_ALERT = 'bg-blush/12 text-blush-dark'

/** Baris info seperti notifikasi: ponsel bergiliran satu per satu, layar lebar berjajar. Dipakai di Beranda & ringkasan modul. */
export const PillRow = ({ items, reduce }) => !items.length ? null : (
  <>
    <PillTicker items={items} reduce={reduce} />
    <div className="no-scrollbar hidden min-w-0 flex-nowrap items-center gap-2 overflow-x-auto sm:flex md:gap-3 md:overflow-visible">{items}</div>
  </>
)

/** Ponsel: aktivitas tampil satu per satu bergantian, masuk dari bawah seperti notifikasi. Berhenti sebentar saat disentuh. */
export function ActivityTicker({ items, reduce, onOpen, className }) {
  const list = items.slice(0, 10)
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  const t = useRef(null)
  useEffect(() => () => clearTimeout(t.current), [])
  useEffect(() => {
    if (list.length < 2 || hold || reduce) return
    const id = setInterval(() => setI((x) => (x + 1) % list.length), 4500)
    return () => clearInterval(id)
  }, [list.length, hold, reduce])
  if (!list.length) return <div className={className}><ActivityFeed items={[]} /></div>
  if (reduce) return <div className={className}><ActivityFeed items={list.slice(0, 3)} onOpen={onOpen} reduce /></div>
  const cur = list[i % list.length]
  return (
    <div className={cx('relative', className)} aria-live="polite"
      onPointerDown={() => { setHold(true); clearTimeout(t.current); t.current = setTimeout(() => setHold(false), 6000) }}>
      {/* tinggi tetap untuk 2 baris teks (lebih panjang diberi …), supaya tidak terpotong & tidak melompat */}
      <div className="h-[72px] overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={cur.id} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <ActivityFeed items={[cur]} onOpen={onOpen} reduce clamp />
          </motion.div>
        </AnimatePresence>
      </div>
      {list.length > 1 && (
        <span className="mt-1 flex justify-center gap-1" aria-hidden="true">
          {list.map((a, k) => <span key={a.id} className={cx('h-1.5 rounded-full transition-all', k === i % list.length ? 'w-3 bg-[#2FA37A]' : 'w-1.5 bg-charcoal/15 dark:bg-white/20')} />)}
        </span>
      )}
    </div>
  )
}

/** Daftar aktivitas dengan ikon & label modul */
export function ActivityFeed({ items, reduce, onOpen, clamp }) {
  if (!items.length) return <p className="truncate text-xs opacity-65">Belum ada aktivitas.</p>
  return (
    <ul className="-mr-1.5 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1.5">
      {items.map((a, i) => {
        const m = moduleById(a.module) ?? guessModule(a.text)
        const who = USERS[a.user]?.short ?? 'Seseorang'
        return (
          <motion.li key={a.id} initial={reduce ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }}>
            <button type="button" disabled={!m || !onOpen} onClick={() => m && onOpen?.(m.id, pageOf(a.col))}
              className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left transition enabled:cursor-pointer enabled:hover:bg-rose/8">
              {m ? <img src={stillOf(m.icon)} alt="" className="mt-0.5 h-7 w-7 shrink-0" /> : <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#62BE9A]/12 text-[#3E9C78]"><History size={14} /></span>}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="t-med truncate rounded-full bg-[#62BE9A]/12 px-1.5 py-px text-[10px] text-[#3E9C78]">{m?.name ?? 'Umum'}</span>
                  <span className="ml-auto shrink-0 whitespace-nowrap text-[10px] opacity-55">{timeAgo(a.at)}</span>
                </span>
                <span className={cx('mt-0.5 block text-xs leading-snug', clamp && 'line-clamp-2')}><span translate="no" className="t-med">{who}</span> <span className="">{a.text}</span></span>
              </span>
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}
