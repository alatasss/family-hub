import { useEffect, useMemo, useState } from 'react'
import { STILL } from '../assets/icons/still'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Wallet, Users, Store, ListChecks, CalendarHeart, Quote, Check, MapPin, Hourglass, Gift, Sun, Moon,
  ListTodo, History, HeartHandshake, AlertCircle, Pencil, Heart, ArrowRight, CalendarDays,
} from 'lucide-react'
import { useStore } from '../store/store'
import { Avatar, ActIcon, ApprovalBadge, Modal, PageHeader, Button } from '../components/ui'
import { WeddingForm } from './Setup'
import { ReviewStrip } from '../components/Insights'
import { IMG } from '../data/illus'
import { StatCard, InfoPill, Panel, ActivityFeed, ActivityTicker, IconTile, MoreTile, MOBILE_TILES, PillRow, PILL, PILL_OK, PILL_ALERT } from '../components/Dash'
import { SEQ_HUES } from '../lib/palette'
import { QUOTES, USERS } from '../data/constants'
import { fmtDate, rupiahShort, addDays, cx } from '../lib/utils'
import { useTaskActions } from '../lib/useTaskActions'
import { premaritalMoney } from '../lib/premarital'
import { getAgenda } from '../lib/collections'
import { KindDot } from '../components/Agenda'
import icChecklist from '../assets/icons/pre/checklist.svg'
import icBudget from '../assets/icons/pre/budget.svg'
import icGuests from '../assets/icons/pre/guests.svg'
import icVendor from '../assets/icons/pre/vendor.svg'
import icCalendar from '../assets/icons/pre/calendar.svg'
import icMoodboard from '../assets/icons/pre/moodboard.svg'
import icSeserahan from '../assets/icons/pre/seserahan.svg'
import icLamaran from '../assets/icons/pre/lamaran.svg'
import icNotes from '../assets/icons/pre/notes.svg'
import icRundown from '../assets/icons/pre/rundown.svg'

/** Hitung mundur untuk seluruh halaman: cukup diperbarui per menit (detik berjalan di <Clock> saja, supaya halaman tidak dirender ulang tiap detik) */
function useCountdown(target, every = 60000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), every); return () => clearInterval(t) }, [every])
  const diff = target ? Math.max(0, new Date(target).getTime() - now) : 0
  return { unset: !target, days: Math.floor(diff / 864e5), hours: Math.floor(diff / 36e5) % 24, minutes: Math.floor(diff / 6e4) % 60, seconds: Math.floor(diff / 1e3) % 60, done: !!target && diff === 0 }
}
const pad = (n) => String(n).padStart(2, '0')
/** Jam:menit:detik yang berdetak sendiri — hanya teks kecil ini yang diperbarui tiap detik */
function Clock({ target }) {
  const c = useCountdown(target, 1000)
  return <>{c.days} hari {pad(c.hours)}:{pad(c.minutes)}:{pad(c.seconds)}</>
}
const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0)

const okVenue = (v) => !!String(v ?? '').replace(/[-–—\s]/g, '')

