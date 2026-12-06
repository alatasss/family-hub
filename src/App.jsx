import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { startTranslator, useLang } from './lib/i18n'
import { useStore } from './store/store'
import { Background, Layout, ProfileShell } from './components/Layout'
import { Confetti, Toasts } from './components/ui'
import SearchModal from './components/SearchModal'
import { Splash, AuthPage, NewPassword } from './pages/Welcome'
import { takeAuthUrlError } from './store/auth'
import { ReviewCenter } from './components/Review'
import SettingsPage, { JoinFamily } from './pages/Setup'
import World from './pages/World'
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
  const { data, user, me, session, configured, family, syncError, recovery, retryFamily, signOut, setPath } = useStore()
  const [view, setView] = useState('world') // 'world' atau id modul
  const [page, setPage] = useState('home')
  // Error dari tautan email / Google (mis. tautan kedaluwarsa) langsung ditampilkan di halaman Masuk
  const [urlError] = useState(() => (configured ? takeAuthUrlError() : ''))
  const [entry, setEntry] = useState(() => (urlError ? 'login' : new URLSearchParams(location.search).get('invite') ? 'signup' : null))
  const [search, setSearch] = useState(false)
  const [lang] = useLang()
  useEffect(() => { startTranslator() }, [])

  useEffect(() => { if (session === null) { setEntry((e) => e && 'login'); setView('world'); setPage('home') } }, [session])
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
  const toWorld = () => { setAutoNew(false); setView('world'); setPage('home'); window.scrollTo({ top: 0 }) }
  const [reportInit, setReportInit] = useState(null)
  const openReports = (init = {}) => { setAutoNew(false); setReportInit(init); setView('reports'); setPage('home'); window.scrollTo({ top: 0 }) }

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

  const openSettings = () => { setAutoNew(false); setView('settings'); setPage('home'); window.scrollTo({ top: 0 }) }

  let content
  const loading = <div className="flex min-h-screen items-center justify-center opacity-70">Memuat…</div>
  if (!configured) content = (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 px-6">
      <p className="t-bold text-2xl">Supabase belum terhubung</p>
      <p className="text-sm leading-relaxed opacity-75">Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> (atau <code>VITE_SUPABASE_ANON_KEY</code>) di file <code>.env.local</code>, lalu jalankan ulang aplikasi.</p>
    </div>
  )
  else if (session === undefined) content = loading
  else if (!session) content = entry ? <AuthPage key={entry} initialMode={entry} initialError={urlError} onBack={() => setEntry(null)} /> : <Splash onStart={() => setEntry('signup')} onLogin={() => setEntry('login')} />
  else if (recovery) content = <NewPassword />
  else if (family === 'error') content = (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="t-bold text-xl">Data keluarga belum bisa dimuat</p>
      <p className="text-sm opacity-70">Periksa koneksi internet, lalu coba lagi.</p>
      <div className="flex gap-2">
        <button type="button" onClick={retryFamily} className="t-med h-11 cursor-pointer rounded-xl bg-[#62BE9A] px-5 text-sm text-white hover:brightness-105">Coba lagi</button>
        <button type="button" onClick={signOut} className="t-med h-11 cursor-pointer rounded-xl px-5 text-sm ring-1 ring-black/10 hover:bg-black/5">Keluar</button>
      </div>
    </div>
  )
  else if (family === null) content = <JoinFamily />
  else if (!data || !user) content = loading
  else if (view === 'reports') content = <ProfileShell onWorld={toWorld} title="Laporan"><ReportsPage key={JSON.stringify(reportInit)} initial={reportInit} /></ProfileShell>
  else if (view === 'settings') content = <ProfileShell onWorld={toWorld} title="Pengaturan"><SettingsPage /></ProfileShell>
  else if (view === 'world' || !allowed(view)) content = <World onEnter={enter} onSearch={() => setSearch(true)} onSettings={openSettings} onReports={openReports} />
  else {
    let Page
    if (view === 'premarital') { const P = PREMARITAL[page] ?? HomePage; Page = <P key={`${page}-${autoNew}`} setPage={(p) => { setAutoNew(false); setPage(p) }} autoNew={autoNew} onEnter={enter} onSettings={openSettings} onReports={(kind) => openReports({ kind, module: 'premarital' })} /> }
    else if (page === 'word_catch' && view === 'games') Page = <Suspense fallback={<p className="py-10 text-center text-sm opacity-60">Memuat…</p>}><WordCatch /></Suspense>
    else if (page === 'home' || !COLLECTIONS[page]) Page = <ModuleHome moduleId={view} setPage={setPage} onReports={(kind) => openReports({ kind, module: view })} />
    else if (page === 'fin_wallets') Page = <WalletsPage setPage={(p) => { setAutoNew(false); setPage(p) }} />
    else Page = <CollectionPage key={page} col={page} autoNew={autoNew} />
    content = <Layout module={view} page={page} setPage={(p) => { setAutoNew(false); setPage(p) }} onWorld={toWorld} onSearch={() => setSearch(true)} onSettings={openSettings}>{Page}</Layout>
  }

  return (
    <>
      <Background />
      <Toasts />
      {syncError && <div role="alert" className="fixed left-1/2 top-3 z-[100] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-red-300 bg-white px-4 py-3 text-sm text-red-800 shadow-lg dark:border-red-400/30 dark:bg-[#141417] dark:text-red-200">
        Sinkronisasi Supabase gagal: {syncError}
      </div>}
      <Confetti />
      <Fragment key={lang}>{content}</Fragment>
      <SearchModal open={search} onClose={() => setSearch(false)} onGo={(m, p) => enter(m, p)} />
      {session && data && user && <ReviewCenter key={`review-${lang}`} onGo={(m, p) => (p === 'reports' ? openReports() : m ? enter(m, p) : toWorld())} />}
    </>
  )
}
