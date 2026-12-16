import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, LayoutList, Columns3, Pencil, ClipboardList, CircleDashed, Loader, AlertCircle } from 'lucide-react'
import { IMG } from '../data/illus'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar, Pill, Modal, Field, WhoSelect, WhoFilter, FormActions, Empty, ApprovalBadge, Toggle } from '../components/ui'
import { Section, CheckDot, ItemRow } from '../components/ios'
import { Stats } from '../components/Dash'
import { PERIODS, TASK_STATUS, PRIORITIES, BUDGET_CATEGORIES, categoryName } from '../data/constants'
import { fmtDate, addDays, cx } from '../lib/utils'
import { useTaskActions } from '../lib/useTaskActions'
import { usePhone } from '../lib/shell'
import { whenLabel } from './World'

const blank = () => ({ title: '', period: '6b', category: 'lain', assignee: 'berdua', due: addDays(7), priority: 'sedang', status: 'todo', notes: '', needsApproval: false })

export function TaskForm({ open, onClose, initial }) {
  const { add, update, remove, toast, user } = useStore()
  const [f, setF] = useState(initial ?? blank())
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return toast('Judul tugas wajib diisi', 'warn')
    if (initial?.id) { update('tasks', initial.id, f, `mengubah tugas '${f.title}'`); toast('Tugas disimpan') }
    else { add('tasks', { ...f, approvals: { p1: false, p2: false, [user]: f.needsApproval } }, `menambahkan tugas '${f.title}'`); toast('Tugas baru ditambahkan') }
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Ubah tugas' : 'Tambah tugas'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Judul"><input className="input" value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Periode"><select className="input" value={f.period} onChange={set('period')}>{PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></Field>
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Tenggat"><input type="date" className="input" value={f.due} onChange={set('due')} /></Field>
          <Field label="Prioritas"><select className="input" value={f.priority} onChange={set('priority')}>{Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
        </div>
        <Field label="Penanggung jawab"><WhoSelect value={f.assignee} onChange={set('assignee')} /></Field>
        <Field label="Status"><select className="input" value={f.status} onChange={set('status')}>{TASK_STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
        <Field label="Catatan"><textarea className="input min-h-20" value={f.notes} onChange={set('notes')} /></Field>
        <Field label="Persetujuan berdua"><Toggle checked={f.needsApproval} onChange={(b) => setF({ ...f, needsApproval: b })} on="Butuh persetujuan berdua" off="Tidak perlu persetujuan" label="Butuh persetujuan berdua" /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('tasks', initial.id, `menghapus tugas '${initial.title}'`); toast('Tugas dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

function TaskRow({ t, onEdit }) {
  const { toggle, approve } = useTaskActions()
  const { remove, toast } = useStore()
  const done = t.status === 'done'
  const late = !done && !!t.due && t.due < addDays(0)
  return (
    <ItemRow done={done} title={t.title} onOpen={() => onEdit(t)} onDelete={() => { remove('tasks', t.id, `menghapus tugas '${t.title}'`); toast('Tugas dihapus', 'delete') }}
      lead={<CheckDot done={done} onClick={() => toggle(t)} label={done ? `Batalkan selesai '${t.title}'` : `Tandai '${t.title}' selesai`} />}
      sub={<>{t.due && !done && <><span className={cx(late && 'text-blush-dark')}>{whenLabel(t.due)}</span> · </>}{!done && t.priority === 'tinggi' && <><span>Penting</span> · </>}<span>{categoryName(t.category)}</span>{t.status === 'doing' && <> · <span className="text-rose-dark">Proses</span></>}</>}
      right={<Avatar who={t.assignee} size={26} ring={false} />}
      footer={(t.notes || t.needsApproval) && <div className="mt-1 grid gap-1.5">{t.notes && <p translate="no" className="line-clamp-2 text-sm leading-snug text-[var(--label2)] md:text-[13px]">{t.notes}</p>}{t.needsApproval && <ApprovalBadge item={t} onApprove={() => approve('tasks', t)} />}</div>} />
  )
}

function Kanban({ tasks, onEdit }) {
  const { setStatus } = useTaskActions()
  const [over, setOver] = useState(null)
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TASK_STATUS.map((col) => {
        const items = tasks.filter((t) => t.status === col.id)
        return (
          <div key={col.id}
            onDragOver={(e) => { e.preventDefault(); setOver(col.id) }} onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const t = tasks.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (t) setStatus(t, col.id) }}
            className={cx('flex min-h-[300px] flex-col rounded-[22px] bg-[var(--card)] p-4 transition', over === col.id && 'ring-2 ring-rose')}>
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <h3 className="t-bold flex items-center gap-2 text-sm"><span className="h-2.5 w-2.5 rounded-full" style={{ background: col.color }} />{col.label}</h3>
              <span className="t-med text-sm text-[var(--label2)]">{items.length}</span>
            </div>
            <div className="flex-1 space-y-2">
              {items.map((t) => (
                <motion.div layout key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                  className="cursor-grab rounded-[14px] bg-[var(--inner)] p-3 active:cursor-grabbing" tabIndex={0} aria-label={t.title}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="t-med min-w-0 text-sm">{t.title}</p>
                    <Avatar who={t.assignee} size={22} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Pill color={PRIORITIES[t.priority].color}>{PRIORITIES[t.priority].label}</Pill>
                    {t.due && <span className="text-xs opacity-65">{fmtDate(t.due, { day: 'numeric', month: 'short' })}</span>}
                    {t.needsApproval && <ApprovalBadge item={t} />}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <label className="sr-only" htmlFor={`st-${t.id}`}>Pindahkan status</label>
                    <select id={`st-${t.id}`} value={t.status} onChange={(e) => setStatus(t, e.target.value)} className="select">
                      {TASK_STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                    <button onClick={() => onEdit(t)} aria-label={`Ubah '${t.title}'`} className="opacity-65 hover:opacity-100 cursor-pointer"><Pencil size={13} /></button>
                  </div>
                </motion.div>
              ))}
              {items.length === 0 && <p className="rounded-[14px] border-2 border-dashed border-[var(--line)] py-8 text-center text-xs opacity-65">Seret tugas ke sini</p>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Checklist() {
  const { data } = useStore()
  const phone = usePhone()
  const [view, setView] = useState('list')
  const [who, setWho] = useState('semua')
  const [editing, setEditing] = useState(null)
  const tasks = data.tasks.filter((t) => who === 'semua' || t.assignee === who)
  const count = (st) => data.tasks.filter((t) => t.status === st).length
  const done = count('done')
  const late = data.tasks.filter((t) => t.status !== 'done' && t.due && t.due < addDays(0)).length
  const pct = data.tasks.length ? Math.round((done / data.tasks.length) * 100) : 0
  const num = (n) => String(Math.round(n))
  return (
    <div className={cx('mx-auto grid gap-4 pb-4', view === 'kanban' ? 'max-w-6xl' : 'max-w-4xl')}>
      <PageHeader title="Checklist" actions={<Button icon={Plus} onClick={() => setEditing({})}>Tambah tugas</Button>} />
      <Stats label="Ringkasan checklist" items={[
        { img: IMG.goals, label: 'Selesai', num: pct, fmt: (n) => `${Math.round(n)}%`, sub: `${done} dari ${data.tasks.length} tugas`, pct },
        { icon: CircleDashed, label: 'Belum mulai', num: count('todo'), fmt: num, sub: 'Menunggu dikerjakan' },
        { icon: Loader, label: 'Proses', num: count('doing'), fmt: num, sub: 'Dikerjakan sekarang' },
        { icon: AlertCircle, label: 'Terlambat', num: late, fmt: num, sub: late ? 'Lewat tenggat' : 'Semua tepat waktu', alert: late > 0 },
      ]} />
      {data.tasks.length > 0 && (
        <div className="flex items-center justify-between gap-2">
          <WhoFilter value={who} onChange={setWho} />
          {/* papan digeser dengan tetikus, jadi hanya di layar lebar */}
          {!phone && <div role="tablist" aria-label="Tampilan" className="flex">
            {[['list', 'Daftar', LayoutList], ['kanban', 'Papan', Columns3]].map(([id, label, I]) => <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className="t-med flex h-8 cursor-pointer items-center gap-1.5 px-3 text-[13px]"><I size={15} aria-hidden="true" />{label}</button>)}
          </div>}
        </div>
      )}
      {tasks.length === 0 ? (
        <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={ClipboardList} title="Belum ada tugas" text="Mulai catat langkah persiapan kalian." action={<Button onClick={() => setEditing({})}>Tambah tugas</Button>} /></div>
      ) : view === 'kanban' && !phone ? <Kanban tasks={tasks} onEdit={setEditing} /> : (
        <div className="grid gap-6 pt-1">
          {PERIODS.map((p) => {
            const items = tasks.filter((t) => t.period === p.id).sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || String(a.due || '9').localeCompare(String(b.due || '9')))
            if (!items.length) return null
            return (
              <Section key={p.id} title={p.label} right={<span className="t-med text-sm tabular-nums text-[var(--label2)]">{items.filter((t) => t.status === 'done').length}/{items.length}</span>}>
                <ul className="ios-group">{items.map((t) => <TaskRow key={t.id} t={t} onEdit={setEditing} />)}</ul>
              </Section>
            )
          })}
        </div>
      )}
      {editing && <TaskForm open onClose={() => setEditing(null)} initial={editing.id ? editing : null} />}
    </div>
  )
}
