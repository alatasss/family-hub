import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Home, ListChecks, Wallet, Users, Store, CalendarDays, Images, Gift, StickyNote,
  Moon, Sun, LogOut, Gem, MoreHorizontal, Settings, Search, LayoutGrid, ArrowLeft,
} from 'lucide-react'
import { COLLECTIONS, moduleById } from '../data/modules'
import { APP_NAME } from '../data/constants'
import { COL_IMG } from '../data/illus'
import { useStore } from '../store/store'
import { Avatar, IconButton, LangSwitch } from './ui'
import { cx } from '../lib/utils'
import ic_beranda from '../assets/icons/pre/beranda.svg'
import ic_checklist from '../assets/icons/pre/checklist.svg'
import ic_budget from '../assets/icons/pre/budget.svg'
import ic_guests from '../assets/icons/pre/guests.svg'
import ic_vendor from '../assets/icons/pre/vendor.svg'
import ic_calendar from '../assets/icons/pre/calendar.svg'
import ic_moodboard from '../assets/icons/pre/moodboard.svg'
import ic_seserahan from '../assets/icons/pre/seserahan.svg'
import ic_notes from '../assets/icons/pre/notes.svg'

export const PREMARITAL_NAV = [
  { id: 'home', label: 'Beranda', icon: Home, img: ic_beranda },
  { id: 'checklist', label: 'Checklist', icon: ListChecks, img: ic_checklist },
  { id: 'budget', label: 'Anggaran', icon: Wallet, img: ic_budget },
  { id: 'guests', label: 'Tamu', icon: Users, img: ic_guests },
  { id: 'vendors', label: 'Vendor', icon: Store, img: ic_vendor },
  { id: 'calendar', label: 'Kalender', icon: CalendarDays, img: ic_calendar },
  { id: 'moodboard', label: 'Moodboard', icon: Images, img: ic_moodboard },
  { id: 'seserahan', label: 'Seserahan', icon: Gift, img: ic_seserahan },
  { id: 'notes', label: 'Catatan', icon: StickyNote, img: ic_notes },
]
function navFor(moduleId) {
  const mod = moduleById(moduleId)
  const local = moduleId === 'premarital' ? PREMARITAL_NAV : [{ id: 'home', label: 'Ringkasan', icon: LayoutGrid, img: ic_beranda }, ...mod.cols.map((c) => ({ id: c, label: COLLECTIONS[c].title, icon: COLLECTIONS[c].icon, img: COL_IMG[c] }))]
  return local
}

/** Ikon menu: ilustrasi tanpa latar */
const NavIcon = ({ n, active }) => (
  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center" aria-hidden="true">
    {n.img ? <img src={n.img} alt="" className="h-7 w-7" draggable="false" /> : <n.icon size={16} strokeWidth={1.8} className="text-rose-dark" />}
  </span>
)

export const Background = () => (
  <>
    <div className="mesh" />
    <motion.div className="blob" style={{ width: 380, height: 380, background: '#FFAAA5', top: '-6%', left: '-6%' }} animate={{ x: [0, 60, 0], y: [0, 40, 0] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }} />
    <motion.div className="blob" style={{ width: 320, height: 320, background: '#A8E6CF', bottom: '5%', right: '-4%' }} animate={{ x: [0, -50, 0], y: [0, -60, 0] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />
    <motion.div className="blob" style={{ width: 260, height: 260, background: '#FFD3B6', bottom: '-6%', left: '30%' }} animate={{ x: [0, 40, -20, 0], y: [0, -30, 0] }} transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }} />
    <motion.div className="blob" style={{ width: 240, height: 240, background: '#DCEDC1', top: '30%', left: '55%' }} animate={{ x: [0, -40, 0], y: [0, 50, 0] }} transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }} />
  </>
)

