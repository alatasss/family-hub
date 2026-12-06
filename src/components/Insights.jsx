/* Tampilan ulasan: daftar ulasan, kisi angka, dan strip "Ulasan" di setiap halaman ringkasan. */
import { useMemo, useState } from 'react'
import { TriangleAlert, AlertCircle, CircleCheck, Info, TrendingUp, TrendingDown, ChevronDown, FileText } from 'lucide-react'
import { useStore } from '../store/store'
import { moduleReview, periodOf, TONE, fmtMetric } from '../lib/insights'
import { cx } from '../lib/utils'
import { useCollapse } from './ui'

const TONE_ICON = { alert: TriangleAlert, warn: AlertCircle, good: CircleCheck, info: Info }

export function InsightList({ items, empty = 'Tidak ada catatan khusus.', className }) {
  if (!items.length) return <p className={cx('text-sm opacity-60', className)}>{empty}</p>
  return (
    <ul className={cx('space-y-2', className)}>
      {items.map((x, i) => {
        const Icon = TONE_ICON[x.tone]
        return (
          <li key={i} className="flex items-start gap-2.5 text-sm leading-snug">
            <Icon size={16} className="mt-0.5 shrink-0" style={{ color: TONE[x.tone].color }} aria-label={TONE[x.tone].label} />
            <span>{x.text}</span>
          </li>
        )
      })}
    </ul>
  )
}

export function MetricGrid({ metrics }) {
  if (!metrics.length) return null
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3 xl:grid-cols-4">
      {metrics.map((m) => (
        <div key={m.label} className="min-w-0">
          <dt className="flex min-w-0 items-center gap-1.5 text-xs"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose" /><span className="truncate opacity-65">{m.label}</span></dt>
          <dd className="t-bold mt-0.5 truncate pl-3 text-base">{fmtMetric(m)}</dd>
          {m.delta && (
            <dd className={cx('mt-0.5 ml-3 inline-flex items-center gap-1 text-[11px]', m.delta.good ? 'text-[#3E9C78]' : 'text-rose-dark')} title={`dibanding ${m.delta.prevLabel}`}>
              {m.delta.pct > 0 ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
              {Math.round(Math.abs(m.delta.pct) * 100)}% <span className="opacity-70">vs {m.delta.prevLabel}</span>
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}

const RANGES = [['week', 'Minggu'], ['month', 'Bulan'], ['year', 'Tahun']]

/** Strip ulasan di halaman ringkasan modul */
export function ReviewStrip({ moduleId, onOpen }) {
  const { data } = useStore()
  const [kind, setKind] = useState('month')
  const [open, toggle] = useCollapse('review-strip', { phoneOpen: false })
  const r = useMemo(() => moduleReview(data, moduleId, periodOf(kind)), [data, moduleId, kind])
  const top = r.insights.slice(0, 3)
  const more = r.insights.length - top.length
  return (
    <section aria-label="Ulasan" className="glass shrink-0 p-3.5 sm:p-4">
      <div className={cx('flex items-center gap-2 sm:gap-3', open && 'mb-3')}>
        <h2 className="text-sm">
          <button type="button" onClick={toggle} aria-expanded={open} className="t-bold inline-flex cursor-pointer items-center gap-1">
            Ulasan <ChevronDown size={15} aria-hidden="true" className={cx('opacity-50 transition-transform', open && 'rotate-180')} />
          </button>
        </h2>
        <div role="tablist" aria-label="Periode ulasan" className="flex shrink-0 rounded-lg bg-charcoal/5 p-0.5 dark:bg-white/8">
          {RANGES.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
              className={cx('t-med cursor-pointer rounded-md px-2.5 py-1 text-[11px] transition', kind === k ? 'bg-white text-rose-dark shadow-sm dark:bg-white/15 dark:text-white' : 'opacity-60 hover:opacity-100')}>{l}</button>
          ))}
        </div>
        <span className="flex min-w-0 gap-1.5 overflow-hidden text-[11px]">
          {['alert', 'warn', 'good'].map((t) => {
            const n = r.insights.filter((x) => x.tone === t).length
            return n ? <span key={t} title={TONE[t].label} className="t-med flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 tabular-nums" style={{ background: `${TONE[t].color}1f`, color: TONE[t].color }}>{n}<span className="sr-only"> {TONE[t].label.toLowerCase()}</span></span> : null
          })}
        </span>
        <button type="button" onClick={() => onOpen?.(kind)} aria-label="Laporan lengkap" title="Laporan lengkap"
          className="-my-1 ml-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-rose/10 text-rose-dark transition hover:scale-110 dark:text-[#7FD3B0]">
          <FileText size={18} aria-hidden="true" />
        </button>
      </div>
      {open && (top.length ? (
        <div className="grid gap-x-6 gap-y-2 md:grid-cols-3">
          {top.map((x, i) => <InsightList key={i} items={[x]} />)}
        </div>
      ) : <p className="text-sm opacity-60">Belum ada ulasan untuk periode ini. Ulasan muncul otomatis setelah ada catatan.</p>)}
      {open && more > 0 && <p className="mt-2 text-[11px] opacity-60">+{more} ulasan lain di laporan lengkap</p>}
    </section>
  )
}
