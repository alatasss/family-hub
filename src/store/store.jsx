import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeed, migrate } from '../data/seed'
import { localAdapter as adapter, prefs } from './adapter'
import { auth, supabaseEnabled } from './auth'
import { resolveFamily, createFamily, joinFamily, familyAdapter, findInvite as findCloudInvite } from './cloud'
import { setFileScope } from '../lib/files'
import { uid } from '../lib/utils'
import { USERS, applyNames } from '../data/constants'
import { MODULES } from '../data/modules'

// Koleksi khusus modul Pra-nikah (selain koleksi generik)
const PREMARITAL_COLS = ['tasks', 'budget', 'transactions', 'guests', 'vendors', 'events', 'moodboard', 'seserahan', 'notes']
const moduleOfKey = (k) => (PREMARITAL_COLS.includes(k) ? 'premarital' : MODULES.find((m) => m.cols?.includes(k))?.id ?? null)

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [data, setData] = useState(null)
  const [session, setSession] = useState(undefined) // undefined = sedang dicek
  const [user, setUserState] = useState(() => prefs.get('user', null))
  const [theme, setThemeState] = useState(() => prefs.get('theme', window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const [toasts, setToasts] = useState([])
  const [confetti, setConfetti] = useState(0)
  const loaded = useRef(false)
  const store = useRef(supabaseEnabled ? null : adapter) // penyimpanan aktif
  const unsub = useRef(null)
  // Mode cloud: undefined = sedang dicek, null = akun belum punya keluarga, string = id keluarga
  const [family, setFamily] = useState(supabaseEnabled ? undefined : 'local')
  const [syncError, setSyncError] = useState('')

  useEffect(() => {
    let active = true
    const stopAuth = supabaseEnabled ? auth.onAuthStateChange((s) => setSession(s)) : null
    auth.getSession()
      .then((s) => { if (active) setSession(s ?? null) })
      .catch((e) => { if (active) { setSyncError(e.message); setSession(null) } })
    if (supabaseEnabled) return () => { active = false; stopAuth?.() }
    adapter.load().then((d) => {
      if (active) { setData(migrate(d) ?? createSeed()); loaded.current = true }
    })
    const stopLocal = adapter.subscribe((d) => { if (active) setData(migrate(d)) })
    return () => { active = false; stopLocal(); stopAuth?.() }
  }, [])

  /** Buka data keluarga dari Supabase lalu dengarkan perubahan pasangan secara langsung */
  const openFamily = async (fid, profile, transform) => {
    unsub.current?.()
    loaded.current = false
    const a = familyAdapter(fid)
    store.current = a
    setFileScope(fid)
    let d = migrate(await a.load()) ?? createSeed()
    if (transform) d = transform(d)
    setData(d)
    loaded.current = true
    await a.save(d).catch((e) => setSyncError(e.message))
    unsub.current = a.subscribe(
      (x) => setData(migrate(x) ?? createSeed()),
      (e) => setSyncError(e.message),
    )
    setFamily(fid)
    if (profile) setUser(profile)
  }

  useEffect(() => {
    if (!supabaseEnabled || session === undefined) return
    unsub.current?.(); unsub.current = null
    if (!session) { setData(null); setFamily(undefined); store.current = null; loaded.current = false; return }
    setFamily(undefined)
    resolveFamily(session.uid)
      .then((info) => (info?.familyId ? openFamily(info.familyId, info.profile) : setFamily(null)))
      .catch((e) => { setSyncError(e.message); setFamily(null) })
    return () => unsub.current?.()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.uid])

  useEffect(() => {
    if (loaded.current && data && store.current) store.current.save(data).then(() => setSyncError('')).catch((e) => setSyncError(e.message))
  }, [data])

  const markJoined = (d, profile, email, name) => {
    const mail = email.trim().toLowerCase()
    if (profile === 'p2') return { ...d, settings: { ...d.settings, partner: { ...d.settings.partner, status: 'joined', email: mail }, name2: d.settings.name2 || name || d.settings.partner?.name || '' } }
    return { ...d, members: d.members.map((m) => (m.id === profile ? { ...m, status: 'joined', email: mail } : m)) }
  }
  /** Mode cloud: buat keluarga baru — akun ini menjadi kepala keluarga */
  const createMyFamily = async () => {
    const fid = await createFamily()
    await openFamily(fid, 'p1', (d) => ({ ...d, settings: { ...d.settings, ownerEmail: session.email.toLowerCase(), name1: d.settings.name1 || session.name || '' } }))
  }
  /** Mode cloud: gabung ke keluarga lewat kode undangan */
  const joinByCode = async (code) => {
    const inv = await joinFamily(code)
    await openFamily(inv.familyId, inv.profile, (d) => markJoined(d, inv.profile, session.email, session.name))
    try { sessionStorage.removeItem('fh-invite') } catch { /* abaikan */ }
    return inv
  }

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    prefs.set('theme', theme)
  }, [theme])

  if (data) applyNames(data.settings, data.members)
  const validUser = user && USERS[user] ? user : null

  const setUser = (u) => { setUserState(u); prefs.set('user', u) }
  const toggleTheme = () => setThemeState((t) => (t === 'dark' ? 'light' : 'dark'))

  const toast = useCallback((message, kind = 'success') => {
    const id = uid()
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const celebrate = useCallback(() => setConfetti((c) => c + 1), [])

  const signIn = async (form) => { const s = await auth.signIn(form); setSession(s); return s }
  const signUp = async (form) => { const s = await auth.signUp(form); if (s) setSession(s); return s }
  const signInWithGoogle = async (options) => { const s = await auth.signInWithGoogle(options); if (s) setSession(s); return s }
  const signOut = async () => { await auth.signOut(); setSession(null); if (supabaseEnabled) setUser(null); toast('Kamu sudah keluar', 'info') }
  const resetPassword = (email) => auth.resetPassword?.(email)

  const log = (d, text, col) => ({
    ...d,
    activity: [{ id: uid(), user, text, col, module: moduleOfKey(col), at: new Date().toISOString() }, ...d.activity].slice(0, 80),
  })

  const add = (col, item, logText) => {
    const rec = { id: uid(), createdBy: user, createdAt: new Date().toISOString(), ...item }
    setData((d) => { const n = { ...d, [col]: [rec, ...d[col]] }; return logText ? log(n, logText, col) : n })
    return rec
  }
  const update = (col, id, patch, logText) =>
    setData((d) => {
      const n = { ...d, [col]: d[col].map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)) }
      return logText ? log(n, logText, col) : n
    })
  const remove = (col, id, logText) =>
    setData((d) => { const n = { ...d, [col]: d[col].filter((x) => x.id !== id) }; return logText ? log(n, logText, col) : n })
  const setPath = (key, value, logText) =>
    setData((d) => { const n = { ...d, [key]: typeof value === 'function' ? value(d[key]) : value }; return logText ? log(n, logText, key) : n })
  // ── Undangan: pemilik mengundang pasangan / anak dengan kode unik ──
  const newCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()
  const findInvite = (d, code) => {
    const c = code.trim().toUpperCase()
    if (d.settings.partner?.code === c && d.settings.partner.status !== 'joined') return { kind: 'partner' }
    const m = d.members.find((x) => x.code === c && x.status !== 'joined')
    return m ? { kind: 'member', id: m.id } : null
  }
  /** Bergabung ke keluarga memakai kode. Mengembalikan id profil (p2 / m_xxx). */
  const joinWithCode = (code, email, name) => {
    const inv = findInvite(data, code)
    if (!inv) throw new Error('Kode undangan tidak ditemukan atau sudah dipakai.')
    const mail = email.trim().toLowerCase()
    setData((d) => {
      if (inv.kind === 'partner') {
        const s = d.settings
        return { ...d, settings: { ...s, partner: { ...s.partner, status: 'joined', email: mail }, name2: s.name2 || name || s.partner.name } }
      }
      return { ...d, members: d.members.map((m) => (m.id === inv.id ? { ...m, status: 'joined', email: mail } : m)) }
    })
    return inv.kind === 'partner' ? 'p2' : inv.id
  }
  const checkInvite = (code) => !!findInvite(data, code)

  const reset = () => { setData(createSeed()); setUser(null); toast('Semua data dihapus', 'delete') }
  const restore = (d) => { const m = migrate(d); if (!m?.settings) throw new Error('File cadangan tidak valid'); setData(m) }

  const value = useMemo(() => ({
    data, user: validUser, me: validUser ? USERS[validUser] : null, partner: USERS[validUser === 'p2' ? 'p1' : 'p2'],
    session, restore, signIn, signUp, signInWithGoogle, signOut,
    setUser, theme, toggleTheme, toasts, toast, confetti, celebrate, add, update, remove, setPath, reset,
    newCode, joinWithCode, checkInvite, family, cloud: supabaseEnabled, createMyFamily, joinByCode, syncError, resetPassword,
    checkInviteAsync: (code) => (supabaseEnabled ? findCloudInvite(code).then(Boolean) : Promise.resolve(checkInvite(code))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [data, validUser, session, theme, toasts, confetti, family, syncError])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