export function Layout({ module: moduleId, page, setPage, onWorld, onSearch, onSettings, children }) {
  const { me, theme, toggleTheme, signOut, data } = useStore()
  const mod = moduleById(moduleId)
  const NAV = navFor(moduleId)
  const MOBILE_MAIN = NAV.slice(0, 3).map((n) => n.id)
  const [more, setMore] = useState(false)
  const go = (id) => { setPage(id); setMore(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <div className="min-h-screen md:flex md:h-screen md:overflow-hidden">
      {/* Sidebar */}
      <aside className="glass sticky top-4 m-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col p-4 md:flex" aria-label="Navigasi utama">
        <motion.button onClick={onWorld} whileHover={{ x: -3 }} whileTap={{ scale: 0.97 }}
          className="t-bold mb-5 flex h-8 w-fit shrink-0 cursor-pointer items-center gap-2 self-start px-1 text-sm text-charcoal transition hover:opacity-70 dark:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali
        </motion.button>
        <div className="mb-3 flex shrink-0 items-center gap-2.5 px-1">
          <img src={mod.icon} alt="" width="40" height="40" className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="t-bold truncate text-base leading-tight">{mod.name}</p>
            <p className="truncate text-[11px] opacity-65">{data.settings.familyName?.trim() || APP_NAME}</p>
          </div>
          <IconButton icon={Search} label="Cari (Ctrl+K)" onClick={onSearch} className="shrink-0" />
        </div>
        <nav className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden py-1 scrollbar-thin">
          {NAV.map((n) => {
            const active = page === n.id
            return (
              <button key={n.id} onClick={() => go(n.id)} aria-current={active ? 'page' : undefined}
                className={cx('group flex w-full origin-left items-center gap-3 rounded-xl py-1.5 pl-2 pr-5 text-sm transition-all duration-200 ease-out cursor-pointer',
                  active ? 'scale-[1.08] t-bold text-rose-dark' : 't-med hover:scale-[1.08] hover:text-rose-dark')}>
                <NavIcon n={n} active={active} />
                <span className="min-w-0 truncate text-left">{n.label}</span>
                {active
                  ? <motion.span layoutId="navDot" className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-rose" transition={{ type: 'spring', damping: 28, stiffness: 320 }} />
                  : <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-rose opacity-0 transition-opacity duration-200 group-hover:opacity-60" aria-hidden="true" />}
              </button>
            )
          })}
        </nav>
        <div className="glass-strong mt-3 flex shrink-0 items-center gap-2 p-2">
          <button onClick={onSettings} title="Profil & pengaturan" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg text-left transition hover:opacity-80">
            <Avatar who={me.id} size={32} />
            <span className="min-w-0 flex-1">
              <span translate="no" className="t-med block truncate text-sm leading-tight">{me.name}</span>
              <span className="block truncate text-[11px] opacity-65">{me.role}</span>
            </span>
          </button>
          <LangSwitch up />
          <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} className="!h-8 !w-8" />
          <IconButton icon={LogOut} label="Keluar" onClick={signOut} className="!h-8 !w-8" />
        </div>
      </aside>

      {/* Header mobile */}
      <header className="glass sticky top-0 z-30 m-3 flex items-center justify-between px-4 py-2.5 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button onClick={onWorld} aria-label="Kembali ke Dashboard" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-charcoal dark:text-white"><ArrowLeft size={18} /></button>
          <img src={mod.icon} alt="" className="h-8 w-8 shrink-0 rounded-lg" /><span className="t-bold truncate">{mod.name}</span>
        </div>
        <div className="flex items-center gap-1">
          <IconButton icon={Search} label="Cari" onClick={onSearch} />
          <LangSwitch />
          <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} />
          <button onClick={onSettings} aria-label="Profil & pengaturan" className="cursor-pointer"><Avatar who={me.id} size={30} /></button>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-2 md:flex md:h-screen md:flex-col md:px-6 md:py-4">
        <AnimatePresence mode="wait">
          <motion.div key={page} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="page-fit mx-auto w-full max-w-7xl md:min-h-0 md:flex-1 md:overflow-y-auto md:pr-1 scrollbar-thin">
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom nav mobile */}
      <nav className="glass-strong nav-solid shadow-xl fixed inset-x-3 bottom-3 z-40 flex justify-around px-2 py-2 md:hidden" aria-label="Navigasi bawah">
        {[...NAV.filter((n) => MOBILE_MAIN.includes(n.id)), { id: '__more', label: 'Lainnya', icon: MoreHorizontal }].map((n) => {
          const active = n.id === '__more' ? !MOBILE_MAIN.includes(page) : page === n.id
          return (
            <button key={n.id} onClick={() => (n.id === '__more' ? setMore(true) : go(n.id))} aria-current={active ? 'page' : undefined}
              className={cx('flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] t-med transition cursor-pointer', active ? 'text-rose' : 'opacity-70')}>
              <span className={cx('flex h-8 w-8 items-center justify-center rounded-xl transition', active && 'bg-white shadow-md ring-2 ring-rose')}>{n.img ? <img src={n.img} alt="" className="h-7 w-7" /> : <n.icon size={17} strokeWidth={1.7} />}</span>
              {n.label}
            </button>
          )
        })}
      </nav>

      <AnimatePresence>
        {more && (
          <motion.div className="fixed inset-0 z-50 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-charcoal/30 backdrop-blur-sm" onClick={() => setMore(false)} />
            <motion.div className="modal-glass absolute inset-x-3 bottom-3 grid grid-cols-3 gap-2 p-4" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }}>
              {NAV.filter((n) => !MOBILE_MAIN.includes(n.id)).map((n) => (
                <button key={n.id} onClick={() => go(n.id)} className={cx('flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs t-med cursor-pointer', page === n.id ? 'rose-grad' : 'hover:bg-white/40 dark:hover:bg-white/10')}>
                  {n.img ? <img src={n.img} alt="" className="h-9 w-9" /> : <n.icon size={20} strokeWidth={1.6} />}{n.label}
                </button>
              ))}
              <button onClick={() => { setMore(false); onWorld() }} className="col-span-3 t-bold mt-1 flex h-10 items-center justify-start gap-1.5 px-2 text-sm text-charcoal dark:text-white cursor-pointer"><ArrowLeft size={14} /> Kembali</button>
              <button onClick={() => { setMore(false); signOut() }} className="col-span-3 flex items-center justify-center gap-1.5 text-xs opacity-60 cursor-pointer"><LogOut size={12} /> Keluar</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}


/** Halaman profil umum (pengaturan keluarga) — berdiri sendiri, tidak di dalam modul */
export function ProfileShell({ onWorld, children }) {
  const { theme, toggleTheme, signOut } = useStore()
  return (
    <div className="min-h-screen md:flex md:h-screen md:flex-col md:overflow-hidden">
      <header className="mx-auto flex w-full max-w-7xl shrink-0 items-center justify-between gap-3 px-4 pt-4 md:px-6">
        <motion.button onClick={onWorld} whileHover={{ x: -3 }} whileTap={{ scale: 0.97 }}
          className="t-bold flex h-10 cursor-pointer items-center gap-2 px-1 text-sm text-charcoal transition hover:opacity-70 dark:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali
        </motion.button>
        <div className="flex items-center gap-1.5">
          <LangSwitch />
          <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} />
          <IconButton icon={LogOut} label="Keluar" onClick={signOut} />
        </div>
      </header>
      <main className="page-fit mx-auto w-full max-w-7xl px-4 pb-8 pt-4 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-6 md:pb-4 scrollbar-thin">
        {children}
      </main>
    </div>
  )
}
