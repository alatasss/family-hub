import { useState } from 'react'
import { stillOf } from '../lib/icons'
import { MusicButton } from '../lib/music'
import { ReviewButton } from './Review'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Home, ListChecks, Wallet, Users, Store, CalendarDays, Images, Gift, StickyNote,
  Moon, Sun, LogOut, Gem, MoreHorizontal, Settings, Search, LayoutGrid, ArrowLeft, ListOrdered,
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
import ic_lamaran from '../assets/icons/pre/lamaran.svg'
import ic_notes from '../assets/icons/pre/notes.svg'
import ic_rundown from '../assets/icons/pre/rundown.svg'

export const PREMARITAL_NAV = [
  { id: 'home', label: 'Beranda', icon: Home, img: ic_beranda },
  { id: 'lamaran', label: 'Lamaran', icon: Gem, img: ic_lamaran },
  { id: 'checklist', label: 'Checklist', icon: ListChecks, img: ic_checklist },
  { id: 'budget', label: 'Anggaran', icon: Wallet, img: ic_budget },
  { id: 'guests', label: 'Tamu', icon: Users, img: ic_guests },
  { id: 'vendors', label: 'Vendor', icon: Store, img: ic_vendor },
  { id: 'calendar', label: 'Kalender', icon: CalendarDays, img: ic_calendar },
  { id: 'rundown', label: 'Rundown', icon: ListOrdered, img: ic_rundown },
  { id: 'moodboard', label: 'Moodboard', icon: Images, img: ic_moodboard },
  { id: 'seserahan', label: 'Seserahan', icon: Gift, img: ic_seserahan },
  { id: 'notes', label: 'Catatan', icon: StickyNote, img: ic_notes },
]
function navFor(moduleId) {
  const mod = moduleById(moduleId)
  // halaman khusus modul (mis. game Tangkap Kata) tampil tepat setelah Ringkasan
  const local = moduleId === 'premarital' ? PREMARITAL_NAV : [{ id: 'home', label: 'Ringkasan', icon: LayoutGrid, img: ic_beranda }, ...(mod.pages ?? []).map((p) => ({ ...p, img: COL_IMG[p.id] })), ...mod.cols.map((c) => ({ id: c, label: COLLECTIONS[c].title, icon: COLLECTIONS[c].icon, img: COL_IMG[c] }))]
  return local
}

/** Ikon menu: ilustrasi tanpa latar */
const NavIcon = ({ n, active }) => (
  <span className="relative flex h-7 w-7 shrink-0 items-center justify-center" aria-hidden="true">
    {n.img ? <img src={active ? n.img : stillOf(n.img)} alt="" className="h-7 w-7" draggable="false" /> : <n.icon size={16} strokeWidth={1.8} className="text-rose-dark" />}
  </span>
)

/** Label pendek untuk navigasi bawah: "Dompet & Kantong" → "Dompet" */
const shortLabel = (l) => l.split(' & ')[0]

/** Preferensi cepat (lagu, bahasa, tema) untuk menu di layar kecil, supaya header tidak penuh ikon */
export function QuickPrefs({ up }) {
  const { theme, toggleTheme } = useStore()
  const cell = 'flex flex-col items-center gap-0.5 rounded-xl bg-charcoal/[0.04] py-1.5 text-[11px] dark:bg-white/5'
  return (
    <div className="grid grid-cols-3 gap-1.5">
      <div className={cell}><MusicButton /><span className="opacity-70">Lagu</span></div>
      <div className={cell}><LangSwitch up={up} /><span className="opacity-70">Bahasa</span></div>
      <div className={cell}>
        <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} />
        <span className="opacity-70">{theme === 'dark' ? 'Terang' : 'Gelap'}</span>
      </div>
    </div>
  )
}

