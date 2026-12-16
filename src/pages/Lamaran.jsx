/* Lamaran: detail acara, anggaran sendiri (terpisah dari anggaran pernikahan), biaya, hantaran, dan persiapan. */
import { useState } from 'react'
import { Plus, Receipt, Sparkles } from 'lucide-react'
import { useStore } from '../store/store'
import { ReviewBadge } from '../components/Review'
import { DuetWidget } from '../components/Duet'
import { Section, Group, Cell, CheckDot, ItemRow } from '../components/ios'
import { Button, Avatar, Modal, Field, WhoSelect, FormActions, ProgressBar, PageHeader, Toggle, MoneyInput, TotalSummary, WalletSelect, defaultWallet } from '../components/ui'
import { isOpen } from '../lib/approval'
import { ENG_CATS, engagementStats, newTask, isPaid } from '../lib/premarital'
import { useTaskActions } from '../lib/useTaskActions'
import { usePhone } from '../lib/shell'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'
import { whenLabel } from './World'

const catName = (id) => ENG_CATS.find((c) => c.id === id)?.name ?? id
const TASK_IDEAS = [
  'Bicarakan rencana lamaran dengan orang tua', 'Sepakati tanggal & tempat dengan keluarga calon', 'Tentukan jumlah rombongan', 'Tunjuk juru bicara keluarga',
  'Siapkan cincin lamaran', 'Siapkan hantaran', 'Pesan konsumsi', 'Siapkan busana & rias', 'Atur transportasi rombongan', 'Siapkan dokumentasi', 'Konfirmasi ulang ke keluarga calon (H-3)',
]
const GIFT_IDEAS = ['Cincin', 'Kue', 'Buah-buahan', 'Perlengkapan ibadah', 'Kain / batik', 'Parsel makanan']

const num = (v) => Number(v) || 0

function EventForm({ onClose }) {
  const { data, setPath, toast } = useStore()
  const [f, setF] = useState({ date: '', time: '', place: '', address: '', delegation: '', spokesman: '', dresscode: '', notes: '', ...(data.engagement ?? {}) })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    const old = data.engagement?.date ?? ''
    setPath('engagement', { ...(data.engagement ?? {}), ...f, delegation: f.delegation === '' ? '' : num(f.delegation) }, 'memperbarui detail lamaran')
    // otomatis: tugas persiapan lamaran tanpa tenggat / bertenggat tanggal lama ikut tanggal baru
    if (f.date !== old) setPath('tasks', (list = []) => list.map((t) => (t.period === 'lamaran' && t.status !== 'done' && (!t.due || t.due === old) ? { ...t, due: f.date } : t)))
    toast('Detail lamaran disimpan'); onClose()
  }
  return (
    <Modal open onClose={onClose} title="Detail acara lamaran">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        <Field label="Jam"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field>
        <Field label="Tempat" className="sm:col-span-2"><input className="input" placeholder="Mis. rumah keluarga calon istri" value={f.place} onChange={set('place')} /></Field>
        <Field label="Alamat" className="sm:col-span-2"><textarea rows={2} className="input !h-auto py-2.5" value={f.address} onChange={set('address')} /></Field>
        <Field label="Jumlah rombongan (orang)"><input type="number" inputMode="numeric" min="0" className="input" value={f.delegation} onChange={set('delegation')} /></Field>
        <Field label="Juru bicara keluarga"><input className="input" value={f.spokesman} onChange={set('spokesman')} /></Field>
        <Field label="Dress code / warna seragam" className="sm:col-span-2"><input className="input" value={f.dresscode} onChange={set('dresscode')} /></Field>
        <Field label="Catatan" className="sm:col-span-2"><textarea rows={3} className="input !h-auto py-2.5" value={f.notes} onChange={set('notes')} /></Field>
        <FormActions onCancel={onClose} />
      </form>
    </Modal>
  )
}

