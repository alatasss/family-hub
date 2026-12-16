import { useEffect, useRef, useState } from 'react'
import { motion, animate } from 'framer-motion'
import { History } from 'lucide-react'
import { moduleById } from '../data/modules'
import { USERS } from '../data/constants'
import { cx, timeAgo } from '../lib/utils'
import { usePhone } from '../lib/shell'
import { TitleIcon } from './ui'

/* Komponen bersama untuk Beranda & ringkasan modul: ubin angka, ikon aplikasi, panel, label, aktivitas */

/** Angka yang berhitung naik saat muncul / berubah */
export function CountUp({ value, fmt, reduce }) {
  const [shown, setShown] = useState(reduce ? value : 0)
  const from = useRef(reduce ? value : 0)
  useEffect(() => {
    if (reduce) { setShown(value); return }
    const c = animate(from.current, value, { duration: 0.5, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { from.current = v; setShown(v) } })
    return () => c.stop()
  }, [value, reduce])
  return fmt(shown)
}

/** Ubin angka, seperti ubin di aplikasi Pengingat iPhone: ikon kiri, angka kanan, nama di bawah */
export function StatCard({ s, i, reduce, onOpen }) {
  const Tag = onOpen ? motion.button : motion.div
  const long = String(s.fmt(s.num)).length > 9
  return (
    <Tag type={onOpen ? 'button' : undefined} onClick={onOpen ?? undefined}
      initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.025, duration: 0.25, ease: 'easeOut' }}
      whileTap={onOpen && !reduce ? { scale: 0.97 } : undefined}
      className={cx('stat @container flex h-full w-full min-w-0 flex-col rounded-[22px] bg-[var(--card)] p-3.5 text-left', onOpen && 'cursor-pointer')}>
      <span className="flex min-h-9 min-w-0 items-center justify-between gap-2">
        {s.img ? <img src={s.img} alt="" aria-hidden="true" className="h-9 w-9 shrink-0 @max-[128px]:hidden" draggable="false" />
          : <s.icon size={26} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-rose-dark @max-[128px]:hidden" />}
        <span className={cx('t-bold min-w-0 truncate leading-none tabular-nums', long ? 'text-[18px]' : 'text-[22px]', !s.num && 'opacity-25')}><CountUp value={s.num} fmt={s.fmt} reduce={reduce} /></span>
      </span>
      <span className="t-med mt-2.5 block truncate text-[15px] md:text-sm">{s.label}</span>
      <span className={cx('mt-0.5 block truncate text-[13px] md:text-xs', s.alert ? 't-med text-blush-dark' : 'text-[var(--label2)]')}>{s.sub}</span>
      {s.pct != null && (
        <span className="mt-2 block h-1 w-full shrink-0 overflow-hidden rounded-full bg-[var(--fill)]">
          <motion.span className="block h-full rounded-full bg-[var(--solid)]" initial={{ width: 0 }} animate={{ width: `${Math.min(100, s.pct)}%` }} transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
        </span>
      )}
    </Tag>
  )
}

/** Angka ringkas sebuah halaman. Ponsel: satu kartu tipis berisi kolom angka; layar lebar: ubin. Tidak tampil bila semuanya masih nol. */
export function Stats({ items, label }) {
  const phone = usePhone()
  const list = items.filter(Boolean)
  if (list.every((s) => !s.num)) return null
  if (!phone) return <section aria-label={label} className="grid grid-cols-2 gap-3 lg:grid-cols-4">{list.map((s, i) => <StatCard key={s.label} s={s} i={i} onOpen={s.onOpen} />)}</section>
  return (
    <section aria-label={label} className="flex rounded-[22px] bg-[var(--card)] py-3.5">
      {list.map((s) => {
        const Tag = s.onOpen ? 'button' : 'div'
        return (
          <Tag key={s.label} {...(s.onOpen ? { type: 'button', onClick: s.onOpen } : {})} className={cx('min-w-0 flex-1 border-l-[.5px] border-[var(--line)] px-2 text-center first:border-l-0', s.onOpen && 'cursor-pointer active:opacity-60')}>
            <span className={cx('t-bold block truncate text-[19px] leading-tight tabular-nums', s.alert && 'text-blush-dark')}>{String(s.fmt(s.num)).replace(/^Rp /, '')}</span>
            <span className="mt-0.5 line-clamp-2 text-[12px] leading-tight text-[var(--label2)]">{s.short ?? s.label}</span>
          </Tag>
        )
      })}
    </section>
  )
}

