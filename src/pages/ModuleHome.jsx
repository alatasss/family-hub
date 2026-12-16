/* Ringkasan modul: ubin per halaman, isi utama, pengingat, ulasan, lalu aktivitas. Modul yang masih kosong menampilkan ajakan mulai. */
import { useMemo, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Plus } from 'lucide-react'
import { useStore } from '../store/store'
import { Button, ProgressBar, PageHeader } from '../components/ui'
import { StatCard, ActivityFeed, guessModule } from '../components/Dash'
import { Section, Group, Cell } from '../components/ios'
import { ReviewStrip } from '../components/Insights'
import { COLLECTIONS, moduleById } from '../data/modules'
import { COL_IMG } from '../data/illus'
import { getReminders } from '../lib/collections'
import { isLive, isIncome, isTransfer } from '../lib/finance'
import { locale } from '../lib/i18n'
import { usePhone } from '../lib/shell'
import { rupiah, rupiahShort, cx } from '../lib/utils'
import { CollectionList, ItemForm, useCollectionStats } from './Collection'
import { AgendaRow } from './World'

function Tile({ col, onOpen, i = 0, reduce }) {
  const def = COLLECTIONS[col]
  const st = useCollectionStats(col)
  const money = st.total !== null && st.count > 0
  const sub = st.count ? (st.open ? `${st.open} belum selesai` : `${st.count} ${def.singular}`) : 'Belum ada isi'
  return <StatCard i={i} reduce={reduce} onOpen={onOpen} s={{ img: COL_IMG[col], icon: def.icon, label: def.title, num: money ? st.total : st.count, fmt: money ? rupiahShort : (n) => String(Math.round(n)), sub }} />
}

const TipBox = ({ active, payload, label }) => active && payload?.length ? (
  <div className="rounded-[14px] bg-black px-3 py-2 text-xs text-white"><p className="t-med mb-1">{label}</p>{payload.map((p) => <p key={p.dataKey} className="tabular-nums"><span>{p.dataKey}</span> {rupiah(p.value)}</p>)}</div>
) : null

