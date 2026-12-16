/* Potongan antarmuka bergaya iOS yang dipakai di semua layar: kelompok daftar, baris, judul bagian, sakelar, cincin. */
import { useRef } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { Check, ChevronRight, Trash2 } from 'lucide-react'
import { usePhone } from '../lib/shell'
import { cx } from '../lib/utils'

/** Judul bagian di atas kelompok, dengan tautan opsional di kanan */
export const Section = ({ title, action, onAction, right, children, className }) => (
  <section aria-label={typeof title === 'string' ? title : undefined} className={cx('min-w-0', className)}>
    {title && (
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2 className="t-bold truncate text-xl">{title}</h2>
        {action && <button type="button" onClick={onAction} className="-my-2 shrink-0 cursor-pointer py-2 text-base text-rose-dark active:opacity-50 md:text-sm">{action}</button>}
        {right}
      </div>
    )}
    {children}
  </section>
)

export const Group = ({ children, className, ...p }) => <div className={cx('ios-group', className)} {...p}>{children}</div>

/** Satu baris daftar: ikon · judul + keterangan · nilai · panah */
export function Cell({ icon: Icon, img, lead, title, sub, value, right, onClick, danger, chevron = !!onClick && !danger, tx, className, ...p }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag {...(onClick ? { type: 'button', onClick } : {})} className={cx('cell', className)} {...p}>
      {lead ?? (img ? <img src={img} alt="" className="h-8 w-8 shrink-0" draggable="false" />
        : Icon && <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-white', danger ? 'bg-blush' : 'bg-[var(--solid)]')}><Icon size={18} strokeWidth={2} aria-hidden="true" /></span>)}
      <span className="cell-body">
        <span className="min-w-0 flex-1">
          <span translate={tx ? 'no' : undefined} className={cx('block truncate text-base leading-snug', danger && 'text-blush-dark')}>{title}</span>
          {sub && <span className="block truncate text-sm leading-snug text-[var(--label2)] md:text-[13px]">{sub}</span>}
        </span>
        {value != null && <span className="max-w-[55%] shrink-0 truncate text-base tabular-nums text-[var(--label2)]">{value}</span>}
        {right}
        {chevron && <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" className="-mr-1 shrink-0 opacity-30" />}
      </span>
    </Tag>
  )
}

/** Baris yang bisa disentuh untuk membuka, dan di ponsel digeser ke kiri untuk menghapus. Tombol & tautan di dalamnya tetap bekerja sendiri. */
export function SwipeRow({ onOpen, onDelete, children, className, as: Tag = 'li' }) {
  const phone = usePhone()
  const x = useMotionValue(0)
  const shown = useTransform(x, [-72, -20], [1, 0])
  const moved = useRef(false)
  const close = () => animate(x, 0, { type: 'spring', stiffness: 500, damping: 42 })
  const body = (
    <div className={cx('relative bg-[var(--card)]', onOpen && 'cursor-pointer', className)}
      onClick={(e) => { if (moved.current) return; if (x.get() < -10) return close(); if (onOpen && !e.target.closest('button,a,input,select,label,[role=dialog]')) onOpen() }}>{children}</div>
  )
  if (!phone || !onDelete) return <Tag className="swipe-row">{body}</Tag>
  return (
    <Tag className="swipe-row relative overflow-hidden">
      <motion.button type="button" tabIndex={-1} aria-hidden="true" style={{ opacity: shown }} onClick={() => { close(); onDelete() }} className="absolute inset-y-0 right-0 flex w-[84px] cursor-pointer flex-col items-center justify-center gap-0.5 bg-blush text-[13px] text-white"><Trash2 size={20} />Hapus</motion.button>
      <motion.div style={{ x, touchAction: 'pan-y' }} drag="x" dragDirectionLock dragConstraints={{ left: -84, right: 0 }} dragElastic={{ left: 0.25, right: 0 }} dragMomentum={false}
        onDragStart={() => { moved.current = true }}
        onDragEnd={(_, i) => { setTimeout(() => { moved.current = false }, 60); animate(x, i.offset.x < -40 || i.velocity.x < -400 ? -84 : 0, { type: 'spring', stiffness: 500, damping: 42 }) }}>{body}</motion.div>
    </Tag>
  )
}

/** Baris daftar lengkap: depan · judul + keterangan · nilai · kanan, dengan catatan di bawahnya. Tap = buka, geser kiri = hapus. */
export function ItemRow({ lead, title, tx = true, sub, value, right, done, footer, onOpen, onDelete, className }) {
  return (
    <SwipeRow onOpen={onOpen} onDelete={onDelete} className={cx('flex items-stretch gap-3 pl-4', className)}>
      {lead && <span className="flex h-[60px] shrink-0 items-center">{lead}</span>}
      <div className="row-body flex min-h-[60px] min-w-0 flex-1 flex-col justify-center py-2.5 pr-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {onOpen ? <button type="button" onClick={onOpen} translate={tx ? 'no' : undefined} className={cx('line-clamp-2 max-w-full cursor-pointer text-left text-base leading-snug', done && 'text-[var(--label2)] line-through')}>{title}</button>
              : <p translate={tx ? 'no' : undefined} className={cx('line-clamp-2 text-base leading-snug', done && 'text-[var(--label2)] line-through')}>{title}</p>}
            {sub && <p className="truncate text-sm leading-snug text-[var(--label2)] md:text-[13px]">{sub}</p>}
          </div>
          {value != null && <span className="t-med shrink-0 text-base tabular-nums">{value}</span>}
          {right}
        </div>
        {footer}
      </div>
    </SwipeRow>
  )
}

/** Pilihan / penyaring berbentuk kapsul dalam satu baris yang bisa digeser */
export const Chips = ({ options, value, onChange, children, className, label }) => (
  <div role="group" aria-label={label} className={cx('chips flex items-center gap-2', className)}>
    {children}
    {options.map((o) => {
      const { id, label: text, count } = typeof o === 'string' ? { id: o, label: o } : o
      const on = value === id
      return <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)} className={cx('t-med flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full transition', on ? 'bg-[var(--solid)] text-white' : 'bg-[var(--fill)]')}><span>{text}</span>{count != null && <span className="tabular-nums opacity-70">{count}</span>}</button>
    })}
  </div>
)