/* Total anggaran lamaran = jumlah semua kategori (otomatis) */
function BudgetForm({ onClose }) {
  const { data, setPath, toast } = useStore()
  const e = data.engagement ?? {}
  const st = engagementStats(data)
  const [legacy] = useState(() => {
    const al = { ...e.alloc }
    const rest = num(e.budget) - ENG_CATS.reduce((s, c) => s + num(al[c.id]), 0)
    if (rest > 0) al.lain = num(al.lain) + rest
    return { al, rest: rest > 0 ? rest : 0 }
  })
  const [al, setAl] = useState(legacy.al)
  const sum = ENG_CATS.reduce((s, c) => s + num(al[c.id]), 0)
  const used = st.spent + st.planned
  const submit = (ev) => {
    ev.preventDefault()
    setPath('engagement', { ...e, budget: sum, alloc: Object.fromEntries(ENG_CATS.map((c) => [c.id, num(al[c.id])])) }, 'mengatur anggaran lamaran')
    toast('Anggaran lamaran disimpan'); onClose()
  }
  return (
    <Modal open onClose={onClose} title="Anggaran lamaran" subtitle="Isi per kategori, totalnya dihitung otomatis. Terpisah dari anggaran pernikahan.">
      <form onSubmit={submit} className="grid gap-4">
        {legacy.rest > 0 && <p className="rounded-xl bg-[var(--fill)] px-3 py-2 text-xs">Total lama {rupiah(legacy.rest)} yang belum dibagi dimasukkan ke Lain-lain. Pindahkan ke kategori yang sesuai.</p>}
        <div className="grid grid-cols-2 gap-3">
          {ENG_CATS.map((c) => {
            const r = st.per[c.id]
            const est = r.spent + r.planned
            const hint = est > 0 ? `Tercatat ${rupiahShort(est)}${est > num(al[c.id]) ? ' · melebihi' : ''}` : null
            return <Field key={c.id} label={c.name} hint={hint}><MoneyInput value={al[c.id] ?? ''} onChange={(d) => setAl({ ...al, [c.id]: d })} /></Field>
          })}
        </div>
        <FormActions onCancel={onClose} summary={<TotalSummary label="Total anggaran lamaran" value={sum} tone={used > sum ? 'alert' : undefined}
          note={used > 0 ? (used > sum ? `Biaya tercatat ${rupiahShort(used)}, kurang ${rupiahShort(used - sum)}` : `Biaya tercatat ${rupiahShort(used)}`) : 'Jumlah semua kategori'} />} />
      </form>
    </Modal>
  )
}

