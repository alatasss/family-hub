/* Anggaran pernikahan. Angka diambil dari lib/premarital supaya sinkron dengan Vendor, Seserahan, dan Lamaran. */
import { useMemo, useState } from 'react'
import { ReviewBadge } from '../components/Review'
import { isOpen } from '../lib/approval'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { Wallet, Plus, AlertTriangle, PieChart as PieIcon, BarChart3, Receipt, Settings2, Landmark, PiggyBank, HandCoins, Gem, ArrowRight, Sparkles } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, CardTitle, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, ProgressBar, IconBadge, MoneyInput, TotalSummary, WalletSelect, defaultWallet } from '../components/ui'
import { StatCard } from '../components/Dash'
import { BUDGET_CATEGORIES, CHART_COLORS, categoryName, CATEGORY_ICON, USERS } from '../data/constants'
import { isLive } from '../lib/finance'
import { weddingBudget, autoSeserahanRows, vendorPayments, engagementStats, isPaid, TX_STATUS, BOOKED, premaritalMoney, lamaranRows } from '../lib/premarital'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

const STATUS_COLOR = { Lunas: '#3E9C78', DP: '#D95F6B', Rencana: '#5F7268' }

const TipBox = ({ active, payload, label }) => active && payload?.length ? (
  <div className="glass-strong px-3 py-2 text-xs shadow-lg">
    <p className="t-med mb-1">{label ?? payload[0].name}</p>
    {payload.map((p) => <p key={p.dataKey ?? p.name} style={{ color: p.color ?? p.payload.fill }}>{['Alokasi', 'Perkiraan', 'Dibayar'].includes(p.dataKey) ? p.dataKey + ': ' : ''}{rupiah(p.value)}</p>)}
  </div>
) : null

