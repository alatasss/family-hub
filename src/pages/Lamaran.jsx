/* Lamaran: detail acara, anggaran sendiri (terpisah dari anggaran pernikahan), biaya, hantaran, dan persiapan. */
import { useState } from 'react'
import { Plus, Pencil, Wallet, CalendarHeart, MapPin, Users, Mic, Shirt, Clock, Check, Trash2, Gift, ListChecks, Receipt, PiggyBank, Sparkles, StickyNote } from 'lucide-react'
import { useStore } from '../store/store'
import { STILL } from '../assets/icons/still'
import { ReviewBadge } from '../components/Review'
import { StatCard } from '../components/Dash'
import { Button, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, ProgressBar, PageHeader, Collapsible, Toggle, MoneyInput, TotalSummary, WalletSelect, defaultWallet } from '../components/ui'
import { isOpen } from '../lib/approval'
import { ENG_CATS, engagementStats, newTask, isPaid } from '../lib/premarital'
import { useTaskActions } from '../lib/useTaskActions'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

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
    <Modal img={STILL.lamaran} open onClose={onClose} title="Detail acara lamaran">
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
    <Modal img={STILL.budget} open onClose={onClose} title="Anggaran lamaran" subtitle="Isi per kategori, totalnya dihitung otomatis. Terpisah dari anggaran pernikahan.">
      <form onSubmit={submit} className="grid gap-4">
        {legacy.rest > 0 && <p className="rounded-xl bg-[#F2A774]/12 px-3 py-2 text-xs text-[#B5653A]">Total lama {rupiah(legacy.rest)} yang belum dibagi dimasukkan ke Lain-lain. Pindahkan ke kategori yang sesuai.</p>}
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
    <Modal img={STILL.budget} open onClose={onClose} title={initial?.id ? 'Ubah biaya lamaran' : 'Tambah biaya lamaran'}>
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
    <Modal img={STILL.seserahan} open onClose={onClose} title={initial?.id ? 'Ubah hantaran' : 'Tambah hantaran'}>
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

const Check2 = ({ on, onClick, label }) => (
  <button type="button" onClick={onClick} aria-label={label} aria-pressed={on}
    className={cx('flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition', on ? 'rose-grad border-transparent' : 'border-rose/60 hover:bg-rose/15')}>
    {on && <Check size={12} strokeWidth={3} />}
  </button>
)

function Tasks({ onChecklist }) {
  const { data, add, remove, toast, user } = useStore()
  const { toggle } = useTaskActions()
  const [title, setTitle] = useState('')
  // satu daftar dengan Checklist: periode "Persiapan Lamaran"
  const tasks = (data.tasks ?? []).filter((t) => t.period === 'lamaran')
  const done = tasks.filter((t) => t.status === 'done').length
  const due = data.engagement?.date ?? ''
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    add('tasks', newTask({ title: title.trim(), period: 'lamaran', assignee: user === 'p2' ? 'p2' : 'p1', due }), `menambahkan persiapan lamaran '${title.trim()}'`)
    setTitle('')
  }
  const seed = () => { [...TASK_IDEAS].reverse().forEach((t) => add('tasks', newTask({ title: t, period: 'lamaran', due }))); toast('Daftar persiapan ditambahkan ke Checklist') }
  return (
    <Collapsible id="lamaran-tasks" title={`Persiapan lamaran${tasks.length ? ` · ${done}/${tasks.length}` : ''}`} icon={ListChecks} phoneOpen={false} scroll className="md:min-w-0 md:flex-1"
      right={<button type="button" onClick={onChecklist} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Di Checklist</button>}>
      {tasks.length > 0 && <div className="mb-3"><ProgressBar value={(done / tasks.length) * 100} color="#62BE9A" /></div>}
      <form onSubmit={submit} className="mb-3 flex gap-2">
        <input className="input" placeholder="Tambah persiapan…" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Persiapan baru" />
        <Button type="submit" icon={Plus} aria-label="Tambah persiapan" className="!px-3"><span className="max-sm:sr-only">Tambah</span></Button>
      </form>
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <p className="text-sm opacity-65">Belum ada daftar persiapan.</p>
          <Button variant="ghost" size="sm" icon={Sparkles} onClick={seed}>Pakai daftar saran ({TASK_IDEAS.length})</Button>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {tasks.map((t) => {
            const isDone = t.status === 'done'
            return (
              <li key={t.id} className={cx('glass-strong flex items-center gap-3 px-3 py-2', isDone && 'opacity-70')}>
                <Check2 on={isDone} onClick={() => toggle(t)} label={isDone ? `Buka lagi '${t.title}'` : `Selesaikan '${t.title}'`} />
                <span className="min-w-0 flex-1">
                  <span className={cx('block text-sm', isDone && 'line-through')}>{t.title}</span>
                  {t.due && !isDone && <span className={cx('block text-[11px]', t.due < addDays(0) ? 't-med text-blush-dark' : 'opacity-55')}>{t.due < addDays(0) ? 'Terlambat · ' : 'Tenggat '}{fmtDate(t.due, { day: 'numeric', month: 'short' })}</span>}
                </span>
                <Avatar who={t.assignee} size={22} />
                <button type="button" onClick={() => remove('tasks', t.id, `menghapus persiapan '${t.title}'`)} aria-label={`Hapus '${t.title}'`} className="cursor-pointer opacity-40 hover:opacity-100"><Trash2 size={14} /></button>
              </li>
            )
          })}
        </ul>
      )}
    </Collapsible>
  )
}

