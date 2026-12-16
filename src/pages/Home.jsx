/* Beranda Pra-nikah: hitung mundur, kemajuan, semua halaman persiapan, lalu yang perlu dikerjakan minggu ini. */
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Wallet, Users, Store, ListChecks, Gift, Pencil } from 'lucide-react'
import { IMG } from '../data/illus'
import { useStore } from '../store/store'
import { Avatar, ApprovalBadge, Modal, PageHeader, Button } from '../components/ui'
import { WeddingForm } from './Setup'
import { ReviewStrip } from '../components/Insights'
import { StatCard, ActivityFeed, IconTile } from '../components/Dash'
import { DuetWidget } from '../components/Duet'
import { Section, Group, Cell, CheckDot } from '../components/ios'
import { PREMARITAL_NAV } from '../components/Layout'
import { AgendaRow, whenLabel } from './World'
import { QUOTES } from '../data/constants'
import { fmtDate, rupiahShort, addDays, cx } from '../lib/utils'
import { useTaskActions } from '../lib/useTaskActions'
import { premaritalMoney } from '../lib/premarital'
import { getAgenda } from '../lib/collections'
import { usePhone } from '../lib/shell'

/** Hitung mundur: cukup diperbarui per menit (detik berjalan di <Clock> saja, supaya halaman tidak dirender ulang tiap detik) */
function useCountdown(target, every = 60000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), every); return () => clearInterval(t) }, [every])
  const diff = target ? Math.max(0, new Date(target).getTime() - now) : 0
  return { unset: !target, days: Math.floor(diff / 864e5), hours: Math.floor(diff / 36e5) % 24, minutes: Math.floor(diff / 6e4) % 60, seconds: Math.floor(diff / 1e3) % 60, done: !!target && diff === 0 }
}
const pad = (n) => String(n).padStart(2, '0')
/** Jam:menit:detik yang berdetak sendiri */
function Clock({ target }) {
  const c = useCountdown(target, 1000)
  return <span translate="no" className="tabular-nums">{pad(c.hours)}:{pad(c.minutes)}:{pad(c.seconds)}</span>
}
const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0)
const okVenue = (v) => !!String(v ?? '').replace(/[-–—\s]/g, '')
const long = (d) => fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' })

