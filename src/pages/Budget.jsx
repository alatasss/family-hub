import { useMemo, useState } from 'react'
import { ReviewBadge } from '../components/Review'
import { isOpen } from '../lib/approval'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { Wallet, Plus, AlertTriangle, PieChart as PieIcon, BarChart3, Receipt, Settings2, Pencil, Landmark, PiggyBank, HandCoins } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, CardTitle, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, ProgressBar, IconBadge } from '../components/ui'
import { StatCard } from '../components/Dash'
import { BUDGET_CATEGORIES, CHART_COLORS, categoryName, CATEGORY_ICON, USERS } from '../data/constants'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

const TipBox = ({ active, payload, label }) => active && payload?.length ? (
  <div className="glass-strong px-3 py-2 text-xs shadow-lg">
    <p className="t-med mb-1">{label ?? payload[0].name}</p>
    {payload.map((p) => <p key={p.dataKey ?? p.name} style={{ color: p.color ?? p.payload.fill }}>{p.dataKey === 'Realisasi' || p.dataKey === 'Rencana' ? p.dataKey + ': ' : ''}{rupiah(p.value)}</p>)}
  </div>
) : null

function TxForm({ initial, onClose }) {
  const { add, update, remove, toast, user } = useStore()
  const [f, setF] = useState(initial?.id ? (initial.review?.action === 'update' && isOpen(initial.review) ? { ...initial, ...initial.review.proposed } : initial) : { title: '', category: 'venue', amount: '', payer: user, status: 'DP', date: addDays(0) })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.title || !Number(f.amount)) return toast('Isi keterangan dan nominal', 'warn')
    const rec = { ...f, amount: Number(f.amount) }
    if (initial?.id) { update('transactions', f.id, rec, `mengubah transaksi '${f.title}'`); toast('Transaksi disimpan') }
    else { add('transactions', rec, `mencatat pembayaran ${rupiah(rec.amount)} untuk ${f.title}`); toast('Transaksi dicatat') }
    onClose()
  }
  return (
    <Modal img={IMG.budget} open onClose={onClose} title={initial?.id ? 'Ubah Transaksi' : 'Catat Transaksi'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Keterangan"><input className="input" value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Nominal (Rp)"><input type="number" min="0" className="input" value={f.amount} onChange={set('amount')} /></Field>
          <Field label="Status"><select className="input" value={f.status} onChange={set('status')}><option>DP</option><option>Lunas</option></select></Field>
          <Field label="Tanggal"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        </div>
        <Field label="Dibayar oleh"><WhoSelect value={f.payer} onChange={set('payer')} allowBoth={false} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { if (remove('transactions', f.id, `menghapus transaksi '${f.title}'`)) toast('Transaksi dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

function AllocForm({ onClose }) {
  const { data, setPath, toast } = useStore()
  const [total, setTotal] = useState(data.budget.total)
  const [al, setAl] = useState(data.budget.allocations)
  const sum = Object.values(al).reduce((s, v) => s + Number(v || 0), 0)
  const submit = (e) => {
    e.preventDefault()
    setPath('budget', { total: Number(total), allocations: Object.fromEntries(Object.entries(al).map(([k, v]) => [k, Number(v || 0)])) }, 'memperbarui alokasi anggaran')
    toast('Anggaran disimpan'); onClose()
  }
  return (
    <Modal img={IMG.budget} open onClose={onClose} title="Atur Anggaran" wide>
      <form onSubmit={submit}>
        <Field label="Total anggaran (Rp)"><input type="number" className="input t-bold" value={total} onChange={(e) => setTotal(e.target.value)} /></Field>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {BUDGET_CATEGORIES.map((c) => (
            <Field key={c.id} label={c.name}><input type="number" min="0" className="input" value={al[c.id] ?? 0} onChange={(e) => setAl({ ...al, [c.id]: e.target.value })} /></Field>
          ))}
        </div>
        <p className={cx('t-med mt-4 text-xs', sum > total ? 'text-rose-dark' : 'opacity-70')}>
          Teralokasi {rupiah(sum)} dari {rupiah(total)} {sum > total ? '· melebihi total!' : `· sisa ${rupiah(total - sum)}`}
        </p>
        <FormActions onCancel={onClose} />
      </form>
    </Modal>
  )
}

export default function Budget() {
  const { data } = useStore()
  const [tx, setTx] = useState(null)
  const [alloc, setAlloc] = useState(false)
  const [filter, setFilter] = useState('semua')
  const { budget, transactions } = data

  const rows = useMemo(() => BUDGET_CATEGORIES.map((c, i) => {
    const spent = transactions.filter((t) => t.category === c.id).reduce((s, t) => s + Number(t.amount), 0)
    const plan = Number(budget.allocations[c.id] || 0)
    return { ...c, plan, spent, over: spent > plan, pct: plan ? (spent / plan) * 100 : spent ? 100 : 0, color: CHART_COLORS[i] }
  }), [budget, transactions])
  const spent = rows.reduce((s, r) => s + r.spent, 0)
  const overs = rows.filter((r) => r.over)
  const byPayer = ['p1', 'p2'].map((w) => transactions.filter((t) => t.payer === w).reduce((s, t) => s + Number(t.amount), 0))
  const list = transactions.filter((t) => filter === 'semua' || t.category === filter).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.budget} icon={Wallet} title="Anggaran" subtitle="Rencana vs realisasi"
        actions={<><Button variant="ghost" icon={Settings2} onClick={() => setAlloc(true)}>Atur Anggaran</Button><Button icon={Plus} onClick={() => setTx({})}>Catat Transaksi</Button></>} />

      <section aria-label="Ringkasan anggaran" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { img: STILL.finance, icon: Landmark, label: 'Total anggaran', num: budget.total, fmt: rupiahShort, sub: budget.total ? 'Rencana keseluruhan' : 'Belum diatur' },
          { img: STILL.budget, icon: Wallet, label: 'Terpakai', num: spent, fmt: rupiahShort, sub: budget.total ? `${Math.round((spent / budget.total) * 100)}% dari anggaran` : 'Atur total dulu', pct: budget.total ? Math.min(100, (spent / budget.total) * 100) : 0 },
          { img: STILL.vault, icon: PiggyBank, label: 'Sisa', num: budget.total - spent, fmt: rupiahShort, sub: budget.total - spent < 0 ? 'Melebihi anggaran' : 'Masih aman', alert: budget.total - spent < 0 },
          { img: STILL.couple, icon: HandCoins, label: 'Kontribusi', num: spent, fmt: rupiahShort, sub: `${USERS.p1.short} ${rupiahShort(byPayer[0])} · ${USERS.p2.short} ${rupiahShort(byPayer[1])}`, pct: spent ? (byPayer[0] / spent) * 100 : 0 },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>

      {overs.length > 0 && (
        <div className="flex shrink-0 items-start gap-3 rounded-2xl bg-rose/10 p-3 ring-1 ring-rose/25" role="alert">
          <IconBadge icon={AlertTriangle} size={32} color="#D95F6B" />
          <div className="min-w-0">
            <p className="t-bold text-sm text-rose-dark">Ada kategori yang melebihi anggaran</p>
            <p className="mt-0.5 text-xs opacity-75">{overs.map((o) => `${o.name} (+${rupiah(o.spent - o.plan)})`).join(', ')}</p>
          </div>
        </div>
      )}

      <div className="fit-fill grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Kolom 1: alokasi + per kategori */}
        <div className="flex min-h-0 flex-col gap-4">
          <Glass className="shrink-0 p-4">
            <CardTitle icon={PieIcon} right={<button onClick={() => setAlloc(true)} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Atur</button>}>Alokasi anggaran</CardTitle>
            {!rows.some((r) => r.plan) ? <p className="text-xs opacity-65">Alokasi belum diatur. Tentukan total & pembagian per kategori.</p> : (
              <div className="flex items-center gap-3">
                <div className="relative h-32 w-32 shrink-0">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={rows.filter((r) => r.plan)} dataKey="plan" nameKey="name" innerRadius="62%" outerRadius="95%" paddingAngle={2} stroke="none" animationDuration={600}>
                        {rows.filter((r) => r.plan).map((r) => <Cell key={r.id} fill={r.color} />)}
                      </Pie>
                      <Tooltip content={<TipBox />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><p className="text-[10px] opacity-60">Total</p><p className="t-bold text-sm">{rupiahShort(budget.total)}</p></div>
                </div>
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-1 text-xs">
                  {rows.filter((r) => r.plan).slice(0, 6).map((r) => <span key={r.id} className="flex min-w-0 items-center gap-1.5"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} /><span className="truncate">{r.name}</span><span className="t-med ml-auto shrink-0">{rupiahShort(r.plan)}</span></span>)}
                </div>
              </div>
            )}
          </Glass>
          <Glass className="fit-fill flex flex-col p-4">
            <CardTitle icon={Wallet}>Per kategori</CardTitle>
            <div className="fit-scroll flex-1 space-y-2 pr-1">
              {rows.map((r) => (
                <div key={r.id} className={cx('glass-strong p-3', r.over && 'ring-2 ring-rose/60')}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="t-med flex min-w-0 items-center gap-2 text-sm"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose/12 text-rose-dark"><r.icon size={14} /></span><span className="truncate">{r.name}</span></span>
                    {r.over && <Pill color="#D95F6B"><AlertTriangle size={11} /> Lebih</Pill>}
                  </div>
                  <ProgressBar value={r.pct} over={r.over} />
                  <p className="mt-1.5 flex justify-between text-xs"><span className="t-med">{rupiah(r.spent)}</span><span className="opacity-60">dari {rupiah(r.plan)}</span></p>
                </div>
              ))}
            </div>
          </Glass>
        </div>

        {/* Kolom 2: rencana vs realisasi */}
        <Glass className="flex min-h-[360px] flex-col p-4 md:min-h-0">
          <CardTitle icon={BarChart3}>Rencana vs realisasi</CardTitle>
          {!rows.some((r) => r.plan || r.spent) ? <div className="flex flex-1 items-center"><Empty icon={BarChart3} title="Belum ada angka" text="Grafik muncul setelah alokasi atau transaksi pertama dicatat." /></div> : (
            <div className="min-h-0 flex-1">
              <ResponsiveContainer>
                <BarChart layout="vertical" data={rows.map((r) => ({ name: r.id === 'mahar' ? 'Mahar' : r.name, Rencana: r.plan, Realisasi: r.spent }))} margin={{ left: 0, right: 12, top: 4, bottom: 4 }} barGap={2} barCategoryGap="24%">
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.08} horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => (v >= 1e6 ? `${Math.round(v / 1e6)} jt` : v)} tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={84} tick={{ fontSize: 11, fill: 'currentColor' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<TipBox />} cursor={{ fill: 'rgba(255,139,148,0.06)' }} />
                  <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingBottom: 6 }} />
                  <Bar dataKey="Rencana" fill="#FFD3B6" radius={[0, 6, 6, 0]} barSize={8} />
                  <Bar dataKey="Realisasi" fill="#FF8B94" radius={[0, 6, 6, 0]} barSize={8} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Glass>

        {/* Kolom 3: transaksi */}
        <Glass className="flex min-h-[360px] flex-col p-4 md:col-span-2 md:min-h-0 xl:col-span-1">
          <CardTitle icon={Receipt} right={
            <select className="select min-w-[140px]" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter kategori">
              <option value="semua">Semua kategori</option>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>}>Transaksi</CardTitle>
          {list.length === 0 ? <div className="flex flex-1 items-center justify-center"><Empty icon={Receipt} title="Belum ada transaksi" text="Catat setiap DP dan pelunasan." action={<Button size="sm" icon={Plus} onClick={() => setTx({})}>Catat transaksi</Button>} /></div> : (
            <ul className="fit-scroll flex-1 space-y-1 pr-1">
              {list.map((t) => {
                const I = CATEGORY_ICON[t.category] ?? Receipt
                return (
                  <li key={t.id}>
                    <button onClick={() => setTx(t)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left hover:bg-rose/5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose/12 text-rose-dark"><I size={15} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="t-med block truncate text-sm">{t.title}</span>
                        <span className="block truncate text-[11px] opacity-60">{fmtDate(t.date)} · {categoryName(t.category)}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="t-bold whitespace-nowrap text-sm">{rupiahShort(t.amount)}</span>
                        <Pill color={t.status === 'Lunas' ? '#3E9C78' : '#D95F6B'}>{t.status}</Pill>
                      </span>
                      <Avatar who={t.payer} size={22} />
                    </button>
                    <div className="px-2"><ReviewBadge col="transactions" item={t} onEdit={() => setTx(t)} compact /></div>
                  </li>
                )
              })}
            </ul>
          )}
        </Glass>
      </div>

      {tx && <TxForm initial={tx} onClose={() => setTx(null)} />}
      {alloc && <AllocForm onClose={() => setAlloc(false)} />}
    </div>
  )
}
