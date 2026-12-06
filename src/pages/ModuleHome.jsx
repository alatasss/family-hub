import { locale } from '../lib/i18n'
import { stillOf } from '../lib/icons'
import { isLive, isIncome, isTransfer } from '../lib/finance'
import { useMemo, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { ArrowRight, Bell, Plus, Check, BarChart3, CalendarDays, AlertCircle, History } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, CardTitle, Button, ActIcon, ProgressBar, Empty, PageHeader } from '../components/ui'
import { StatCard, PillRow, PILL, PILL_OK, PILL_ALERT, Panel, ActivityFeed, ActivityTicker, guessModule } from '../components/Dash'
import { COLLECTIONS, moduleById } from '../data/modules'
import { COL_IMG } from '../data/illus'
import { getReminders } from '../lib/collections'
import { rupiah, rupiahShort, fmtDate, cx } from '../lib/utils'
import { CollectionList, ItemForm, useCollectionStats } from './Collection'
import { ReviewStrip } from '../components/Insights'

function Tile({ col, onOpen, i = 0 }) {
  const def = COLLECTIONS[col]
  const st = useCollectionStats(col)
  const money = st.total !== null && st.count > 0
  const sub = st.count ? `${st.count} ${def.singular}${st.open ? ` · ${st.open} belum selesai` : ''}` : 'Belum ada isi'
  return <StatCard i={i} onOpen={onOpen} s={{ img: COL_IMG[col], icon: def.icon, label: def.title, num: money ? st.total : st.count, fmt: money ? rupiahShort : (n) => String(Math.round(n)), sub }} />
}

const TipBox = ({ active, payload, label }) => active && payload?.length ? (
  <div className="modal-glass px-3 py-2 text-xs"><p className="t-med mb-1">{label}</p>{payload.map((p) => <p key={p.dataKey} style={{ color: p.color }}>{p.dataKey}: {rupiah(p.value)}</p>)}</div>
) : null