const Info = ({ icon: Icon, label, children }) => children ? (
  <div className="flex items-start gap-2.5 text-sm">
    <Icon size={16} className="mt-0.5 shrink-0 text-rose-dark" aria-hidden="true" />
    <div className="min-w-0"><p className="text-[11px] opacity-60">{label}</p><p className="break-words">{children}</p></div>
  </div>
) : null

export default function Lamaran({ setPage }) {
  const { data, update, toast } = useStore()
  const st = engagementStats(data)
  const [form, setForm] = useState(null) // 'event' | 'budget' | {cost} | {gift}
  const e = st.e
  const hasEvent = e.date || e.place
  const over = st.budget > 0 && st.spent > st.budget
  const gifts = data.engagement_gifts ?? []
  const costs = data.engagement_costs ?? []
  const giftsReady = gifts.filter((g) => g.bought).length

  const stats = [
    { img: STILL.budget, icon: Wallet, label: 'Anggaran lamaran', num: st.budget, fmt: rupiahShort, sub: st.budget ? 'Ketuk untuk mengatur' : 'Belum diatur', go: 'budget' },
    { img: STILL.seserahan, icon: Receipt, label: 'Sudah dibayar', num: st.spent, fmt: rupiahShort, sub: st.budget ? `${Math.round((st.spent / st.budget) * 100)}% anggaran` : `Rencana ${rupiahShort(st.planned)}`, pct: st.budget ? (st.spent / st.budget) * 100 : 0 },
    { img: STILL.goals, icon: PiggyBank, label: over ? 'Lebih anggaran' : 'Sisa anggaran', num: Math.abs(st.left), fmt: rupiahShort, sub: st.planned ? `Masih direncanakan ${rupiahShort(st.planned)}` : 'Tidak ada rencana tertunda' },
    { img: STILL.calendar, icon: CalendarHeart, label: 'Menuju lamaran', num: Math.max(0, st.days ?? 0), fmt: (n) => (st.days == null ? '–' : st.days < 0 ? 'Selesai' : st.days === 0 ? 'Hari ini' : `${Math.round(n)} hari`), sub: e.date ? fmtDate(e.date) : 'Atur tanggal', go: 'event' },
  ]

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.lamaran} icon={Gift} title="Lamaran" subtitle="Acara, anggaran, hantaran, dan persiapan lamaran"
        actions={<>
          <Button variant="ghost" icon={Pencil} onClick={() => setForm('event')}>Detail acara</Button>
          <Button icon={Wallet} onClick={() => setForm('budget')}>Atur anggaran</Button>
        </>} />

      <section aria-label="Ringkasan lamaran" className="grid shrink-0 grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {stats.map((s, i) => <StatCard key={s.label} s={s} i={i} onOpen={s.go ? () => setForm(s.go) : undefined} />)}
      </section>

      {/* desktop: halaman tidak di-scroll, hanya isi tiap kolom */}
      <div className="fit-fill grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="flex min-h-0 flex-col gap-3 sm:gap-4">
        <Collapsible id="lamaran-event" title="Detail acara" icon={CalendarHeart} scroll className="md:max-h-[50%]"
          right={<button type="button" onClick={() => setForm('event')} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Ubah</button>}>
          {hasEvent ? (
            <div className="space-y-3">
              <Info icon={CalendarHeart} label="Waktu">{e.date ? `${fmtDate(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${e.time ? ` · ${e.time}` : ''}` : ''}</Info>
              <Info icon={MapPin} label="Tempat">{[e.place, e.address].filter(Boolean).join(' · ')}</Info>
              <Info icon={Users} label="Rombongan">{e.delegation ? `${e.delegation} orang` : ''}</Info>
              <Info icon={Mic} label="Juru bicara">{e.spokesman}</Info>
              <Info icon={Shirt} label="Dress code">{e.dresscode}</Info>
              <Info icon={StickyNote} label="Catatan">{e.notes}</Info>
            </div>
          ) : <Empty img={STILL.lamaran} title="Belum ada detail acara" text="Catat tanggal, tempat, dan rombongan lamaran." action={<Button size="sm" icon={Clock} onClick={() => setForm('event')}>Atur acara</Button>} />}
        </Collapsible>

        <Collapsible id="lamaran-alloc" title="Anggaran per kategori" icon={Wallet} phoneOpen={false} scroll className="md:flex-1"
          right={<button type="button" onClick={() => setForm('budget')} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Atur</button>}>
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {ENG_CATS.map((c) => {
              const r = st.per[c.id]
              const base = r.alloc || r.spent + r.planned
              if (!base) return null
              const o = r.alloc > 0 && r.spent > r.alloc
              return (
                <li key={c.id}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                    <span className="t-med truncate">{c.name}</span>
                    <span className={cx('shrink-0 text-xs tabular-nums', o ? 'text-rose-dark' : 'opacity-70')}>{rupiahShort(r.spent)}{r.alloc ? ` / ${rupiahShort(r.alloc)}` : ''}</span>
                  </div>
                  <ProgressBar value={base ? (r.spent / base) * 100 : 0} over={o} />
                  {r.planned > 0 && <p className="mt-0.5 text-[11px] opacity-55">+ rencana {rupiahShort(r.planned)}</p>}
                </li>
              )
            })}
          </ul>
          {!st.allocSum && !st.spent && !st.planned && <p className="text-sm opacity-60">Belum ada anggaran. Isi alokasi per kategori lewat <b>Atur anggaran</b>, totalnya dihitung otomatis.</p>}
        </Collapsible>
        </div>

        <Collapsible id="lamaran-costs" title={`Biaya lamaran${costs.length ? ` · ${costs.length}` : ''}`} icon={Receipt} scroll
          right={<Button size="sm" icon={Plus} onClick={() => setForm({ cost: {} })}>Tambah</Button>}>
          {costs.length === 0 ? <p className="py-3 text-center text-sm opacity-60">Belum ada biaya. Catat rencana maupun pembayaran (DP / lunas).</p> : (
            <ul className="space-y-1.5">
              {costs.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => setForm({ cost: c })} className="glass-strong flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left hover:border-rose/40">
                    <span className="min-w-0 flex-1">
                      <span translate="no" className="t-med block truncate text-sm">{c.title}</span>
                      <span className="block truncate text-[11px] opacity-60">{catName(c.category)}{c.date ? ` · ${fmtDate(c.date, { day: 'numeric', month: 'short' })}` : ''}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="t-bold whitespace-nowrap text-sm">{rupiahShort(c.amount)}</span>
                      <Pill color={c.status === 'Lunas' ? '#3E9C78' : c.status === 'DP' ? '#D95F6B' : '#5F7268'}>{c.status}</Pill>
                    </span>
                    <Avatar who={c.payer} size={22} />
                  </button>
                  <div className="px-2"><ReviewBadge col="engagement_costs" item={c} onEdit={() => setForm({ cost: c })} compact /></div>
                </li>
              ))}
            </ul>
          )}
        </Collapsible>

        <div className="flex min-h-0 flex-col gap-3 sm:gap-4 md:col-span-2 md:flex-row xl:col-span-1 xl:flex-col">
        <Collapsible id="lamaran-gifts" title={`Hantaran${gifts.length ? ` · ${giftsReady}/${gifts.length} dibeli` : ''}`} icon={Gift} phoneOpen={false} scroll className="md:min-w-0 md:flex-1"
          right={<Button size="sm" icon={Plus} onClick={() => setForm({ gift: {} })}>Tambah</Button>}>
          {gifts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-3 text-center">
              <p className="text-sm opacity-60">Belum ada hantaran. Contoh yang biasa dibawa:</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {GIFT_IDEAS.map((n) => <button key={n} type="button" onClick={() => setForm({ gift: { name: n } })} className="t-med cursor-pointer rounded-full bg-rose/10 px-3 py-1 text-xs text-rose-dark hover:bg-rose/15">+ {n}</button>)}
              </div>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {gifts.map((g) => (
                <li key={g.id} className={cx('glass-strong flex items-center gap-3 px-3 py-2', g.bought && 'opacity-75')}>
                  <Check2 on={g.bought} label={g.bought ? `Tandai '${g.name}' belum dibeli` : `Tandai '${g.name}' sudah dibeli`}
                    onClick={() => { update('engagement_gifts', g.id, { bought: !g.bought, boughtAt: !g.bought ? addDays(0) : '' }, !g.bought ? `membeli hantaran '${g.name}'` : `menandai hantaran '${g.name}' belum dibeli`); if (!g.bought) toast(`'${g.name}' sudah dibeli`) }} />
                  <button type="button" onClick={() => setForm({ gift: g })} className="min-w-0 flex-1 cursor-pointer text-left">
                    <span translate="no" className={cx('t-med block truncate text-sm', g.bought && 'line-through')}>{g.name}</span>
                    <span className="block truncate text-[11px] opacity-60">{[g.qty, g.price ? rupiah(g.price) : ''].filter(Boolean).join(' · ') || 'Belum ada harga'}</span>
                  </button>
                  <Avatar who={g.buyer} size={22} />
                  <ReviewBadge col="engagement_gifts" item={g} onEdit={() => setForm({ gift: g })} compact />
                </li>
              ))}
            </ul>
          )}
        </Collapsible>
        <Tasks onChecklist={() => setPage?.('checklist')} />
        </div>
      </div>

      {form === 'event' && <EventForm onClose={() => setForm(null)} />}
      {form === 'budget' && <BudgetForm onClose={() => setForm(null)} />}
      {form?.cost && <CostForm initial={form.cost} onClose={() => setForm(null)} />}
      {form?.gift && <GiftForm initial={form.gift} onClose={() => setForm(null)} />}
    </div>
  )
}
