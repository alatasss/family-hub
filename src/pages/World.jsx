import { useEffect, useMemo, useRef, useState } from 'react'
import { stillOf } from '../lib/icons'
import { isLive, isIncome, isExpense, walletStats } from '../lib/finance'
import { buildReport, periodOf } from '../lib/insights'
import { unreviewed, reportName } from '../lib/reports'
import { MusicButton } from '../lib/music'
import { ReviewButton } from '../components/Review'
import { STILL } from '../assets/icons/still'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { HeartHandshake, BellRing, LayoutGrid, ChevronUp, BellOff, Search, Bell, Settings, LogOut, Moon, Sun, Plus, ChevronDown, Check, X, Wallet, ArrowLeftRight, CalendarDays, ReceiptText, Target, AlertCircle, History, PiggyBank, Sparkles, Info, ImagePlus, Pencil, BarChart3 } from 'lucide-react'
import { useStore } from '../store/store'
import { APP_NAME } from '../data/constants'
import { IconButton, ActIcon, Avatar, LangSwitch } from '../components/ui'
import { StatCard, ActivityFeed, ActivityTicker, Panel, InfoPill, IconTile } from '../components/Dash'
import { MODULE_HUE } from '../lib/palette'
import { QuickPrefs } from '../components/Layout'
import { notifyState, enableNotify, disableNotify } from '../lib/notify'
import { MODULES, moduleById } from '../data/modules'
import { USERS } from '../data/constants'
import { getReminders, getAgenda } from '../lib/collections'
import { premaritalMoney, premaritalDues, PREMARITAL_LISTS } from '../lib/premarital'
import { MiniMonth, KindDot, KindLegend, byDate, monthStart, monthEnd } from '../components/Agenda'
import { fmtDate, timeAgo, cx, rupiahShort, isoDay } from '../lib/utils'

/** Menu melayang kecil: tutup saat klik di luar atau tekan Escape */
function Popover({ open, onClose, children, className, label }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    // panel melayang di luar menu (mis. playlist lagu) dianggap bagian dari menu
    const click = (e) => { if (ref.current && !ref.current.parentElement.contains(e.target) && !e.target.closest?.('[data-floating]')) onClose() }
    const key = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', click); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key) }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div ref={ref} role="dialog" aria-label={label}
          initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16 }}
          className={cx('absolute right-0 max-sm:fixed max-sm:inset-x-3 max-sm:top-[62px] max-sm:!w-auto border border-rose/12 bg-white dark:border-white/10 dark:bg-[#141417] top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl shadow-[0_24px_60px_-20px_rgba(150,90,90,0.35)]', className)}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Aktifkan notifikasi di perangkat ini (pengingat tagihan, tenggat, acara) */
function NotifyToggle() {
  const [st, setSt] = useState(() => notifyState())
  if (st === 'unsupported') return null
  const on = st === 'on'
  return (
    <div className="mx-3 mt-3 flex items-center gap-2.5 rounded-xl bg-[#62BE9A]/10 px-3 py-2">
      {on ? <BellRing size={16} className="shrink-0 text-[#3E9C78]" aria-hidden="true" /> : <BellOff size={16} className="shrink-0 opacity-60" aria-hidden="true" />}
      <p className="min-w-0 flex-1 text-[11px] leading-snug">{on ? 'Notifikasi perangkat aktif' : st === 'denied' ? 'Notifikasi diblokir browser. Izinkan lewat ikon gembok di bilah alamat.' : 'Dapatkan notifikasi tagihan, tenggat & acara di perangkat ini'}</p>
      {st !== 'denied' && (
        <button type="button" onClick={async () => setSt(on ? disableNotify() : await enableNotify())}
          className={cx('t-med shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] transition', on ? 'ring-1 ring-charcoal/15 hover:bg-charcoal/5 dark:ring-white/20' : 'bg-[#62BE9A] text-white hover:brightness-105')}>
          {on ? 'Matikan' : 'Aktifkan'}
        </button>
      )}
    </div>
  )
}

const QUICK = [
  { label: 'Transaksi', module: 'finance', col: 'fin_tx' },
  { label: 'Tagihan', module: 'operations', col: 'bills' },
  { label: 'Goal keluarga', module: 'goals', col: 'goals' },
  { label: 'Acara keluarga', module: 'operations', col: 'family_events' },
  { label: 'Dokumen', module: 'vault', col: 'documents' },
  { label: 'Catatan kesehatan', module: 'health', col: 'health_records' },
  // Pra-nikah: halaman khusus (bukan koleksi umum); tab = bagian halaman yang dibuka
  { label: 'Biaya pra-nikah', module: 'premarital', col: 'budget' },
  { label: 'Tamu undangan', module: 'premarital', col: 'guests' },
  { label: 'Amplop & hadiah', module: 'premarital', col: 'guests', tab: 'amplop' },
]

const SEEN_KEY = 'aw-pref-notif-seen'