export default function HomePage({ setPage, onEnter, onSettings, onReports }) {
  const { data, me, add, setPath, toast } = useStore()
  const reduce = useReducedMotion()
  const { toggle, approve } = useTaskActions()
  const cd = useCountdown(data.settings.weddingDate)
  // hitung mundur lamaran, cara hitungnya sama dengan akad
  const lamDate = String(data.engagement?.date ?? '').slice(0, 10)
  const lcd = useCountdown(lamDate ? `${lamDate}T${data.engagement?.time || '00:00'}` : null)
  const [qi, setQi] = useState(() => new Date().getDate() % QUOTES.length)
  const [wedding, setWedding] = useState(false)
  const [allTiles, setAllTiles] = useState(false)
  useEffect(() => { const t = setInterval(() => setQi((i) => (i + 1) % QUOTES.length), 12000); return () => clearInterval(t) }, [])

  const s = useMemo(() => {
    const { tasks, guests, vendors, seserahan, moodboard, notes, events } = data
    const done = tasks.filter((t) => t.status === 'done').length
    // biaya pra-nikah = pernikahan + lamaran (sama dengan halaman Anggaran)
    const pm = premaritalMoney(data)
    const spent = pm.paid
    const confirmed = guests.filter((g) => g.rsvp === 'Hadir').reduce((n, g) => n + Number(g.pax || 1), 0)
    const totalPax = guests.reduce((n, g) => n + Number(g.pax || 1), 0)
    const booked = vendors.filter((v) => v.status === 'Booking' || v.status === 'Lunas').length
    const bought = seserahan.filter((i) => i.bought).length
    return { done, tasks: tasks.length, spent, total: pm.budget, estimate: pm.estimate, lamaranPaid: pm.eg.spent, costs: (data.transactions ?? []).length + (data.engagement_costs ?? []).length, confirmed, totalPax, booked, vendors: vendors.length, bought, items: seserahan.length, moodboard: moodboard.length, notes: notes.length, events: events.length, guests: guests.length }
  }, [data])

  const today = addDays(0)
  const weekEnd = addDays(7)
  const weekTasks = data.tasks.filter((t) => t.status !== 'done' && t.due && t.due <= weekEnd).sort((a, b) => a.due.localeCompare(b.due))
  // jadwal terdekat = semua agenda pra-nikah kecuali tugas (tugas ada di panel sebelah): akad, lamaran, acara, jatuh tempo bayar, pelunasan vendor
  const upcoming = getAgenda(data, { from: today, to: addDays(120), modules: ['premarital'], overdue: true }).filter((x) => x.kind !== 'task' && !x.done)
  const pendingApprovals = data.tasks.filter((t) => t.needsApproval && !(t.approvals?.p1 && t.approvals?.p2))
  const activity = data.activity.filter((a) => a.module === 'premarital' || (!a.module && /checklist|tamu|vendor|seserahan|mahar|moodboard|anggaran|jadwal|catatan bersama|tugas|lamaran|hantaran/i.test(a.text))).slice(0, 30)
  const q = QUOTES[qi]

  const hr = new Date().getHours()
  const night = hr >= 18 || hr < 4

  const stats = [
    { img: STILL.premarital, icon: Hourglass, label: 'Menuju akad', num: cd.unset ? 0 : cd.days, fmt: (n) => `${Math.round(n)} hari`, sub: cd.unset ? 'Tanggal belum diatur' : fmtDate(data.settings.weddingDate, { day: 'numeric', month: 'long', year: 'numeric' }), go: 'wedding' },
    { img: STILL.lamaran, icon: Gift, label: 'Menuju lamaran', num: lcd.days, fmt: (n) => (lcd.unset ? '–' : lcd.done ? 'Selesai' : lcd.days === 0 ? 'Hari ini' : `${Math.round(n)} hari`), sub: lcd.unset ? 'Tanggal belum diatur' : fmtDate(lamDate, { day: 'numeric', month: 'long', year: 'numeric' }), go: 'lamaran' },
    { img: STILL.checklist, icon: ListChecks, label: 'Persiapan', num: pct(s.done, s.tasks), fmt: (n) => `${Math.round(n)}%`, sub: s.tasks ? `${s.done} dari ${s.tasks} tugas` : 'Belum ada tugas', pct: pct(s.done, s.tasks), go: 'checklist' },
    { img: STILL.budget, icon: Wallet, label: 'Biaya dibayar', num: s.spent, fmt: rupiahShort, sub: s.total ? `dari ${rupiahShort(s.total)}` : s.estimate ? `Perkiraan ${rupiahShort(s.estimate)}` : 'Belum diatur', pct: pct(s.spent, s.total), alert: s.total > 0 && s.estimate > s.total, go: 'budget' },
    { img: STILL.guests, icon: Users, label: 'Tamu hadir', num: s.confirmed, fmt: (n) => String(Math.round(n)), sub: `Dari ${s.totalPax} orang`, pct: pct(s.confirmed, s.totalPax), go: 'guests' },
    { img: STILL.vendor, icon: Store, label: 'Vendor', num: s.booked, fmt: (n) => String(Math.round(n)), sub: `Dibooking dari ${s.vendors}`, pct: pct(s.booked, s.vendors), go: 'vendors' },
    { img: STILL.seserahan, icon: Gift, label: 'Seserahan', num: s.bought, fmt: (n) => String(Math.round(n)), sub: `Dibeli dari ${s.items}`, pct: pct(s.bought, s.items), go: 'seserahan' },
  ]

  // lencana bulat di sudut: cukup angka, satuannya di tooltip
  const lamaranOpen = data.tasks.filter((t) => t.period === 'lamaran' && t.status !== 'done').length
  const tiles = [
    { id: 'lamaran', label: 'Lamaran', icon: icLamaran, count: lamaranOpen, unit: 'persiapan lamaran belum selesai', title: data.engagement?.date ? `Lamaran ${fmtDate(data.engagement.date, { day: 'numeric', month: 'long' })}` : 'Atur acara lamaran' },
    { id: 'checklist', label: 'Checklist', icon: icChecklist, count: s.tasks, unit: 'tugas' },
    { id: 'budget', label: 'Anggaran', icon: icBudget, count: s.costs, unit: 'biaya (nikah + lamaran)' },
    { id: 'guests', label: 'Tamu', icon: icGuests, count: s.guests, unit: 'undangan' },
    { id: 'vendors', label: 'Vendor', icon: icVendor, count: s.vendors, unit: 'vendor' },
    { id: 'calendar', label: 'Kalender', icon: icCalendar, count: s.events, unit: 'jadwal' },
    { id: 'rundown', label: 'Rundown', icon: icRundown, count: (data.rundown ?? []).length, unit: 'susunan acara' },
    { id: 'moodboard', label: 'Moodboard', icon: icMoodboard, count: s.moodboard, unit: 'inspirasi' },
    { id: 'seserahan', label: 'Seserahan', icon: icSeserahan, count: s.items, unit: 'barang' },
    { id: 'notes', label: 'Catatan', icon: icNotes, count: s.notes, unit: 'catatan' },
  ]

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      {/* ── Judul + label ─────────────────────────── */}
      {/* kepala halaman sama dengan halaman lain: ikon · judul · aksi ikon; info seperti notifikasi (bergiliran di ponsel) */}
      <PageHeader img={STILL.premarital} title={data.settings.name1?.trim() && data.settings.name2?.trim() ? <>{USERS.p1.short} &amp; {USERS.p2.short}</> : 'Pra-nikah'}
        info={<PillRow reduce={reduce} items={[
          cd.unset
            ? <button key="cd" type="button" onClick={() => setWedding(true)} className={cx(PILL, PILL_ALERT)}><Hourglass size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">Atur tanggal akad</span></button>
            : <span key="cd" title="Menuju akad" className={cx(PILL, PILL_OK, 'cursor-default')}><Hourglass size={14} className="shrink-0" aria-hidden="true" />
              {cd.done ? 'Hari bahagia' : <><span className="tabular-nums"><Clock target={data.settings.weddingDate} /></span><span className="sr-only"> menuju akad</span></>}</span>,
          okVenue(data.settings.akadVenue) && <span key="akad" title="Tempat akad" className={cx(PILL, PILL_OK, 'cursor-default max-w-[14rem]')}><MapPin size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">Akad · {data.settings.akadVenue}</span></span>,
          okVenue(data.settings.resepsiVenue) && <span key="resepsi" title="Tempat resepsi" className={cx(PILL, PILL_OK, 'cursor-default max-w-[14rem]')}><MapPin size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">Resepsi · {data.settings.resepsiVenue}</span></span>,
          pendingApprovals.length > 0 && <button key="appr" type="button" onClick={() => setPage('checklist')} title="Keputusan menunggu persetujuan berdua" className={cx(PILL, PILL_ALERT)}><HeartHandshake size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">{pendingApprovals.length} menunggu</span></button>,
        ].filter(Boolean)} />}
        actions={<Button variant="ghost" icon={Pencil} onClick={() => setWedding(true)}>Ubah data pernikahan</Button>} />

      <ReviewStrip moduleId="premarital" onOpen={onReports} />

      {/* Setelah akad: lanjut ke kehidupan berkeluarga */}
      {cd.done && (() => {
        const left = premaritalMoney(data).left // sisa anggaran nikah + lamaran
        const unthanked = (data.gifts_received ?? []).filter((g) => !g.thanked).length
        const moved = data.settings.leftoverMoved
        const moveLeft = () => {
          const g = add('goals', { title: 'Dana awal keluarga baru', category: 'Lainnya', target: left, current: left, priority: 'Sedang', who: 'berdua', note: 'Sisa anggaran pra-nikah (pernikahan & lamaran).' }, `memindahkan sisa anggaran pra-nikah ${rupiahShort(left)} ke Goals`)
          setPath('settings', (st) => ({ ...st, leftoverMoved: g.id }))
          toast(g.review ? 'Sisa anggaran diajukan ke Goals, menunggu persetujuan' : 'Sisa anggaran jadi target di Goals')
        }
        return (
          <section aria-label="Setelah akad" className="flex shrink-0 flex-wrap items-center gap-2 rounded-2xl bg-rose/12 px-4 py-2.5">
            <HeartHandshake size={18} className="shrink-0 text-rose-dark" aria-hidden="true" />
            <p className="t-med mr-auto min-w-0 text-sm">Alhamdulillah, sudah sah! Tanggal akad otomatis jadi anniversary di modul Pernikahan.</p>
            {unthanked > 0 && <button type="button" onClick={() => setPage('guests')} className="cursor-pointer"><InfoPill icon={Gift} tone="pink">{unthanked} ucapan terima kasih belum dikirim</InfoPill></button>}
            {left > 0 && !moved && <button type="button" onClick={moveLeft} className="cursor-pointer"><InfoPill icon={Wallet} tone="green">Jadikan sisa {rupiahShort(left)} tabungan di Goals</InfoPill></button>}
            {onEnter && <button type="button" onClick={() => onEnter('marriage')} className="cursor-pointer"><InfoPill icon={Heart} tone="peach">Buka modul Pernikahan</InfoPill></button>}
          </section>
        )
      })()}

      {/* ── Kartu ringkasan pink ─────────────────────── */}
      <section aria-label="Ringkasan pra-nikah" className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {stats.map((st, i) => <StatCard key={st.label} s={st} i={i} reduce={reduce} onOpen={() => (st.go === 'wedding' ? setWedding(true) : setPage(st.go))} />)}
      </section>

      <div className="fit-fill grid gap-4 md:grid-cols-[minmax(0,1fr)_260px] lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          {/* ── Pintasan halaman ───────────────────── */}
          {/* ponsel: 4 kolom × 2 baris + "Lainnya"; layar lebar: 5 kolom × 2 baris semua tampil */}
          <section aria-label="Halaman pra-nikah" className="tile-dense grid shrink-0 grid-cols-4 gap-1.5 sm:grid-cols-5 sm:gap-3">
            {tiles.map((t, i) => <IconTile key={t.id} hue={SEQ_HUES[i % SEQ_HUES.length]} icon={t.icon} label={t.label} title={t.title} count={t.count} unit={t.unit} i={i} reduce={reduce} onClick={() => setPage(t.id)}
              className={!allTiles && tiles.length > MOBILE_TILES + 1 && i >= MOBILE_TILES ? 'max-sm:!hidden' : undefined} />)}
            {tiles.length > MOBILE_TILES + 1 && <MoreTile open={allTiles} hidden={tiles.length - MOBILE_TILES} onClick={() => setAllTiles((v) => !v)} />}
          </section>

          <div className="fit-fill grid gap-3 md:grid-cols-2">
            {/* ── Tugas minggu ini ───────────────────── */}
            <Panel icon={ListTodo} title="Tugas minggu ini" className="md:h-full"
              right={<ActIcon icon={ArrowRight} label="Lihat semua tugas" onClick={() => setPage('checklist')} />}>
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
                        <span className={cx('t-med shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px]', late ? 'bg-blush-dark text-white' : 'bg-rose/10 text-rose-dark')}>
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
            <Panel icon={CalendarHeart} title="Agenda terdekat" className="md:h-full"
              right={<ActIcon icon={CalendarDays} label="Buka kalender" onClick={() => setPage('calendar')} />}>
              {upcoming.length === 0 ? <p className="truncate text-xs opacity-65">Belum ada jadwal.</p> : (
                <ul className="-mr-1.5 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1.5">
                  {upcoming.map((e) => (
                    <li key={`${e.col}-${e.id}-${e.when}`}>
                      <button type="button" onClick={() => setPage(e.page === 'home' ? 'calendar' : e.page)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-rose/8">
                        <span className={cx('flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg text-white', e.overdue ? 'bg-blush-dark' : 'bg-[#22865F]')}>
                          <span className="t-bold text-xs leading-none">{Number(e.when.slice(8))}</span>
                          <span className="text-[8px] uppercase leading-none">{fmtDate(e.when, { month: 'short' })}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs" title={e.title}>{e.title}</span>
                          <span className="flex items-center gap-1 truncate text-[10px] opacity-60"><KindDot kind={e.kind} className="!h-1.5 !w-1.5" />{e.overdue ? 'Terlewat · ' : ''}{e.label}</span>
                        </span>
                        {e.time && <span className="t-med shrink-0 whitespace-nowrap rounded-full bg-[#62BE9A]/12 px-1.5 py-0.5 text-[10px] text-[#3E9C78]">{e.time}</span>}
                      </button>
                    </li>
                  ))}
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
            {/* sama dengan Beranda: layar lebar daftar, ponsel slider bergantian */}
            <div className="hidden min-h-0 flex-1 flex-col md:flex"><ActivityFeed items={activity} reduce={reduce} onOpen={(_, p) => setPage(p ?? 'home')} /></div>
            <ActivityTicker className="md:hidden" items={activity} reduce={reduce} onOpen={(_, p) => setPage(p ?? 'home')} />
          </Panel>
        </div>
      </div>
      <Modal open={wedding} onClose={() => setWedding(false)} img={IMG.premarital} title="Data pernikahan" subtitle="Untuk hitung mundur & info akad">
        {wedding && <WeddingForm onDone={() => setWedding(false)} />}
      </Modal>
    </div>
  )
}
