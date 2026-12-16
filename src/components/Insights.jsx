/* Tampilan ulasan: daftar ulasan, kisi angka, dan strip "Ulasan" di setiap halaman ringkasan. */
import { useMemo, useState } from 'react'
import { TriangleAlert, AlertCircle, CircleCheck, Info, TrendingUp, TrendingDown } from 'lucide-react'
import { useStore } from '../store/store'
import { moduleReview, periodOf, TONE, fmtMetric } from '../lib/insights'
import { cx } from '../lib/utils'
import { Section } from './ios'

const TONE_ICON = { alert: TriangleAlert, warn: AlertCircle, good: CircleCheck, info: Info }

export function InsightList({ items, empty = 'Tidak ada catatan khusus.', className }) {
  if (!items.length) return <p className={cx('text-sm opacity-65', className)}>{empty}</p>
  return (
    <ul className={cx('space-y-2', className)}>
      {items.map((x, i) => {
        const Icon = TONE_ICON[x.tone]
        return (
          <li key={i} className="flex items-start gap-2.5 text-sm leading-snug">
            <Icon size={16} className={cx('mt-0.5 shrink-0', x.tone === 'alert' ? 'text-blush-dark' : x.tone === 'good' ? 'text-rose-dark' : 'text-[var(--label2)]')} aria-label={TONE[x.tone].label} />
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
          <dt className="truncate text-[13px] text-[var(--label2)]">{m.label}</dt>
          <dd className="t-bold truncate text-[17px] tabular-nums">{fmtMetric(m)}</dd>
          {m.delta && (
            <dd className={cx('inline-flex items-center gap-1 text-[12px]', m.delta.good ? 'text-rose-dark' : 'text-[var(--label2)]')} title={`dibanding ${m.delta.prevLabel}`}>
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

/** Ulasan di halaman ringkasan modul: pilih rentang, baca paling banyak tiga catatan, sisanya di laporan */
export function ReviewStrip({ moduleId, onOpen }) {
  const { data } = useStore()
  const [kind, setKind] = useState('month')
  const r = useMemo(() => moduleReview(data, moduleId, periodOf(kind)), [data, moduleId, kind])
  return (
    <Section title="Ulasan" action="Laporan" onAction={() => onOpen?.(kind)}>
      <div className="rounded-[22px] bg-[var(--card)] p-4">
        <div role="tablist" aria-label="Periode ulasan" className="mb-3.5 flex">
          {RANGES.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className="t-med h-8 flex-1 cursor-pointer text-sm md:text-[13px]">{l}</button>)}
        </div>
        <InsightList items={r.insights.slice(0, 3)} empty="Belum ada ulasan untuk periode ini." />
      </div>
    </Section>
  )
}
