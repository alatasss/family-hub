import { locale } from '../lib/i18n'
import { IMG } from '../data/illus'
import { useMemo, useState } from 'react'
import { STILL } from '../assets/icons/still'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, MapPin, Clock, CalendarCheck, CalendarClock, CalendarHeart } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, IconButton, Avatar, Modal, Field, WhoSelect, FormActions, CardTitle, Empty } from '../components/ui'
import { StatCard } from '../components/Dash'
import { EVENT_TYPES } from '../data/constants'
import { getAgenda } from '../lib/collections'
import { MiniMonth, KindDot, KindLegend, byDate, kindColor, monthStart, monthEnd } from '../components/Agenda'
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
    <Modal img={IMG.calendar} open onClose={onClose} title={initial?.id ? 'Ubah jadwal' : 'Tambah jadwal'}>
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

export default function CalendarPage({ setPage }) {
  const { data, me } = useStore()
  const [cursor, setCursor] = useState(() => monthStart(new Date()))
  const [selected, setSelected] = useState(isoDay(new Date()))
  const [edit, setEdit] = useState(null)
  const [view, setView] = useState(() => { try { return localStorage.getItem(VIEW_KEY) || (window.innerWidth >= 1024 ? 'six' : 'month') } catch { return 'month' } })
  const [scope, setScope] = useState('premarital') // 'premarital' | 'all'
  const chooseView = (v) => { setView(v); try { localStorage.setItem(VIEW_KEY, v) } catch { /* abaikan */ } }

  const span = view === 'six' ? 6 : 1
  const y = cursor.getFullYear(), m = cursor.getMonth()
  const months = Array.from({ length: span }, (_, i) => new Date(y, m + i, 1))
  const modules = scope === 'all' ? (me?.member ? me.modules : undefined) : ['premarital']
  const from = isoDay(cursor), to = isoDay(monthEnd(months[span - 1]))
  const today = isoDay(new Date())
  const items = useMemo(() => getAgenda(data, { from, to, modules }), [data, from, to, scope]) // eslint-disable-line react-hooks/exhaustive-deps
  const days = useMemo(() => byDate(items), [items])
  const ahead = useMemo(() => getAgenda(data, { from: today, to: isoDay(new Date(Date.now() + 366 * 864e5)), modules }), [data, today, scope]) // eslint-disable-line react-hooks/exhaustive-deps
  const dayItems = days[selected] ?? (selected < from || selected > to ? getAgenda(data, { from: selected, to: selected, modules }) : [])
  const next = ahead[0]
  const week = ahead.filter((e) => e.when <= isoDay(new Date(Date.now() + 7 * 864e5))).length
  const title = span === 1 ? cursor.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
    : `${cursor.toLocaleDateString(locale(), { month: 'short', year: cursor.getFullYear() === months[5].getFullYear() ? undefined : 'numeric' })} – ${months[5].toLocaleDateString(locale(), { month: 'short', year: 'numeric' })}`
  const num = (n) => String(Math.round(n))
  const openItem = (x) => { if (x.col === 'events') setEdit(data.events.find((e) => e.id === x.id)); else if (x.module === 'premarital') setPage?.(x.page) }

  // tampilan 1 bulan (sel besar)
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const daysIn = new Date(y, m + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((offset + daysIn) / 7) * 7 }, (_, i) => { const d = i - offset + 1; return d > 0 && d <= daysIn ? isoDay(new Date(y, m, d)) : null })

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.calendar} icon={CalendarDays} title="Kalender" subtitle="Semua tanggal penting: akad, lamaran, jadwal, dan tenggat"
        actions={<Button icon={Plus} onClick={() => setEdit({ date: selected })}>Tambah jadwal</Button>} />

      <section aria-label="Ringkasan jadwal" className="grid shrink-0 grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {[
          { img: STILL.calendar, icon: CalendarDays, label: 'Agenda ke depan', num: ahead.length, fmt: num, sub: '12 bulan ke depan' },
          { img: STILL.diary, icon: CalendarCheck, label: span === 1 ? 'Bulan ini' : '6 bulan ini', num: items.length, fmt: num, sub: title },
          { img: STILL.operations, icon: CalendarClock, label: '7 hari ke depan', num: week, fmt: num, sub: week ? 'Siapkan dari sekarang' : 'Minggu yang tenang' },
          { img: STILL.marriage, icon: CalendarHeart, label: 'Berikutnya', num: next ? Math.max(0, Math.round((new Date(next.when) - new Date(today)) / 864e5)) : 0, fmt: (n) => (next ? (n ? `${Math.round(n)} hari` : 'Hari ini') : '-'), sub: next ? next.title : 'Belum ada jadwal' },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} onOpen={i === 3 && next ? () => { setSelected(next.when); setCursor(monthStart(new Date(next.when))) } : undefined} />)}
      </section>

      <div className="fit-fill grid gap-3 sm:gap-4 md:grid-cols-3">
        <Glass className="flex min-h-0 flex-col p-3.5 sm:p-4 md:col-span-2">
          <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2">
            <IconButton icon={ChevronLeft} label={span === 1 ? 'Bulan sebelumnya' : '6 bulan sebelumnya'} onClick={() => setCursor(new Date(y, m - span, 1))} />
            <h2 className="t-bold min-w-0 flex-1 text-center text-base capitalize">{title}</h2>
            <IconButton icon={ChevronRight} label={span === 1 ? 'Bulan berikutnya' : '6 bulan berikutnya'} onClick={() => setCursor(new Date(y, m + span, 1))} />
            <div role="tablist" aria-label="Tampilan" className="flex w-full rounded-lg bg-charcoal/5 p-0.5 sm:order-first sm:w-auto dark:bg-white/8">
              {[['month', '1 bulan'], ['six', '6 bulan']].map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => chooseView(k)}
                  className={cx('t-med flex-1 cursor-pointer rounded-md px-3 py-1 text-xs transition', view === k ? 'bg-white text-rose-dark shadow-sm dark:bg-white/15 dark:text-white' : 'opacity-60 hover:opacity-100')}>{l}</button>
              ))}
            </div>
          </div>

          {span === 1 ? (<>
            <div className="mb-1.5 grid shrink-0 grid-cols-7 gap-1 md:gap-1.5">
              {DAYS.map((d) => <div key={d} className="t-med text-center text-[11px] uppercase tracking-wide opacity-55">{d}</div>)}
            </div>
            <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7 gap-1 md:gap-1.5">
              {cells.map((d, i) => {
                if (!d) return <div key={i} />
                const ev = days[d] ?? []
                return (
                  <button key={d} onClick={() => setSelected(d)} aria-label={`${fmtDate(d)}, ${ev.length} agenda`} aria-pressed={selected === d}
                    className={cx('flex min-h-[52px] flex-col items-stretch overflow-hidden rounded-xl p-1 text-left transition md:min-h-0 md:p-1.5 cursor-pointer',
                      selected === d ? 'glass-strong ring-2 ring-rose' : 'hover:bg-rose/5 dark:hover:bg-white/5')}>
                    <span className={cx('t-med mb-1 flex h-6 w-6 items-center justify-center self-start rounded-full text-xs', d === today && 'rose-grad')}>{Number(d.slice(8))}</span>
                    <div className="hidden space-y-0.5 md:block">
                      {ev.slice(0, 2).map((e) => <span key={e.col + e.id} className="block truncate rounded-md px-1.5 py-0.5 text-[10px] text-white" style={{ background: kindColor(e.kind) }}>{e.title}</span>)}
                      {ev.length > 2 && <span className="t-med block text-[10px] opacity-60">+{ev.length - 2} lagi</span>}
                    </div>
                    <div className="flex gap-0.5 md:hidden">{[...new Set(ev.map((e) => e.kind))].slice(0, 3).map((k) => <span key={k} className="h-1.5 w-1.5 rounded-full" style={{ background: kindColor(k) }} />)}</div>
                  </button>
                )
              })}
            </div>
          </>) : (
            <div className="fit-scroll -mr-1 grid min-h-0 flex-1 content-start gap-x-5 gap-y-4 pr-1 sm:grid-cols-2 xl:grid-cols-3">
              {months.map((mo) => <MiniMonth key={mo.toISOString()} month={mo} days={days} selected={selected} onSelect={setSelected} />)}
            </div>
          )}

          <div className="mt-3 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2">
            <KindLegend items={items.length ? items : ahead} className="flex-1" />
            <button type="button" onClick={() => setScope(scope === 'all' ? 'premarital' : 'all')} aria-pressed={scope === 'all'}
              className={cx('t-med cursor-pointer rounded-full px-2.5 py-1 text-[11px] transition', scope === 'all' ? 'bg-rose text-white' : 'bg-charcoal/5 hover:bg-charcoal/10 dark:bg-white/8')}>
              {scope === 'all' ? 'Semua agenda keluarga' : 'Tampilkan agenda keluarga'}
            </button>
          </div>
        </Glass>

        <Glass className="flex min-h-0 flex-col p-3.5 sm:p-4">
          <CardTitle icon={CalendarDays}>{fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</CardTitle>
          <div className="fit-scroll -mr-1 min-h-0 flex-1 pr-1">
            {dayItems.length === 0 ? (
              <Empty icon={CalendarDays} title="Tidak ada jadwal" text="Hari yang tenang. Mau tambahkan sesuatu?" action={<Button size="sm" icon={Plus} onClick={() => setEdit({ date: selected })}>Tambah</Button>} />
            ) : (
              <ul className="space-y-2">
                {dayItems.map((x) => {
                  const ev = x.col === 'events' ? data.events.find((e) => e.id === x.id) : null
                  const T = ev ? EVENT_TYPES[ev.type] ?? EVENT_TYPES.lain : null
                  return (
                    <li key={x.col + x.id}>
                      <button onClick={() => openItem(x)} className="glass-strong w-full p-3 text-left transition hover:border-rose/40 cursor-pointer">
                        <div className="flex items-start gap-2">
                          <KindDot kind={x.kind} className="mt-1.5 !h-2.5 !w-2.5" />
                          <div className="min-w-0 flex-1">
                            <p translate="no" className="t-bold truncate text-sm">{x.title}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs opacity-70">{x.time && <><Clock size={12} />{x.time} · </>}{T?.label ?? x.label}</p>
                            {ev?.location && <p className="mt-1 flex items-center gap-1.5 truncate text-xs opacity-70"><MapPin size={12} />{ev.location}</p>}
                          </div>
                          {x.who && <Avatar who={x.who} size={22} />}
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {ahead.length > 0 && (
              <div className="mt-4">
                <p className="t-med mb-1.5 text-[11px] uppercase tracking-wide opacity-55">Akan datang</p>
                <ul className="space-y-0.5">
                  {ahead.slice(0, 8).map((x) => (
                    <li key={x.col + x.id + x.when}>
                      <button onClick={() => { setSelected(x.when); if (x.when < from || x.when > to) setCursor(monthStart(new Date(x.when))) }} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-rose/8">
                        <KindDot kind={x.kind} />
                        <span translate="no" className="min-w-0 flex-1 truncate text-xs">{x.title}</span>
                        <span className="t-med shrink-0 text-[10px] opacity-65">{fmtDate(x.when, { day: 'numeric', month: 'short' })}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Glass>
      </div>
      {edit && <EventForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
