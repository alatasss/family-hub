import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeed, migrate } from '../data/seed'
import { prefs } from './adapter'
import { auth, supabaseEnabled } from './auth'
import {
  resolveFamily, createFamily, joinFamily, familyAdapter, findInvite,
  createInvite, revokeInvite, removeMember, loadRoster, subscribeRoster, saveProfile,
} from './cloud'
import { setFileScope, deleteFiles } from '../lib/files'
import { needsReview, colInfo, freeKeys, isOpen, titleOf } from '../lib/approval'
import { uid } from '../lib/utils'
import { reconcileLinks } from '../lib/links'
import { USERS, applyNames } from '../data/constants'
import { MODULES } from '../data/modules'

// Koleksi khusus modul Pra-nikah (selain koleksi generik)
const PREMARITAL_COLS = ['tasks', 'budget', 'transactions', 'guests', 'vendors', 'events', 'moodboard', 'seserahan', 'notes', 'engagement', 'engagement_costs', 'engagement_gifts', 'engagement_tasks', 'rundown', 'gifts_received']
const moduleOfKey = (k) => (PREMARITAL_COLS.includes(k) ? 'premarital' : MODULES.find((m) => m.cols?.includes(k))?.id ?? null)
const EMPTY_ROSTER = { members: [], invites: [], profiles: {} }

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

