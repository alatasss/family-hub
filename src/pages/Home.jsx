import { useEffect, useMemo, useState } from 'react'
import { STILL } from '../assets/icons/still'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Wallet, Users, Store, ListChecks, CalendarHeart, Quote, Check, MapPin, Hourglass, Gift, Sun, Moon,
  ListTodo, History, HeartHandshake, AlertCircle, Pencil,
} from 'lucide-react'
import { useStore } from '../store/store'
import { Avatar, ApprovalBadge, Modal } from '../components/ui'
import { WeddingForm } from './Setup'
import { ReviewStrip } from '../components/Insights'
import { IMG } from '../data/illus'
import { StatCard, InfoPill, Panel, ActivityFeed, IconTile } from '../components/Dash'
import { QUOTES, EVENT_TYPES, USERS } from '../data/constants'
import { fmtDate, rupiahShort, addDays, cx } from '../lib/utils'
import { useTaskActions } from '../lib/useTaskActions'
import { weddingBudget } from '../lib/premarital'
import icChecklist from '../assets/icons/pre/checklist.svg'
import icBudget from '../assets/icons/pre/budget.svg'
import icGuests from '../assets/icons/pre/guests.svg'
import icVendor from '../assets/icons/pre/vendor.svg'
import icCalendar from '../assets/icons/pre/calendar.svg'
import icMoodboard from '../assets/icons/pre/moodboard.svg'
import icSeserahan from '../assets/icons/pre/seserahan.svg'
import icLamaran from '../assets/icons/pre/lamaran.svg'
import icNotes from '../assets/icons/pre/notes.svg'

function useCountdown(target) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const diff = target ? Math.max(0, new Date(target).getTime() - now) : 0
  return { unset: !target, days: Math.floor(diff / 864e5), hours: Math.floor(diff / 36e5) % 24, minutes: Math.floor(diff / 6e4) % 60, seconds: Math.floor(diff / 1e3) % 60, done: !!target && diff === 0 }
}
const pad = (n) => String(n).padStart(2, '0')
const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0)

