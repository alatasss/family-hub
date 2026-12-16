import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { startTranslator, useLang } from './lib/i18n'
import { useStore } from './store/store'
import { Shell } from './components/Layout'
import { Confetti, Toasts } from './components/ui'
import SearchModal from './components/SearchModal'
import { AuthPage, Letter, NewPassword, Notice } from './pages/Welcome'
import { takeAuthUrlError } from './store/auth'
import { ReviewCenter } from './components/Review'
import { Intro, JoinChat, SetupChat, inSetup } from './pages/Onboarding'
import { Splash } from './components/Story'
import { AnimatePresence } from 'framer-motion'
import { useBack } from './lib/back'
import { setBarColor, usePwa } from './lib/pwa'
import { prefs } from './store/adapter'
import World from './pages/World'
import { AccountPage, AgendaPage, ModulesPage } from './pages/Tabs'
import ModuleHome from './pages/ModuleHome'
import CollectionPage from './pages/Collection'
import WalletsPage from './pages/Wallets'
import ReportsPage from './pages/Reports'
import { dueAutoReports, snapshot, reportName } from './lib/reports'
import HomePage from './pages/Home'
import Checklist from './pages/Checklist'
import Budget from './pages/Budget'
import Guests from './pages/Guests'
import Vendors from './pages/Vendors'
import CalendarPage from './pages/Calendar'
import Moodboard from './pages/Moodboard'
import Seserahan from './pages/Seserahan'
import Notes from './pages/Notes'
import Lamaran from './pages/Lamaran'
import Rundown from './pages/Rundown'
import { COLLECTIONS } from './data/modules'

const WordCatch = lazy(() => import('./pages/WordCatch'))
import { checkReminders } from './lib/notify'

const PREMARITAL = { home: HomePage, lamaran: Lamaran, checklist: Checklist, budget: Budget, guests: Guests, vendors: Vendors, calendar: CalendarPage, rundown: Rundown, moodboard: Moodboard, seserahan: Seserahan, notes: Notes }

