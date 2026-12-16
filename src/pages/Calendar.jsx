import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar, Modal, Field, WhoSelect, FormActions } from '../components/ui'
import { Section, Group, Cell, Switch } from '../components/ios'
import { EVENT_TYPES } from '../data/constants'
import { getAgenda } from '../lib/collections'
import { MiniMonth, byDate, monthStart, monthEnd } from '../components/Agenda'
import { AgendaRow } from './World'
import { locale } from '../lib/i18n'
import { usePhone } from '../lib/shell'
import { isoDay, fmtDate, cx } from '../lib/utils'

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
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah jadwal' : 'Tambah jadwal'}>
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

const VIEW_KEY = 'fh-cal-view'

export default function CalendarPage({ setPage, autoNew }) {
  const { data, me } = useStore()
  const phone = usePhone()
  const [cursor, setCursor] = useState(() => monthStart(new Date()))
  const [selected, setSelected] = useState(isoDay(new Date()))
  const [edit, setEdit] = useState(autoNew ? { date: isoDay(new Date()) } : null)
  const [view, setView] = useState(() => { try { return localStorage.getItem(VIEW_KEY) || 'month' } catch { return 'month' } })
  const [family, setFamily] = useState(false) // ikut tampilkan agenda modul lain
  const chooseView = (v) => { setView(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* abaikan */ } }

  const span = view === 'six' ? 6 : 1
  const y = cursor.getFullYear(), m = cursor.getMonth()
  const months = Array.from({ length: span }, (_, i) => new Date(y, m + i, 1))
  const modules = family ? (me?.member ? me.modules : undefined) : ['premarital']
  const from = isoDay(cursor), to = isoDay(monthEnd(months[span - 1]))
  const today = isoDay(new Date())
  const items = useMemo(() => getAgenda(data, { from, to, modules }), [data, from, to, family]) // eslint-disable-line react-hooks/exhaustive-deps
  const days = useMemo(() => byDate(items), [items])
  const ahead = useMemo(() => getAgenda(data, { from: today, to: isoDay(new Date(Date.now() + 366 * 864e5)), modules }), [data, today, family]) // eslint-disable-line react-hooks/exhaustive-deps
  const dayItems = days[selected] ?? (selected < from || selected > to ? getAgenda(data, { from: selected, to: selected, modules }) : [])
  const title = span === 1 ? cursor.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
    : `${cursor.toLocaleDateString(locale(), { month: 'short', year: cursor.getFullYear() === months[5].getFullYear() ? undefined : 'numeric' })} – ${months[5].toLocaleDateString(locale(), { month: 'short', year: 'numeric' })}`
  const openItem = (x) => { if (x.col === 'events') setEdit(data.events.find((e) => e.id === x.id)); else if (x.module === 'premarital') setPage?.(x.page) }
  const go = (n) => setCursor(new Date(y, m + n * span, 1))

  // layar lebar, 1 bulan: sel besar berisi judul agenda
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const daysIn = new Date(y, m + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((offset + daysIn) / 7) * 7 }, (_, i) => { const d = i - offset + 1; return d > 0 && d <= daysIn ? isoDay(new Date(y, m, d)) : null })
  const nav = 'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-rose-dark hover:bg-[var(--fill)] active:bg-[var(--fill)]'

  return (
    <div className="mx-auto max-w-6xl pb-4">
      <PageHeader title="Kalender" actions={<Button icon={Plus} onClick={() => setEdit({ date: selected })}>Tambah jadwal</Button>} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-3">
          <div role="tablist" aria-label="Tampilan" className="flex md:w-64">
            {[['month', '1 bulan'], ['six', '6 bulan']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => chooseView(k)} className="t-med h-8 flex-1 cursor-pointer text-sm md:text-[13px]">{l}</button>)}
          </div>
          <div className="rounded-[26px] bg-[var(--card)] p-4">
            {span === 1 && phone ? <MiniMonth size="lg" month={cursor} days={days} selected={selected} onSelect={setSelected} onNav={go} /> : <>
              <div className="mb-2 flex items-center justify-between">
                <button type="button" aria-label={span === 1 ? 'Bulan sebelumnya' : '6 bulan sebelumnya'} onClick={() => go(-1)} className={nav}><ChevronLeft size={22} /></button>
                <h2 className="t-bold text-[17px] capitalize">{title}</h2>
                <button type="button" aria-label={span === 1 ? 'Bulan berikutnya' : '6 bulan berikutnya'} onClick={() => go(1)} className={nav}><ChevronRight size={22} /></button>
              </div>
              {span === 6 ? <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">{months.map((mo) => <MiniMonth key={mo.toISOString()} month={mo} days={days} selected={selected} onSelect={setSelected} />)}</div> : (
                <div className="grid grid-cols-7">
                  {DAYS.map((d) => <div key={d} className="t-med pb-2 text-center text-xs text-[var(--label2)]">{d}</div>)}
                  {cells.map((d, i) => {
                    if (!d) return <div key={i} className="border-t-[.5px] border-[var(--line)]" />
                    const ev = days[d] ?? []
                    return (
                      <button key={d} type="button" onClick={() => setSelected(d)} aria-label={`${fmtDate(d)}, ${ev.length} agenda`} aria-pressed={selected === d}
                        className={cx('flex h-[92px] cursor-pointer flex-col items-stretch overflow-hidden border-t-[.5px] border-[var(--line)] p-1 text-left', selected === d ? 'rounded-[12px] bg-[var(--fill)]' : 'hover:bg-[var(--fill)]')}>
                        <span className={cx('flex h-7 w-7 items-center justify-center self-center rounded-full text-sm tabular-nums', d === today && 'rose-grad t-bold')}>{Number(d.slice(8))}</span>
                        {ev.slice(0, 2).map((e) => <span key={e.col + e.id} translate="no" className="t-med mt-0.5 block truncate rounded-[6px] bg-[var(--solid)]/12 px-1.5 py-px text-[11px] text-rose-dark">{e.title}</span>)}
                        {ev.length > 2 && <span className="block px-1.5 text-[11px] text-[var(--label2)]">+{ev.length - 2} lagi</span>}
                      </button>
                    )
                  })}
                </div>
              )}
            </>}
          </div>
          <Group><Cell title="Tampilkan agenda keluarga" right={<Switch checked={family} onChange={setFamily} label="Tampilkan agenda keluarga" />} /></Group>
        </div>

        <div className="grid gap-6">
          <Section title={selected === today ? 'Hari ini' : fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })} action="Tambah" onAction={() => setEdit({ date: selected })}>
            <Group>
              {dayItems.map((x) => {
                const ev = x.col === 'events' ? data.events.find((e) => e.id === x.id) : null
                return <Cell key={x.col + x.id} tx title={x.title} sub={<>{x.time ? `${x.time} · ` : ''}<span>{ev ? (EVENT_TYPES[ev.type] ?? EVENT_TYPES.lain).label : x.label}</span>{ev?.location ? <span translate="no"> · {ev.location}</span> : null}</>}
                  lead={<i className="h-9 w-1 shrink-0 rounded-full bg-[var(--solid)]" />} right={x.who && <Avatar who={x.who} size={24} ring={false} />} onClick={() => openItem(x)} />
              })}
              {!dayItems.length && <Cell title={<span className="text-[var(--label2)]">Tidak ada jadwal</span>} />}
            </Group>
          </Section>
          {ahead.length > 0 && <Section title="Akan datang"><Group>{ahead.slice(0, 6).map((x) => <AgendaRow key={x.col + x.id + x.when} r={x} onOpen={() => openItem(x)} />)}</Group></Section>}
        </div>
      </div>
      {edit && <EventForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