function FinanceSummary() {
  const { data } = useStore()
  const s = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, name: d.toLocaleDateString(locale(), { month: 'short' }), Pemasukan: 0, Pengeluaran: 0 } })
    for (const t of data.fin_tx) { if (!isLive(t) || isTransfer(t)) continue; const m = months.find((x) => t.date?.startsWith(x.key)); if (m) m[isIncome(t) ? 'Pemasukan' : 'Pengeluaran'] += Number(t.amount) || 0 }
    const cur = months[5]
    const emergency = data.fin_accounts.filter((a) => a.kind === 'Dana Darurat')
    const efBal = emergency.reduce((x, a) => x + (Number(a.balance) || 0), 0)
    const efTarget = emergency.reduce((x, a) => x + (Number(a.target) || 0), 0)
    const savings = data.fin_accounts.filter((a) => a.kind !== 'Dana Darurat').reduce((x, a) => x + (Number(a.balance) || 0), 0) + efBal
    const debt = data.fin_debts.reduce((x, d) => x + (Number(d.remaining) || 0), 0)
    const assets = data.fin_assets.reduce((x, a) => x + (Number(a.value) || 0), 0)
    return { months, cur, efBal, efTarget, savings, debt, net: savings + assets - debt }
  }, [data])
  const hasTx = s.months.some((m) => m.Pemasukan || m.Pengeluaran)
  return (
    <>
      <Glass className="flex min-h-0 flex-col p-4 md:p-5 lg:col-span-2">
        <CardTitle img={COL_IMG.fin_tx}>Arus kas 6 bulan</CardTitle>
        <div className="mb-3 grid shrink-0 grid-cols-3 gap-3">
          {[['Pemasukan bulan ini', s.cur.Pemasukan], ['Pengeluaran bulan ini', s.cur.Pengeluaran], ['Selisih', s.cur.Pemasukan - s.cur.Pengeluaran]].map(([l, v]) => (
            <div key={l} className="glass-strong p-3"><p className="truncate text-xs opacity-70">{l}</p><p className={cx('t-bold mt-1 text-lg', l === 'Selisih' && v < 0 && 'text-rose')}>{rupiahShort(v)}</p></div>
          ))}
        </div>
        {hasTx ? (
          <div className="h-56 min-h-0 md:h-auto md:flex-1">
            <ResponsiveContainer>
              <BarChart data={s.months} barGap={3} margin={{ left: -12, right: 4 }}>
                <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'currentColor' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }} tickFormatter={(v) => (v >= 1e6 ? `${Math.round(v / 1e6)} jt` : v)} />
                <Tooltip content={<TipBox />} cursor={{ fill: 'rgba(255,139,148,0.06)' }} />
                <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
                <Bar dataKey="Pemasukan" fill="#A8E6CF" radius={[6, 6, 0, 0]} barSize={14} />
                <Bar dataKey="Pengeluaran" fill="#FF8B94" radius={[6, 6, 0, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <div className="flex flex-1 items-center justify-center"><Empty icon={BarChart3} title="Belum ada grafik" text="Muncul setelah transaksi pertama dicatat." /></div>}
      </Glass>
      <Glass className="fit-scroll p-4 md:p-5">
        <CardTitle img={COL_IMG.fin_insurance}>Kesehatan keuangan</CardTitle>
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex justify-between text-sm"><span>Dana darurat</span><span className="t-med">{rupiahShort(s.efBal)}{s.efTarget ? ` / ${rupiahShort(s.efTarget)}` : ''}</span></div>
            <ProgressBar value={s.efTarget ? (s.efBal / s.efTarget) * 100 : 0} />
          </div>
          <div className="flex justify-between text-sm"><span>Sisa cicilan</span><span className="t-med">{rupiahShort(s.debt)}</span></div>
          <div className="flex justify-between text-sm"><span>Kekayaan bersih</span><span className="t-med">{rupiahShort(s.net)}</span></div>
          <div className="tone-pink tone-bg rounded-xl p-3 text-sm">
            <p className="t-med tone-fg">Perkiraan zakat mal: {rupiah(Math.round(s.savings * 0.025))}</p>
            <p className="mt-1 text-xs opacity-80">2,5% dari tabungan, bila mencapai nisab (85 g emas) &amp; haul 1 tahun.</p>
          </div>
        </div>
      </Glass>
    </>
  )
}