/** Latar polos: putih di mode terang, hitam pekat di mode gelap (tanpa animasi supaya ringan) */
export const Background = () => <div className="mesh" />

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
        <div className="glass-strong mt-3 shrink-0 space-y-1.5 p-2">
          <button onClick={onSettings} title="Profil & pengaturan" className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg p-1 text-left transition hover:bg-charcoal/5 dark:hover:bg-white/5">
            <Avatar who={me.id} size={32} />
            <span className="min-w-0 flex-1">
              <span translate="no" className="t-med block truncate text-sm leading-tight">{me.name}</span>
              <span className="block truncate text-[11px] opacity-65">{me.role}</span>
            </span>
          </button>
          <div className="flex items-center justify-between border-t border-charcoal/10 pt-1.5 dark:border-white/10">
            <ReviewButton />
            <MusicButton />
            <LangSwitch up />
            <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} className="!h-9 !w-9" />
            <IconButton icon={LogOut} label="Keluar" onClick={signOut} className="!h-9 !w-9" />
          </div>
        </div>
      </aside>

      {/* Header mobile: app bar ringkas (kembali · modul · cari · kabar · profil) */}
      <header className="app-bar sticky top-0 z-30 flex h-14 items-center gap-1 px-2 md:hidden">
        <button onClick={onWorld} aria-label="Kembali ke Beranda" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-charcoal active:bg-charcoal/5 dark:text-white dark:active:bg-white/10"><ArrowLeft size={20} /></button>
        <img src={stillOf(mod.icon)} alt="" className="h-7 w-7 shrink-0" />
        <span className="t-bold ml-1 min-w-0 flex-1 truncate text-[17px]">{mod.name}</span>
        <IconButton icon={Search} label="Cari" onClick={onSearch} className="!h-10 !w-10 rounded-full" />
        <ReviewButton className="!h-10 !w-10" />
        <button onClick={onSettings} aria-label="Profil & pengaturan" className="ml-0.5 mr-1 shrink-0 cursor-pointer"><Avatar who={me.id} size={30} /></button>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-3 md:flex md:h-screen md:flex-col md:px-6 md:py-4">
        {/* halaman baru langsung tampil (tanpa menunggu animasi keluar), cukup pudar singkat */}
        <motion.div key={page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} className="page-fit w-full md:min-h-0 md:flex-1 md:overflow-y-auto md:pr-1 scrollbar-thin">
          {children}
        </motion.div>
      </main>

      {/* Tab bar bawah (mobile) */}
      <nav className="app-tabbar fixed inset-x-0 bottom-0 z-40 flex px-1 pt-1.5 md:hidden" aria-label="Navigasi bawah">
        {[...NAV.filter((n) => MOBILE_MAIN.includes(n.id)), { id: '__more', label: 'Lainnya', icon: MoreHorizontal }].map((n) => {
          const active = n.id === '__more' ? !MOBILE_MAIN.includes(page) : page === n.id
          return (
            <button key={n.id} onClick={() => (n.id === '__more' ? setMore(true) : go(n.id))} aria-current={active ? 'page' : undefined} aria-label={n.label}
              className={cx('group flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-0.5 pb-1 text-[11px] transition', active ? 't-bold text-rose-dark' : 't-med opacity-65 hover:opacity-100')}>
              {/* aktif / disorot: ikon membesar, tanpa latar */}
              <span className={cx('flex h-8 w-14 items-center justify-center transition-transform duration-200', active ? 'scale-125' : 'group-hover:scale-110 group-active:scale-95')}>{n.img ? <img src={active ? n.img : stillOf(n.img)} alt="" className="h-6 w-6" /> : <n.icon size={20} strokeWidth={1.8} />}</span>
              <span className="w-full truncate px-1">{shortLabel(n.label)}</span>
            </button>
          )
        })}
      </nav>

      <AnimatePresence>
        {more && (
          <motion.div className="fixed inset-0 z-50 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-charcoal/40 md:bg-charcoal/30 md:backdrop-blur-sm" onClick={() => setMore(false)} />
            <motion.div className="modal-glass absolute inset-x-0 bottom-0 grid max-h-[85vh] grid-cols-3 gap-2 overflow-y-auto !rounded-b-none !rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }}>
              <span className="col-span-3 mx-auto -mt-1 mb-1 h-1 w-10 rounded-full bg-charcoal/15 dark:bg-white/20" aria-hidden="true" />
              {NAV.filter((n) => !MOBILE_MAIN.includes(n.id)).map((n) => (
                <button key={n.id} onClick={() => go(n.id)} className={cx('group flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs cursor-pointer', page === n.id ? 't-bold text-rose-dark' : 't-med')}>
                  {n.img ? <img src={page === n.id ? n.img : stillOf(n.img)} alt="" className={cx('h-9 w-9 transition-transform duration-200', page === n.id ? 'scale-125' : 'group-hover:scale-110')} /> : <n.icon size={20} strokeWidth={1.6} className={cx('transition-transform duration-200', page === n.id ? 'scale-125' : 'group-hover:scale-110')} />}<span className="w-full truncate">{n.label}</span>
                </button>
              ))}
              <div className="col-span-3 mt-1 border-t border-charcoal/10 pt-3 dark:border-white/10"><QuickPrefs up /></div>
              <button onClick={() => { setMore(false); onWorld() }} className="col-span-3 t-bold mt-1 flex h-10 items-center justify-start gap-1.5 px-2 text-sm text-charcoal dark:text-white cursor-pointer"><ArrowLeft size={14} /> Kembali ke Beranda</button>
              <button onClick={() => { setMore(false); signOut() }} className="col-span-3 flex items-center justify-center gap-1.5 text-xs opacity-60 cursor-pointer"><LogOut size={12} /> Keluar</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}


/** Halaman profil umum (pengaturan keluarga) — berdiri sendiri, tidak di dalam modul */
export function ProfileShell({ onWorld, title, children }) {
  const { theme, toggleTheme, signOut } = useStore()
  return (
    <div className="min-h-screen md:flex md:h-screen md:flex-col md:overflow-hidden">
      {/* Ponsel: app bar sama dengan halaman modul */}
      <header className="app-bar sticky top-0 z-30 flex h-14 items-center gap-1 px-2 md:hidden">
        <button onClick={onWorld} aria-label="Kembali ke Beranda" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-charcoal active:bg-charcoal/5 dark:text-white dark:active:bg-white/10"><ArrowLeft size={20} /></button>
        <span className="t-bold ml-1 min-w-0 flex-1 truncate text-[17px]">{title}</span>
        <ReviewButton className="!h-10 !w-10" />
      </header>
      <header className="hidden w-full shrink-0 items-center justify-between gap-3 px-8 pt-4 md:flex">
        <motion.button onClick={onWorld} whileHover={{ x: -3 }} whileTap={{ scale: 0.97 }}
          className="t-bold flex h-10 cursor-pointer items-center gap-2 px-1 text-sm text-charcoal transition hover:opacity-70 dark:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali
        </motion.button>
        <div className="flex items-center gap-1.5">
          <ReviewButton />
          <MusicButton />
          <LangSwitch />
          <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} onClick={toggleTheme} />
          <IconButton icon={LogOut} label="Keluar" onClick={signOut} />
        </div>
      </header>
      <main className="page-fit w-full px-4 pb-8 pt-3 md:pt-4 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-8 md:pb-4 scrollbar-thin">
        {children}
      </main>
    </div>
  )
}
