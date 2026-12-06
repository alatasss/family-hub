import { useEffect, useRef, useState } from 'react'
import { stillOf } from '../lib/icons'
import { motion, animate } from 'framer-motion'
import { History } from 'lucide-react'
import { moduleById } from '../data/modules'
import { USERS } from '../data/constants'
import { cx, timeAgo } from '../lib/utils'
import { TitleIcon } from './ui'

/* Komponen bersama untuk Dashboard & Beranda modul: gaya kartu pink, panel ringkas, info label */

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

/* Aksen bergantian agar deretan kartu putih tetap hidup */
const ACCENTS = [
  { box: 'bg-rose/12 text-rose-dark', bar: 'linear-gradient(90deg,#FFAAA5,#FF8B94)', mark: 'text-rose', num: 'text-rose-dark' },
  { box: 'bg-[#62BE9A]/14 text-[#3E9C78]', bar: 'linear-gradient(90deg,#8ED1B5,#62BE9A)', mark: 'text-[#62BE9A]', num: 'text-[#3E9C78]' },
  { box: 'bg-[#FFD3B6]/50 text-[#B5653A]', bar: 'linear-gradient(90deg,#FFD3B6,#F2A774)', mark: 'text-[#F2A774]', num: 'text-[#C9773F]' },
]

/** Kartu ringkasan putih: ikon diam dalam kotak berwarna, angka berhitung, bar mengisi */
export function StatCard({ s, i, reduce, onOpen }) {
  const Tag = onOpen ? motion.button : motion.div
  const ac = ACCENTS[i % ACCENTS.length]
  return (
    <Tag type={onOpen ? 'button' : undefined} onClick={onOpen ?? undefined}
      initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 + i * 0.06, type: 'spring', stiffness: 240, damping: 22 }}
      whileHover={reduce ? undefined : { y: -3 }} whileTap={onOpen && !reduce ? { scale: 0.98 } : undefined}
      className={cx('glass group @container relative flex h-full w-full min-w-0 flex-col overflow-hidden p-3 text-left sm:p-3.5 transition-shadow hover:shadow-[0_16px_32px_-16px_rgba(255,139,148,0.45)]', onOpen && 'cursor-pointer')}>
      {s.img
        ? <img src={stillOf(s.img)} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-4 h-16 w-16 opacity-[0.10] sm:h-20 sm:w-20 sm:opacity-[0.12]" draggable="false" />
        : <span aria-hidden="true" className={cx('pointer-events-none absolute -bottom-3 -right-3 opacity-[0.07]', ac.mark)}><s.icon size={64} strokeWidth={1.5} /></span>}
      <span className="relative flex min-w-0 items-center gap-2">
        {s.img
          ? <img src={stillOf(s.img)} alt="" aria-hidden="true" className="h-7 w-7 shrink-0 sm:h-9 sm:w-9 @max-[135px]:hidden" draggable="false" />
          : <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl @max-[135px]:hidden', ac.box)}><s.icon size={16} strokeWidth={1.9} aria-hidden="true" /></span>}
        <span className="t-med truncate text-xs text-[#8A6A78] dark:text-white/70">{s.label}</span>
        {s.alert && <span className="relative ml-auto flex h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-rose" /></span>}
      </span>
      <span className={cx('t-bold relative mt-2 truncate text-xl leading-none sm:mt-2.5 sm:text-2xl', ac.num)}><CountUp value={s.num} fmt={s.fmt} reduce={reduce} /></span>
      <span className="relative mt-auto pt-1.5 sm:pt-2">
        {s.pct != null && (
          <span className="mb-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-charcoal/[0.06] dark:bg-white/10">
            <motion.span className="block h-full rounded-full" style={{ background: ac.bar }} initial={{ width: 0 }} animate={{ width: `${s.pct}%` }} transition={{ delay: 0.3 + i * 0.06, duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
          </span>
        )}
        <span className={cx('block truncate text-[11px]', s.alert ? 't-med text-rose-dark' : 'text-[#A08896] dark:text-white/55')}>{s.sub}</span>
      </span>
    </Tag>
  )
}

/** Ubin ikon ilustrasi: ukuran ikon & teks sama di Dashboard dan semua modul */
export function IconTile({ icon, label, title, count, unit = 'catatan', badges = [], i = 0, reduce, onClick }) {
  return (
    <motion.button type="button" onClick={onClick} title={title}
      initial={reduce ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12 + i * 0.03, type: 'spring', stiffness: 260, damping: 22 }}
      whileHover={reduce ? undefined : { y: -3 }}
      className="glass glass-hover group relative flex min-h-0 min-w-0 cursor-pointer flex-col items-center justify-center p-2.5 text-center max-sm:aspect-square max-sm:!rounded-2xl max-sm:p-1.5">
      {/* di ponsel ubin hanya ikon: angka jadi lencana kecil di sudut, pengingat jadi titik */}
      {badges.length > 0 && (
        <span aria-hidden="true" className={cx('absolute left-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-white sm:hidden dark:ring-[#131316]', badges[0].tone === 'alert' ? 'bg-rose' : 'bg-[#F2A774]')} />
      )}
      {count != null && (
        <span aria-label={`${count} ${unit}`} title={`${count} ${unit}`}
          className={cx('t-bold absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none tabular-nums sm:right-2 sm:top-2 sm:h-5 sm:min-w-5 sm:px-1.5 sm:text-[11px]',
            count ? 'bg-[#62BE9A]/15 text-[#3E9C78]' : 'bg-charcoal/6 text-charcoal/45 dark:bg-white/8 dark:text-white/45')}>
          {count > 99 ? '99+' : count}
        </span>
      )}
      {/* diam secara default, bergerak saat disorot / difokus */}
      <img src={stillOf(icon)} alt="" width="48" height="48" className="h-9 w-9 group-hover:hidden group-focus-visible:hidden sm:h-12 sm:w-12" draggable="false" />
      <img src={icon} alt="" width="48" height="48" className="hidden h-9 w-9 group-hover:block group-focus-visible:block sm:h-12 sm:w-12" draggable="false" loading="lazy" />
      <span className="t-bold mt-2 w-full truncate text-[13px] max-sm:sr-only">{label}</span>
      {badges.length > 0 && (
        <span className="mt-1.5 hidden w-full sm:flex flex-nowrap items-center justify-center gap-1 overflow-hidden">
          {badges.map((b, k) => (
            <span key={k} className={cx('t-med min-w-0 truncate whitespace-nowrap rounded-full px-2 py-0.5 text-[11px]',
              b.tone === 'alert' ? 'bg-rose text-white' : b.tone === 'pink' ? 'bg-rose/12 text-rose-dark' : 'bg-[#62BE9A]/12 text-[#3E9C78]', k === 0 && 'shrink-0')}>{b.text}</span>
          ))}
        </span>
      )}
    </motion.button>
  )
}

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
        {right && <span className="ml-auto shrink-0">{right}</span>}
      </div>
      {children}
    </section>
  )
}

/** Daftar aktivitas dengan ikon & label modul */
export function ActivityFeed({ items, reduce, onOpen }) {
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
                <span className="mt-0.5 block text-xs leading-snug"><span translate="no" className="t-med">{who}</span> <span className="">{a.text}</span></span>
              </span>
            </button>
          </motion.li>
        )
      })}
    </ul>
  )
}
