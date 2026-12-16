/* Anggaran pernikahan. Angka diambil dari lib/premarital supaya sinkron dengan Vendor, Seserahan, dan Lamaran. */
import { useMemo, useRef, useState } from 'react'
import { PieChart, Pie, Cell as Slice, ResponsiveContainer, Tooltip } from 'recharts'
import { motion } from 'framer-motion'
import { Plus, AlertTriangle, Receipt, Gem, Gift } from 'lucide-react'
import { ReviewBadge } from '../components/Review'
import { isOpen } from '../lib/approval'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar, Modal, Field, WhoSelect, FormActions, Empty, ProgressBar, MoneyInput, TotalSummary, WalletSelect, defaultWallet } from '../components/ui'
import { Section, Group, Cell, ItemRow } from '../components/ios'
import { BUDGET_CATEGORIES, CHART_COLORS, categoryName, CATEGORY_ICON, USERS } from '../data/constants'
import { isLive } from '../lib/finance'
import { weddingBudget, autoSeserahanRows, vendorPayments, engagementStats, isPaid, TX_STATUS, BOOKED, premaritalMoney, lamaranRows } from '../lib/premarital'
import { usePhone } from '../lib/shell'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

const TipBox = ({ active, payload }) => active && payload?.length ? (
  <div className="rounded-[14px] bg-black px-3 py-2 text-xs text-white"><span>{payload[0].name}</span> <span className="t-med tabular-nums">{rupiah(payload[0].value)}</span></div>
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
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah biaya' : 'Tambah biaya'} subtitle="Rencana, DP, atau pelunasan">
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
        {!isPaid(f) && <p className="-mt-2 text-[11px] opacity-65">Jatuh tempo otomatis muncul di Kalender & pengingat.</p>}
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
    <Modal open onClose={onClose} title="Atur anggaran pernikahan" subtitle="Isi per kategori, totalnya dihitung otomatis. Anggaran lamaran diatur di halaman Lamaran." wide>
      <form onSubmit={submit}>
        {legacy.rest > 0 && <p className="mb-4 rounded-xl bg-[var(--fill)] px-3 py-2 text-xs">Total lama {rupiah(legacy.rest)} yang belum dibagi dimasukkan ke Lain-lain. Pindahkan ke kategori yang sesuai.</p>}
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
  const phone = usePhone()
  const { data } = useStore()
  const [tx, setTx] = useState(autoNew ? {} : null) // dibuka dari Tambah cepat: langsung form biaya
  const [alloc, setAlloc] = useState(false)
  const [filter, setFilter] = useState('semua')
  const wb = useMemo(() => weddingBudget(data), [data])
  const eng = useMemo(() => engagementStats(data), [data])
  const rows = wb.rows.map((r, i) => ({ ...r, color: CHART_COLORS[i] }))
  const overs = rows.filter((r) => r.overEst)
  // ringkasan = pernikahan + lamaran (sama dengan Beranda); kategori = anggaran pernikahan
  const pm = useMemo(() => premaritalMoney(data), [data])
  const all = [...data.transactions, ...autoSeserahanRows(data), ...lamaranRows(data)]
  const list = all.filter((t) => filter === 'semua' || t.category === filter).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const vendorName = (id) => data.vendors.find((v) => v.id === id)?.name

  const pct = pm.budget ? (pm.paid / pm.budget) * 100 : 0
  const estPct = pm.budget ? (pm.estimate / pm.budget) * 100 : 0
  const over = pm.budget > 0 && pm.estimate > pm.budget
  const withPlan = rows.filter((r) => r.plan)
  const costs = useRef(null)
  const pick = (id) => { setFilter(id); requestAnimationFrame(() => costs.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }

  const hero = (
    <section aria-label="Ringkasan anggaran" className="rounded-[26px] bg-[var(--card)] p-5">
      <p className="text-sm text-[var(--label2)]">Sudah dibayar</p>
      <p className="t-bold text-[34px] leading-tight tabular-nums">{rupiahShort(pm.paid)}</p>
      <p className="text-base text-[var(--label2)]">{pm.budget ? `dari ${rupiahShort(pm.budget)}` : 'Anggaran belum diatur'}</p>
      {/* muda = perkiraan total, tua = yang sudah dibayar */}
      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-[var(--fill)]" role="img" aria-label={`Dibayar ${Math.round(pct)}%, perkiraan ${Math.round(estPct)}% dari anggaran`}>
        <motion.span className={cx('absolute inset-y-0 left-0 rounded-full', over ? 'bg-blush/35' : 'bg-[var(--soft)] dark:bg-[#2E6B53]')} initial={{ width: 0 }} animate={{ width: `${Math.min(100, estPct)}%` }} transition={{ duration: 0.8 }} />
        <motion.span className="absolute inset-y-0 left-0 rounded-full bg-[var(--solid)]" initial={{ width: 0 }} animate={{ width: `${Math.min(100, pct)}%` }} transition={{ duration: 0.8, delay: 0.1 }} />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[['Perkiraan', pm.estimate, over], ['Belum dibayar', pm.toPay], pm.budget ? [pm.left < 0 ? 'Lebih' : 'Sisa', Math.abs(pm.left), pm.left < 0] : null].filter(Boolean).map(([l, v, bad]) => (
          <div key={l} className="min-w-0"><dt className="truncate text-[13px] text-[var(--label2)]">{l}</dt><dd className={cx('t-med truncate text-[17px] tabular-nums md:text-[15px]', bad && 'text-blush-dark')}>{rupiahShort(v)}</dd></div>
        ))}
      </dl>
      {!pm.budget && <Button onClick={() => setAlloc(true)} className="mt-4 w-full">Atur anggaran</Button>}
    </section>
  )
  const alert = overs.length > 0 && (
    <div role="alert" className="flex items-start gap-3 rounded-[22px] bg-blush/10 p-4 text-blush-dark">
      <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 text-sm leading-snug"><span className="t-med block text-base">Perkiraan biaya melebihi alokasi</span><span>{overs.map((o) => `${o.name} +${rupiahShort(o.estimate - o.plan)}`).join(', ')}</span></p>
    </div>
  )
  const categories = (
    <Section title="Per kategori" action="Atur" onAction={() => setAlloc(true)}>
      <Group>
        {withPlan.length > 0 && (
          <div className="flex items-center gap-5 p-4">
            <div className="relative h-32 w-32 shrink-0">
              <ResponsiveContainer>
                <PieChart><Pie data={withPlan} dataKey="plan" nameKey="name" innerRadius="66%" outerRadius="98%" paddingAngle={2} cornerRadius={3} stroke="none" animationDuration={600}>{withPlan.map((r) => <Slice key={r.id} fill={r.color} />)}</Pie><Tooltip content={<TipBox />} /></PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><p className="text-[12px] text-[var(--label2)]">Alokasi</p><p className="t-bold text-[15px]">{rupiahShort(wb.total)}</p></div>
            </div>
            <ul className="min-w-0 flex-1 space-y-1.5">
              {[...withPlan].sort((a, b) => b.plan - a.plan).slice(0, 4).map((r) => <li key={r.id} className="flex items-center gap-2 text-sm md:text-[13px]"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} /><span className="min-w-0 flex-1 truncate">{r.name}</span><span className="tabular-nums text-[var(--label2)]">{Math.round((r.plan / wb.total) * 100)}%</span></li>)}
            </ul>
          </div>
        )}
        <ul className={cx(withPlan.length > 0 && 'border-t-[.5px] border-[var(--line)]')}>
          {rows.filter((r) => r.plan || r.estimate).map((r) => {
            const base = r.plan || r.estimate
            return (
              <ItemRow key={r.id} tx={false} title={r.name} onOpen={() => pick(r.id)}
                lead={<r.icon size={21} strokeWidth={1.8} className="w-7 text-rose-dark" aria-hidden="true" />}
                right={<span className="shrink-0 text-right text-[15px] tabular-nums text-[var(--label2)] md:text-[13px]"><span className="t-med text-[var(--label)]">{rupiahShort(r.paid)}</span>{r.plan ? ` / ${rupiahShort(r.plan).replace('Rp ', '')}` : ''}</span>}
                footer={<div className="mt-1.5"><ProgressBar value={base ? (r.paid / base) * 100 : 0} over={r.overPaid || r.overEst} />{r.toPay > 0 && <p className={cx('mt-1 text-[13px]', r.overEst ? 'text-blush-dark' : 'text-[var(--label2)]')}>Masih harus dibayar {rupiahShort(r.toPay)}</p>}</div>} />
            )
          })}
        </ul>
        {!rows.some((r) => r.plan || r.estimate) && <Cell title="Alokasi belum diatur" sub="Bagi anggaran ke tiap kategori" onClick={() => setAlloc(true)} />}
      </Group>
    </Section>
  )
  const people = pm.paid > 0 && (
    <Section title="Dibayar oleh">
      <Group>{['p1', 'p2', 'berdua'].filter((w) => pm.by[w] > 0).map((w) => <Cell key={w} tx title={USERS[w].short} lead={w === 'berdua' ? <span className="flex w-8 shrink-0 -space-x-2"><Avatar who="p1" size={20} /><Avatar who="p2" size={20} /></span> : <Avatar who={w} size={32} ring={false} />} value={rupiahShort(pm.by[w])} />)}
        {(eng.budget > 0 || eng.spent > 0) && <Cell icon={Gem} title="Anggaran lamaran" sub={eng.budget ? `dari ${rupiahShort(eng.budget)}` : undefined} value={rupiahShort(eng.spent)} onClick={() => setPage?.('lamaran')} />}</Group>
    </Section>
  )
  const payments = (
    <div ref={costs} className="scroll-mt-20">
      <Section title="Pembayaran" right={all.length > 0 && (
        <select className="select -my-1 max-w-[45%]" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter kategori">
          <option value="semua">Semua</option>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="lamaran">Lamaran & hantaran</option>
        </select>)}>
        {list.length === 0 ? <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={Receipt} title="Belum ada biaya" text="Catat rencana biaya, DP, dan pelunasan. Seserahan, biaya lamaran & hantaran masuk otomatis." action={<Button onClick={() => setTx({})}>Tambah biaya</Button>} /></div> : (
          <ul className="ios-group">
            {list.map((t) => {
              const I = t.auto === 'lamaran' ? Gem : t.auto ? Gift : CATEGORY_ICON[t.category] ?? Receipt
              const st = t.status ?? 'Lunas'
              return (
                <ItemRow key={t.id} title={t.title} value={rupiahShort(t.amount)} onOpen={() => (t.auto ? setPage?.(t.auto === 'lamaran' ? 'lamaran' : 'seserahan') : setTx(t))}
                  lead={<span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--fill)] text-rose-dark"><I size={19} aria-hidden="true" /></span>}
                  sub={<><span className={cx(st === 'Lunas' && 'text-rose-dark')}>{st}</span>{t.date ? ` · ${fmtDate(t.date, { day: 'numeric', month: 'short' })}` : ''} · <span>{t.auto === 'lamaran' ? 'Dari halaman Lamaran' : t.auto ? 'Otomatis dari Seserahan' : t.vendorId && vendorName(t.vendorId) ? <span translate="no">{vendorName(t.vendorId)}</span> : categoryName(t.category)}</span></>}
                  footer={!t.auto && <ReviewBadge col="transactions" item={t} onEdit={() => setTx(t)} compact />} />
              )
            })}
          </ul>
        )}
      </Section>
    </div>
  )
  return (
    <div className="mx-auto max-w-6xl pb-4">
      <PageHeader title="Anggaran" actions={<Button icon={Plus} onClick={() => setTx({})}>Tambah biaya</Button>} />
      {phone ? <div className="grid gap-7"><div className="grid gap-3">{hero}{alert}</div>{categories}{people}{payments}</div> : (
        <div className="grid items-start gap-6 lg:grid-cols-2"><div className="grid gap-6">{hero}{alert}{people}{payments}</div>{categories}</div>
      )}
      {tx && <TxForm initial={tx.id ? tx : (Object.keys(tx).length ? tx : null)} onClose={() => setTx(null)} />}
      {alloc && <AllocForm onClose={() => setAlloc(false)} />}
    </div>
  )
}