/** Deretan aksi cepat di lembar detail, seperti kartu kontak iPhone */
export const QuickActions = ({ items }) => (
  <div className="flex gap-2">
    {items.filter(Boolean).map(({ icon: I, label, onClick, href, danger }) => {
      const cls = cx('flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-[16px] bg-[var(--card)] px-1 py-2.5 text-[13px] transition active:scale-95', danger ? 'text-blush-dark' : 'text-rose-dark')
      const body = <><I size={21} strokeWidth={1.9} aria-hidden="true" /><span className="max-w-full truncate">{label}</span></>
      return href ? <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={cls}>{body}</a> : <button key={label} type="button" onClick={onClick} className={cls}>{body}</button>
    })}
  </div>
)

/** Lingkaran centang di kiri baris (area sentuh 44px) */
export const CheckDot = ({ done, onClick, label }) => (
  <button type="button" onClick={onClick} aria-label={label} aria-pressed={done} className="group -my-2 -ml-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
    <span className={cx('flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 text-white transition active:scale-90', done ? 'border-[var(--solid)] bg-[var(--solid)]' : 'border-[#C5C5CA] group-hover:border-[var(--solid)] dark:border-[#545458]')}>{done && <Check size={15} strokeWidth={3.2} aria-hidden="true" />}</span>
  </button>
)

/** Sakelar iOS polos (untuk di dalam baris) */
export const Switch = ({ checked, onChange, label }) => (
  <button type="button" role="switch" aria-checked={!!checked} aria-label={label} onClick={() => onChange(!checked)}
    className={cx('relative h-[31px] w-[51px] shrink-0 cursor-pointer rounded-full transition-colors duration-200', checked ? 'bg-[var(--solid)]' : 'bg-[var(--fill)]')}>
    <span className={cx('absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,.2)] transition-all duration-200', checked ? 'left-[22px]' : 'left-[2px]')} />
  </button>
)

/** Cincin kemajuan bertumpuk seperti Aktivitas di iPhone, dalam satu keluarga hijau */
export const RING_COLORS = ['#00A542', '#7BDF9D', '#FFC21A']
export function Rings({ items, size = 112 }) {
  const reduce = useReducedMotion()
  const w = 11, gap = 3
  return (
    <svg viewBox="0 0 112 112" width={size} height={size} className="shrink-0 -rotate-90" role="img" aria-label={items.map((x) => `${x.label} ${x.pct}%`).join(', ')}>
      {items.slice(0, 3).map((x, i) => {
        const r = 50 - i * (w + gap)
        const len = 2 * Math.PI * r
        return (
          <g key={x.label} fill="none" strokeWidth={w} stroke={RING_COLORS[i]}>
            <circle cx="56" cy="56" r={r} opacity=".16" />
            <motion.circle cx="56" cy="56" r={r} strokeLinecap="round" strokeDasharray={len} opacity={x.pct > 0 ? 1 : 0}
              initial={{ strokeDashoffset: reduce ? len * (1 - x.pct / 100) : len }} animate={{ strokeDashoffset: len * (1 - Math.min(100, x.pct) / 100) }} transition={{ duration: 1.1, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }} />
          </g>
        )
      })}
    </svg>
  )
}
