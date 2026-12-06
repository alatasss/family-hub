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

/** Keterangan warna; hanya kategori yang muncul */
export function KindLegend({ items, className }) {
  const kinds = Object.keys(AGENDA_KINDS).filter((k) => items.some((x) => x.kind === k))
  if (!kinds.length) return null
  return (
    <div className={cx('flex flex-wrap gap-x-3 gap-y-1 text-[11px] opacity-80', className)}>
      {kinds.map((k) => <span key={k} className="flex items-center gap-1.5"><KindDot kind={k} />{AGENDA_KINDS[k].label}</span>)}
    </div>
  )
}

/** Satu bulan ringkas: angka tanggal + titik warna. onNav = tampilkan panah bulan. fill = baris tanggal mengisi tinggi yang tersedia */
export function MiniMonth({ month, days, selected, onSelect, onNav, size = 'md', fill, className }) {
  const y = month.getFullYear(), m = month.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const daysIn = new Date(y, m + 1, 0).getDate()
  const weeks = Math.ceil((offset + daysIn) / 7)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => { const d = i - offset + 1; return d > 0 && d <= daysIn ? isoDay(new Date(y, m, d)) : null })
  const today = isoDay(new Date())
  const sm = size === 'sm'
  return (
    <div className={cx('min-w-0', fill && 'flex min-h-0 flex-col', className)}>
      <div className="mb-1 flex shrink-0 items-center justify-between gap-1">
        {onNav && <button type="button" onClick={() => onNav(-1)} aria-label="Bulan sebelumnya" className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-rose/10"><ChevronLeft size={15} /></button>}
        <p className={cx('t-bold flex-1 truncate capitalize', onNav ? 'text-center text-[13px]' : 'text-xs')}>{month.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</p>
        {onNav && <button type="button" onClick={() => onNav(1)} aria-label="Bulan berikutnya" className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg hover:bg-rose/10"><ChevronRight size={15} /></button>}
      </div>
      <div className={cx('grid grid-cols-7 text-center', fill && 'min-h-0 flex-1')} style={fill ? { gridTemplateRows: `auto repeat(${weeks}, minmax(0, 1fr))` } : undefined}>
        {DAYS.map((d) => <span key={d} className="t-med pb-0.5 text-[9px] uppercase tracking-wide opacity-50">{d.slice(0, sm ? 1 : 3)}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const list = days[d] ?? []
          const kinds = [...new Set(list.map((x) => x.kind))].slice(0, 3)
          const label = `${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}${list.length ? `, ${list.length} agenda` : ''}`
          return (
            <button key={d} type="button" onClick={() => onSelect?.(d)} aria-label={label} aria-pressed={selected === d} title={list.map((x) => x.title).join('\n') || undefined}
              className={cx('relative flex cursor-pointer flex-col items-center justify-center rounded-lg transition', fill ? 'min-h-[26px] md:min-h-[20px]' : sm ? 'h-7' : 'h-8', selected === d ? 'bg-rose/12 ring-1 ring-rose/50' : 'hover:bg-rose/6')}>
              <span className={cx('flex items-center justify-center rounded-full leading-none tabular-nums', sm ? 'h-[18px] w-[18px] text-[10px]' : 'h-5 w-5 text-[11px]', d === today ? 'rose-grad t-bold' : list.length ? 't-bold' : 'opacity-75')}>{Number(d.slice(8))}</span>
              <span className="flex h-[5px] gap-[2px]">{kinds.map((k) => <span key={k} className="h-[5px] w-[5px] rounded-full" style={{ background: kindColor(k) }} />)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