/** Catat biaya / pembayaran pernikahan. Bisa ditautkan ke vendor: status vendor ikut diperbarui otomatis. */
export function TxForm({ initial, onClose }) {
  const { data, add, update, remove, toast, user } = useStore()
  const vendors = (data.vendors ?? []).filter(isLive)
  const [f, setF] = useState(initial?.id ? (initial.review?.action === 'update' && isOpen(initial.review) ? { ...initial, ...initial.review.proposed } : initial)
    : { title: '', category: 'venue', amount: '', payer: user === 'p2' ? 'p2' : 'p1', status: 'DP', date: addDays(0), vendorId: '', walletId: defaultWallet(data), ...initial })
  const [payDue, setPayDue] = useState(() => vendors.find((v) => v.id === f.vendorId)?.payDue ?? '')
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const vendor = vendors.find((v) => v.id === f.vendorId)
  const vp = vendor ? vendorPayments(data, vendor.id) : null
  const rest = vendor ? Math.max(0, (Number(vendor.price) || 0) - vp.paid - (initial?.id && isPaid(initial) && initial.vendorId === vendor.id ? -(Number(initial.amount) || 0) : 0)) : 0
  const pickVendor = (id) => {
    const v = vendors.find((x) => x.id === id)
    if (!v) return setF({ ...f, vendorId: '' })
    setPayDue(v.payDue ?? '')
    const paid = vendorPayments(data, v.id).paid
    setF({ ...f, vendorId: v.id, category: v.category, title: f.title || `${paid > 0 ? 'Pelunasan' : 'DP'} ${v.name}` })
  }
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim() || !Number(f.amount)) return toast('Isi keterangan dan nominal', 'warn')
    const rec = { ...f, amount: Number(f.amount), walletId: isPaid(f) ? f.walletId || '' : '' }
    let saved
    if (initial?.id) { saved = update('transactions', f.id, rec, `mengubah biaya '${f.title}'`); if (saved) toast('Biaya disimpan') }
    else { saved = add('transactions', rec, `mencatat ${rec.status === 'Rencana' ? 'rencana biaya' : 'pembayaran'} ${rupiah(rec.amount)} untuk ${f.title}`); toast(rec.status === 'Rencana' ? 'Rencana biaya dicatat' : 'Pembayaran dicatat') }
    // otomatis: vendor yang dibayar menjadi "Booking", dan "Lunas" bila pembayarannya sudah mencapai harga
    if (vendor && saved && !saved.review && isPaid(rec)) {
      const before = vendorPayments(data, vendor.id).paid - (initial?.id && isPaid(initial) && initial.vendorId === vendor.id ? Number(initial.amount) || 0 : 0)
      const total = before + rec.amount
      const next = Number(vendor.price) > 0 && total >= Number(vendor.price) ? 'Lunas' : BOOKED.includes(vendor.status) ? vendor.status : 'Booking'
      if (next !== vendor.status) { update('vendors', vendor.id, { status: next }, `status ${vendor.name} otomatis menjadi ${next}`); setTimeout(() => toast(`${vendor.name} otomatis: ${next}`, 'info'), 400) }
    }
    // tenggat pelunasan vendor: masuk Kalender & pengingat
    if (vendor && (payDue || '') !== (vendor.payDue || '')) update('vendors', vendor.id, { payDue }, `mengatur tenggat pelunasan ${vendor.name}`)
    onClose()
  }
  return (
    <Modal img={IMG.budget} open onClose={onClose} title={initial?.id ? 'Ubah biaya' : 'Tambah biaya'} subtitle="Rencana, DP, atau pelunasan">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Keterangan"><input className="input" placeholder="Mis. DP katering" value={f.title} onChange={set('title')} /></Field>
        <Field label="Vendor (opsional)" hint={vendor ? `Harga ${rupiah(vendor.price)} · sudah dibayar ${rupiah(vp.paid)} · sisa ${rupiah(rest)}` : 'Tautkan ke vendor supaya sisa tagihan & statusnya terhitung otomatis.'}>
          <select className="input" value={f.vendorId ?? ''} onChange={(e) => pickVendor(e.target.value)}>
            <option value="">Tanpa vendor</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name} · {categoryName(v.category)}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Nominal"><MoneyInput value={f.amount} onChange={set('amount')} /></Field>
          <Field label="Status"><select className="input" value={f.status} onChange={set('status')}>{TX_STATUS.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label={isPaid(f) ? 'Tanggal bayar' : 'Jatuh tempo'}><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        </div>
        {!isPaid(f) && <p className="-mt-2 text-[11px] opacity-60">Jatuh tempo otomatis muncul di Kalender & pengingat.</p>}
        {vendor && rest > 0 && Number(f.amount) !== rest && <button type="button" onClick={() => setF({ ...f, amount: String(rest), status: 'Lunas' })} className="t-med -mt-2 w-fit cursor-pointer text-xs text-rose-dark hover:underline">Isi sisa tagihan {rupiah(rest)} (lunas)</button>}
        {vendor && vendor.status !== 'Lunas' && (f.status !== 'Lunas' || Number(f.amount) < rest) && (
          <Field label="Tenggat pelunasan vendor" hint="Muncul di Kalender & pengingat sampai vendor lunas."><input type="date" className="input" value={payDue} onChange={(e) => setPayDue(e.target.value)} /></Field>
        )}
        <Field label="Dibayar oleh"><WhoSelect value={f.payer} onChange={set('payer')} allowBoth={false} /></Field>
        {isPaid(f) && <WalletSelect value={f.walletId} onChange={(v) => setF({ ...f, walletId: v })} />}
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { if (remove('transactions', f.id, `menghapus biaya '${f.title}'`)) toast('Biaya dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

/* Total anggaran = jumlah semua kategori (otomatis). Total lama yang diketik manual
   dan belum dibagi dimasukkan ke Lain-lain supaya angkanya tidak hilang. */
function AllocForm({ onClose }) {
  const { data, setPath, toast } = useStore()
  const wb = weddingBudget(data)
  const [legacy] = useState(() => {
    const al = { ...data.budget?.allocations }
    const sum = BUDGET_CATEGORIES.reduce((s, c) => s + Number(al[c.id] || 0), 0)
    const rest = Number(data.budget?.total || 0) - sum
    if (rest > 0) al.lain = Number(al.lain || 0) + rest
    return { al, rest: rest > 0 ? rest : 0 }
  })
  const [al, setAl] = useState(legacy.al)
  const sum = BUDGET_CATEGORIES.reduce((s, c) => s + Number(al[c.id] || 0), 0)
  const submit = (e) => {
    e.preventDefault()
    const allocations = Object.fromEntries(BUDGET_CATEGORIES.map((c) => [c.id, Number(al[c.id] || 0)]))
    setPath('budget', { total: sum, allocations }, 'memperbarui anggaran pernikahan')
    toast('Anggaran disimpan'); onClose()
  }
  const over = wb.estimate > sum
  return (
    <Modal img={IMG.budget} open onClose={onClose} title="Atur anggaran pernikahan" subtitle="Isi per kategori, totalnya dihitung otomatis. Anggaran lamaran diatur di halaman Lamaran." wide>
      <form onSubmit={submit}>
        {legacy.rest > 0 && <p className="mb-4 rounded-xl bg-[#F2A774]/12 px-3 py-2 text-xs text-[#B5653A]">Total lama {rupiah(legacy.rest)} yang belum dibagi dimasukkan ke Lain-lain. Pindahkan ke kategori yang sesuai.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {BUDGET_CATEGORIES.map((c) => {
            const r = wb.rows.find((x) => x.id === c.id)
            const plan = Number(al[c.id] || 0)
            const hint = r && r.estimate > 0 ? `${r.paid ? `Dibayar ${rupiahShort(r.paid)} · ` : ''}Perkiraan ${rupiahShort(r.estimate)}${r.estimate > plan ? ' · melebihi alokasi' : ''}` : null
            return <Field key={c.id} label={c.name} hint={hint}><MoneyInput value={al[c.id] ?? 0} onChange={(d) => setAl({ ...al, [c.id]: d })} /></Field>
          })}
        </div>
        <FormActions onCancel={onClose} summary={<TotalSummary value={sum} tone={over ? 'alert' : undefined}
          note={wb.estimate > 0 ? (over ? `Perkiraan biaya ${rupiahShort(wb.estimate)}, kurang ${rupiahShort(wb.estimate - sum)}` : `Perkiraan biaya ${rupiahShort(wb.estimate)}`) : 'Jumlah semua kategori'} />} />
      </form>
    </Modal>
  )
}

export default function Budget({ setPage, autoNew }) {
  const { data } = useStore()
  const [tx, setTx] = useState(autoNew ? {} : null) // dibuka dari Tambah cepat: langsung form biaya
  const [alloc, setAlloc] = useState(false)
  const [filter, setFilter] = useState('semua')
  const wb = useMemo(() => weddingBudget(data), [data])
  const eng = useMemo(() => engagementStats(data), [data])
  const rows = wb.rows.map((r, i) => ({ ...r, color: CHART_COLORS[i] }))
  const overs = rows.filter((r) => r.overEst)
  // ringkasan = pernikahan + lamaran (sama dengan Beranda); kategori & grafik = anggaran pernikahan
  const pm = useMemo(() => premaritalMoney(data), [data])
  const all = [...data.transactions, ...autoSeserahanRows(data), ...lamaranRows(data)]
  const list = all.filter((t) => filter === 'semua' || t.category === filter).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const split = (a, b) => (b > 0 ? `Nikah ${rupiahShort(a)} · Lamaran ${rupiahShort(b)}` : null)
  const vendorName = (id) => data.vendors.find((v) => v.id === id)?.name

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.budget} icon={Wallet} title="Anggaran pra-nikah" subtitle="Pernikahan & lamaran: alokasi, pembayaran, perkiraan biaya"
        actions={<><Button variant="ghost" icon={Settings2} onClick={() => setAlloc(true)}>Atur anggaran</Button><Button icon={Plus} onClick={() => setTx({})}>Tambah biaya</Button></>} />

      <section aria-label="Ringkasan anggaran" className="grid shrink-0 grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {[
          { img: STILL.finance, icon: Landmark, label: 'Total anggaran', num: pm.budget, fmt: rupiahShort, sub: split(pm.wb.total, pm.eg.budget) ?? (pm.budget ? 'Anggaran pernikahan' : 'Belum diatur') },
          { img: STILL.budget, icon: Wallet, label: 'Sudah dibayar', num: pm.paid, fmt: rupiahShort, sub: split(pm.wb.paid, pm.eg.spent) ?? (pm.budget ? `${Math.round((pm.paid / pm.budget) * 100)}% dari anggaran` : 'Atur anggaran dulu'), pct: pm.budget ? Math.min(100, (pm.paid / pm.budget) * 100) : 0 },
          { img: STILL.vault, icon: PiggyBank, label: 'Perkiraan total', num: pm.estimate, fmt: rupiahShort, sub: pm.toPay > 0 ? `Masih harus dibayar ${rupiahShort(pm.toPay)}` : pm.estimate > 0 ? 'Semua sudah dibayar' : 'Belum ada biaya tercatat', alert: pm.budget > 0 && pm.estimate > pm.budget },
          { img: STILL.couple, icon: HandCoins, label: 'Kontribusi', num: pm.paid, fmt: rupiahShort, sub: `${USERS.p1.short} ${rupiahShort(pm.by.p1)} · ${USERS.p2.short} ${rupiahShort(pm.by.p2)}${pm.by.berdua ? ` · berdua ${rupiahShort(pm.by.berdua)}` : ''}`, pct: pm.paid ? (pm.by.p1 / pm.paid) * 100 : 0 },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>

      {(overs.length > 0 || eng.budget > 0 || eng.spent > 0) && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {overs.length > 0 && (
            <div className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl bg-blush/10 p-3 ring-1 ring-blush/30" role="alert">
              <IconBadge icon={AlertTriangle} size={32} color="#D95F6B" />
              <div className="min-w-0">
                <p className="t-bold text-sm text-blush-dark">Perkiraan biaya melebihi alokasi</p>
                <p className="mt-0.5 text-xs opacity-75">{overs.map((o) => `${o.name} (+${rupiahShort(o.estimate - o.plan)})`).join(', ')}</p>
              </div>
            </div>
          )}
          {(eng.budget > 0 || eng.spent > 0) && (
            <button type="button" onClick={() => setPage?.('lamaran')} className="glass-strong flex min-w-0 cursor-pointer items-center gap-3 p-3 text-left hover:border-rose/40 sm:w-auto max-sm:flex-1">
              <IconBadge icon={Gem} size={32} />
              <span className="min-w-0">
                <span className="t-bold block text-sm">Anggaran lamaran</span>
                <span className="block text-xs opacity-70">Dibayar {rupiahShort(eng.spent)}{eng.budget ? ` dari ${rupiahShort(eng.budget)}` : ''}</span>
              </span>
              <ArrowRight size={14} className="shrink-0 text-rose-dark" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="fit-fill grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Kolom 1: alokasi + per kategori */}
        <div className="flex min-h-0 flex-col gap-4">
          <Glass className="shrink-0 p-4">
            <CardTitle icon={PieIcon} right={<button onClick={() => setAlloc(true)} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Atur</button>}>Alokasi pernikahan</CardTitle>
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
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><p className="text-[10px] opacity-60">Total</p><p className="t-bold text-sm">{rupiahShort(wb.total)}</p></div>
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
              {rows.map((r) => {
                const base = r.plan || r.estimate
                return (
                  <div key={r.id} className={cx('glass-strong p-3', r.overEst && 'ring-2 ring-blush/60')}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="t-med flex min-w-0 items-center gap-2 text-sm"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose/12 text-rose-dark"><r.icon size={14} /></span><span className="truncate">{r.name}</span></span>
                      {r.overEst && <Pill color="#D95F6B"><AlertTriangle size={11} /> Lebih</Pill>}
                    </div>
                    <ProgressBar value={base ? (r.paid / base) * 100 : 0} over={r.overPaid} />
                    <p className="mt-1.5 flex justify-between gap-2 text-xs"><span className="t-med">Dibayar {rupiahShort(r.paid)}</span><span className="opacity-60">{r.plan ? `alokasi ${rupiahShort(r.plan)}` : 'tanpa alokasi'}</span></p>
                    {r.estimate > r.paid && <p className="text-[11px] opacity-60">Perkiraan {rupiahShort(r.estimate)} · sisa bayar {rupiahShort(r.toPay)}</p>}
                  </div>
                )
              })}
            </div>
          </Glass>
        </div>

        {/* Kolom 2: alokasi vs perkiraan vs dibayar */}
        <Glass className="flex min-h-[360px] flex-col p-4 md:min-h-0">
          <CardTitle icon={BarChart3}>Alokasi vs biaya</CardTitle>
          {!rows.some((r) => r.plan || r.estimate) ? <div className="flex flex-1 items-center"><Empty icon={BarChart3} title="Belum ada angka" text="Grafik muncul setelah alokasi, vendor, atau biaya pertama dicatat." /></div> : (
            <div className="min-h-0 flex-1">
              <ResponsiveContainer>
                <BarChart layout="vertical" data={rows.map((r) => ({ name: r.id === 'mahar' ? 'Mahar' : r.name, Alokasi: r.plan, Perkiraan: r.estimate, Dibayar: r.paid }))} margin={{ left: 0, right: 12, top: 4, bottom: 4 }} barGap={1} barCategoryGap="22%">
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.08} horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => (v >= 1e6 ? `${Math.round(v / 1e6)} jt` : v)} tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={84} tick={{ fontSize: 11, fill: 'currentColor' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<TipBox />} cursor={{ fill: 'rgba(255,139,148,0.06)' }} />
                  <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingBottom: 6 }} />
                  <Bar dataKey="Alokasi" fill="#FFD3B6" radius={[0, 6, 6, 0]} barSize={6} />
                  <Bar dataKey="Perkiraan" fill="#FFAAA5" radius={[0, 6, 6, 0]} barSize={6} />
                  <Bar dataKey="Dibayar" fill="#E8707B" radius={[0, 6, 6, 0]} barSize={6} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Glass>

        {/* Kolom 3: biaya & pembayaran */}
        <Glass className="flex min-h-[360px] flex-col p-4 md:col-span-2 md:min-h-0 xl:col-span-1">
          <CardTitle icon={Receipt} right={
            <select className="select min-w-[140px]" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter kategori">
              <option value="semua">Semua kategori</option>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="lamaran">Lamaran & hantaran</option>
            </select>}>Biaya & pembayaran</CardTitle>
          {list.length === 0 ? <div className="flex flex-1 items-center justify-center"><Empty icon={Receipt} title="Belum ada biaya" text="Catat rencana biaya, DP, dan pelunasan. Seserahan, biaya lamaran & hantaran masuk otomatis." action={<Button size="sm" icon={Plus} onClick={() => setTx({})}>Tambah biaya</Button>} /></div> : (
            <ul className="fit-scroll flex-1 space-y-1 pr-1">
              {list.map((t) => {
                const I = CATEGORY_ICON[t.category] ?? Receipt
                const st = t.status ?? 'Lunas'
                return (
                  <li key={t.id}>
                    <button onClick={() => (t.auto ? setPage?.(t.auto === 'lamaran' ? 'lamaran' : 'seserahan') : setTx(t))} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left hover:bg-rose/5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose/12 text-rose-dark">{t.auto === 'lamaran' ? <Gem size={15} /> : t.auto ? <Sparkles size={15} /> : <I size={15} />}</span>
                      <span className="min-w-0 flex-1">
                        <span translate="no" className="t-med block truncate text-sm">{t.title}</span>
                        <span className="block truncate text-[11px] opacity-60">{t.date ? `${fmtDate(t.date)} · ` : ''}{t.auto === 'lamaran' ? 'Dari halaman Lamaran' : t.auto ? 'Otomatis dari Seserahan' : t.vendorId && vendorName(t.vendorId) ? `Vendor ${vendorName(t.vendorId)}` : categoryName(t.category)}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="t-bold whitespace-nowrap text-sm">{rupiahShort(t.amount)}</span>
                        <Pill color={STATUS_COLOR[st] ?? '#D95F6B'}>{st}</Pill>
                      </span>
                      <Avatar who={t.payer} size={22} />
                    </button>
                    {!t.auto && <div className="px-2"><ReviewBadge col="transactions" item={t} onEdit={() => setTx(t)} compact /></div>}
                  </li>
                )
              })}
            </ul>
          )}
        </Glass>
      </div>

      {tx && <TxForm initial={tx.id ? tx : (Object.keys(tx).length ? tx : null)} onClose={() => setTx(null)} />}
      {alloc && <AllocForm onClose={() => setAlloc(false)} />}
    </div>
  )
}