/** Ikon halaman / modul seperti ikon aplikasi di layar utama iPhone. Lencana merah hanya bila ada yang terlewat. */
export function IconTile({ icon, label, title, count, unit = 'catatan', badges = [], i = 0, reduce, onClick, className }) {
  const alert = badges.some((b) => b.tone === 'alert')
  return (
    <motion.button type="button" onClick={onClick} title={title} aria-label={`${label}${count ? `, ${count} ${unit}` : ''}${alert ? ', ada yang terlewat' : ''}`}
      initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i, 8) * 0.015, duration: 0.2, ease: 'easeOut' }} whileTap={reduce ? undefined : { scale: 0.92 }}
      className={cx('group flex min-w-0 cursor-pointer flex-col items-center gap-1.5', className)}>
      <span className="relative flex h-[62px] w-[62px] items-center justify-center rounded-[18px] bg-[var(--card)]">
        {/* diam secara default, bergerak saat disorot / difokus */}
        <img src={icon} alt="" className="h-10 w-10 group-hover:hidden group-focus-visible:hidden" draggable="false" />
        <img src={icon} alt="" className="hidden h-10 w-10 group-hover:block group-focus-visible:block" draggable="false" loading="lazy" />
        {alert && <span aria-hidden="true" className="t-bold absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-sun text-[12px] leading-none text-[#2A1E00]">!</span>}
      </span>
      <span className="w-full truncate text-center text-[12px] leading-tight">{label}</span>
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
export const InfoPill = ({ icon: Icon, children, className }) => (
  <span className={cx('t-med inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-[var(--fill)] px-3.5 py-2 text-xs text-rose-dark', className)}>
    {Icon && <Icon size={14} className="shrink-0" aria-hidden="true" />}
    <span className="truncate">{children}</span>
  </span>
)

/** Panel ringkas dengan judul kecil (gaya sama dengan CardTitle) dan isi yang bisa di-scroll */
export function Panel({ icon: Icon, img, title, tone = 'mint', right, children, className, label }) {
  return (
    <section className={cx('glass flex min-h-0 flex-col p-4', className)} aria-label={label ?? title}>
      <div className="mb-2.5 flex shrink-0 items-center gap-2">
        <h2 className="t-bold flex min-w-0 items-center gap-2 text-[17px] md:text-[15px]">
          <TitleIcon icon={Icon} img={img} tone={tone} />
          <span className="truncate">{title}</span>
        </h2>
        {right && <span className="card-action -my-1 ml-auto">{right}</span>}
      </div>
      {children}
    </section>
  )
}

export const PILL = 't-med inline-flex h-9 min-w-0 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm transition active:scale-95 md:h-8 md:px-3 md:text-xs'
export const PILL_OK = 'bg-[var(--fill)] text-rose-dark'
export const PILL_ALERT = 'bg-blush/12 text-blush-dark'

/** Baris label ringkas yang bisa digeser */
export const PillRow = ({ items }) => !items.length ? null : <div className="no-scrollbar -mx-4 flex min-w-0 items-center gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">{items}</div>

/** Daftar aktivitas: siapa melakukan apa, di modul mana, kapan. max = jumlah baris (ponsel) */
export function ActivityFeed({ items, onOpen, max }) {
  if (!items.length) return <p className="text-sm text-[var(--label2)]">Belum ada aktivitas.</p>
  return (
    <ul className="-mr-1.5 min-h-0 flex-1 overflow-y-auto pr-1.5 scrollbar-thin">
      {(max ? items.slice(0, max) : items).map((a) => {
        const m = moduleById(a.module) ?? guessModule(a.text)
        const who = USERS[a.user]?.short ?? 'Seseorang'
        return (
          <li key={a.id} className="border-t-[.5px] border-[var(--line)] first:border-t-0">
            <button type="button" disabled={!m || !onOpen} onClick={() => m && onOpen?.(m.id, pageOf(a.col))} className="flex w-full items-center gap-3 py-2.5 text-left enabled:cursor-pointer enabled:active:opacity-60 md:gap-2.5 md:py-2">
              {m ? <img src={m.icon} alt="" className="h-8 w-8 shrink-0" /> : <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--fill)] text-rose-dark"><History size={15} /></span>}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm leading-snug md:text-[13px]"><span translate="no" className="t-med">{who}</span> <span>{a.text}</span></span>
                <span className="mt-0.5 block truncate text-[13px] text-[var(--label2)] md:text-xs"><span>{m?.name ?? 'Umum'}</span> · <span>{timeAgo(a.at)}</span></span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
