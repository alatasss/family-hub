import { Fragment, useEffect, useState } from 'react'
import { startTranslator, useLang } from './lib/i18n'
import { useStore } from './store/store'
import { Background, Layout, ProfileShell } from './components/Layout'
import { Confetti, Toasts } from './components/ui'
import SearchModal from './components/SearchModal'
import { Splash, AuthPage } from './pages/Welcome'
import SettingsPage, { JoinFamily } from './pages/Setup'
import World from './pages/World'
import ModuleHome from './pages/ModuleHome'
import CollectionPage from './pages/Collection'
import HomePage from './pages/Home'
import Checklist from './pages/Checklist'
import Budget from './pages/Budget'
import Guests from './pages/Guests'
import Vendors from './pages/Vendors'
import CalendarPage from './pages/Calendar'
import Moodboard from './pages/Moodboard'
import Seserahan from './pages/Seserahan'
import Notes from './pages/Notes'
import { COLLECTIONS } from './data/modules'

const PREMARITAL = { home: HomePage, checklist: Checklist, budget: Budget, guests: Guests, vendors: Vendors, calendar: CalendarPage, moodboard: Moodboard, seserahan: Seserahan, notes: Notes }

export default function App() {
  const { data, user, me, session, setUser, setPath, cloud, family, syncError } = useStore()
  const [view, setView] = useState('world') // 'world' atau id modul
  const [page, setPage] = useState('home')
  const [entry, setEntry] = useState(() => (new URLSearchParams(location.search).get('invite') ? 'signup' : null))
  const [search, setSearch] = useState(false)
  const [lang] = useLang()
  useEffect(() => { startTranslator() }, [])

  useEffect(() => { if (session === null) { setEntry((e) => e && 'login'); setView('world'); setPage('home') } }, [session])
  useEffect(() => {
    const h = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && session && user) { e.preventDefault(); setSearch(true) } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [session, user])

  // Satu pemilik: akun pertama yang masuk menjadi pemilik keluarga (profil p1).
  // Pasangan & anak bergabung lewat kode undangan, lalu otomatis memakai profilnya sendiri.
  const profileOf = (d, email) => {
    const mail = email?.trim().toLowerCase()
    if (!mail) return null
    if (!d.settings.ownerEmail || d.settings.ownerEmail === mail) return 'p1'
    if (d.settings.partner?.status === 'joined' && d.settings.partner.email === mail) return 'p2'
    return d.members.find((m) => m.status === 'joined' && m.email === mail)?.id ?? null
  }
  const profile = session && data ? profileOf(data, session.email) : null
  useEffect(() => {
    if (!session || !data) return
    if (!data.settings.ownerEmail) {
      setPath('settings', (s) => ({ ...s, ownerEmail: session.email.trim().toLowerCase(), name1: s.name1 || session.name || '' }))
    }
    if (profile && user !== profile) setUser(profile)
  }, [session, data, profile, user]) // eslint-disable-line react-hooks/exhaustive-deps

  const allowed = (id) => !me?.member || me.modules.includes(id)
  const [autoNew, setAutoNew] = useState(false)
  const enter = (moduleId, p = 'home', opts) => {
    if (!moduleId || !allowed(moduleId)) return
    setAutoNew(!!opts?.new); setView(moduleId); setPage(p); window.scrollTo({ top: 0 })
  }
  const toWorld = () => { setAutoNew(false); setView('world'); setPage('home'); window.scrollTo({ top: 0 }) }
  const openSettings = () => { setAutoNew(false); setView('settings'); setPage('home'); window.scrollTo({ top: 0 }) }

  let content
  const loading = <div className="flex min-h-screen items-center justify-center opacity-70">Memuat…</div>
  if (session === undefined) content = loading
  else if (!session) content = entry ? <AuthPage key={entry} initialMode={entry} onBack={() => setEntry(null)} /> : <Splash onStart={() => setEntry('signup')} onLogin={() => setEntry('login')} />
  else if (cloud && family === null) content = <JoinFamily />
  else if (!data) content = loading
  else if (!profile) content = <JoinFamily />
  else if (user !== profile) content = <div className="flex min-h-screen items-center justify-center opacity-70">Memuat…</div>
  else if (view === 'settings') content = <ProfileShell onWorld={toWorld}><SettingsPage /></ProfileShell>
  else if (view === 'world' || !allowed(view)) content = <World onEnter={enter} onSearch={() => setSearch(true)} onSettings={openSettings} />
  else {
    let Page
    if (view === 'premarital') { const P = PREMARITAL[page] ?? HomePage; Page = <P setPage={setPage} onSettings={openSettings} /> }
    else if (page === 'home' || !COLLECTIONS[page]) Page = <ModuleHome moduleId={view} setPage={setPage} />
    else Page = <CollectionPage key={page} col={page} autoNew={autoNew} />
    content = <Layout module={view} page={page} setPage={(p) => { setAutoNew(false); setPage(p) }} onWorld={toWorld} onSearch={() => setSearch(true)} onSettings={openSettings}>{Page}</Layout>
  }

  return (
    <>
      <Background />
      <Toasts />
      {syncError && <div role="alert" className="fixed left-1/2 top-3 z-[100] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-red-300 bg-white px-4 py-3 text-sm text-red-800 shadow-lg dark:border-red-400/30 dark:bg-[#281824] dark:text-red-200">
        Sinkronisasi Supabase gagal: {syncError}
      </div>}
      <Confetti />
      <Fragment key={lang}>{content}</Fragment>
      <SearchModal open={search} onClose={() => setSearch(false)} onGo={(m, p) => enter(m, p)} />
    </>
  )
}