/** Perkecil gambar jadi persegi 160px (data URL) supaya ringan disimpan */
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const size = 160
        const c = document.createElement('canvas'); c.width = size; c.height = size
        const k = Math.max(size / img.width, size / img.height)
        const w = img.width * k, h = img.height * k
        c.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        resolve(c.toDataURL('image/png'))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

/** Logo keluarga: kosong secara bawaan, klik untuk unggah / ganti, x untuk hapus */
function FamilyLogo({ editable }) {
  const { data, setPath, toast } = useStore()
  const input = useRef(null)
  const logo = data.settings.familyLogo
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('Pilih file gambar', 'warn')
    try { const url = await shrinkImage(f); setPath('settings', (st) => ({ ...st, familyLogo: url })); toast('Logo keluarga diperbarui') }
    catch { toast('Gambar tidak bisa dibaca', 'warn') }
  }
  return (
    <div className="group relative shrink-0">
      <button type="button" disabled={!editable} onClick={() => input.current?.click()}
        aria-label={logo ? 'Ganti logo keluarga' : 'Unggah logo keluarga'} title={editable ? (logo ? 'Ganti logo' : 'Unggah logo') : undefined}
        className={cx('flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl transition sm:h-10 sm:w-10', logo ? '' : 'border-2 border-dashed border-rose/40 text-rose hover:border-rose hover:bg-rose/8', editable && 'cursor-pointer')}>
        {logo ? <img src={logo} alt="" className="h-full w-full object-cover" /> : editable && <ImagePlus size={16} aria-hidden="true" />}
      </button>
      {logo && editable && (
        <button type="button" onClick={() => setPath('settings', (st) => ({ ...st, familyLogo: '' }))} aria-label="Hapus logo"
          className="absolute -right-1.5 -top-1.5 hidden h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-charcoal text-white group-hover:flex"><X size={10} /></button>
      )}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  )
}

/** Nama keluarga yang bisa diganti langsung di judul */
function FamilyName({ editable, compact }) {
  const { data, setPath, toast } = useStore()
  const name = data.settings.familyName?.trim() || APP_NAME
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(name)
  const save = () => {
    const n = v.trim()
    setEdit(false)
    if (!n || n === name) return setV(name)
    setPath('settings', (st) => ({ ...st, familyName: n })); toast('Nama keluarga disimpan')
  }
  if (edit) return (
    <form onSubmit={(e) => { e.preventDefault(); save() }} className="min-w-0">
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Escape') { setV(name); setEdit(false) } }}
        maxLength={40} aria-label="Nama keluarga"
        className={cx('t-bold w-full max-w-[520px] rounded-lg border border-rose/30 bg-white/70 px-2 leading-tight outline-none focus:border-rose dark:bg-white/5', compact ? 'text-lg' : 'text-[28px] md:text-[32px]')} />
    </form>
  )
  return (
    <h1 className="group flex min-w-0 items-center gap-1">
      <span translate="no" className={cx('t-bold truncate leading-tight', compact ? 'text-base sm:text-lg' : 'text-[28px] md:text-[32px]')}>{name}</span>
      {editable && (
        <button type="button" onClick={() => { setV(name); setEdit(true) }} aria-label="Ganti nama keluarga" title="Ganti nama keluarga"
          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-rose opacity-0 transition hover:bg-rose/8 group-hover:opacity-70 focus:opacity-100"><Pencil size={14} /></button>
      )}
    </h1>
  )
}

