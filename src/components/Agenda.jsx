/* Kalender kecil dengan titik warna per kategori agenda (dipakai di Beranda & Kalender Pra-nikah). */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AGENDA_KINDS } from '../lib/collections'
import { locale } from '../lib/i18n'
import { isoDay, fmtDate, cx } from '../lib/utils'

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
export const kindColor = (k) => (AGENDA_KINDS[k] ?? AGENDA_KINDS.other).color
export const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
export const monthEnd = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0)

/** Kelompokkan agenda per tanggal */
export const byDate = (items) => items.reduce((m, x) => { (m[x.when] ??= []).push(x); return m }, {})

export const KindDot = ({ kind, className }) => <span aria-hidden="true" className={cx('inline-block h-2 w-2 shrink-0 rounded-full', className)} style={{ background: kindColor(kind) }} />

/** Satu bulan: angka tanggal + titik bila ada agenda. onNav = tampilkan panah bulan. size 'lg' = kalender utama (tab Agenda) */
export function MiniMonth({ month, days, selected, onSelect, onNav, size = 'md', className }) {
  const y = month.getFullYear(), m = month.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const daysIn = new Date(y, m + 1, 0).getDate()
  const weeks = Math.ceil((offset + daysIn) / 7)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => { const d = i - offset + 1; return d > 0 && d <= daysIn ? isoDay(new Date(y, m, d)) : null })
  const today = isoDay(new Date())
  const lg = size === 'lg'
  const nav = 'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-rose-dark hover:bg-[var(--fill)] active:bg-[var(--fill)]'
  return (
    <div className={cx('min-w-0', className)}>
      <div className="mb-1 flex shrink-0 items-center justify-between gap-1">
        {onNav && <button type="button" onClick={() => onNav(-1)} aria-label="Bulan sebelumnya" className={nav}><ChevronLeft size={22} /></button>}
        <p className={cx('t-bold flex-1 truncate capitalize', lg ? 'text-center text-[17px]' : 'text-sm')}>{month.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</p>
        {onNav && <button type="button" onClick={() => onNav(1)} aria-label="Bulan berikutnya" className={nav}><ChevronRight size={22} /></button>}
      </div>
      <div className="grid grid-cols-7 text-center">
        {DAYS.map((d) => <span key={d} className={cx('t-med text-[var(--label2)]', lg ? 'py-1.5 text-[12px]' : 'pb-0.5 text-[10px]')}>{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const list = days[d] ?? []
          return (
            <button key={d} type="button" onClick={() => onSelect?.(d)} aria-pressed={selected === d} title={list.map((x) => x.title).join('\n') || undefined}
              aria-label={`${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}${list.length ? `, ${list.length} agenda` : ''}`} className={cx('flex cursor-pointer flex-col items-center justify-center', lg ? 'h-11' : 'h-9')}>
              <span className={cx('flex items-center justify-center rounded-full leading-none tabular-nums', lg ? 'h-8 w-8 text-[18px]' : 'h-6 w-6 text-[12px]', d === today ? 'rose-grad t-bold' : selected === d ? 't-bold bg-[var(--fill)]' : '')}>{Number(d.slice(8))}</span>
              <span className={cx('mt-0.5 h-[5px] w-[5px] rounded-full', list.length && 'bg-[var(--solid)]')} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