export default function ModuleHome({ moduleId, setPage, onReports }) {
  const { data } = useStore()
  const mod = moduleById(moduleId)
  const [adding, setAdding] = useState(null)
  const reminders = getReminders(data, { modules: [moduleId], days: 30 })
  const first = mod.cols[0]
  const n = Math.max(mod.cols.length, 4)
  const reduce = useReducedMotion()
  // aktivitas khusus modul ini (catatan lama tanpa modul ditebak dari teksnya)
  const activity = (data.activity ?? []).filter((a) => (a.module ?? guessModule(a.text)?.id) === moduleId).slice(0, 40)
  const openAct = (_, p) => setPage(p && COLLECTIONS[p] ? p : 'home')
  // info seperti notifikasi (sama dengan Beranda): terlewat + 2 pengingat terdekat; kosong = tanpa badge
  const late = reminders.filter((r) => r.overdue)
  const pills = [
    late.length > 0 && (
      <button key="late" type="button" onClick={() => setPage(late[0].col)} title={late.map((r) => r.title).join(', ')} className={cx(PILL, PILL_ALERT)}>
        <AlertCircle size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">{late.length} terlewat</span>
      </button>
    ),
    ...reminders.filter((r) => !r.overdue).slice(0, 2).map((r) => (
      <button key={r.col + r.id} type="button" onClick={() => setPage(r.col)} title={r.label} className={cx(PILL, PILL_OK, 'max-w-[15rem]')}>
        <CalendarDays size={14} className="shrink-0" aria-hidden="true" />
        <span translate="no" className="truncate">{r.title}</span><span className="shrink-0 opacity-75">· {fmtDate(r.when, { day: 'numeric', month: 'short' })}</span>
      </button>
    )),
  ].filter(Boolean)
  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      {/* di ponsel nama modul sudah ada di header atas, jadi judul halaman = "Ringkasan" seperti halaman lain */}
      <PageHeader img={mod.icon} title={<><span className="md:hidden">Ringkasan</span><span className="max-md:hidden">{mod.name}</span></>}
        info={pills.length ? <PillRow items={pills} reduce={reduce} /> : null}
        actions={<>
          {/* halaman khusus modul (mis. permainan Tangkap Kata) jadi tombol ikon, seragam dengan aksi lain */}
          {mod.pages?.map((pg) => <Button key={pg.id} variant="ghost" icon={pg.icon} onClick={() => setPage(pg.id)}>{pg.label}</Button>)}
          <Button icon={Plus} onClick={() => setAdding(first)}>Tambah {COLLECTIONS[first].singular}</Button>
        </>} />

      <ReviewStrip moduleId={moduleId} onOpen={onReports} />


      <section aria-label="Ringkasan" className="grid shrink-0 grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3 lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ '--n': n }}>
        {mod.cols.map((c, i) => <Tile key={c} i={i} col={c} onOpen={() => setPage(c)} />)}
      </section>

      <div className={cx('fit-fill grid gap-4', moduleId === 'finance' ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
        {moduleId === 'finance' ? <FinanceSummary /> : (
          <Glass className="flex min-h-0 flex-col p-4 md:p-5 lg:col-span-2">
            <CardTitle img={COL_IMG[first]} right={<ActIcon icon={ArrowRight} label="Lihat semua" onClick={() => setPage(first)} />}>{COLLECTIONS[first].title}</CardTitle>
            {(data[first] ?? []).length === 0
              ? <div className="flex flex-1 items-center justify-center"><Empty img={COL_IMG[first]} title={`Belum ada ${COLLECTIONS[first].singular}`} text={COLLECTIONS[first].empty} action={<Button size="sm" icon={Plus} onClick={() => setAdding(first)}>Tambah</Button>} /></div>
              : <div className="fit-scroll -mr-1 pr-1"><CollectionList col={first} onEdit={(it) => setAdding({ col: first, it })} /></div>}
          </Glass>
        )}
        {/* kolom kanan sama dengan Beranda: pengingat di atas, aktivitas modul di bawah */}
        <div className="grid min-h-0 content-start gap-4 md:content-stretch md:grid-rows-[3fr_2fr]">
          <Glass className="flex min-h-0 flex-col p-4 md:p-5">
            <CardTitle icon={Bell}>Pengingat 30 hari</CardTitle>
            {reminders.length === 0 ? <div className="flex flex-1 items-center justify-center"><Empty icon={Check} title="Tidak ada yang mendesak" /></div> : (
              <ul className="fit-scroll -mr-1 space-y-2 pr-1">
                {reminders.map((r) => (
                  <li key={r.col + r.id}>
                    <button onClick={() => setPage(r.col)} className="glass-strong flex w-full cursor-pointer items-center gap-3 p-3 text-left hover:border-rose/40">
                      <img src={stillOf(COL_IMG[r.col])} alt="" className="h-8 w-8 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p translate="no" className="truncate text-sm">{r.title}</p>
                        <p className="truncate text-xs opacity-65">{r.overdue ? 'Terlewat · ' : ''}{r.label}</p>
                      </div>
                      <span className={cx('t-med shrink-0 rounded-full px-2 py-0.5 text-[11px]', r.overdue ? 'bg-blush-dark text-white' : 'bg-rose/10 text-rose-dark')}>{fmtDate(r.when, { day: 'numeric', month: 'short' })}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Glass>
          <Panel icon={History} title="Aktivitas terbaru" tone="mint" className="md:max-h-none">
            <div className="hidden min-h-0 flex-1 flex-col md:flex"><ActivityFeed items={activity} reduce={reduce} onOpen={openAct} /></div>
            <ActivityTicker className="md:hidden" items={activity} reduce={reduce} onOpen={openAct} />
          </Panel>
        </div>
      </div>
      {adding && (typeof adding === 'string'
        ? <ItemForm col={adding} onClose={() => setAdding(null)} />
        : <ItemForm col={adding.col} initial={adding.it} onClose={() => setAdding(null)} />)}
    </div>
  )
}