/** Agenda terdekat: kalender di kiri, penjelasan (keterangan warna + daftar agenda) di kanan; tanpa scroll */
function AgendaPanel({ data, modules, upcoming, go, onMore }) {
  const [month, setMonth] = useState(() => monthStart(new Date()))
  const [day, setDay] = useState(null)
  const [cap, setCap] = useState(5)
  const box = useRef(null)
  const items = useMemo(() => getAgenda(data, { from: isoDay(monthStart(month)), to: isoDay(monthEnd(month)), modules }), [data, month, modules])
  const days = useMemo(() => byDate(items), [items])
  const list = day ? (days[day] ?? []) : upcoming
  // jumlah baris yang muat di kolom kanan (desktop); di ponsel tampil 5
  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setCap(window.matchMedia('(min-width: 768px)').matches ? Math.max(1, Math.floor(el.clientHeight / 38)) : 5)
    const ro = new ResizeObserver(fit); ro.observe(el); fit()
    return () => ro.disconnect()
  }, [])
  const shown = list.length > cap ? list.slice(0, cap - 1) : list
  const more = list.length - shown.length
  const open = (r) => go(r.module, r.page ?? (r.col === 'tasks' ? 'checklist' : r.col))
  return (
    <Panel icon={CalendarDays} title="Agenda terdekat" className="max-h-none overflow-hidden"
      right={day && <ActIcon icon={X} label="Tampilkan semua hari" onClick={() => setDay(null)} />}>
      {/* ponsel: kalender 35% · daftar 65%; layar lebar: kalender sedikit lebih besar */}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,35fr)_minmax(0,65fr)] gap-2.5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-3">
        <MiniMonth month={month} days={days} selected={day} onSelect={(d) => setDay(day === d ? null : d)} onNav={(n) => { setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1)); setDay(null) }} size="sm" fill />
        <div className="flex min-h-0 min-w-0 flex-col border-l border-charcoal/[0.07] pl-2.5 dark:border-white/10 md:pl-3">
          <p className="t-med mb-1 shrink-0 truncate text-[10px] uppercase tracking-wide opacity-55">{day ? fmtDate(day, { weekday: 'short', day: 'numeric', month: 'short' }) : '30 hari ke depan'}</p>
          <div ref={box} className="min-h-0 flex-1 overflow-hidden">
            {list.length === 0 ? <p className="text-[11px] leading-snug opacity-65">{day ? 'Tidak ada agenda di tanggal ini.' : 'Belum ada agenda.'}</p> : (
              <ul>
                {shown.map((r) => (
                  <li key={r.col + r.id + r.when}><button onClick={() => open(r)} className="flex h-[38px] w-full items-center gap-1.5 rounded-lg px-1 text-left cursor-pointer hover:bg-rose/8">
                    <KindDot kind={r.kind} className="!h-2.5 !w-2.5" />
                    <span className="min-w-0 flex-1">
                      <span translate="no" className="block truncate text-[11px] leading-tight">{r.title}</span>
                      <span className={cx('block truncate text-[10px] leading-tight', r.overdue ? 't-med text-blush-dark' : 'opacity-55')}>{r.overdue ? 'Terlewat' : fmtDate(r.when, { day: 'numeric', month: 'short' })}{r.time ? ` · ${r.time}` : ''}</span>
                    </span>
                  </button></li>
                ))}
                {more > 0 && <li><button type="button" onClick={onMore} className="t-med flex h-[38px] cursor-pointer items-center px-1 text-[11px] text-rose-dark hover:underline">+{more} lainnya</button></li>}
              </ul>
            )}
          </div>
          <KindLegend items={[...items, ...list]} className="mt-1 shrink-0 !gap-x-2 !text-[10px]" />
        </div>
      </div>
    </Panel>
  )
}

/** Ponsel: badge sapaan bergantian satu per satu (geser naik seperti notifikasi). Berhenti saat disentuh/difokus. */
function PillTicker({ items, reduce }) {
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  const holdT = useRef(null)
  useEffect(() => () => clearTimeout(holdT.current), [])
  const n = items.length
  useEffect(() => {
    if (n < 2 || hold || reduce) return
    const t = setInterval(() => setI((x) => (x + 1) % n), 3500)
    return () => clearInterval(t)
  }, [n, hold, reduce])
  if (!n) return null
  // gerak dikurangi: tampil berjajar dan bisa digeser, tanpa pergantian otomatis
  if (reduce) return <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 sm:hidden">{items}</div>
  const cur = items[i % n]
  return (
    <div className="flex h-8 items-center gap-2 overflow-hidden sm:hidden" onPointerDown={() => { setHold(true); clearTimeout(holdT.current); holdT.current = setTimeout(() => setHold(false), 6000) }} onFocus={() => setHold(true)} onBlur={() => setHold(false)} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur.key} className="flex min-w-0" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>{cur}</motion.div>
      </AnimatePresence>
      {n > 1 && (
        <span className="ml-auto flex shrink-0 gap-1" aria-hidden="true">
          {items.map((x, k) => <span key={x.key} className={cx('h-1.5 rounded-full transition-all', k === i % n ? 'w-3 bg-[#2FA37A]' : 'w-1.5 bg-charcoal/15 dark:bg-white/20')} />)}
        </span>
      )}
    </div>
  )
}

const PILL = 't-med inline-flex h-7 min-w-0 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[11px] transition hover:brightness-95 sm:h-8 sm:px-3 sm:text-xs'
const PILL_OK = 'bg-[#62BE9A]/12 text-[#2F7D5E] dark:text-[#7FD3B0]'
const PILL_ALERT = 'bg-blush/12 text-blush-dark'