/** Doa & kutipan: kartu tenang, berganti sendiri */
function QuoteCard() {
  const [i, setI] = useState(() => new Date().getDate() % QUOTES.length)
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % QUOTES.length), 12000); return () => clearInterval(t) }, [])
  const q = QUOTES[i]
  return (
    <button type="button" onClick={() => setI((x) => (x + 1) % QUOTES.length)} aria-label="Doa & kutipan berikutnya" className="block w-full cursor-pointer rounded-[26px] bg-[var(--card)] p-5 text-left">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={i} className="block" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
          <span className="block text-[17px] leading-snug md:text-[15px]">&ldquo;{q.text}&rdquo;</span>
          <span className="t-med mt-2 block text-sm text-rose-dark md:text-[13px]">{q.source}</span>
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

export default function HomePage({ setPage, onEnter, onReports }) {
  const { data, add, setPath, toast } = useStore()
  const reduce = useReducedMotion()
  const phone = usePhone()
  const { toggle, approve } = useTaskActions()
  const cd = useCountdown(data.settings.weddingDate)
  // hitung mundur lamaran, cara hitungnya sama dengan akad
  const lamDate = String(data.engagement?.date ?? '').slice(0, 10)
  const lcd = useCountdown(lamDate ? `${lamDate}T${data.engagement?.time || '00:00'}` : null)
  const [wedding, setWedding] = useState(false)

  const s = useMemo(() => {
    const { tasks, guests, vendors, seserahan } = data
    // biaya pra-nikah = pernikahan + lamaran (sama dengan halaman Anggaran)
    const pm = premaritalMoney(data)
    const pax = (list) => list.reduce((n, g) => n + Number(g.pax || 1), 0)
    return {
      done: tasks.filter((t) => t.status === 'done').length, tasks: tasks.length, spent: pm.paid, total: pm.budget, estimate: pm.estimate, left: pm.left,
      confirmed: pax(guests.filter((g) => g.rsvp === 'Hadir')), pax: pax(guests),
      booked: vendors.filter((v) => v.status === 'Booking' || v.status === 'Lunas').length, vendors: vendors.length,
      bought: seserahan.filter((i) => i.bought).length, items: seserahan.length,
    }
  }, [data])

  const today = addDays(0)
  const weekTasks = data.tasks.filter((t) => t.status !== 'done' && t.due && t.due <= addDays(7)).sort((a, b) => a.due.localeCompare(b.due))
  // agenda = semua jadwal pra-nikah kecuali tugas (tugas punya bagian sendiri): akad, lamaran, acara, jatuh tempo bayar, pelunasan vendor
  const upcoming = getAgenda(data, { from: today, to: addDays(120), modules: ['premarital'], overdue: true }).filter((x) => x.kind !== 'task' && !x.done)
  const pending = data.tasks.filter((t) => t.needsApproval && !(t.approvals?.p1 && t.approvals?.p2))
  const activity = data.activity.filter((a) => a.module === 'premarital' || (!a.module && /checklist|tamu|vendor|seserahan|mahar|moodboard|anggaran|jadwal|catatan bersama|tugas|lamaran|hantaran/i.test(a.text))).slice(0, 30)

  // setelah akad: sisa anggaran jadi tabungan, ucapan terima kasih, lalu modul Pernikahan
  const moveLeft = () => {
    const g = add('goals', { title: 'Dana awal keluarga baru', category: 'Lainnya', target: s.left, current: s.left, priority: 'Sedang', who: 'berdua', note: 'Sisa anggaran pra-nikah (pernikahan & lamaran).' }, `memindahkan sisa anggaran pra-nikah ${rupiahShort(s.left)} ke Goals`)
    setPath('settings', (st) => ({ ...st, leftoverMoved: g.id }))
    toast(g.review ? 'Sisa anggaran diajukan ke Goals, menunggu persetujuan' : 'Sisa anggaran jadi target di Goals')
  }
  const unthanked = (data.gifts_received ?? []).filter((g) => !g.thanked).length
  const { akadVenue } = data.settings
  const hero = [
    cd.done ? { id: 'sah', shape: 'done', kicker: 'Alhamdulillah, sudah sah!', title: 'Lanjut ke kehidupan berkeluarga', cta: 'Buka modul Pernikahan', onClick: () => onEnter?.('marriage') }
      : cd.unset ? { id: 'akad', shape: 'wedding', kicker: 'Menuju akad', title: 'Kapan hari bahagianya?', cta: 'Atur tanggal akad', onClick: () => setWedding(true) }
        : { id: 'akad', shape: 'wedding', kicker: 'Menuju akad', title: <>{cd.days} hari<span className="t-med mt-1 block text-[14px] text-[var(--label2)]"><Clock target={data.settings.weddingDate} /></span></>, sub: okVenue(akadVenue) ? <>{long(data.settings.weddingDate)}<span translate="no" className="block truncate">{akadVenue}</span></> : long(data.settings.weddingDate), cta: 'Ubah', onClick: () => setWedding(true) },
    cd.done && s.left > 0 && !data.settings.leftoverMoved && { id: 'sisa', shape: 'bill', kicker: 'Sisa anggaran', title: rupiahShort(s.left), sub: 'Jadikan tabungan bersama di Goals.', cta: 'Pindahkan', onClick: moveLeft },
    cd.done && unthanked > 0 && { id: 'thanks', shape: 'letter', kicker: 'Ucapan terima kasih', title: `${unthanked} belum dikirim`, cta: 'Buka daftar hadiah', onClick: () => setPage('guests') },
    !cd.done && !lcd.unset && !lcd.done && { id: 'lamaran', shape: 'hello', kicker: 'Menuju lamaran', title: lcd.days ? `${lcd.days} hari` : 'Hari ini', sub: long(lamDate), cta: 'Buka', onClick: () => setPage('lamaran') },
    pending.length > 0 && { id: 'approve', shape: 'orbit', kicker: 'Menunggu persetujuan', title: `${pending.length} keputusan`, sub: 'Hal penting, disetujui berdua.', cta: 'Tinjau', onClick: () => setPage('checklist') },
  ].filter(Boolean)

  const num = (n) => String(Math.round(n))
  const stats = [
    { img: IMG.checklist, icon: ListChecks, label: 'Persiapan', num: pct(s.done, s.tasks), fmt: (n) => `${Math.round(n)}%`, sub: s.tasks ? `${s.done} dari ${s.tasks} tugas` : 'Belum ada tugas', pct: pct(s.done, s.tasks), go: 'checklist' },
    { img: IMG.budget, icon: Wallet, label: 'Biaya dibayar', num: s.spent, fmt: rupiahShort, sub: s.total ? `dari ${rupiahShort(s.total)}` : s.estimate ? `Perkiraan ${rupiahShort(s.estimate)}` : 'Belum diatur', pct: pct(s.spent, s.total), alert: s.total > 0 && s.estimate > s.total, go: 'budget' },
    { img: IMG.guests, icon: Users, label: 'Tamu hadir', num: s.confirmed, fmt: num, sub: `Dari ${s.pax} orang`, pct: pct(s.confirmed, s.pax), go: 'guests' },
    { img: IMG.vendor, icon: Store, label: 'Vendor', num: s.booked, fmt: num, sub: `Dibooking dari ${s.vendors}`, pct: pct(s.booked, s.vendors), go: 'vendors' },
    ...(phone ? [] : [{ img: IMG.seserahan, icon: Gift, label: 'Seserahan', num: s.bought, fmt: num, sub: `Dibeli dari ${s.items}`, pct: pct(s.bought, s.items), go: 'seserahan' }]),
  ]

  const statRow = <section aria-label="Ringkasan pra-nikah" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{stats.map((st, i) => <StatCard key={st.label} s={st} i={i} reduce={reduce} onOpen={() => setPage(st.go)} />)}</section>
  const pages = (
    <Section title="Halaman">
      <div className="grid grid-cols-4 gap-x-2 gap-y-4 md:grid-cols-[repeat(auto-fill,minmax(84px,1fr))]">
        {PREMARITAL_NAV.slice(1).map((p, i) => <IconTile key={p.id} icon={p.img} label={p.label} i={i} reduce={reduce} onClick={() => setPage(p.id)} />)}
      </div>
    </Section>
  )
  const tasks = (
    <Section title="Tugas minggu ini" action="Semua" onAction={() => setPage('checklist')}>
      <Group>
        {weekTasks.slice(0, phone ? 5 : 8).map((t) => (
          <Cell key={t.id} tx title={t.title} sub={<><span className={cx(t.due < today && 'text-blush-dark')}>{whenLabel(t.due)}</span> · {fmtDate(t.due, { day: 'numeric', month: 'short' })}</>}
            lead={<CheckDot onClick={() => toggle(t)} label={`Tandai '${t.title}' selesai`} />}
            right={<><ApprovalBadge item={t} onApprove={() => approve('tasks', t)} /><Avatar who={t.assignee} size={26} ring={false} /></>} />
        ))}
        {!weekTasks.length && <Cell img={IMG.checklist} title={data.tasks.length ? 'Semua tugas minggu ini beres' : 'Belum ada tugas'} onClick={() => setPage('checklist')} />}
      </Group>
    </Section>
  )
  const agenda = (
    <Section title="Agenda terdekat" action="Kalender" onAction={() => setPage('calendar')}>
      <Group>
        {upcoming.slice(0, phone ? 4 : 6).map((e) => <AgendaRow key={`${e.col}-${e.id}-${e.when}`} r={e} onOpen={() => setPage(e.page === 'home' ? 'calendar' : e.page)} />)}
        {!upcoming.length && <Cell img={IMG.calendar} title="Belum ada jadwal" onClick={() => setPage('calendar')} />}
      </Group>
    </Section>
  )
  const feed = activity.length > 0 && (
    <Section title="Aktivitas terbaru"><div className="rounded-[22px] bg-[var(--card)] px-4 py-1.5"><ActivityFeed items={activity} max={phone ? 3 : 8} onOpen={(_, p) => setPage(p ?? 'home')} /></div></Section>
  )
  const review = <ReviewStrip moduleId="premarital" onOpen={onReports} />
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Pra-nikah" actions={<Button variant="ghost" icon={Pencil} onClick={() => setWedding(true)}>Ubah data pernikahan</Button>} />
      {phone ? (
        <div className="grid gap-7"><div className="grid gap-3"><DuetWidget items={hero} />{statRow}</div>{tasks}{agenda}{review}<QuoteCard />{feed}</div>
      ) : (
        <div className="grid gap-6 pb-4">
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="grid gap-6"><DuetWidget items={hero} />{statRow}{tasks}{pages}</div>
            <div className="grid gap-6">{agenda}<QuoteCard />{review}{feed}</div>
          </div>
        </div>
      )}
      <Modal open={wedding} onClose={() => setWedding(false)} title="Data pernikahan">{wedding && <WeddingForm onDone={() => setWedding(false)} />}</Modal>
    </div>
  )
}