/** Semua data (akun, keluarga, anggota, undangan, catatan, lampiran) disimpan di Supabase. */
export function StoreProvider({ children }) {
  const [data, setData] = useState(null)
  const [session, setSession] = useState(undefined) // undefined = sedang dicek
  // selalu mulai terang; gelap hanya bila dipilih sendiri di Akun (kunci lama 'theme' terisi otomatis dari ponsel, jadi tidak dipakai)
  const [theme, setThemeState] = useState(() => (prefs.get('mode', 'light') === 'dark' ? 'dark' : 'light'))
  const [toasts, setToasts] = useState([])
  const [confetti, setConfetti] = useState(0)
  const loaded = useRef(false)
  const store = useRef(null) // adapter keluarga aktif
  const unsub = useRef([])
  // undefined = sedang dicek, null = akun belum punya keluarga, 'error' = gagal memuat, string = id keluarga
  const [family, setFamily] = useState(undefined)
  const [syncError, setSyncError] = useState('')
  const [user, setUserState] = useState(null) // profil akun ini menurut Supabase (p1 / p2 / m_xxx)
  const [roster, setRoster] = useState(EMPTY_ROSTER) // anggota yang sudah bergabung + undangan aktif
  const [recovery, setRecovery] = useState(false) // dibuka dari tautan "lupa kata sandi"
  const [familyTry, setFamilyTry] = useState(0)

  useEffect(() => {
    if (!supabaseEnabled) { setSession(null); return }
    let active = true
    const stopAuth = auth.onAuthStateChange((s, event) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
      // objek sesi baru di tiap refresh token: pertahankan objek lama bila akunnya sama
      setSession((prev) => (prev && s && prev.uid === s.uid && prev.email === s.email && prev.name === s.name ? prev : s))
    })
    auth.getSession()
      .then((s) => { if (active) setSession(s ?? null) })
      .catch((e) => { if (active) { setSyncError(e.message); setSession(null) } })
    return () => { active = false; stopAuth() }
  }, [])

  const closeFamily = () => {
    unsub.current.forEach((f) => f()); unsub.current = []
    store.current = null; loaded.current = false
    setFileScope(null); setData(null); setRoster(EMPTY_ROSTER); setUserState(null)
  }

  /** Buka data keluarga dari Supabase lalu dengarkan perubahan anggota lain secara langsung */
  const openFamily = async (fid, profile, transform) => {
    closeFamily()
    const a = familyAdapter(fid)
    store.current = a
    setFileScope(fid)
    const [state, r] = await Promise.all([a.load(), loadRoster(fid)])
    let d = migrate(state) ?? createSeed()
    if (transform) d = transform(d)
    setRoster(r)
    setData(d)
    loaded.current = true
    if (transform || !state) await a.save(d).catch((e) => setSyncError(e.message))
    unsub.current = [
      a.subscribe((x) => setData(migrate(x) ?? createSeed()), (e) => setSyncError(e.message)),
      subscribeRoster(fid, (next) => {
        // dikeluarkan dari keluarga oleh kepala keluarga: kembali ke layar gabung
        if (!next.members.some((m) => m.profile === profile)) { closeFamily(); setFamily(null); return }
        setRoster(next)
      }, (e) => setSyncError(e.message)),
    ]
    setUserState(profile)
    setFamily(fid)
  }

  useEffect(() => {
    if (session === undefined) return
    closeFamily()
    if (!session) { setFamily(undefined); return }
    let active = true
    setFamily(undefined)
    resolveFamily(session.uid)
      .then((info) => { if (active) return info?.familyId ? openFamily(info.familyId, info.profile) : setFamily(null) })
      // gagal memuat (mis. offline): jangan tampilkan "buat keluarga", tampilkan tombol coba lagi
      .catch((e) => { if (active) { setSyncError(e.message); setFamily('error') } })
    return () => { active = false; unsub.current.forEach((f) => f()); unsub.current = [] }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.uid, familyTry])

  // penghubung otomatis (Keuangan, tenggat Checklist, harga vendor, anniversary): lihat lib/links.js
  useEffect(() => {
    if (!loaded.current || !data) return
    const fixed = reconcileLinks(data)
    if (fixed !== data) setData(fixed)
  }, [data])

  useEffect(() => {
    if (loaded.current && data && store.current) store.current.save(data).then(() => setSyncError('')).catch((e) => setSyncError(e.message))
  }, [data])

  /** Buat keluarga baru — akun ini menjadi kepala keluarga (p1) */
  const createMyFamily = async () => {
    const fid = await createFamily()
    await openFamily(fid, 'p1', (d) => ({ ...d, settings: { ...d.settings, name1: d.settings.name1 || session.name || '' } }))
  }
  /** Gabung ke keluarga lewat kode undangan */
  const joinByCode = async (code) => {
    const inv = await joinFamily(code)
    const myName = session.name || inv.name || ''
    await openFamily(inv.familyId, inv.profile, (d) => {
      if (inv.profile === 'p2') return { ...d, settings: { ...d.settings, name2: d.settings.name2 || myName } }
      return { ...d, members: d.members.map((m) => (m.id === inv.profile ? { ...m, name: m.name || myName, email: session.email } : m)) }
    })
    try { sessionStorage.removeItem('fh-invite') } catch { /* abaikan */ }
    const url = new URL(window.location.href)
    if (url.searchParams.has('invite')) { url.searchParams.delete('invite'); window.history.replaceState(window.history.state, '', url.toString()) }
    return inv
  }

  // ── Anggota & undangan (kode dibuat server, berlaku 14 hari, sekali pakai) ──
  const refreshRoster = async () => { if (typeof family === 'string' && family !== 'error') setRoster(await loadRoster(family)) }
  /** Undang pasangan. Mengembalikan undangan { code, name, email, phone, expires_at }. */
  const invitePartner = async ({ name, email = '', phone = '' }) => {
    const inv = await createInvite(family, { profile: 'p2', name: name.trim(), email, phone })
    setData((d) => ({ ...d, settings: { ...d.settings, name2: name.trim() || d.settings.name2 } }))
    await refreshRoster()
    return inv
  }
  /** Undang anggota baru (anak, orang tua, …) dengan akses modul terbatas */
  const inviteMember = async ({ name, role, modules, email = '', phone = '' }) => {
    const id = 'm_' + Math.random().toString(36).slice(2, 10)
    const inv = await createInvite(family, { profile: id, name: name.trim(), email, phone })
    setData((d) => ({ ...d, members: [...d.members, { id, name: name.trim(), role, modules, inviteEmail: email, invitePhone: phone, createdAt: new Date().toISOString() }] }))
    await refreshRoster()
    return inv
  }
  /** Buat kode baru untuk profil yang belum bergabung (kode lama otomatis tidak berlaku) */
  const reinvite = async (profile) => {
    const meta = profile === 'p2' ? { name: data.settings.name2 || '' } : data.members.find((m) => m.id === profile) ?? {}
    const old = roster.invites.find((i) => i.profile === profile)
    const inv = await createInvite(family, { profile, name: meta.name || old?.name || '', email: old?.email || meta.inviteEmail || '', phone: old?.phone || meta.invitePhone || '' })
    await refreshRoster()
    return inv
  }
  const cancelInvite = async (profile) => { await revokeInvite(family, profile); await refreshRoster() }
  /** Keluarkan anggota: akses dicabut di server dan datanya dihapus dari daftar */
  /** Simpan profil pribadi ke tabel profiles; nama & foto juga dipakai di seluruh aplikasi */
  const saveMyProfile = async (fields) => {
    const row = await saveProfile(session.uid, fields)
    setRoster((r) => ({ ...r, profiles: { ...r.profiles, [session.uid]: row } }))
    const name = row.full_name || session.name || ''
    setData((d) => {
      if (user === 'p1' || user === 'p2') {
        const k = user === 'p1' ? 'name1' : 'name2'
        return { ...d, settings: { ...d.settings, [k]: name || d.settings[k], profiles: { ...d.settings.profiles, [user]: { ...d.settings.profiles?.[user], photo: row.avatar } } } }
      }
      return { ...d, members: d.members.map((m) => (m.id === user ? { ...m, name: name || m.name, photo: row.avatar } : m)) }
    })
    return row
  }
  const removeFamilyMember = async (profile) => {
    await removeMember(family, profile)
    if (profile.startsWith('m_')) setData((d) => ({ ...d, members: d.members.filter((m) => m.id !== profile) }))
    await refreshRoster()
  }

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  if (data) applyNames(data.settings, data.members)
  const validUser = user && USERS[user] ? user : null

  const toggleTheme = () => { const next = theme === 'dark' ? 'light' : 'dark'; prefs.set('mode', next); setThemeState(next) }

  const toast = useCallback((message, kind = 'success') => {
    const id = uid()
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const celebrate = useCallback(() => setConfetti((c) => c + 1), [])

  const signIn = async (form) => { const s = await auth.signIn(form); setSession(s); return s }
  const signUp = async (form) => { const s = await auth.signUp(form); if (s) setSession(s); return s }
  const signInWithGoogle = async (options) => { const s = await auth.signInWithGoogle(options); if (s) setSession(s); return s }
  const signOut = async () => {
    await auth.signOut()
    setSession(null); setRecovery(false); setSyncError('')
    toast('Kamu sudah keluar', 'info')
  }
  const resetPassword = (email) => auth.resetPassword?.(email)
  const updatePassword = async (password) => { await auth.updatePassword(password); setRecovery(false); toast('Kata sandi diperbarui') }
  const retryFamily = () => { setSyncError(''); setFamilyTry((n) => n + 1) }

  const log = (d, text, col) => ({
    ...d,
    activity: [{ id: uid(), user, text, col, module: moduleOfKey(col), at: new Date().toISOString() }, ...d.activity].slice(0, 80),
  })

  // ── Tambah / ubah / hapus, lewat aturan persetujuan bersama (lib/approval.js) ──
  const now = () => new Date().toISOString()
  const stamp = (act, note = '') => ({ who: user, act, note: note.trim(), at: now() })
  // Yang bisa menyetujui: orang tua lain yang sudah bergabung. Tidak ada → langsung tersimpan.
  const reviewersFor = (by) => ['p1', 'p2'].filter((p) => p !== by && roster.members.some((m) => m.profile === p))
  const askReview = (col, rec) => {
    const reason = needsReview(col, rec, data?.settings)
    return reason && reviewersFor(user).length ? reason : null
  }
  const notifyPending = () => toast('Diajukan · menunggu persetujuan pasangan', 'info')
  const filesIn = (col, item) => (colInfo(col)?.fields ?? []).filter((f) => f.type === 'files').flatMap((f) => item?.[f.k] ?? [])

  const add = (col, item, logText) => {
    const rec = { id: uid(), createdBy: user, createdAt: now(), ...item }
    const reason = askReview(col, rec)
    if (reason) rec.review = { status: 'pending', action: 'create', by: user, at: now(), reason, log: [stamp('mengajukan')] }
    setData((d) => { const n = { ...d, [col]: [rec, ...d[col]] }; return logText ? log(n, reason ? `${logText} (menunggu persetujuan)` : logText, col) : n })
    if (reason) setTimeout(notifyPending, 50)
    return rec
  }
  const update = (col, id, patch, logText) => {
    const old = data?.[col]?.find((x) => x.id === id)
    if (!old) return false
    const p = typeof patch === 'function' ? patch(old) : patch
    const rv = old.review
    const free = freeKeys(col)
    const changed = Object.keys(p).filter((k) => !free.has(k) && JSON.stringify(p[k] ?? '') !== JSON.stringify(old[k] ?? ''))
    let next = { ...old, ...p }
    let text = logText
    let pending = false
    // sedang menunggu keputusan atas pengajuan orang lain: jangan diubah diam-diam
    if (colInfo(col) && changed.length && isOpen(rv) && rv.by !== user) {
      toast('Masih menunggu persetujuan. Gunakan Setuju, Minta revisi, atau Tolak.', 'warn')
      return false
    }
    if (colInfo(col) && changed.length) {
      if (rv?.action === 'create' && rv.by === user && ['pending', 'revision', 'rejected'].includes(rv.status)) {
        // pengajuan baru yang direvisi → diajukan ulang
        next.review = { ...rv, status: 'pending', at: now(), reason: askReview(col, next) || rv.reason, log: [...rv.log, stamp('merevisi')] }
        text = logText && `${logText} (revisi, menunggu persetujuan)`; pending = true
      } else if (rv?.action === 'update' && isOpen(rv) && rv.by === user) {
        // usulan perubahan yang sedang menunggu → perbarui usulannya
        next = { ...old, review: { ...rv, status: 'pending', at: now(), proposed: { ...rv.proposed, ...Object.fromEntries(changed.map((k) => [k, p[k]])) }, log: [...rv.log, stamp('merevisi')] } }
        text = logText && `${logText} (revisi, menunggu persetujuan)`; pending = true
      } else if (!isOpen(rv) && !(rv?.action === 'create' && rv.status !== 'approved' && rv.status !== 'cancelled')) {
        const reason = askReview(col, next) || (needsReview(col, old, data?.settings) && reviewersFor(user).length ? `Mengubah ${colInfo(col).singular} penting` : null)
        if (reason) {
          // data yang sudah berlaku tidak langsung berubah; usulan disimpan sampai disetujui
          next = { ...old, ...Object.fromEntries(Object.keys(p).filter((k) => free.has(k)).map((k) => [k, p[k]])),
            review: { status: 'pending', action: 'update', by: user, at: now(), reason, proposed: Object.fromEntries(changed.map((k) => [k, p[k]])), log: [stamp('mengajukan perubahan')] } }
          text = logText && `${logText} (menunggu persetujuan)`; pending = true
        }
      }
    }
    setData((d) => { const n = { ...d, [col]: d[col].map((x) => (x.id === id ? next : x)) }; return text ? log(n, text, col) : n })
    if (pending) setTimeout(notifyPending, 50)
    return !pending || rv?.action === 'create'
  }
  /** true = langsung terhapus; false = penghapusan diajukan dulu */
  const remove = (col, id, logText) => {
    const old = data?.[col]?.find((x) => x.id === id)
    const rv = old?.review
    const ownDraft = rv?.action === 'create' && rv.status !== 'approved' && rv.by === user
    if (old && isOpen(rv) && !ownDraft) {
      toast(rv.by === user ? 'Pengajuanmu masih menunggu. Batalkan dulu bila ingin mengubahnya.' : 'Masih menunggu persetujuan. Gunakan Setuju, Minta revisi, atau Tolak.', 'warn')
      return false
    }
    const reason = old && !ownDraft && !isOpen(rv) && askReview(col, old)
    if (reason) {
      const next = { ...old, review: { status: 'pending', action: 'delete', by: user, at: now(), reason, log: [stamp('mengajukan penghapusan')] } }
      setData((d) => log({ ...d, [col]: d[col].map((x) => (x.id === id ? next : x)) }, `mengajukan penghapusan '${titleOf(col, old, data)}'`, col))
      setTimeout(notifyPending, 50)
      return false
    }
    setData((d) => { const n = { ...d, [col]: d[col].filter((x) => x.id !== id) }; return logText ? log(n, logText, col) : n })
    return true
  }

  /** Tinjau pengajuan: approve | revise | reject (oleh pasangan) · cancel (oleh pengaju) */
  const review = (col, id, act, note = '') => {
    const it = data?.[col]?.find((x) => x.id === id)
    const rv = it?.review
    if (!rv) return
    const t = titleOf(col, it, data)
    const what = rv.action === 'delete' ? `penghapusan '${t}'` : rv.action === 'update' ? `perubahan '${t}'` : `'${t}'`
    const close = (status, extra = {}) => ({ ...rv, ...extra, status, proposed: undefined, decidedBy: user, decidedAt: now(),
      log: [...rv.log, stamp({ approved: 'menyetujui', rejected: 'menolak', cancelled: 'membatalkan' }[status], note)] })
    const put = (rec, text) => setData((d) => log({ ...d, [col]: d[col].map((x) => (x.id === id ? rec : x)) }, text, col))
    const drop = (text) => { deleteFiles(filesIn(col, it)); setData((d) => log({ ...d, [col]: d[col].filter((x) => x.id !== id) }, text, col)) }
    if (act === 'approve') {
      if (rv.action === 'delete') drop(`menyetujui penghapusan '${t}'`)
      else put({ ...it, ...(rv.action === 'update' ? rv.proposed : {}), review: close('approved') }, `menyetujui ${what}`)
      toast('Disetujui'); celebrate()
    } else if (act === 'revise') {
      put({ ...it, review: { ...rv, status: 'revision', log: [...rv.log, stamp('meminta revisi', note)] } }, `meminta revisi ${what}${note.trim() ? `: ${note.trim()}` : ''}`)
      toast('Permintaan revisi dikirim', 'info')
    } else if (act === 'reject') {
      put({ ...it, review: close('rejected') }, `menolak ${what}${note.trim() ? `: ${note.trim()}` : ''}`)
      toast('Pengajuan ditolak', 'info')
    } else if (act === 'cancel') {
      if (rv.action === 'create') drop(`membatalkan pengajuan '${t}'`)
      else put({ ...it, review: close('cancelled') }, `membatalkan pengajuan ${what}`)
      toast('Pengajuan dibatalkan', 'info')
    } else if (act === 'dismiss') {
      // pengajuan baru yang ditolak: pengaju menghapusnya
      drop(`menghapus '${t}' yang ditolak`)
    }
  }

  const setPath = (key, value, logText) =>
    setData((d) => { const n = { ...d, [key]: typeof value === 'function' ? value(d[key]) : value }; return logText ? log(n, logText, key) : n })
  // Menghapus semua catatan; nama, anggota, dan foto profil tetap dipertahankan
  const reset = () => { setData((d) => ({ ...createSeed(), settings: d.settings, members: d.members })); toast('Semua catatan dihapus', 'delete') }
  const restore = (d) => { const m = migrate(d); if (!m?.settings) throw new Error('File cadangan tidak valid'); setData(m) }

  const value = useMemo(() => ({
    data, user: validUser, me: validUser ? USERS[validUser] : null, partner: USERS[validUser === 'p2' ? 'p1' : 'p2'],
    session, restore, signIn, signUp, signInWithGoogle, signOut, resetPassword, updatePassword,
    theme, toggleTheme, toasts, toast, confetti, celebrate, add, update, remove, setPath, reset, review,
    family, configured: supabaseEnabled, createMyFamily, joinByCode, findInvite, syncError,
    roster, invitePartner, inviteMember, reinvite, cancelInvite, removeFamilyMember, saveMyProfile,
    recovery, retryFamily, cancelRecovery: () => setRecovery(false),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [data, validUser, session, theme, toasts, confetti, family, syncError, roster, recovery])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