export default function World({ onEnter, onSearch, onSettings, onReports }) {
  const { data, me, user, signOut, theme, toggleTheme } = useStore()
  const reduce = useReducedMotion()
  const [menu, setMenu] = useState(null) // 'notif' | 'add' | 'me'
  const [allMods, setAllMods] = useState(false) // ponsel: grid 4×3, sisanya di balik "Lainnya"
  const [tab, setTab] = useState('reminders')
  const [seen, setSeen] = useState(() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) ?? [] } catch { return [] } })
  const close = () => setMenu(null)
  useEffect(() => { window.scrollTo({ top: 0 }) }, [])

  const allowed = me?.member ? MODULES.filter((m) => me.modules.includes(m.id)) : MODULES
  const allowedIds = allowed.map((m) => m.id)
  const upcoming = getReminders(data, { days: 30, modules: allowedIds })
  const week = upcoming.filter((r) => r.overdue || r.when <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10))
  const unseen = week.filter((r) => !seen.includes(r.col + r.id + r.when)).length
  const quick = QUICK.filter((q) => allowedIds.includes(q.module))

  const openNotif = () => {
    if (menu === 'notif') return close()
    setMenu('notif')
    const ids = [...new Set([...seen, ...week.map((r) => r.col + r.id + r.when)])].slice(-300)
    setSeen(ids); localStorage.setItem(SEEN_KEY, JSON.stringify(ids))
  }

  const go = (id, page, opts) => { close(); onEnter(id, page, opts) }

  // ── Angka ringkas untuk kartu atas ──
  const month = isoDay(new Date()).slice(0, 7)
  const tx = (data.fin_tx ?? []).filter((t) => (t.date ?? '').startsWith(month))
  // pindah dana antar dompet bukan pemasukan/pengeluaran; usulan yang belum disetujui belum dihitung
  const income = tx.filter((t) => isLive(t) && isIncome(t)).reduce((n, t) => n + (Number(t.amount) || 0), 0)
  const expense = tx.filter((t) => isLive(t) && isExpense(t)).reduce((n, t) => n + (Number(t.amount) || 0), 0)
  const unpaid = (data.bills ?? []).filter((b) => !b.paid)
  const billsTotal = unpaid.reduce((n, b) => n + (Number(b.amount) || 0), 0)
  // tagihan Pra-nikah (rencana bayar, biaya lamaran, sisa vendor) ikut dihitung bersama tagihan rumah
  const pre = allowedIds.includes('premarital') ? premaritalDues(data) : { items: [], total: 0 }
  const unpaidCount = unpaid.length + pre.items.length
  const unpaidTotal = billsTotal + pre.total
  const pm = allowedIds.includes('premarital') ? premaritalMoney(data) : null
  const daysTo = (d) => { const x = String(d ?? '').slice(0, 10); return x ? Math.ceil((new Date(`${x}T00:00`) - new Date(`${isoDay(new Date())}T00:00`)) / 864e5) : null }
  const toAkad = daysTo(data.settings?.weddingDate), toLamaran = daysTo(data.engagement?.date)
  const goalList = (data.goals ?? []).filter((g) => Number(g.target) > 0)
  const goalPct = goalList.length ? Math.round(goalList.reduce((n, g) => n + Math.min(1, (Number(g.current) || 0) / Number(g.target)), 0) / goalList.length * 100) : 0
  const overdue = week.filter((r) => r.overdue).length
  const accounts = data.fin_accounts ?? []
  const saved = accounts.reduce((n, a) => n + (Number(a.balance) || 0), 0)
  // keuangan menyeluruh: saldo semua dompet, kekayaan bersih, cicilan
  const num = (v) => Number(v) || 0
  const wallets = data.fin_wallets ?? []
  const walletTotal = walletStats(data).total
  const assets = (data.fin_assets ?? []).filter(isLive).reduce((n, a) => n + num(a.value), 0)
  const debts = (data.fin_debts ?? []).filter((d) => isLive(d) && num(d.remaining) > 0)
  const debtLeft = debts.reduce((n, d) => n + num(d.remaining), 0)
  const monthly = debts.reduce((n, d) => n + num(d.monthly), 0)
  const nextDebt = debts.filter((d) => d.due).sort((a, b) => String(a.due).localeCompare(String(b.due)))[0]
  const nextDebtDays = nextDebt ? Math.ceil((new Date(`${String(nextDebt.due).slice(0, 10)}T00:00`) - new Date(`${isoDay(new Date())}T00:00`)) / 864e5) : null
  const netWorth = walletTotal + saved + assets - debtLeft
  const worship = (data.worship_goals ?? []).filter((g) => Number(g.target) > 0)
  const worshipPct = worship.length ? Math.round(worship.reduce((n, g) => n + Math.min(1, (Number(g.current) || 0) / Number(g.target)), 0) / worship.length * 100) : 0
  const pctFmt = (n) => `${Math.round(n)}%`
  const numFmt = (n) => String(Math.round(n))
  const short = (n) => rupiahShort(n).replace('Rp ', '') // keterangan kartu: tanpa "Rp" supaya muat di 8 kolom
  const stats = [
    allowedIds.includes('finance') && { img: STILL.finance, icon: Wallet, hue: 'teal', label: 'Saldo dompet', num: walletTotal, fmt: rupiahShort, sub: wallets.length ? `${wallets.length} dompet` : 'Belum ada dompet', to: ['finance', 'fin_wallets'], alert: walletTotal < 0 },
    allowedIds.includes('finance') && { img: STILL.budget, icon: ArrowLeftRight, hue: 'lime', label: 'Saldo bulan ini', num: income - expense, fmt: rupiahShort, sub: `+${short(income)} · −${short(expense)}`, to: ['finance', 'fin_tx'], alert: income - expense < 0 },
    allowedIds.includes('finance') && { img: STILL.home, icon: PiggyBank, hue: 'violet', label: 'Kekayaan bersih', num: netWorth, fmt: rupiahShort, sub: `Aset ${short(saved + assets)}${debtLeft ? ` · utang ${short(debtLeft)}` : ''}`, to: ['finance', 'home'] },
    allowedIds.includes('finance') && { img: STILL.vault, icon: ReceiptText, hue: 'cherry', label: 'Cicilan / bulan', num: monthly, fmt: rupiahShort, sub: !debts.length ? 'Tidak ada cicilan' : nextDebt ? `${nextDebt.name} ${nextDebtDays < 0 ? 'terlewat' : nextDebtDays === 0 ? 'hari ini' : `${nextDebtDays} hari lagi`}` : `${debts.length} cicilan aktif`, to: ['finance', 'fin_debts'], alert: nextDebtDays != null && nextDebtDays <= 3 },
    { img: STILL.calendar, icon: CalendarDays, hue: 'sky', label: 'Agenda 7 hari', num: week.length, fmt: numFmt, sub: overdue ? `${overdue} terlewat` : 'Semua sesuai jadwal', to: null, alert: overdue > 0 },
    (allowedIds.includes('operations') || pre.items.length > 0) && { img: STILL.operations, icon: ReceiptText, hue: 'coral', label: 'Tagihan', num: unpaidCount, fmt: numFmt, sub: unpaidCount ? `Sisa ${rupiahShort(unpaidTotal)}${pre.total ? ` (pra-nikah ${short(pre.total)})` : ''}` : 'Semua lunas', to: unpaid.length || !pre.items.length ? ['operations', 'bills'] : ['premarital', 'budget'] },
    allowedIds.includes('goals') && { img: STILL.goals, icon: Target, hue: 'amber', label: 'Progres target', num: goalPct, fmt: pctFmt, sub: goalList.length ? `${goalList.length} target keluarga` : 'Belum ada target', to: ['goals', 'goals'], pct: goalPct },
    allowedIds.includes('faith') && { img: STILL.faith, icon: Sparkles, hue: 'emerald', label: 'Target ibadah', num: worshipPct, fmt: pctFmt, sub: worship.length ? `${worship.length} target ibadah` : 'Belum ada target', to: ['faith', 'worship_goals'], pct: worshipPct },
  ].filter(Boolean)

  // ── Info per modul ──
  const modInfo = (m) => {
    const count = (m.id === 'premarital' ? PREMARITAL_LISTS : m.cols ?? []).reduce((n, c) => n + (data[c]?.length ?? 0), 0)
    const next = upcoming.find((r) => r.module === m.id)
    return { count, next }
  }

  const monthReview = useMemo(() => buildReport(data, periodOf('month'), allowedIds), [data, allowedIds.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const attention = monthReview.counts.alert + monthReview.counts.warn
  const toRead = user === 'p1' || user === 'p2' ? unreviewed(data, user)[0] : null
  const greeting = (() => { const hr = new Date().getHours(); return hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam' })()

  return (
    <div className="min-h-screen md:flex md:h-screen md:flex-col md:overflow-hidden">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="relative z-40 max-md:app-bar max-md:sticky max-md:top-0">
        <motion.div initial={reduce ? false : { opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex h-14 w-full items-center gap-2 px-3 md:h-[72px] md:gap-4 md:border-b md:border-charcoal/[0.06] md:px-8 md:dark:border-white/10">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 md:flex-none md:basis-[280px] md:gap-3">
            <FamilyLogo editable={!me?.member} />
            <div className="min-w-0">
              <FamilyName editable={!me?.member} compact />
            </div>
          </div>

          <button onClick={onSearch} className="glass-strong mx-auto hidden h-10 w-full max-w-md items-center gap-2.5 rounded-xl px-3.5 text-left text-sm cursor-pointer transition hover:border-rose/40 md:flex">
            <Search size={16} className="shrink-0 opacity-50" aria-hidden="true" />
            <span className="flex-1 truncate opacity-60">Cari di Family Hub</span>
            <span className="t-med shrink-0 rounded-md border border-rose/15 bg-white px-1.5 py-0.5 text-[11px] text-[#566860] dark:bg-white/5 dark:text-white/60">Ctrl K</span>
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 md:ml-0 md:gap-1.5 md:basis-[280px] md:justify-end">
            <IconButton icon={Search} label="Cari (Ctrl+K)" onClick={onSearch} className="!h-10 !w-10 rounded-full md:!hidden" />

            {quick.length > 0 && (
              <div className="relative hidden md:block">
                <button onClick={() => setMenu(menu === 'add' ? null : 'add')} aria-expanded={menu === 'add'} aria-haspopup="true"
                  className="rose-grad t-med inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm text-white cursor-pointer transition hover:brightness-105 sm:px-3.5">
                  <Plus size={16} aria-hidden="true" /><span className="hidden sm:inline">Tambah</span><span className="sr-only sm:hidden">Tambah cepat</span>
                </button>
                <Popover open={menu === 'add'} onClose={close} label="Tambah cepat" className="w-60 p-1.5">
                  <p className="t-med px-2.5 pb-1 pt-1.5 text-[11px] uppercase tracking-wide opacity-50">Tambah cepat</p>
                  {quick.map((q) => {
                    const m = moduleById(q.module)
                    return (
                      <button key={q.label} onClick={() => go(q.module, q.col, { new: true, tab: q.tab })} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm cursor-pointer hover:bg-rose/8">
                        <img src={stillOf(m.icon)} alt="" className="h-7 w-7 shrink-0 rounded-lg" />
                        <span className="min-w-0 flex-1"><span className="block truncate">{q.label}</span><span className="block truncate text-[11px] opacity-60">{m.name}</span></span>
                      </button>
                    )
                  })}
                </Popover>
              </div>
            )}

            <span className="hidden md:contents">
              <IconButton icon={BarChart3} label="Laporan & ulasan" onClick={() => onReports?.()} />
            </span>

            <ReviewButton className="max-md:!h-10 max-md:!w-10" />

            <span className="hidden md:contents">
              <MusicButton />
              <LangSwitch />
            </span>

            <div className="relative">
              <button onClick={openNotif} aria-label={`Notifikasi${unseen ? `, ${unseen} baru` : ''}`} title="Notifikasi" aria-expanded={menu === 'notif'}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full cursor-pointer transition hover:bg-rose/8 md:h-9 md:w-9 md:rounded-xl">
                <Bell size={17} strokeWidth={1.7} aria-hidden="true" />
                {unseen > 0 && <span className="t-bold absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose px-1 text-[10px] leading-none text-white ring-2 ring-white dark:ring-[#131316]">{unseen > 9 ? '9+' : unseen}</span>}
              </button>
              <Popover open={menu === 'notif'} onClose={close} label="Notifikasi" className="w-[360px]">
                <div className="flex items-center justify-between border-b border-rose/10 px-4 py-3">
                  <p className="t-bold text-sm">Notifikasi</p>
                  <button onClick={close} aria-label="Tutup" className="inline-flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer hover:bg-rose/8"><X size={15} /></button>
                </div>
                {!me?.member && (
                  <div className="flex gap-1 px-3 pt-3" role="tablist">
                    {[['reminders', 'Pengingat'], ['activity', 'Aktivitas']].map(([k, l]) => (
                      <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                        className={cx('t-med h-8 flex-1 rounded-lg text-xs cursor-pointer transition', tab === k ? 'bg-rose/12 text-rose' : 'opacity-60 hover:opacity-100')}>{l}</button>
                    ))}
                  </div>
                )}
                <NotifyToggle />
                <div className="max-h-[360px] overflow-y-auto p-2">
                  {tab === 'reminders' || me?.member ? (
                    upcoming.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose/10 text-rose"><Check size={20} /></span>
                        <p className="t-med text-sm">Tidak ada notifikasi</p>
                        
                      </div>
                    ) : upcoming.slice(0, 20).map((r) => {
                      const m = moduleById(r.module)
                      return (
                        <button key={r.col + r.id} onClick={() => go(r.module, r.page ?? r.col)} className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left cursor-pointer hover:bg-rose/8">
                          {m ? <img src={stillOf(m.icon)} alt="" className="mt-0.5 h-8 w-8 shrink-0 rounded-lg" /> : <span className="h-8 w-8 shrink-0" />}
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm">{r.title}</span><span className="block truncate text-[11px] opacity-60">{r.label}</span></span>
                          <span className={cx('t-med mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px]', r.overdue ? 'bg-blush-dark text-white' : 'bg-rose/10 text-rose-dark')}>{r.overdue ? 'Terlewat' : fmtDate(r.when, { day: 'numeric', month: 'short' })}</span>
                        </button>
                      )
                    })
                  ) : (
                    (data.activity ?? []).length === 0 ? <p className="px-4 py-8 text-center text-xs opacity-60">Belum ada aktivitas.</p>
                      : data.activity.slice(0, 20).map((a) => (
                        <div key={a.id} className="flex items-start gap-3 rounded-xl px-2.5 py-2.5">
                          <Avatar who={a.user} size={28} />
                          <span className="min-w-0 flex-1 text-sm"><span translate="no" className="t-med">{USERS[a.user]?.short ?? 'Seseorang'}</span> <span className="">{a.text}</span><span className="block text-[11px] opacity-55">{timeAgo(a.at)}</span></span>
                        </div>
                      ))
                  )}
                </div>
              </Popover>
            </div>

            <span className="hidden md:contents">
              <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} />
            </span>

            <div className="relative">
              <button onClick={() => setMenu(menu === 'me' ? null : 'me')} aria-label="Menu akun" aria-expanded={menu === 'me'} className="ml-0.5 inline-flex items-center gap-1 rounded-full p-0.5 pr-1.5 cursor-pointer transition hover:bg-rose/8">
                <Avatar who={user} size={32} />
                <ChevronDown size={14} className="hidden opacity-50 md:block" aria-hidden="true" />
              </button>
              <Popover open={menu === 'me'} onClose={close} label="Menu akun" className="w-64 p-1.5">
                <div className="flex items-center gap-3 px-2.5 py-2.5">
                  <Avatar who={user} size={36} />
                  <div className="min-w-0"><p translate="no" className="t-med truncate text-sm">{me?.name}</p><p className="truncate text-xs opacity-60">{me?.role}</p></div>
                </div>
                <div className="my-1 h-px bg-rose/10" />
                <div className="px-1 pb-1.5 pt-0.5 md:hidden"><QuickPrefs /></div>
                <button onClick={() => { close(); onReports?.() }} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm cursor-pointer hover:bg-rose/8 md:hidden"><BarChart3 size={16} /> Laporan & ulasan</button>
                {!me?.member && (
                  <button onClick={() => { close(); onSettings() }} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm cursor-pointer hover:bg-rose/8"><Settings size={16} /> Pengaturan & anggota</button>
                )}
                <button onClick={() => { close(); signOut() }} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm cursor-pointer hover:bg-rose/8"><LogOut size={16} /> Keluar</button>
              </Popover>
            </div>
          </div>
        </motion.div>
      </header>

      <motion.main className="w-full px-4 pb-28 md:flex md:min-h-0 md:flex-1 md:flex-col md:px-8 md:pb-6"
        initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>

        {/* ── Sapaan ───────────────────────────────────── */}
        <section className="pt-3 md:pt-4">
          {/* badge ringkas, satu gaya: hijau biasa, merah muda bila perlu tindakan. Agenda kosong = tidak ada badge.
              Ponsel: tampil bergiliran seperti notifikasi; layar lebar: berjajar. */}
          {(() => {
            const pills = [
            week.length > 0 && (
              <button key="agenda" type="button" onClick={openNotif} title={`${week.length} agenda 7 hari ke depan${overdue ? `, ${overdue} terlewat` : ''}`} className={cx(PILL, overdue ? PILL_ALERT : PILL_OK)}>
                <CalendarDays size={14} className="shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{week.length}</span><span className="sr-only"> agenda 7 hari ke depan</span>
                {overdue > 0 && <span className="tabular-nums">· {overdue} terlewat</span>}
              </button>
            ),

            <button key="report" type="button" onClick={() => onReports?.(toRead ? { kind: toRead.kind, start: toRead.start } : { kind: 'month' })}
              title={toRead ? `${reportName(toRead)} siap ditinjau` : attention ? `Ulasan bulan ini: ${attention} hal perlu perhatian` : 'Ulasan bulan ini: semua baik'}
              className={cx(PILL, toRead || monthReview.counts.alert ? PILL_ALERT : PILL_OK)}>
              <BarChart3 size={14} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{toRead ? 'Laporan baru' : attention ? `${attention} perlu perhatian` : 'Ulasan baik'}</span>
            </button>,

            pm && ((toLamaran != null && toLamaran >= 0) || (toAkad != null && toAkad >= 0)) && (
              <button key="pre" type="button" onClick={() => go('premarital')} title={`Pra-nikah · dibayar ${rupiahShort(pm.paid)} dari ${rupiahShort(pm.budget)}`} className={cx(PILL, PILL_OK)}>
                <HeartHandshake size={14} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{[
                  toLamaran != null && toLamaran >= 0 && (toLamaran ? `Lamaran ${toLamaran} hari` : 'Lamaran hari ini'),
                  toAkad != null && toAkad >= 0 && (toAkad ? `Akad ${toAkad} hari` : 'Akad hari ini'),
                ].filter(Boolean).join(' · ')}</span>
              </button>
            ),

            <p key="hello" className={cx(PILL, PILL_OK)} title={fmtDate(new Date().toISOString(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
              {new Date().getHours() >= 18 || new Date().getHours() < 4 ? <Moon size={14} className="shrink-0" aria-hidden="true" /> : <Sun size={14} className="shrink-0" aria-hidden="true" />}
              <span className="truncate">{greeting}, <span translate="no">{me?.short}</span></span>
            </p>,
            ].filter(Boolean)
            return <>
              <PillTicker items={pills} reduce={reduce} />
              <div className="no-scrollbar hidden min-w-0 flex-nowrap items-center gap-2 overflow-x-auto sm:flex md:gap-3 md:overflow-visible">{pills}</div>
            </>
          })()}
        </section>

        {/* ── Kartu ringkasan ──────────────────────────── */}
        <section aria-label="Ringkasan" className={cx('mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3', stats.length > 7 ? 'sm:grid-cols-4 lg:grid-cols-8' : stats.length > 6 ? 'sm:grid-cols-4 lg:grid-cols-7' : 'sm:grid-cols-3 lg:grid-cols-6')}>
          {stats.map((s, i) => <StatCard key={s.label} s={s} i={i} reduce={reduce} onOpen={s.to ? () => go(s.to[0], s.to[1]) : null} />)}
        </section>

        <div className="mt-3 grid gap-2.5 sm:mt-4 sm:gap-3 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-6">
          {/* ── Modul ─────────────────────────────────── */}
          <section aria-label="Modul" className="md:min-h-0 lg:col-span-4">
            {/* ponsel: 4 kolom × 3 baris, ubin terakhir "Lainnya" membuka sisanya; layar lebar: 5 × 3 semua tampil */}
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5 sm:gap-3 md:h-full md:grid-rows-3">
              {allowed.map((m, i) => {
                const { count, next } = modInfo(m)
                return (
                  <IconTile key={m.id} hue={MODULE_HUE[m.id]} icon={m.icon} label={m.short ?? m.name} title={m.desc} i={i} reduce={reduce} onClick={() => go(m.id)}
                    className={!allMods && allowed.length > 12 && i >= 11 ? 'max-sm:!hidden' : undefined}
                    count={count}
                    badges={next ? [{ text: next.overdue ? 'Terlewat' : fmtDate(next.when, { day: 'numeric', month: 'short' }), tone: next.overdue ? 'alert' : 'pink' }] : []} />
                )
              })}
              {allowed.length > 12 && (
                <button type="button" onClick={() => setAllMods((v) => !v)} aria-expanded={allMods}
                  className="glass flex aspect-square cursor-pointer flex-col items-center justify-center !rounded-xl px-0.5 py-2 text-center sm:hidden">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-rose/10 text-rose-dark dark:text-[#7FD3B0]">{allMods ? <ChevronUp size={18} aria-hidden="true" /> : <LayoutGrid size={18} aria-hidden="true" />}</span>
                  <span className="t-bold mt-1 text-[10px] leading-tight">{allMods ? 'Tutup' : `Lainnya · ${allowed.length - 11}`}</span>
                </button>
              )}
            </div>
          </section>

          {/* ── Agenda + aktivitas ───────────────────── */}
          <div className="grid content-start gap-3 md:min-h-0 md:grid-rows-[3fr_2fr] md:content-stretch lg:col-span-2">
            <AgendaPanel data={data} modules={allowedIds} upcoming={upcoming} go={go} onMore={() => { setTab('reminders'); window.scrollTo({ top: 0, behavior: 'smooth' }); openNotif() }} />
            <Panel icon={History} title="Aktivitas terbaru" tone="mint">
              {/* layar lebar: daftar; ponsel: slider bergantian seperti notifikasi */}
              <div className="hidden min-h-0 flex-1 flex-col md:flex"><ActivityFeed items={(data.activity ?? []).slice(0, 40)} reduce={reduce} onOpen={go} /></div>
              <ActivityTicker className="md:hidden" items={data.activity ?? []} reduce={reduce} onOpen={go} />
            </Panel>
          </div>
        </div>
      </motion.main>

      {/* Tombol tambah melayang (mobile) */}
      {quick.length > 0 && (
        <button type="button" onClick={() => setMenu('add-sheet')} aria-label="Tambah cepat"
          className="rose-grad fixed bottom-5 right-5 z-40 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full text-white shadow-[0_12px_28px_-10px_rgba(242,107,120,0.9)] active:scale-95 md:hidden"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
          <Plus size={26} aria-hidden="true" />
        </button>
      )}
      <AnimatePresence>
        {menu === 'add-sheet' && (
          <motion.div className="fixed inset-0 z-50 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-charcoal/30" onClick={close} />
            <motion.div role="dialog" aria-label="Tambah cepat" className="modal-glass absolute inset-x-0 bottom-0 !rounded-b-none !rounded-t-3xl p-3 pb-[calc(1rem+env(safe-area-inset-bottom))]" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }}>
              <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-charcoal/15 dark:bg-white/20" aria-hidden="true" />
              <p className="t-bold px-2 pb-2 text-sm">Tambah cepat</p>
              <div className="grid grid-cols-3 gap-2">
                {quick.map((q) => {
                  const m = moduleById(q.module)
                  return (
                    <button key={q.label} onClick={() => go(q.module, q.col, { new: true, tab: q.tab })} className="flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-xs active:bg-rose/8">
                      <img src={stillOf(m.icon)} alt="" className="h-9 w-9" />
                      <span className="t-med w-full truncate">{q.label}</span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
