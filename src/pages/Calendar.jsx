import { locale } from '../lib/i18n'
import { IMG } from '../data/illus'
import { useState } from 'react'
import { STILL } from '../assets/icons/still'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, MapPin, Clock, CalendarCheck, CalendarClock, CalendarHeart } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, IconButton, Avatar, Modal, Field, WhoSelect, FormActions, CardTitle, Empty } from '../components/ui'
import { StatCard } from '../components/Dash'
import { EVENT_TYPES, USERS } from '../data/constants'
import { isoDay, fmtDate, cx } from '../lib/utils'

const WHO_COLOR = { p1: '#C9505C', p2: '#E8707B', berdua: '#FF8B94' }
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function EventForm({ initial, onClose }) {
  const { add, update, remove, toast } = useStore()
  const [f, setF] = useState(initial?.id ? initial : { title: '', type: 'vendor', date: initial?.date ?? isoDay(new Date()), time: '10:00', who: 'berdua', location: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return toast('Judul acara wajib diisi', 'warn')
    if (initial?.id) { update('events', f.id, f, `mengubah jadwal '${f.title}'`); toast('Jadwal disimpan') }
    else { add('events', f, `menambahkan jadwal '${f.title}' pada ${fmtDate(f.date)}`); toast('Jadwal ditambahkan') }
    onClose()
  }
  return (
    <Modal img={IMG.calendar} open onClose={onClose} title={initial?.id ? 'Ubah Jadwal' : 'Jadwal Baru'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Judul"><input className="input" value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jenis"><select className="input" value={f.type} onChange={set('type')}>{Object.entries(EVENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
          <Field label="Lokasi"><input className="input" value={f.location} onChange={set('location')} /></Field>
          <Field label="Tanggal"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="Jam"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field>
        </div>
        <Field label="Untuk"><WhoSelect value={f.who} onChange={set('who')} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('events', f.id, `menghapus jadwal '${f.title}'`); toast('Jadwal dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

export default function CalendarPage() {
  const { data } = useStore()
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [selected, setSelected] = useState(isoDay(new Date()))
  const [edit, setEdit] = useState(null)

  const y = cursor.getFullYear(), m = cursor.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const daysIn = new Date(y, m + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((offset + daysIn) / 7) * 7 }, (_, i) => { const d = i - offset + 1; return d > 0 && d <= daysIn ? isoDay(new Date(y, m, d)) : null })
  const byDay = (d) => data.events.filter((e) => e.date === d).sort((a, b) => a.time.localeCompare(b.time))
  const today = isoDay(new Date())
  const dayEvents = byDay(selected)
  const monthKey = isoDay(cursor).slice(0, 7)
  const inMonth = data.events.filter((e) => e.date.startsWith(monthKey)).length
  const next = data.events.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]
  const week = data.events.filter((e) => e.date >= today && e.date <= isoDay(new Date(Date.now() + 7 * 864e5))).length
  const num = (n) => String(Math.round(n))

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.calendar} icon={CalendarDays} title="Kalender" subtitle="Fitting, vendor, akad, resepsi"
        actions={<Button icon={Plus} onClick={() => setEdit({ date: selected })}>Jadwal Baru</Button>} />

      <section aria-label="Ringkasan jadwal" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { img: STILL.calendar, icon: CalendarDays, label: 'Semua jadwal', num: data.events.length, fmt: num, sub: 'Tercatat di kalender' },
          { img: STILL.diary, icon: CalendarCheck, label: 'Bulan ini', num: inMonth, fmt: num, sub: cursor.toLocaleDateString(locale(), { month: 'long', year: 'numeric' }) },
          { img: STILL.operations, icon: CalendarClock, label: '7 hari ke depan', num: week, fmt: num, sub: week ? 'Siapkan dari sekarang' : 'Minggu yang tenang' },
          { img: STILL.marriage, icon: CalendarHeart, label: 'Berikutnya', num: next ? Math.max(0, Math.round((new Date(next.date) - new Date(today)) / 864e5)) : 0, fmt: (n) => (next ? `${Math.round(n)} hari` : '-'), sub: next ? next.title : 'Belum ada jadwal' },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>

      <div className="fit-fill grid gap-4 md:grid-cols-3">
        <Glass className="flex min-h-0 flex-col p-4 md:col-span-2">
          <div className="mb-2 flex shrink-0 items-center justify-between">
            <IconButton icon={ChevronLeft} label="Bulan sebelumnya" onClick={() => setCursor(new Date(y, m - 1, 1))} />
            <h2 className="t-bold text-base capitalize">{cursor.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</h2>
            <IconButton icon={ChevronRight} label="Bulan berikutnya" onClick={() => setCursor(new Date(y, m + 1, 1))} />
          </div>
          <div className="mb-1.5 grid shrink-0 grid-cols-7 gap-1 md:gap-1.5">
            {DAYS.map((d) => <div key={d} className="t-med text-center text-[11px] uppercase tracking-wide opacity-55">{d}</div>)}
          </div>
          <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7 gap-1 md:gap-1.5">
            {cells.map((d, i) => {
              if (!d) return <div key={i} />
              const ev = byDay(d)
              return (
                <button key={d} onClick={() => setSelected(d)} aria-label={`${fmtDate(d)}, ${ev.length} acara`} aria-pressed={selected === d}
                  className={cx('flex min-h-[56px] flex-col items-stretch overflow-hidden rounded-xl p-1 text-left transition md:min-h-0 md:p-1.5 cursor-pointer',
                    selected === d ? 'glass-strong ring-2 ring-rose' : 'hover:bg-rose/5 dark:hover:bg-white/5')}>
                  <span className={cx('t-med mb-1 flex h-6 w-6 items-center justify-center self-start rounded-full text-xs', d === today && 'rose-grad')}>{Number(d.slice(8))}</span>
                  <div className="hidden space-y-0.5 md:block">
                    {ev.slice(0, 2).map((e) => <span key={e.id} className="block truncate rounded-md px-1.5 py-0.5 text-[10px] text-white" style={{ background: WHO_COLOR[e.who] }}>{e.title}</span>)}
                    {ev.length > 2 && <span className="t-med block text-[10px] opacity-60">+{ev.length - 2} lagi</span>}
                  </div>
                  <div className="flex gap-0.5 md:hidden">{ev.slice(0, 3).map((e) => <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: WHO_COLOR[e.who] }} />)}</div>
                </button>
              )
            })}
          </div>
          <div className="mt-2 flex shrink-0 flex-wrap gap-3 text-xs opacity-80">
            {Object.entries(WHO_COLOR).map(([k, c]) => <span key={k} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded" style={{ background: c }} />{k === 'berdua' ? 'Berdua' : USERS[k].short}</span>)}
          </div>
        </Glass>

        <Glass className="flex min-h-0 flex-col p-4">
          <CardTitle icon={CalendarDays}>{fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</CardTitle>
          {dayEvents.length === 0 ? (
            <Empty icon={CalendarDays} title="Tidak ada jadwal" text="Hari yang tenang. Mau tambahkan sesuatu?" action={<Button size="sm" icon={Plus} onClick={() => setEdit({ date: selected })}>Tambah</Button>} />
          ) : (
            <ul className="fit-scroll flex-1 space-y-2 pr-1">
              {dayEvents.map((e) => {
                const T = EVENT_TYPES[e.type] ?? EVENT_TYPES.lain
                return (
                  <li key={e.id}>
                    <button onClick={() => setEdit(e)} className="glass-strong glass-hover w-full border-l-4 p-3 text-left cursor-pointer" style={{ borderLeftColor: WHO_COLOR[e.who] }}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2"><T.icon size={15} className="shrink-0 text-rose" /><p className="t-bold truncate text-sm">{e.title}</p></div>
                        <Avatar who={e.who} size={22} />
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs opacity-70"><Clock size={12} />{e.time} · {T.label}</p>
                      {e.location && <p className="mt-1 flex items-center gap-1.5 truncate text-xs opacity-70"><MapPin size={12} />{e.location}</p>}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Glass>
      </div>
      {edit && <EventForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