function CostForm({ initial, onClose }) {
  const { data, add, update, remove, toast, user } = useStore()
  const [f, setF] = useState(initial?.id ? (initial.review?.action === 'update' && isOpen(initial.review) ? { ...initial, ...initial.review.proposed } : initial)
    : { title: '', category: initial?.category ?? 'konsumsi', amount: '', status: 'Rencana', payer: user === 'p2' ? 'p2' : 'p1', date: addDays(0), note: '', walletId: defaultWallet(data) })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim() || !num(f.amount)) return toast('Isi keterangan dan nominal', 'warn')
    const rec = { ...f, amount: num(f.amount), walletId: isPaid(f) ? f.walletId || '' : '' }
    if (initial?.id) { if (update('engagement_costs', f.id, rec, `mengubah biaya lamaran '${f.title}'`)) toast('Biaya lamaran disimpan') }
    else { add('engagement_costs', rec, `mencatat biaya lamaran ${rupiah(rec.amount)} untuk ${f.title}`); toast('Biaya lamaran dicatat') }
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah biaya lamaran' : 'Tambah biaya lamaran'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Keterangan"><input className="input" placeholder="Mis. kue untuk keluarga calon" value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{ENG_CATS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Nominal"><MoneyInput value={f.amount} onChange={set('amount')} /></Field>
          <Field label="Status"><select className="input" value={f.status} onChange={set('status')}><option>Rencana</option><option>DP</option><option>Lunas</option></select></Field>
          <Field label={isPaid(f) ? 'Tanggal bayar' : 'Jatuh tempo'}><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        </div>
        <Field label="Dibayar oleh"><WhoSelect value={f.payer} onChange={set('payer')} allowBoth={false} /></Field>
        {isPaid(f) && <WalletSelect value={f.walletId} onChange={(v) => setF({ ...f, walletId: v })} />}
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { if (remove('engagement_costs', f.id, `menghapus biaya lamaran '${f.title}'`)) toast('Biaya dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

function GiftForm({ initial, onClose }) {
  const { data, add, update, remove, toast, user } = useStore()
  const [f, setF] = useState(initial?.id ? initial : { name: initial?.name ?? '', price: '', qty: '', bought: false, buyer: user, walletId: defaultWallet(data) })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Nama hantaran wajib diisi', 'warn')
    const rec = { ...f, price: num(f.price), boughtAt: f.bought ? f.boughtAt || addDays(0) : '' }
    if (initial?.id) { if (update('engagement_gifts', f.id, rec, `memperbarui hantaran '${f.name}'`)) toast('Hantaran disimpan') }
    else { add('engagement_gifts', rec, `menambahkan hantaran lamaran '${f.name}'`); toast('Hantaran ditambahkan') }
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah hantaran' : 'Tambah hantaran'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Nama hantaran"><input className="input" placeholder="Mis. kue, buah, cincin" value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Perkiraan harga"><MoneyInput value={f.price} onChange={set('price')} /></Field>
          <Field label="Jumlah / isi"><input className="input" placeholder="Mis. 2 kotak" value={f.qty} onChange={set('qty')} /></Field>
        </div>
        <Field label="Dibeli oleh"><WhoSelect value={f.buyer} onChange={set('buyer')} /></Field>
        <Field label="Status"><Toggle checked={f.bought} onChange={(b) => setF({ ...f, bought: b })} on="Sudah dibeli" off="Belum dibeli" label="Sudah dibeli" /></Field>
        {f.bought && <WalletSelect value={f.walletId} onChange={(v) => setF({ ...f, walletId: v })} />}
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { if (remove('engagement_gifts', f.id, `menghapus hantaran '${f.name}'`)) toast('Hantaran dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

function Tasks({ onChecklist }) {
  const { data, add, remove, toast, user } = useStore()
  const { toggle } = useTaskActions()
  const [title, setTitle] = useState('')
  // satu daftar dengan Checklist: periode "Persiapan Lamaran"
  const tasks = (data.tasks ?? []).filter((t) => t.period === 'lamaran').sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done'))
  const due = data.engagement?.date ?? ''
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    add('tasks', newTask({ title: title.trim(), period: 'lamaran', assignee: user === 'p2' ? 'p2' : 'p1', due }), `menambahkan persiapan lamaran '${title.trim()}'`)
    setTitle('')
  }
  const seed = () => { [...TASK_IDEAS].reverse().forEach((t) => add('tasks', newTask({ title: t, period: 'lamaran', due }))); toast('Daftar persiapan ditambahkan ke Checklist') }
  return (
    <Section title="Persiapan" action="Checklist" onAction={onChecklist}>
      <Group>
        <form onSubmit={submit} className="flex items-center gap-3 pl-4">
          <button type="submit" aria-label="Tambah persiapan" className="flex h-[28px] w-[28px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--solid)] text-white active:scale-90"><Plus size={18} strokeWidth={2.6} aria-hidden="true" /></button>
          <input className="h-[52px] min-w-0 flex-1 bg-transparent pr-4 text-base outline-none placeholder:text-[var(--label2)] md:text-sm" enterKeyHint="done" placeholder="Tambah persiapan…" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Persiapan baru" />
        </form>
        <ul className="border-t-[.5px] border-[var(--line)]">
          {tasks.map((t) => {
            const done = t.status === 'done'
            return <ItemRow key={t.id} title={t.title} done={done} lead={<CheckDot done={done} onClick={() => toggle(t)} label={done ? `Buka lagi '${t.title}'` : `Selesaikan '${t.title}'`} />} right={<Avatar who={t.assignee} size={26} ring={false} />}
              sub={t.due && !done && <span className={cx(t.due < addDays(0) && 'text-blush-dark')}>{whenLabel(t.due)}</span>} onOpen={() => toggle(t)} onDelete={() => remove('tasks', t.id, `menghapus persiapan '${t.title}'`)} />
          })}
          {!tasks.length && <li><Cell icon={Sparkles} title={`Pakai daftar saran (${TASK_IDEAS.length})`} onClick={seed} /></li>}
        </ul>
      </Group>
    </Section>
  )
}

export default function Lamaran({ setPage }) {
  const { data, update, remove, toast } = useStore()
  const phone = usePhone()
  const st = engagementStats(data)
  const [form, setForm] = useState(null) // 'event' | 'budget' | {cost} | {gift}
  const e = st.e
  const over = st.budget > 0 && st.spent > st.budget
  const gifts = [...(data.engagement_gifts ?? [])].sort((a, b) => Number(!!a.bought) - Number(!!b.bought))
  const costs = data.engagement_costs ?? []
  const openEvent = () => setForm('event')
  const when = st.days == null ? 'Kapan hari lamarannya?' : st.days < 0 ? 'Lamaran sudah berlangsung' : st.days === 0 ? 'Hari ini' : `${st.days} hari`

  const hero = <DuetWidget items={[{ id: 'lamaran', shape: 'hello', kicker: 'Menuju lamaran', title: when, sub: e.date ? <>{fmtDate(e.date, { weekday: 'long', day: 'numeric', month: 'long' })}{e.time ? ` · ${e.time}` : ''}{e.place && <span translate="no" className="block truncate">{e.place}</span>}</> : 'Catat tanggal, tempat, dan rombongan.', cta: e.date ? 'Ubah' : 'Atur acara', onClick: openEvent }]} />
  const details = [['Tempat', [e.place, e.address].filter(Boolean).join(', ')], ['Rombongan', e.delegation ? `${e.delegation} orang` : ''], ['Juru bicara', e.spokesman], ['Dress code', e.dresscode], ['Catatan', e.notes]].filter(([, v]) => v)
  const event = details.length > 0 && (
    <Section title="Detail acara" action="Ubah" onAction={openEvent}>
      <Group>{details.map(([l, v]) => <div key={l} className="cell"><span className="cell-body !items-baseline gap-4 text-base"><span className="shrink-0 text-[var(--label2)]">{l}</span><span translate="no" className="ml-auto min-w-0 break-words text-right">{v}</span></span></div>)}</Group>
    </Section>
  )
  const used = ENG_CATS.map((c) => ({ ...c, ...st.per[c.id] })).filter((r) => r.alloc || r.spent + r.planned)
  const budget = (
    <Section title="Anggaran lamaran" action="Atur" onAction={() => setForm('budget')}>
      <Group>
        {st.budget > 0 || st.spent > 0 || st.planned > 0 ? (
          <div className="p-4">
            <div className="flex items-baseline justify-between gap-3"><p className={cx('t-bold text-[28px] leading-tight tabular-nums', over && 'text-blush-dark')}>{rupiahShort(st.spent)}</p>{st.budget > 0 && <p className="text-base text-[var(--label2)]">dari {rupiahShort(st.budget)}</p>}</div>
            <div className="mt-3"><ProgressBar value={st.budget ? (st.spent / st.budget) * 100 : 0} over={over} /></div>
            <p className="mt-2 text-sm text-[var(--label2)]">{st.budget > 0 && <span className={cx(over && 'text-blush-dark')}>{over ? 'Lebih' : 'Sisa'} {rupiahShort(Math.abs(st.left))}</span>}{st.budget > 0 && st.planned > 0 && ' · '}{st.planned > 0 && <span>Rencana {rupiahShort(st.planned)}</span>}</p>
          </div>
        ) : <Cell title="Belum ada anggaran" sub="Terpisah dari anggaran pernikahan" onClick={() => setForm('budget')} />}
        {used.length > 0 && <ul className="border-t-[.5px] border-[var(--line)]">{used.map((r) => <ItemRow key={r.id} tx={false} title={r.name} sub={r.planned > 0 && <span>Rencana {rupiahShort(r.planned)}</span>} right={<span className={cx('shrink-0 text-[15px] tabular-nums md:text-[13px]', r.alloc > 0 && r.spent > r.alloc ? 'text-blush-dark' : 'text-[var(--label2)]')}>{rupiahShort(r.spent)}{r.alloc ? ` / ${rupiahShort(r.alloc).replace('Rp ', '')}` : ''}</span>} />)}</ul>}
      </Group>
    </Section>
  )
  const costList = (
    <Section title="Biaya" action={costs.length ? 'Tambah' : undefined} onAction={() => setForm({ cost: {} })}>
      <ul className="ios-group">
        {costs.map((c) => (
          <ItemRow key={c.id} title={c.title} value={rupiahShort(c.amount)} right={<Avatar who={c.payer} size={26} ring={false} />} onOpen={() => setForm({ cost: c })}
            sub={<><span className={cx(c.status === 'Lunas' && 'text-rose-dark')}>{c.status}</span> · <span>{catName(c.category)}</span>{c.date ? ` · ${fmtDate(c.date, { day: 'numeric', month: 'short' })}` : ''}</>}
            onDelete={() => { if (remove('engagement_costs', c.id, `menghapus biaya lamaran '${c.title}'`)) toast('Biaya dihapus', 'delete') }}
            footer={<ReviewBadge col="engagement_costs" item={c} onEdit={() => setForm({ cost: c })} compact />} />
        ))}
        {!costs.length && <li><Cell icon={Receipt} title="Catat biaya pertama" sub="Rencana, DP, atau lunas" onClick={() => setForm({ cost: {} })} /></li>}
      </ul>
    </Section>
  )
  const giftList = (
    <Section title="Hantaran" action={gifts.length ? 'Tambah' : undefined} onAction={() => setForm({ gift: {} })}>
      <ul className="ios-group">
        {gifts.map((g) => (
          <ItemRow key={g.id} title={g.name} done={g.bought} sub={[g.qty, g.price ? rupiah(g.price) : ''].filter(Boolean).join(' · ') || 'Belum ada harga'} right={<Avatar who={g.buyer} size={26} ring={false} />} onOpen={() => setForm({ gift: g })}
            onDelete={() => { if (remove('engagement_gifts', g.id, `menghapus hantaran '${g.name}'`)) toast('Hantaran dihapus', 'delete') }}
            lead={<CheckDot done={g.bought} label={g.bought ? `Tandai '${g.name}' belum dibeli` : `Tandai '${g.name}' sudah dibeli`}
              onClick={() => { update('engagement_gifts', g.id, { bought: !g.bought, boughtAt: !g.bought ? addDays(0) : '' }, !g.bought ? `membeli hantaran '${g.name}'` : `menandai hantaran '${g.name}' belum dibeli`); if (!g.bought) toast(`'${g.name}' sudah dibeli`) }} />}
            footer={<ReviewBadge col="engagement_gifts" item={g} onEdit={() => setForm({ gift: g })} compact />} />
        ))}
        {!gifts.length && <li className="p-4"><p className="mb-3 text-sm text-[var(--label2)]">Belum ada hantaran. Contoh yang biasa dibawa:</p><div className="flex flex-wrap gap-2">{GIFT_IDEAS.map((n) => <button key={n} type="button" onClick={() => setForm({ gift: { name: n } })} className="t-med h-9 cursor-pointer rounded-full bg-[var(--fill)] px-3.5 text-sm text-rose-dark active:scale-95">{n}</button>)}</div></li>}
      </ul>
    </Section>
  )
  const tasks = <Tasks onChecklist={() => setPage?.('checklist')} />
  return (
    <div className="mx-auto max-w-6xl pb-4">
      <PageHeader title="Lamaran" actions={<Button icon={Plus} onClick={() => setForm({ cost: {} })}>Tambah biaya lamaran</Button>} />
      {phone ? <div className="grid gap-7">{hero}{tasks}{giftList}{budget}{costList}{event}</div> : (
        <div className="grid items-start gap-6 lg:grid-cols-2"><div className="grid gap-6">{hero}{event}{tasks}</div><div className="grid gap-6">{budget}{costList}{giftList}</div></div>
      )}
      {form === 'event' && <EventForm onClose={() => setForm(null)} />}
      {form === 'budget' && <BudgetForm onClose={() => setForm(null)} />}
      {form?.cost && <CostForm initial={form.cost} onClose={() => setForm(null)} />}
      {form?.gift && <GiftForm initial={form.gift} onClose={() => setForm(null)} />}
    </div>
  )
}