export default function HomePage({ setPage, onSettings, onReports }) {
  const { data, me } = useStore()
  const reduce = useReducedMotion()
  const { toggle, approve } = useTaskActions()
  const cd = useCountdown(data.settings.weddingDate)
  // hitung mundur lamaran, cara hitungnya sama dengan akad
  const lamDate = String(data.engagement?.date ?? '').slice(0, 10)
  const lcd = useCountdown(lamDate ? `${lamDate}T${data.engagement?.time || '00:00'}` : null)
  const [qi, setQi] = useState(() => new Date().getDate() % QUOTES.length)
  const [wedding, setWedding] = useState(false)
  useEffect(() => { const t = setInterval(() => setQi((i) => (i + 1) % QUOTES.length), 12000); return () => clearInterval(t) }, [])

  const s = useMemo(() => {
    const { tasks, guests, vendors, seserahan, moodboard, notes, events } = data
    const done = tasks.filter((t) => t.status === 'done').length
    const wb = weddingBudget(data)
    const spent = wb.paid
    const confirmed = guests.filter((g) => g.rsvp === 'Hadir').reduce((n, g) => n + Number(g.pax || 1), 0)
    const totalPax = guests.reduce((n, g) => n + Number(g.pax || 1), 0)
    const booked = vendors.filter((v) => v.status === 'Booking' || v.status === 'Lunas').length
    const bought = seserahan.filter((i) => i.bought).length
    return { done, tasks: tasks.length, spent, total: wb.total, estimate: wb.estimate, confirmed, totalPax, booked, vendors: vendors.length, bought, items: seserahan.length, moodboard: moodboard.length, notes: notes.length, events: events.length, guests: guests.length }
  }, [data])

  const today = addDays(0)
  const weekEnd = addDays(7)
  const weekTasks = data.tasks.filter((t) => t.status !== 'done' && t.due && t.due <= weekEnd).sort((a, b) => a.due.localeCompare(b.due))
  const upcoming = data.events.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const pendingApprovals = data.tasks.filter((t) => t.needsApproval && !(t.approvals?.p1 && t.approvals?.p2))
  const activity = data.activity.filter((a) => a.module === 'premarital' || (!a.module && /checklist|tamu|vendor|seserahan|mahar|moodboard|anggaran|jadwal|catatan bersama|tugas|lamaran|hantaran/i.test(a.text))).slice(0, 30)
  const q = QUOTES[qi]

  const hr = new Date().getHours()
  const night = hr >= 18 || hr < 4

  const stats = [
    { img: STILL.premarital, icon: Hourglass, label: 'Menuju akad', num: cd.unset ? 0 : cd.days, fmt: (n) => `${Math.round(n)} hari`, sub: cd.unset ? 'Tanggal belum diatur' : fmtDate(data.settings.weddingDate, { day: 'numeric', month: 'long', year: 'numeric' }), go: 'wedding' },
    { img: STILL.lamaran, icon: Gift, label: 'Menuju lamaran', num: lcd.days, fmt: (n) => (lcd.unset ? '–' : lcd.done ? 'Selesai' : lcd.days === 0 ? 'Hari ini' : `${Math.round(n)} hari`), sub: lcd.unset ? 'Tanggal belum diatur' : fmtDate(lamDate, { day: 'numeric', month: 'long', year: 'numeric' }), go: 'lamaran' },
    { img: STILL.checklist, icon: ListChecks, label: 'Persiapan', num: pct(s.done, s.tasks), fmt: (n) => `${Math.round(n)}%`, sub: s.tasks ? `${s.done} dari ${s.tasks} tugas` : 'Belum ada tugas', pct: pct(s.done, s.tasks), go: 'checklist' },
    { img: STILL.budget, icon: Wallet, label: 'Anggaran', num: s.spent, fmt: rupiahShort, sub: s.total ? `Dibayar dari ${rupiahShort(s.total)}` : s.estimate ? `Perkiraan ${rupiahShort(s.estimate)}` : 'Belum diatur', pct: pct(s.spent, s.total), alert: s.total > 0 && s.estimate > s.total, go: 'budget' },
    { img: STILL.guests, icon: Users, label: 'Tamu hadir', num: s.confirmed, fmt: (n) => String(Math.round(n)), sub: `Dari ${s.totalPax} orang`, pct: pct(s.confirmed, s.totalPax), go: 'guests' },
    { img: STILL.vendor, icon: Store, label: 'Vendor', num: s.booked, fmt: (n) => String(Math.round(n)), sub: `Dibooking dari ${s.vendors}`, pct: pct(s.booked, s.vendors), go: 'vendors' },
    { img: STILL.seserahan, icon: Gift, label: 'Seserahan', num: s.bought, fmt: (n) => String(Math.round(n)), sub: `Dibeli dari ${s.items}`, pct: pct(s.bought, s.items), go: 'seserahan' },
  ]

  // lencana bulat di sudut: cukup angka, satuannya di tooltip
  const lamaranOpen = data.tasks.filter((t) => t.period === 'lamaran' && t.status !== 'done').length
  const tiles = [
    { id: 'lamaran', label: 'Lamaran', icon: icLamaran, count: lamaranOpen, unit: 'persiapan lamaran belum selesai', title: data.engagement?.date ? `Lamaran ${fmtDate(data.engagement.date, { day: 'numeric', month: 'long' })}` : 'Atur acara lamaran' },
    { id: 'checklist', label: 'Checklist', icon: icChecklist, count: s.tasks, unit: 'tugas' },
    { id: 'budget', label: 'Anggaran', icon: icBudget, count: data.transactions.length, unit: 'biaya' },
    { id: 'guests', label: 'Tamu', icon: icGuests, count: s.guests, unit: 'undangan' },
    { id: 'vendors', label: 'Vendor', icon: icVendor, count: s.vendors, unit: 'vendor' },
    { id: 'calendar', label: 'Kalender', icon: icCalendar, count: s.events, unit: 'jadwal' },
    { id: 'moodboard', label: 'Moodboard', icon: icMoodboard, count: s.moodboard, unit: 'inspirasi' },
    { id: 'seserahan', label: 'Seserahan', icon: icSeserahan, count: s.items, unit: 'barang' },
    { id: 'notes', label: 'Catatan', icon: icNotes, count: s.notes, unit: 'catatan' },
  ]

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      {/* ── Judul + label ─────────────────────────── */}
      <header className="min-w-0 shrink-0">
        <h1 className="t-bold truncate text-[28px] leading-tight md:text-[32px]">{data.settings.name1?.trim() && data.settings.name2?.trim() ? <>{USERS.p1.short} <span className="text-rose">&amp;</span> {USERS.p2.short}</> : 'Persiapan Pra-nikah'}</h1>
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
          <InfoPill icon={night ? Moon : Sun} tone="peach">Assalamu&rsquo;alaikum, <span translate="no">{me.short}</span></InfoPill>
          {cd.unset ? (
            <button type="button" onClick={() => setWedding(true)} className="cursor-pointer"><InfoPill icon={Hourglass} tone="pink">Atur tanggal pernikahan untuk hitung mundur</InfoPill></button>
          ) : (
            <InfoPill icon={Hourglass} tone="green">
              {cd.done ? 'Hari bahagia telah tiba' : <><span className="tabular-nums">{cd.days} hari {pad(cd.hours)}:{pad(cd.minutes)}:{pad(cd.seconds)}</span> menuju akad</>}
            </InfoPill>
          )}
          {!cd.unset && <button type="button" onClick={() => setWedding(true)} className="cursor-pointer"><InfoPill icon={Pencil} tone="peach">Ubah data pernikahan</InfoPill></button>}
          {data.settings.akadVenue && <InfoPill icon={MapPin} tone="green">Akad: {data.settings.akadVenue}</InfoPill>}
          {data.settings.resepsiVenue && <InfoPill icon={MapPin} tone="green">Resepsi: {data.settings.resepsiVenue}</InfoPill>}
          {pendingApprovals.length > 0 && <button type="button" onClick={() => setPage('checklist')} className="cursor-pointer"><InfoPill icon={HeartHandshake} tone="pink">{pendingApprovals.length} keputusan menunggu persetujuan berdua</InfoPill></button>}
        </div>
      </header>

      <ReviewStrip moduleId="premarital" onOpen={onReports} />

      {/* ── Kartu ringkasan pink ─────────────────────── */}
      <section aria-label="Ringkasan pra-nikah" className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {stats.map((st, i) => <StatCard key={st.label} s={st} i={i} reduce={reduce} onOpen={() => (st.go === 'wedding' ? setWedding(true) : setPage(st.go))} />)}
      </section>

      <div className="fit-fill grid gap-4 md:grid-cols-[minmax(0,1fr)_260px] lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          {/* ── Pintasan halaman ───────────────────── */}
          {/* 9 halaman: 3 kolom di ponsel, 5 kolom di layar lebar supaya tetap 2 baris dan panel bawah tidak terpotong */}
          <section aria-label="Halaman pra-nikah" className="tile-dense grid shrink-0 grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
            {tiles.map((t, i) => <IconTile key={t.id} icon={t.icon} label={t.label} title={t.title} count={t.count} unit={t.unit} i={i} reduce={reduce} onClick={() => setPage(t.id)} />)}
          </section>

          <div className="fit-fill grid gap-3 md:grid-cols-2">
            {/* ── Tugas minggu ini ───────────────────── */}
            <Panel icon={ListTodo} title="Tugas minggu ini" className="md:h-full"
              right={<button onClick={() => setPage('checklist')} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Semua</button>}>
              {weekTasks.length === 0 ? (
                <p className="truncate text-xs opacity-65">{data.tasks.length ? 'Semua tugas minggu ini beres.' : 'Belum ada tugas.'}</p>
              ) : (
                <ul className="-mr-1.5 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1.5">
                  {weekTasks.map((t) => {
                    const late = t.due < today
                    return (
                      <motion.li layout key={t.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-rose/8">
                        <button onClick={() => toggle(t)} aria-label={`Tandai '${t.title}' selesai`}
                          className="group flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-rose/60 transition hover:bg-rose hover:text-white">
                          <Check size={11} className="opacity-0 group-hover:opacity-100" />
                        </button>
                        <span className="min-w-0 flex-1 truncate text-xs" title={t.title}>{t.title}</span>
                        <ApprovalBadge item={t} onApprove={() => approve('tasks', t)} />
                        <span className={cx('t-med shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px]', late ? 'bg-rose text-white' : 'bg-rose/10 text-rose-dark')}>
                          {late ? <span className="inline-flex items-center gap-0.5"><AlertCircle size={10} />Terlambat</span> : fmtDate(t.due, { day: 'numeric', month: 'short' })}
                        </span>
                        <Avatar who={t.assignee} size={20} />
                      </motion.li>
                    )
                  })}
                </ul>
              )}
            </Panel>

            {/* ── Jadwal terdekat ───────────────────── */}
            <Panel icon={CalendarHeart} title="Jadwal terdekat" className="md:h-full"
              right={<button onClick={() => setPage('calendar')} className="t-med cursor-pointer text-[11px] text-rose-dark hover:underline">Kalender</button>}>
              {upcoming.length === 0 ? <p className="truncate text-xs opacity-65">Belum ada jadwal.</p> : (
                <ul className="-mr-1.5 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1.5">
                  {upcoming.map((e) => {
                    const T = EVENT_TYPES[e.type] ?? EVENT_TYPES.lain
                    return (
                      <li key={e.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-rose/8">
                        <span className="flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg bg-rose text-white">
                          <span className="t-bold text-xs leading-none">{new Date(e.date).getDate()}</span>
                          <span className="text-[8px] uppercase leading-none">{fmtDate(e.date, { month: 'short' })}</span>
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs" title={`${e.title} · ${e.time} · ${T.label}`}>{e.title}</span>
                        <span className="t-med shrink-0 whitespace-nowrap rounded-full bg-[#62BE9A]/12 px-1.5 py-0.5 text-[10px] text-[#3E9C78]">{e.time || T.label}</span>
                        <Avatar who={e.who} size={20} />
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>

        {/* ── Kolom kanan: doa + aktivitas ───────────── */}
        <div className="flex min-h-0 flex-col gap-3">
          <Panel icon={Quote} title="Doa & kutipan hari ini" tone="mint" className="shrink-0">
            <div className="rounded-xl bg-[#62BE9A]/10 p-3">
              <AnimatePresence mode="wait">
                <motion.div key={qi} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4 }}>
                  <p className="text-xs leading-relaxed">&ldquo;{q.text}&rdquo;</p>
                  <p className="t-med mt-1.5 truncate text-[10px] text-[#3E9C78]">{q.source}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-2 flex justify-center gap-1.5">
              {QUOTES.map((_, i) => <button key={i} onClick={() => setQi(i)} aria-label={`Kutipan ${i + 1}`} className={cx('h-1.5 cursor-pointer rounded-full transition-all', i === qi ? 'w-5 bg-rose' : 'w-1.5 bg-charcoal/15 dark:bg-white/20')} />)}
            </div>
          </Panel>
          <Panel icon={History} title="Aktivitas pra-nikah" tone="mint" className="fit-fill">
            <ActivityFeed items={activity} reduce={reduce} onOpen={(_, p) => setPage(p ?? 'home')} />
          </Panel>
        </div>
      </div>
      <Modal open={wedding} onClose={() => setWedding(false)} img={IMG.premarital} title="Data pernikahan" subtitle="Untuk hitung mundur & info akad">
        {wedding && <WeddingForm onDone={() => setWedding(false)} />}
      </Modal>
    </div>
  )
}
