/* Kerangka aplikasi, tanpa kepala halaman. Ponsel: satu bilah kaca mengambang di bawah.
 * Beranda · Modul · Agenda · Akun, dengan tombol Catat di ujung kanan. Di dalam modul bilah yang sama berisi gambar tiap
 * halamannya (titik kecil = halaman yang dibuka) dengan tombol mundur di kiri. Layar lebar: bilah samping. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Home, ListChecks, Wallet, Users, Store, CalendarDays, Images, Gift, StickyNote, Gem, LayoutGrid, ListOrdered,
  Plus, Search, BarChart3, ChevronLeft,
} from 'lucide-react'
import { COLLECTIONS, MODULES, moduleById } from '../data/modules'
import { ART, COL_IMG } from '../data/illus'
import { useStore } from '../store/store'
import { Avatar, Modal } from './ui'
import { FamilyLogo, FamilyName } from './Family'
import { ReviewButton, useInbox } from './Review'
import { ShellCtx } from '../lib/shell'
import { getReminders } from '../lib/collections'
import { cx } from '../lib/utils'

export const PREMARITAL_NAV = [
  { id: 'home', label: 'Ringkasan', icon: Home, img: ART.premarital },
  { id: 'lamaran', label: 'Lamaran', icon: Gem, img: ART.lamaran },
  { id: 'checklist', label: 'Checklist', icon: ListChecks, img: ART.checklist },
  { id: 'budget', label: 'Anggaran', icon: Wallet, img: ART.budget },
  { id: 'guests', label: 'Tamu', icon: Users, img: ART.guests },
  { id: 'vendors', label: 'Vendor', icon: Store, img: ART.vendors },
  { id: 'calendar', label: 'Kalender', icon: CalendarDays, img: ART.calendar },
  { id: 'rundown', label: 'Rundown', icon: ListOrdered, img: ART.rundown },
  { id: 'moodboard', label: 'Moodboard', icon: Images, img: ART.moodboard },
  { id: 'seserahan', label: 'Seserahan', icon: Gift, img: ART.seserahan },
  { id: 'notes', label: 'Catatan', icon: StickyNote, img: ART.notes },
]
export function navFor(moduleId) {
  const mod = moduleById(moduleId)
  // halaman khusus modul (mis. game Tangkap Kata) tampil tepat setelah Ringkasan
  const local = moduleId === 'premarital' ? PREMARITAL_NAV : [{ id: 'home', label: 'Ringkasan', icon: LayoutGrid, img: mod.icon }, ...(mod.pages ?? []).map((p) => ({ ...p, img: COL_IMG[p.id] })), ...mod.cols.map((c) => ({ id: c, label: COLLECTIONS[c].title, icon: COLLECTIONS[c].icon, img: COL_IMG[c] }))]
  return local
}

const QUICK = [
  { label: 'Transaksi', module: 'finance', col: 'fin_tx' },
  { label: 'Tagihan', module: 'operations', col: 'bills' },
  { label: 'Acara', module: 'operations', col: 'family_events' },
  { label: 'Goal', module: 'goals', col: 'goals' },
  { label: 'Dokumen', module: 'vault', col: 'documents' },
  { label: 'Kesehatan', module: 'health', col: 'health_records' },
  // Pra-nikah: halaman khusus (bukan koleksi umum); tab = bagian halaman yang dibuka
  { label: 'Biaya pra-nikah', module: 'premarital', col: 'budget', img: ART.budget },
  { label: 'Tamu', module: 'premarital', col: 'guests', img: ART.guests },
  { label: 'Amplop', module: 'premarital', col: 'guests', tab: 'amplop', img: ART.seserahan },
]

// ikon isi penuh: lebih jelas di ukuran kecil dan terasa seperti aplikasi
const Solid = ({ d, size = 24 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d={d} /></svg>
const D_ = {
  home: 'M10.6 2.6a2.2 2.2 0 0 1 2.8 0l7 5.9c.7.6 1.1 1.4 1.1 2.3v7.7a2.9 2.9 0 0 1-2.9 2.900h-2.700a1 1 0 0 1-1-1V16a2.9 2.9 0 0 0-5.8 0v4.400a1 1 0 0 1-1 1H5.400a2.9 2.9 0 0 1-2.9-2.900v-7.700c0-.9.4-1.7 1.1-2.300z',
  grid: 'M3 5.600A2.6 2.6 0 0 1 5.6 3h2.800A2.6 2.6 0 0 1 11 5.600v2.800A2.6 2.6 0 0 1 8.4 11H5.600A2.6 2.6 0 0 1 3 8.400zM13 5.600A2.6 2.6 0 0 1 15.6 3h2.800A2.6 2.6 0 0 1 21 5.600v2.800a2.6 2.6 0 0 1-2.6 2.600h-2.800A2.6 2.6 0 0 1 13 8.400zM3 15.600A2.6 2.6 0 0 1 5.6 13h2.800a2.6 2.6 0 0 1 2.6 2.600v2.800A2.6 2.6 0 0 1 8.4 21H5.600A2.6 2.6 0 0 1 3 18.400zM13 15.600a2.6 2.6 0 0 1 2.6-2.600h2.800a2.6 2.6 0 0 1 2.6 2.600v2.800a2.6 2.6 0 0 1-2.6 2.600h-2.800a2.6 2.6 0 0 1-2.6-2.600z',
  agenda: 'M7.5 1.900a1.2 1.2 0 0 1 1.2 1.200v.700h6.600v-.700a1.2 1.2 0 1 1 2.4 0v.800a3.7 3.7 0 0 1 3.3 3.700v.900H3v-.900a3.7 3.7 0 0 1 3.3-3.700v-.800a1.2 1.2 0 0 1 1.2-1.200zM3 10.500h18v7.300a3.7 3.7 0 0 1-3.7 3.700H6.700A3.7 3.7 0 0 1 3 17.800zm4.5 2.600a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.600zm4.5 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.600z',
  user: 'M12 2.500a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.800zM8.7 13.700h6.600a5.2 5.2 0 0 1 5.2 5.2 2.6 2.6 0 0 1-2.6 2.600H6.100a2.6 2.6 0 0 1-2.6-2.6 5.2 5.2 0 0 1 5.2-5.200z',
}
const TABS = [
  { id: 'world', label: 'Beranda', d: D_.home },
  { id: 'modules', label: 'Modul', d: D_.grid },
  { id: 'agenda', label: 'Agenda', d: D_.agenda },
  { id: 'account', label: 'Akun', d: D_.user },
]
const depthOf = (view, page) => (TABS.some((t) => t.id === view) ? 0 : page === 'home' ? 1 : 2)

const Badge = ({ n }) => n > 0 && <span aria-hidden="true" className="t-bold absolute -right-2 -top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-sun px-1 text-[10px] leading-none text-[#2A1E00] ring-2 ring-[var(--card)]">{n > 9 ? '9+' : n}</span>

/** Isi bilah di dalam modul: mundur dan gambar tiap halaman. Nama halaman muncul sebentar di atas bilah. */
function ModuleDock({ mod, pages, page, onBack, onPick, tip }) {
  const row = useRef(null)
  const placed = useRef(false)
  useEffect(() => {
    const el = row.current, on = el?.querySelector('[aria-current]')
    if (on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: placed.current ? 'smooth' : 'instant' })
    placed.current = true
  }, [page])
  return (
    <>
      <AnimatePresence>{tip && <motion.span key={tip} aria-hidden="true" className="t-bold pointer-events-none absolute -top-10 left-1/2 whitespace-nowrap rounded-full bg-[var(--label)] px-3.5 py-1.5 text-[13px] text-[var(--bg)]" initial={{ opacity: 0, y: 10, x: '-50%', scale: 0.9 }} animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }} exit={{ opacity: 0, y: 4, x: '-50%' }} transition={{ type: 'spring', stiffness: 460, damping: 28 }}>{tip}</motion.span>}</AnimatePresence>
      <button type="button" onClick={onBack} aria-label="Kembali" className="flex h-[52px] w-11 shrink-0 cursor-pointer items-center justify-center rounded-full active:bg-[var(--fill)]"><ChevronLeft size={27} strokeWidth={2.4} aria-hidden="true" /></button>
      <div ref={row} role="group" aria-label={`Halaman ${mod.name}`} className="dock-pages no-scrollbar flex min-w-0 flex-1 items-center overflow-x-auto">
        {pages.map((p) => {
          const on = p.id === page
          return (
            <button key={p.id} type="button" onClick={() => onPick(p.id)} aria-label={p.label} aria-current={on ? 'page' : undefined} className="relative flex h-[54px] min-w-[50px] flex-1 cursor-pointer items-center justify-center transition active:scale-90">
              <img src={p.img} alt="" draggable="false" className={cx('h-9 w-9 transition-transform duration-300 ease-[cubic-bezier(.34,1.6,.6,1)]', on ? '-translate-y-[3px] scale-110' : 'scale-[.88] opacity-70')} />
              <i className={cx('absolute bottom-[3px] h-1 w-1 rounded-full bg-[var(--solid)] transition-opacity', !on && 'opacity-0')} />
            </button>
          )
        })}
      </div>
    </>
  )
}