export default function App() {
  const { data, user, me, session, configured, family, syncError, recovery, retryFamily, signOut, setPath, theme } = useStore()
  const [view, setView] = useState('world') // tab ('world' | 'modules' | 'agenda' | 'account'), 'reports', atau id modul
  const [tab, setTab] = useState('world') // tab asal: tujuan saat kembali dari modul
  const [page, setPage] = useState('home')
  // Error dari tautan email / Google (mis. tautan kedaluwarsa) langsung ditampilkan di halaman Masuk
  const [urlError] = useState(() => (configured ? takeAuthUrlError() : ''))
  const [entry, setEntry] = useState(() => (!urlError && new URLSearchParams(location.search).get('invite') ? 'signup' : 'login'))
  // Perkenalan: sekali per perangkat, tidak untuk tautan undangan / tautan email
  const [intro, setIntro] = useState(() => !urlError && entry === 'login' && !prefs.get('intro', false))
  const [seen, setSeen] = useState(false) // baru saja melihat perkenalan: tombol kembali di halaman masuk membukanya lagi
  const [replay, setReplay] = useState(false)
  const [letter, setLetter] = useState(false)
  const [, setSetupEnd] = useState(0)
  const endIntro = (to) => { prefs.set('intro', true); setIntro(false); setSeen(true); setEntry(to) }
  useEffect(() => { if (session) { prefs.set('intro', true); setIntro(false) } }, [session])
  const { update, online } = usePwa()
  const [search, setSearch] = useState(false)
  const [lang] = useLang()
  useEffect(() => { startTranslator() }, [])

  useEffect(() => { if (session === null) { setView('world'); setTab('world'); setPage('home') } else if (session) setEntry('login') }, [session]) // setelah keluar: langsung ke halaman masuk
  useEffect(() => {
    const h = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && session && user) { e.preventDefault(); setSearch(true) } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [session, user])

  const allowed = (id) => !me?.member || me.modules.includes(id)
  const [autoNew, setAutoNew] = useState(false)
  const enter = (moduleId, p = 'home', opts) => {
    if (!moduleId || !allowed(moduleId)) return
    setAutoNew(opts?.new ? opts.tab || true : false); setView(moduleId); setPage(p); window.scrollTo({ top: 0 })
  }
  const toTab = (id) => { setAutoNew(false); setTab(id); setView(id); setPage('home'); window.scrollTo({ top: 0 }) }
  const toWorld = () => toTab('world')
  const toRoot = () => toTab(tab)
  const [reportInit, setReportInit] = useState(null)
  const openReports = (init) => { setAutoNew(false); setReportInit(init ?? {}); setView('reports'); setPage('home'); window.scrollTo({ top: 0 }) }

  // Laporan otomatis: saat minggu/bulan/tahun berakhir, buat laporannya sekali (oleh kepala keluarga / pasangan)
  const autoDone = useRef(false)
  useEffect(() => {
    if (autoDone.current || !data || (user !== 'p1' && user !== 'p2')) return
    autoDone.current = true
    const due = dueAutoReports(data)
    if (!due.length) return
    const snaps = due.map((p) => snapshot(data, p, { auto: true, by: user }))
    setPath('reports', (list = []) => [...snaps, ...list.filter((r) => !snaps.some((x) => x.id === r.id))].slice(0, 150),
      `menyiapkan ${snaps.map((r) => reportName(r).toLowerCase()).join(' & ')} untuk ditinjau`)
  }, [data, user]) // eslint-disable-line react-hooks/exhaustive-deps

  // notifikasi perangkat: saat data berubah & tiap 15 menit (hanya bila diaktifkan di perangkat ini)
  const dataRef = useRef(data)
  dataRef.current = data
  const mods = me?.member ? me.modules : undefined
  useEffect(() => { if (data && user) checkReminders(data, mods) }, [data, user]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!user) return
    const t = setInterval(() => checkReminders(dataRef.current, mods), 15 * 60 * 1000)
    return () => clearInterval(t)
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  // tombol kembali di ponsel: halaman → ringkasan modul → Beranda (bukan keluar dari aplikasi)
  const isTab = view === tab
  useBack(!session && !intro && seen, () => setIntro(true))
  useBack(!!session && tab !== 'world', toWorld)
  useBack(!!session && !isTab, toRoot)
  const toModule = () => { setAutoNew(false); setPage('home'); window.scrollTo({ top: 0 }) }
  useBack(!!session && !isTab && page !== 'home', toModule)
  useBack(replay, () => setReplay(false))
  useBack(letter, () => setLetter(false))

  // layar pembuka: tampil sebentar tiap aplikasi dibuka (lebih singkat untuk yang sudah masuk), atau selama data dimuat
  const loading = configured && (session === undefined || !!(session && !recovery && family !== 'error' && family !== null && (!data || !user)))
  const [greeted, setGreeted] = useState(false)
  const member = !!session
  useEffect(() => { const t = setTimeout(() => setGreeted(true), member ? 1700 : 2700); return () => clearTimeout(t) }, [member])
  const splash = loading || !greeted

  // warna bilah status mengikuti layar: putih saat perkenalan & masuk, abu-abu di dalam aplikasi
  const inApp = !!(session && !recovery && data && user && !inSetup(session.uid) && !replay && !letter)
  useEffect(() => { if (!splash) setBarColor(theme === 'dark', inApp) }, [theme, inApp, splash])

  let content = null
  if (splash) content = null
  else if (!configured) content = (
    <Notice scene="lock" title="Supabase belum terhubung">Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> (atau <code>VITE_SUPABASE_ANON_KEY</code>) di file <code>.env.local</code>, lalu jalankan ulang aplikasi.</Notice>
  )
  else if (!session && intro) content = <Intro onDone={endIntro} />
  else if (!session) content = <AuthPage key={entry} initialMode={entry} initialError={urlError} />
  else if (recovery) content = <NewPassword />
  else if (family === 'error') content = (
    <Notice scene="offline" title="Data keluarga belum bisa dimuat" actions={[['Coba lagi', retryFamily], ['Keluar', signOut]]}>Periksa koneksi internet, lalu coba lagi.</Notice>
  )
  else if (family === null) content = <JoinChat />
  else if (inSetup(session.uid)) content = <SetupChat onDone={(m, p) => { setSetupEnd((n) => n + 1); if (m) enter(m, p); else toWorld() }} />
  else if (replay) content = <Intro replay name={me?.short} onDone={() => setReplay(false)} />
  else if (letter) content = <Letter onClose={() => setLetter(false)} />
  else {
    const at = isTab || view === 'reports' || allowed(view) ? view : 'world'
    const open = (p) => { setAutoNew(false); setPage(p); window.scrollTo({ top: 0 }) }
    let Page
    if (at === 'world') Page = <World onEnter={enter} onTab={toTab} onSearch={() => setSearch(true)} />
    else if (at === 'modules') Page = <ModulesPage onEnter={enter} onSearch={() => setSearch(true)} />
    else if (at === 'agenda') Page = <AgendaPage onEnter={enter} />
    else if (at === 'account') Page = <AccountPage onReports={openReports} onReplay={() => setReplay(true)} onLetter={() => setLetter(true)} />
    else if (at === 'reports') Page = <ReportsPage key={JSON.stringify(reportInit)} initial={reportInit} />
    else if (at === 'premarital') { const P = PREMARITAL[page] ?? HomePage; Page = <P key={`${page}-${autoNew}`} setPage={open} autoNew={autoNew} onEnter={enter} onReports={(kind) => openReports({ kind, module: 'premarital' })} /> }
    else if (page === 'word_catch' && at === 'games') Page = <Suspense fallback={<p className="py-10 text-center text-sm opacity-65">Memuat…</p>}><WordCatch /></Suspense>
    else if (page === 'home' || !COLLECTIONS[page]) Page = <ModuleHome moduleId={at} setPage={open} onReports={(kind) => openReports({ kind, module: at })} />
    else if (page === 'fin_wallets') Page = <WalletsPage key={String(autoNew)} setPage={open} autoNew={autoNew} />
    else Page = <CollectionPage key={page} col={page} autoNew={autoNew} />
    content = (
      <Shell view={at} page={page} tab={tab} onTab={toTab} onEnter={enter} onReports={openReports} onSearch={() => setSearch(true)} setPage={open}>{Page}</Shell>
    )
  }

  return (
    <>
      <Toasts />
      {!online && <p role="status" className="t-med fixed inset-x-0 top-0 z-[100] bg-black px-4 pb-2 pt-[calc(env(safe-area-inset-top)+.5rem)] text-center text-xs text-white">Tidak ada internet. Tunggu tersambung lagi sebelum mencatat.</p>}
      {update && <div role="status" className="modal-glass fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-[90] mx-auto flex max-w-sm items-center gap-3 p-2 pl-4 text-sm md:bottom-6">
        <span className="min-w-0 flex-1">Versi baru sudah siap.</span>
        <button type="button" onClick={() => location.reload()} className="t-med h-10 shrink-0 cursor-pointer rounded-full bg-[var(--solid)] px-4 text-white">Muat ulang</button>
      </div>}
      {online && syncError && <div role="alert" className="fixed left-1/2 top-3 z-[100] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-[20px] bg-[var(--card)] px-4 py-3 text-sm text-blush-dark shadow-[0_12px_32px_-8px_rgba(0,0,0,.3)]">
        Sinkronisasi Supabase gagal: {syncError}
      </div>}
      <Confetti />
      <Fragment key={lang}>{content}</Fragment>
      <AnimatePresence>{splash && <Splash key="splash" />}</AnimatePresence>
      <SearchModal open={search} onClose={() => setSearch(false)} onGo={(m, p) => enter(m, p)} />
      {!splash && session && data && user && !inSetup(session.uid) && !replay && <ReviewCenter key={`review-${lang}`} onGo={(m, p) => (p === 'reports' ? openReports() : m ? enter(m, p) : toWorld())} />}
    </>
  )
}
