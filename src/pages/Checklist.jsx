import { useState } from 'react'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import { ListChecks, Plus, LayoutList, Columns3, Check, StickyNote, Pencil, ClipboardList, CircleDashed, Loader, AlertCircle } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, ApprovalBadge, ProgressBar, Toggle } from '../components/ui'
import { StatCard } from '../components/Dash'
import { PERIODS, TASK_STATUS, PRIORITIES, BUDGET_CATEGORIES, CATEGORY_ICON, CATEGORY_TONE, categoryName, USERS } from '../data/constants'
import { fmtDate, addDays, cx } from '../lib/utils'
import { useTaskActions } from '../lib/useTaskActions'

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
    <Modal img={IMG.checklist} open={open} onClose={onClose} title={initial?.id ? 'Ubah tugas' : 'Tambah tugas'}>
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
  const Icon = CATEGORY_ICON[t.category]
  const done = t.status === 'done'
  const late = !done && !!t.due && t.due < addDays(0)
  return (
    <motion.li layout className={cx('glass-strong flex items-start gap-3 p-3 transition', done && 'opacity-70')}>
      <button onClick={() => toggle(t)} aria-label={done ? `Batalkan selesai '${t.title}'` : `Tandai '${t.title}' selesai`}
        className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition cursor-pointer', done ? 'rose-grad border-transparent' : 'border-rose/60 hover:bg-rose/15')}>
        {done && <Check size={12} strokeWidth={3} />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <p className={cx('t-med min-w-0 text-sm', done && 'line-through')}>{t.title}</p>
          <Pill color={PRIORITIES[t.priority].color}>{PRIORITIES[t.priority].label}</Pill>
          {t.status === 'doing' && <Pill color="#FFAAA5">Proses</Pill>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className={`tone-${CATEGORY_TONE[t.category]} tone-bg tone-fg t-med flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]`}>{Icon && <Icon size={11} />}{categoryName(t.category)}</span>
          {t.period === 'lamaran' && <span className="t-med rounded-full bg-[#D99A1E]/15 px-2 py-0.5 text-[11px] text-[#9A6B00] dark:text-[#F2C14E]">Lamaran</span>}
          <span className={late ? 't-med text-blush-dark' : 'opacity-65'}>{t.due ? `${late ? 'Terlambat · ' : 'Tenggat '}${fmtDate(t.due)}` : 'Tanpa tenggat'}</span>
          {done && t.completedBy && <span className="opacity-65">Diselesaikan {USERS[t.completedBy]?.short}</span>}
          <span className="opacity-65">Dibuat {USERS[t.createdBy]?.short}</span>
        </div>
        {t.notes && <p className="mt-1.5 flex gap-1.5 text-xs opacity-75"><StickyNote size={12} className="mt-0.5 shrink-0 text-rose" />{t.notes}</p>}
        {t.needsApproval && <div className="mt-2"><ApprovalBadge item={t} onApprove={() => approve('tasks', t)} /></div>}
      </div>
      <Avatar who={t.assignee} size={26} />
      <button onClick={() => onEdit(t)} aria-label={`Ubah '${t.title}'`} className="rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"><Pencil size={15} /></button>
    </motion.li>
  )
}

function Kanban({ tasks, onEdit }) {
  const { setStatus } = useTaskActions()
  const [over, setOver] = useState(null)
  return (
    <div className="fit-fill grid gap-4 md:grid-cols-3">
      {TASK_STATUS.map((col) => {
        const items = tasks.filter((t) => t.status === col.id)
        return (
          <div key={col.id}
            onDragOver={(e) => { e.preventDefault(); setOver(col.id) }} onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const t = tasks.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (t) setStatus(t, col.id) }}
            className={cx('glass flex min-h-[300px] flex-col p-4 transition md:min-h-0', over === col.id && 'ring-2 ring-rose')}>
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <h3 className="t-bold flex items-center gap-2 text-sm"><span className="h-2.5 w-2.5 rounded-full" style={{ background: col.color }} />{col.label}</h3>
              <span className="t-med rounded-full bg-rose/10 px-2 py-0.5 text-[11px] text-rose-dark">{items.length}</span>
            </div>
            <div className="fit-scroll flex-1 space-y-2 pr-1">
              {items.map((t) => (
                <motion.div layout key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                  className="glass-strong glass-hover cursor-grab p-3 active:cursor-grabbing" tabIndex={0} aria-label={t.title}>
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
                    <button onClick={() => onEdit(t)} aria-label={`Ubah '${t.title}'`} className="opacity-60 hover:opacity-100 cursor-pointer"><Pencil size={13} /></button>
                  </div>
                </motion.div>
              ))}
              {items.length === 0 && <p className="rounded-xl border-2 border-dashed border-rose/20 py-8 text-center text-xs opacity-60">Seret tugas ke sini</p>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Checklist() {
  const { data } = useStore()
  const [view, setView] = useState('list')
  const [who, setWho] = useState('semua')
  const [editing, setEditing] = useState(null)
  const tasks = data.tasks.filter((t) => who === 'semua' || t.assignee === who)
  const doneCount = data.tasks.filter((t) => t.status === 'done').length
  const doing = data.tasks.filter((t) => t.status === 'doing').length
  const lateCount = data.tasks.filter((t) => t.status !== 'done' && t.due && t.due < addDays(0)).length
  const pctDone = data.tasks.length ? Math.round((doneCount / data.tasks.length) * 100) : 0
  const num = (n) => String(Math.round(n))
  const stats = [
    { img: STILL.goals, icon: ListChecks, label: 'Selesai', num: pctDone, fmt: (n) => `${Math.round(n)}%`, sub: `${doneCount} dari ${data.tasks.length} tugas`, pct: pctDone },
    { img: STILL.checklist, icon: CircleDashed, label: 'Belum mulai', num: data.tasks.filter((t) => t.status === 'todo').length, fmt: num, sub: 'Menunggu dikerjakan' },
    { img: STILL.operations, icon: Loader, label: 'Sedang proses', num: doing, fmt: num, sub: 'Dikerjakan sekarang' },
    { img: STILL.calendar, icon: AlertCircle, label: 'Terlambat', num: lateCount, fmt: num, sub: lateCount ? 'Lewat tenggat' : 'Semua tepat waktu', alert: lateCount > 0 },
  ]

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.checklist} icon={ListChecks} title="Checklist" subtitle={`${doneCount} dari ${data.tasks.length} selesai`}
        actions={<Button icon={Plus} onClick={() => setEditing({})}>Tambah tugas</Button>} />

      <section aria-label="Ringkasan checklist" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="glass-strong flex p-1" role="tablist" aria-label="Tampilan">
          {[['list', 'List', LayoutList], ['kanban', 'Kanban', Columns3]].map(([id, label, I]) => (
            <button key={id} role="tab" aria-selected={view === id} onClick={() => setView(id)}
              className={cx('t-med flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs transition cursor-pointer', view === id ? 'rose-grad' : 'opacity-70 hover:opacity-100')}><I size={14} />{label}</button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {['semua', 'p1', 'p2', 'berdua'].map((w) => (
            <button key={w} onClick={() => setWho(w)} className={cx('t-med rounded-full px-3 py-1.5 text-xs transition cursor-pointer', who === w ? 'rose-grad' : 'glass-strong')}>
              {w === 'semua' ? 'Semua' : USERS[w].short}
            </button>
          ))}
        </div>
      </div>

      {tasks.length === 0 ? (
        <Glass className="fit-fill"><Empty icon={ClipboardList} title="Belum ada tugas" text="Mulai catat langkah persiapan kalian." action={<Button icon={Plus} onClick={() => setEditing({})}>Tambah tugas</Button>} /></Glass>
      ) : view === 'kanban' ? (
        <Kanban tasks={tasks} onEdit={setEditing} />
      ) : (
        <div className="fit-fill fit-scroll space-y-4 pr-1">
          {PERIODS.map((p) => {
            const items = tasks.filter((t) => t.period === p.id).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')))
            if (!items.length) return null
            const pct = Math.round((items.filter((t) => t.status === 'done').length / items.length) * 100)
            return (
              <Glass key={p.id} className="p-4 md:p-5">
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="t-bold whitespace-nowrap text-sm">{p.label}</h2>
                  <span className="t-med rounded-full bg-[#62BE9A]/12 px-2 py-0.5 text-[11px] text-[#3E9C78]">{items.length} tugas</span>
                  <div className="flex-1"><ProgressBar value={pct} color="#FF8B94" /></div>
                  <span className="t-bold text-xs text-rose-dark">{pct}%</span>
                </div>
                <ul className="space-y-2">{items.map((t) => <TaskRow key={t.id} t={t} onEdit={setEditing} />)}</ul>
              </Glass>
            )
          })}
        </div>
      )}

      {editing && <TaskForm open onClose={() => setEditing(null)} initial={editing.id ? editing : null} />}
    </div>
  )
}