/** view: tab, 'reports', atau id modul · tab: tab asal halaman ini */
export function Shell({ view, page, tab, onTab, onEnter, onReports, onSearch, setPage, children }) {
  const { me, data } = useStore()
  const mod = moduleById(view)
  const allowed = me?.member ? MODULES.filter((m) => me.modules.includes(m.id)) : MODULES
  const ids = allowed.map((m) => m.id)
  const quick = QUICK.filter((q) => ids.includes(q.module))
  const late = useMemo(() => getReminders(data, { days: 0, modules: ids }).filter((r) => r.overdue).length, [data, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const inbox = useInbox()
  const reduce = useReducedMotion()

  const [nav, setNav] = useState(null) // aksi "tambah" halaman ini { label, run }, diisi PageHeader
  const [slot, setSlot] = useState(null)
  const [adding, setAdding] = useState(false)

  const key = `${view}/${page}`
  const depth = depthOf(view, page)
  const last = useRef({ key, depth, from: 0 })
  // maju = datang dari kanan, mundur = dari kiri, pindah tab = cukup memudar
  if (last.current.key !== key) last.current = { key, depth, from: Math.sign(depth - last.current.depth) * 56 }

  const pages = useMemo(() => (mod ? navFor(view) : null), [mod, view])
  const ctx = useMemo(() => ({ slot, setNav }), [slot])
  const add = nav ?? (quick.length ? { label: 'Tambah cepat', run: () => setAdding(true) } : null)
  const badge = { agenda: late, account: inbox }
  // nama halaman modul muncul sebentar di atas bilah saat berpindah
  const [tip, setTip] = useState(null)
  useEffect(() => {
    if (!mod) return setTip(null)
    setTip(page === 'home' ? mod.name : pages.find((p) => p.id === page)?.label)
    const t = setTimeout(() => setTip(null), 1500)
    return () => clearTimeout(t)
  }, [mod, page, pages])

  const item = (active) => cx('flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-[12px] px-2.5 text-left text-sm transition', active ? 't-med bg-[var(--fill)] text-rose-dark' : 'hover:bg-[var(--fill)]')
  return (
    <ShellCtx.Provider value={ctx}>
      <div className="min-h-screen md:flex md:h-screen md:overflow-hidden">
        {/* ── Layar lebar: bilah samping ── */}
        <aside className="m-3 hidden w-[260px] shrink-0 flex-col card p-3 md:flex" aria-label="Navigasi utama">
          <div className="flex shrink-0 items-center gap-2.5 px-1.5 pb-3 pt-1">
            <FamilyLogo editable={!me?.member} />
            <FamilyName as="p" editable={!me?.member} className="text-[17px]" />
          </div>
          <button type="button" onClick={onSearch} className="mb-2 flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[12px] bg-[var(--fill)] px-2.5 text-left text-sm text-[var(--label2)]">
            <Search size={16} aria-hidden="true" /><span className="flex-1">Cari</span><kbd className="font-sans text-xs opacity-80">Ctrl K</kbd>
          </button>
          <nav className="min-h-0 flex-1 overflow-y-auto scrollbar-thin" aria-label="Menu">
            {[TABS[0], TABS[2]].map((t) => (
              <button key={t.id} type="button" onClick={() => onTab(t.id)} aria-current={view === t.id ? 'page' : undefined} className={cx(item(view === t.id), 'h-10')}>
                <span className="mx-0.5 shrink-0"><Solid d={t.d} size={20} /></span><span className="flex-1">{t.label}</span>
                {t.id === 'agenda' && late > 0 && <span className="t-bold flex h-5 min-w-5 items-center justify-center rounded-full bg-sun px-1.5 text-[11px] text-[#2A1E00]">{late}</span>}
              </button>
            ))}
            <button type="button" onClick={() => onReports()} aria-current={view === 'reports' ? 'page' : undefined} className={cx(item(view === 'reports'), 'h-10')}><BarChart3 size={19} strokeWidth={1.9} aria-hidden="true" className="mx-0.5 shrink-0" />Laporan</button>
            <p className="t-med px-2.5 pb-1 pt-4 text-xs text-[var(--label2)]">Modul</p>
            {allowed.map((m) => (
              <div key={m.id}>
                <button type="button" onClick={() => onEnter(m.id)} aria-current={view === m.id && page === 'home' ? 'page' : undefined} className={cx(item(view === m.id && page === 'home'), 'h-9')}>
                  <img src={m.icon} alt="" className="h-6 w-6 shrink-0" /><span className={cx('truncate', view === m.id && 't-med')}>{m.name}</span>
                </button>
                {view === m.id && pages.filter((p) => p.id !== 'home').map((p) => (
                  <button key={p.id} type="button" onClick={() => setPage(p.id)} aria-current={page === p.id ? 'page' : undefined} className={cx(item(page === p.id), 'h-8 pl-[42px] text-[13px]')}><span className="truncate">{p.label}</span></button>
                ))}
              </div>
            ))}
          </nav>
          <div className="mt-2 flex shrink-0 items-center gap-1 border-t-[.5px] border-[var(--line)] pt-2">
            <button type="button" onClick={() => onTab('account')} aria-current={view === 'account' ? 'page' : undefined} className={cx(item(view === 'account'), 'h-12 flex-1')}>
              <Avatar who={me.id} size={32} ring={false} />
              <span className="min-w-0 flex-1"><span translate="no" className="block truncate leading-tight">{me.name}</span><span className="block truncate text-xs text-[var(--label2)]">{me.role}</span></span>
            </button>
            <ReviewButton />
          </div>
        </aside>

        {/* bagian jam & baterai: isi yang digulir lewat di belakangnya */}
        <div aria-hidden="true" className="status-strip fixed inset-x-0 top-0 z-30 md:hidden" />

        <main className="relative min-w-0 flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+112px)] pt-[calc(env(safe-area-inset-top)+12px)] md:flex md:h-screen md:flex-col md:pb-0 md:pl-3 md:pr-6 md:pt-5">
          <motion.div key={key} initial={{ opacity: 0, x: last.current.from }} animate={{ opacity: 1, x: 0 }} transition={{ duration: last.current.from ? 0.34 : 0.18, ease: [0.32, 0.72, 0, 1] }} className="page-fit w-full md:min-h-0 md:flex-1 md:overflow-y-auto md:pb-24 md:pr-1 scrollbar-thin">
            {children}
            <div ref={setSlot} className="page-more mx-auto max-w-6xl" />
          </motion.div>
          {add && <button type="button" onClick={add.run} className="t-med absolute bottom-6 right-8 z-30 hidden h-[52px] cursor-pointer items-center gap-2 rounded-full bg-[var(--solid)] pl-4 pr-6 text-[15px] text-white shadow-[0_10px_26px_-8px_rgba(0,0,0,.4)] transition hover:brightness-110 active:scale-95 md:flex"><Plus size={22} strokeWidth={2.2} aria-hidden="true" /><span>{add.label}</span></button>}
        </main>

        {/* ── Ponsel: bilah mengambang ── */}
        <div className="tab-dock fixed inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[460px] items-center gap-2 px-3 md:hidden">
          <nav className="bar-glass relative flex h-[62px] min-w-0 flex-1 items-center rounded-full p-1" aria-label="Navigasi utama">
            {mod ? <ModuleDock key={view} mod={mod} pages={pages} page={page} tip={tip} onPick={setPage} onBack={() => (page === 'home' ? onTab(tab) : setPage('home'))} />
              : TABS.map((t) => {
                const on = tab === t.id
                return (
                  <button key={t.id} type="button" onClick={() => onTab(t.id)} aria-current={on ? 'page' : undefined} aria-label={t.id === 'agenda' && late ? `Agenda, ${late} terlewat` : t.id === 'account' && inbox ? `Akun, ${inbox} kabar baru` : t.label}
                    className={cx('relative flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-full transition-colors', on ? 'text-rose-dark' : 'text-[var(--icon)]')}>
                    {on && <motion.span layoutId="tab-pill" className="absolute inset-0 -z-10 rounded-full bg-[var(--pill)]" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                    <motion.span className="relative" animate={on && !reduce ? { y: [0, -5, 0], scale: [1, 1.14, 1] } : {}} transition={{ duration: 0.38 }}><Solid d={t.d} size={23} /><Badge n={badge[t.id]} /></motion.span>
                    <span className="t-med text-[11px] leading-none">{t.label}</span>
                  </button>
                )
              })}
          </nav>
          {add && <button type="button" onClick={add.run} aria-label={add.label} className="flex h-[62px] w-[62px] shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full bg-[var(--solid)] text-white shadow-[0_8px_20px_-6px_rgba(0,120,50,.6)] transition active:scale-90"><Plus size={25} strokeWidth={3} aria-hidden="true" /><span className="t-bold text-[11px] leading-none">Catat</span></button>}
        </div>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Catat apa?">
        <div className="grid grid-cols-3 gap-x-2 gap-y-5 pb-2 pt-1">
          {quick.map((q, i) => (
            <motion.button key={q.label} type="button" onClick={() => { setAdding(false); onEnter(q.module, q.col, { new: true, tab: q.tab }) }} className="flex min-w-0 cursor-pointer flex-col items-center gap-2" initial={reduce ? false : { opacity: 0, scale: 0.6, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.1 + i * 0.03 }} whileTap={{ scale: 0.9 }}>
              <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[var(--wash)]"><img src={q.img ?? COL_IMG[q.col]} alt="" draggable="false" className="h-12 w-12" /></span>
              <span className="t-med w-full truncate text-center text-[13px] leading-tight">{q.label}</span>
            </motion.button>
          ))}
        </div>
      </Modal>
    </ShellCtx.Provider>
  )
}