function FinanceSummary({ setPage }) {
  const { data } = useStore()
  const s = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, name: d.toLocaleDateString(locale(), { month: 'short' }), Pemasukan: 0, Pengeluaran: 0 } })
    for (const t of data.fin_tx) { if (!isLive(t) || isTransfer(t)) continue; const m = months.find((x) => t.date?.startsWith(x.key)); if (m) m[isIncome(t) ? 'Pemasukan' : 'Pengeluaran'] += Number(t.amount) || 0 }
    const cur = months[5]
    const sum = (list, k) => list.reduce((x, a) => x + (Number(a[k]) || 0), 0)
    const emergency = data.fin_accounts.filter((a) => a.kind === 'Dana Darurat')
    const savings = sum(data.fin_accounts, 'balance')
    const debt = sum(data.fin_debts, 'remaining')
    return { months, cur, efBal: sum(emergency, 'balance'), efTarget: sum(emergency, 'target'), savings, debt, net: savings + sum(data.fin_assets, 'value') - debt }
  }, [data])
  const hasTx = s.months.some((m) => m.Pemasukan || m.Pengeluaran)
  const diff = s.cur.Pemasukan - s.cur.Pengeluaran
  return (
    <>
      <Section title="Arus kas 6 bulan" action="Semua" onAction={() => setPage('fin_tx')}>
        <div className="rounded-[26px] bg-[var(--card)] p-4">
          <p className="text-sm text-[var(--label2)]">Selisih bulan ini</p>
          <p className={cx('t-bold text-[28px] leading-tight tabular-nums', diff < 0 && 'text-blush-dark')}>{rupiahShort(diff)}</p>
          <div className="mt-3 flex gap-6">
            {[['Pemasukan', s.cur.Pemasukan, 'var(--ac)'], ['Pengeluaran', s.cur.Pengeluaran, 'var(--soft)']].map(([l, v, c]) => (
              <p key={l} className="min-w-0"><span className="flex items-center gap-1.5 text-[13px] text-[var(--label2)]"><i className="h-2 w-2 rounded-full" style={{ background: c }} /><span>{l}</span></span><span className="t-med text-[17px] tabular-nums md:text-[15px]">{rupiahShort(v)}</span></p>
            ))}
          </div>
          {hasTx && (
            <div className="mt-3 h-48 md:h-56">
              <ResponsiveContainer>
                <BarChart data={s.months} barGap={3} margin={{ left: -16, right: 0, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'currentColor', opacity: 0.7 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }} tickFormatter={(v) => (v >= 1e6 ? `${Math.round(v / 1e6)} jt` : v)} />
                  <Tooltip content={<TipBox />} cursor={{ fill: 'var(--fill)' }} />
                  <Bar dataKey="Pemasukan" fill="var(--ac)" radius={[5, 5, 0, 0]} barSize={13} />
                  <Bar dataKey="Pengeluaran" fill="var(--soft)" radius={[5, 5, 0, 0]} barSize={13} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </Section>
      <Section title="Kesehatan keuangan">
        <Group>
          <div className="px-4 pb-4 pt-3.5">
            <div className="mb-2 flex justify-between gap-3 text-base"><span>Dana darurat</span><span className="tabular-nums text-[var(--label2)]">{rupiahShort(s.efBal)}{s.efTarget ? ` / ${rupiahShort(s.efTarget)}` : ''}</span></div>
            <ProgressBar value={s.efTarget ? (s.efBal / s.efTarget) * 100 : 0} />
          </div>
          <Cell title="Sisa cicilan" value={rupiahShort(s.debt)} onClick={() => setPage('fin_debts')} />
          <Cell title="Kekayaan bersih" value={rupiahShort(s.net)} />
          <Cell title="Perkiraan zakat mal" value={rupiahShort(Math.round(s.savings * 0.025))} onClick={() => setPage('fin_zis')} />
        </Group>
        <p className="mt-2 px-4 text-[13px] leading-snug text-[var(--label2)]">Zakat mal 2,5% dari tabungan, bila mencapai nisab (85 g emas) &amp; haul 1 tahun.</p>
      </Section>
    </>
  )
}

export default function ModuleHome({ moduleId, setPage, onReports }) {
  const { data } = useStore()
  const mod = moduleById(moduleId)
  const reduce = useReducedMotion()
  const phone = usePhone()
  const [adding, setAdding] = useState(null)
  const reminders = getReminders(data, { modules: [moduleId], days: 30 })
  const first = mod.cols[0]
  const def = COLLECTIONS[first]
  const list = data[first] ?? []
  // aktivitas khusus modul ini (catatan lama tanpa modul ditebak dari teksnya)
  const activity = (data.activity ?? []).filter((a) => (a.module ?? guessModule(a.text)?.id) === moduleId).slice(0, 40)
  const openAct = (_, p) => setPage(p && COLLECTIONS[p] ? p : 'home')

  const blank = moduleId !== 'finance' && mod.cols.every((c) => !(data[c] ?? []).length)

  const tiles = mod.cols.length > 1 && (
    <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {mod.cols.map((c, i) => <Tile key={c} i={i} col={c} reduce={reduce} onOpen={() => setPage(c)} />)}
    </section>
  )
  // modul yang masih kosong: satu ajakan dan daftar hal yang bisa mulai diisi, bukan deretan angka nol
  const start = (
    <div className="mx-auto w-full max-w-2xl">
      <div className="rounded-[26px] bg-[var(--solid)] px-6 pb-7 pt-6 text-center text-white">
        <img src={mod.icon} alt="" className="mx-auto h-28 w-28 on-light rounded-[30px] bg-white p-4" draggable="false" />
        <p className="t-bold mt-4 text-2xl leading-tight">{mod.desc}</p>
        <p className="mt-1.5 text-[15px] text-white/75">Mulai dari salah satu, isi sedikit demi sedikit.</p>
      </div>
      <Group className="mt-3">
        {mod.pages?.map((p) => <Cell key={p.id} img={COL_IMG[p.id]} title={p.label} onClick={() => setPage(p.id)} />)}
        {mod.cols.map((c) => <Cell key={c} img={COL_IMG[c]} title={COLLECTIONS[c].title} sub={COLLECTIONS[c].empty} onClick={() => setAdding(c)} chevron={false} right={<Plus size={20} strokeWidth={2.2} className="shrink-0 text-rose-dark" aria-hidden="true" />} />)}
      </Group>
    </div>
  )
  const main = moduleId === 'finance' ? <FinanceSummary setPage={setPage} /> : list.length > 0 && (
    <Section title={def.title} action={list.length > 4 ? 'Semua' : undefined} onAction={() => setPage(first)}><CollectionList col={first} limit={phone ? 4 : 8} onEdit={(it) => setAdding({ col: first, it })} /></Section>
  )
  const soon = reminders.length > 0 && (
    <Section title="Pengingat 30 hari"><Group>{reminders.slice(0, phone ? 4 : 8).map((r) => <AgendaRow key={r.col + r.id + r.when} r={r} onOpen={() => setPage(r.col)} />)}</Group></Section>
  )
  const review = <ReviewStrip moduleId={moduleId} onOpen={onReports} />
  const feed = activity.length > 0 && (
    <Section title="Aktivitas terbaru"><div className="rounded-[22px] bg-[var(--card)] px-4 py-1.5"><ActivityFeed items={activity} max={phone ? 3 : 8} onOpen={openAct} /></div></Section>
  )
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={mod.name} actions={<Button icon={Plus} onClick={() => setAdding(first)}>Tambah {def.singular}</Button>} />
      {blank ? start : phone ? <div className="grid gap-7">{moduleId === 'finance' ? <>{main}{soon}{tiles}</> : <>{tiles}{soon}{main}</>}{review}{feed}</div> : (
        <div className="grid items-start gap-6 pb-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid gap-6">{moduleId === 'finance' ? <>{main}{tiles}</> : <>{tiles}{main}</>}</div>
          <div className="grid gap-6">{soon}{review}{feed}</div>
        </div>
      )}
      {adding && (typeof adding === 'string'
        ? <ItemForm col={adding} onClose={() => setAdding(null)} />
        : <ItemForm col={adding.col} initial={adding.it} onClose={() => setAdding(null)} />)}
    </div>
  )
}
