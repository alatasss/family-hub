import { useRef, useState } from 'react'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import {
  Settings, Trash2, Copy, UserPlus, Users, Crown, HeartHandshake, Send, KeyRound, LogOut, Check, Clock, UserRound, Camera,
  Mail, MessageCircle, MessageSquare, Share2, Link2, Download, Upload, Palette, Database, Sun, Moon, Globe, ShieldCheck,
} from 'lucide-react'
import { useStore } from '../store/store'
import { Button, Field, Glass, PageHeader, Avatar, Modal, FormActions, Pill, CardTitle } from '../components/ui'
import { APP_NAME, USERS } from '../data/constants'
import { MODULES } from '../data/modules'
import { cx } from '../lib/utils'
import { LANGS, useLang } from '../lib/i18n'

const ROLES = ['Calon Suami', 'Calon Istri', 'Suami', 'Istri']
const pairRole = (r) => ({ 'Calon Suami': 'Calon Istri', 'Calon Istri': 'Calon Suami', Suami: 'Istri', Istri: 'Suami' }[r] ?? 'Pasangan')

/* ── Utilitas ─────────────────────────────────────────────────── */
const shrink = (file, size = 256) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onerror = reject
  r.onload = () => {
    const img = new Image()
    img.onerror = reject
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size
      const k = Math.max(size / img.width, size / img.height)
      c.getContext('2d').drawImage(img, (size - img.width * k) / 2, (size - img.height * k) / 2, img.width * k, img.height * k)
      resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.src = r.result
  }
  r.readAsDataURL(file)
})
const waNumber = (p) => String(p || '').replace(/\D/g, '').replace(/^0/, '62')
const inviteLink = (code) => `${location.href.split(/[?#]/)[0]}?invite=${code}`
const inviteText = (name, code, family) =>
  `Assalamu'alaikum${name ? ` ${name}` : ''}, aku mengundangmu bergabung di ${family}.\n\n1. Buka: ${inviteLink(code)}\n2. Daftar akun baru\n3. Masukkan kode undangan: ${code}`

/* ── Kirim undangan: WhatsApp, Email, SMS, Telegram, salin, bagikan ─ */
function SendInvite({ name, code, family, email, phone, compact }) {
  const { toast } = useStore()
  const text = inviteText(name, code, family)
  const subject = `Undangan bergabung di ${family}`
  const copy = async (v, msg) => { try { await navigator.clipboard.writeText(v); toast(msg) } catch { toast('Salin manual: ' + v, 'info') } }
  const share = async () => { try { await navigator.share({ title: subject, text }) } catch { /* dibatalkan */ } }
  const ch = [
    { id: 'wa', label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`, cls: 'bg-[#25D366] text-white' },
    { id: 'mail', label: 'Email', icon: Mail, href: `mailto:${email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`, cls: 'bg-[#FF8B94] text-white' },
    { id: 'sms', label: 'SMS', icon: MessageSquare, href: `sms:${phone || ''}?&body=${encodeURIComponent(text)}`, cls: 'bg-[#F2A774] text-white' },
    { id: 'tg', label: 'Telegram', icon: Send, href: `https://t.me/share/url?url=${encodeURIComponent(inviteLink(code))}&text=${encodeURIComponent(text)}`, cls: 'bg-[#2AABEE] text-white' },
  ]
  return (
    <div className={cx(compact ? 'mt-3' : '')}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => copy(code, 'Kode undangan disalin')} title="Salin kode"
          className="t-bold flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-rose/50 bg-white px-3 text-sm tracking-[0.2em] text-rose-dark dark:bg-white/5"><span translate="no">{code}</span><Copy size={14} /></button>
        <button type="button" onClick={() => copy(inviteLink(code), 'Tautan undangan disalin')} className="t-med inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-charcoal/10 bg-white px-3 text-xs hover:border-[#62BE9A]/60 dark:border-white/10 dark:bg-white/5"><Link2 size={14} /> Salin tautan</button>
        {typeof navigator !== 'undefined' && navigator.share && <button type="button" onClick={share} className="t-med inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-charcoal/10 bg-white px-3 text-xs hover:border-[#62BE9A]/60 dark:border-white/10 dark:bg-white/5"><Share2 size={14} /> Bagikan</button>}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {ch.map((c) => (
          <a key={c.id} href={c.href} target={c.id === 'mail' || c.id === 'sms' ? undefined : '_blank'} rel="noopener noreferrer"
            className={cx('t-med flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs shadow-sm transition hover:brightness-105', c.cls)}>
            <c.icon size={14} aria-hidden="true" /><span className="truncate">{c.label}</span>
          </a>
        ))}
      </div>
    </div>
  )
}

/* ── Foto profil ──────────────────────────────────────────────── */
function PhotoPicker({ who, value, onChange }) {
  const { toast } = useStore()
  const ref = useRef(null)
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('Pilih file gambar', 'warn')
    try { onChange(await shrink(f)) } catch { toast('Gambar tidak bisa dibaca', 'warn') }
  }
  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        {value ? <img src={value} alt="" className="h-20 w-20 rounded-full object-cover ring-4 ring-white dark:ring-white/10" /> : <Avatar who={who} size={80} />}
        <button type="button" onClick={() => ref.current?.click()} aria-label="Ganti foto" className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#62BE9A] text-white shadow ring-2 ring-white dark:ring-[#281824]"><Camera size={15} /></button>
      </div>
      <div className="min-w-0 text-xs">
        <button type="button" onClick={() => ref.current?.click()} className="t-med cursor-pointer text-sm text-[#3E9C78] hover:underline">{value ? 'Ganti foto' : 'Unggah foto'}</button>
        {value && <button type="button" onClick={() => onChange('')} className="ml-3 cursor-pointer text-rose-dark hover:underline">Hapus</button>}
        <p className="mt-0.5 opacity-60">JPG atau PNG, dipotong persegi otomatis.</p>
      </div>
      <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
    </div>
  )
}

/* ── Profil saya ──────────────────────────────────────────────── */
function MyProfile() {
  const { data, setPath, toast, session, user } = useStore()
  const s = data.settings
  const member = data.members.find((m) => m.id === user)
  const prof = (member ? member.profile : s.profiles?.[user]) ?? {}
  const isP = user === 'p1' || user === 'p2'
  const [f, setF] = useState({
    name: member ? member.name : (user === 'p2' ? s.name2 : s.name1) || session?.name || '',
    role: member ? member.role : ROLES.includes(user === 'p2' ? s.role2 : s.role1) ? (user === 'p2' ? s.role2 : s.role1) : (user === 'p2' ? 'Calon Istri' : 'Calon Suami'),
    photo: member ? member.photo || '' : prof.photo || '', phone: prof.phone || '', birth: prof.birth || '', city: prof.city || '', bio: prof.bio || '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Isi nama kamu', 'warn')
    const p = { phone: f.phone.trim(), birth: f.birth, city: f.city.trim(), bio: f.bio.trim() }
    if (member) setPath('members', data.members.map((m) => (m.id === user ? { ...m, name: f.name.trim(), photo: f.photo, profile: p } : m)))
    else setPath('settings', (st) => ({
      ...st,
      ...(user === 'p2' ? { name2: f.name.trim(), role2: f.role, role1: pairRole(f.role) } : { name1: f.name.trim(), role1: f.role, role2: pairRole(f.role) }),
      profiles: { ...st.profiles, [user]: { ...p, photo: f.photo } },
    }))
    toast('Profil disimpan')
  }
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle icon={UserRound}>Profil saya</CardTitle>
      <form onSubmit={submit} className="grid gap-4">
        <PhotoPicker who={user} value={f.photo} onChange={set('photo')} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama lengkap" req><input className="input" value={f.name} onChange={set('name')} /></Field>
          {isP ? <Field label="Peran"><select className="input" value={f.role} onChange={set('role')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
            : <Field label="Peran"><input className="input" value={f.role} disabled /></Field>}
          <Field label="Email"><input className="input opacity-70" value={session?.email ?? ''} disabled /></Field>
          <Field label="WhatsApp"><input type="tel" inputMode="tel" className="input" placeholder="08…" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Tanggal lahir"><input type="date" className="input" value={f.birth} onChange={set('birth')} /></Field>
          <Field label="Kota"><input className="input" placeholder="Mis. Bandung" value={f.city} onChange={set('city')} /></Field>
          <Field label="Tentang aku" className="sm:col-span-2"><textarea className="input min-h-20" maxLength={160} placeholder="Satu kalimat tentang dirimu" value={f.bio} onChange={set('bio')} /></Field>
        </div>
        <div className="flex justify-end"><Button type="submit" icon={Check}>Simpan profil</Button></div>
      </form>
    </Glass>
  )
}

/* ── Pernikahan ───────────────────────────────────────────────── */
function WeddingCard() {
  const { data, setPath, toast, user } = useStore()
  const s = data.settings
  const [date, time] = (s.weddingDate || 'T08:00').split('T')
  const r0 = user === 'p2' ? s.role2 : s.role1
  const myRole = ROLES.includes(r0) ? r0 : user === 'p2' ? 'Calon Istri' : 'Calon Suami'
  const [f, setF] = useState({ partner: (user === 'p2' ? s.name1 : s.name2 || s.partner?.name) || '', date: date || '', time: time || '08:00', akadVenue: s.akadVenue || '', resepsiVenue: s.resepsiVenue || '', mahar: s.mahar || '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    setPath('settings', (st) => ({ ...st, ...(user === 'p2' ? { name1: f.partner.trim() || st.name1 } : { name2: f.partner.trim() }),
      weddingDate: f.date ? `${f.date}T${f.time || '08:00'}` : '', akadVenue: f.akadVenue, resepsiVenue: f.resepsiVenue, mahar: f.mahar }))
    toast('Data pernikahan disimpan')
  }
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle img={IMG.premarital}>Pernikahan</CardTitle>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label={`Nama pasangan (${pairRole(myRole).toLowerCase()})`} className="sm:col-span-2"><input className="input" placeholder="Boleh diisi nanti" value={f.partner} onChange={set('partner')} /></Field>
        <Field label="Tanggal akad"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
        <Field label="Jam akad"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field>
        <Field label="Tempat akad"><input className="input" value={f.akadVenue} onChange={set('akadVenue')} /></Field>
        <Field label="Tempat resepsi"><input className="input" value={f.resepsiVenue} onChange={set('resepsiVenue')} /></Field>
        <Field label="Mahar" className="sm:col-span-2"><input className="input" placeholder="Mis. Seperangkat alat salat & emas 10 g" value={f.mahar} onChange={set('mahar')} /></Field>
        <div className="flex justify-end sm:col-span-2"><Button type="submit" icon={Check}>Simpan</Button></div>
      </form>
    </Glass>
  )
}

/* ── Keluarga ─────────────────────────────────────────────────── */
function FamilyCard() {
  const { data, setPath, toast } = useStore()
  const s = data.settings
  const ref = useRef(null)
  const [f, setF] = useState({ name: s.familyName || '', address: s.address || '', motto: s.motto || '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file?.type.startsWith('image/')) return
    try { const url = await shrink(file, 160); setPath('settings', (st) => ({ ...st, familyLogo: url })); toast('Logo keluarga diperbarui') } catch { toast('Gambar tidak bisa dibaca', 'warn') }
  }
  const submit = (e) => { e.preventDefault(); setPath('settings', (st) => ({ ...st, familyName: f.name.trim(), address: f.address.trim(), motto: f.motto.trim() })); toast('Data keluarga disimpan') }
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle img={IMG.home}>Keluarga</CardTitle>
      <form onSubmit={submit} className="grid gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => ref.current?.click()} className={cx('flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl', s.familyLogo ? '' : 'border-2 border-dashed border-rose/40 text-rose')}>
            {s.familyLogo ? <img src={s.familyLogo} alt="" className="h-full w-full object-cover" /> : <Camera size={18} />}
          </button>
          <div className="text-xs">
            <button type="button" onClick={() => ref.current?.click()} className="t-med cursor-pointer text-sm text-[#3E9C78] hover:underline">{s.familyLogo ? 'Ganti logo' : 'Unggah logo'}</button>
            {s.familyLogo && <button type="button" onClick={() => setPath('settings', (st) => ({ ...st, familyLogo: '' }))} className="ml-3 cursor-pointer text-rose-dark hover:underline">Hapus</button>}
            <p className="mt-0.5 opacity-60">Tampil di header Dashboard.</p>
          </div>
          <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
        </div>
        <Field label="Nama keluarga"><input className="input" placeholder={APP_NAME} value={f.name} onChange={set('name')} maxLength={40} /></Field>
        <Field label="Alamat rumah"><textarea className="input min-h-16" placeholder="Jalan, kota, kode pos" value={f.address} onChange={set('address')} /></Field>
        <Field label="Motto keluarga"><input className="input" placeholder="Mis. Sakinah, mawaddah, warahmah" value={f.motto} onChange={set('motto')} maxLength={80} /></Field>
        <div className="flex justify-end"><Button type="submit" icon={Check}>Simpan</Button></div>
      </form>
    </Glass>
  )
}

/* ── Preferensi ───────────────────────────────────────────────── */
function PrefsCard() {
  const { theme, toggleTheme } = useStore()
  const [lang, setLang] = useLang()
  const Seg = ({ items, value, onPick }) => (
    <div className="grid grid-cols-2 gap-1 rounded-xl border border-charcoal/10 bg-white p-1 dark:border-white/10 dark:bg-white/5">
      {items.map((it) => (
        <button key={it.id} type="button" onClick={() => onPick(it.id)} aria-pressed={value === it.id}
          className={cx('t-med flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs transition', value === it.id ? 'bg-[#62BE9A] text-white' : 'opacity-65 hover:opacity-100')}>
          {it.icon && <it.icon size={14} />}<span translate={it.raw ? 'no' : undefined}>{it.label}</span>
        </button>
      ))}
    </div>
  )
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle icon={Palette}>Preferensi</CardTitle>
      <div className="grid gap-3">
        <Field label="Bahasa"><Seg items={LANGS.map((l) => ({ id: l.id, label: l.name, icon: Globe, raw: true }))} value={lang} onPick={setLang} /></Field>
        <Field label="Tema"><Seg items={[{ id: 'light', label: 'Terang', icon: Sun }, { id: 'dark', label: 'Gelap', icon: Moon }]} value={theme} onPick={(t) => t !== theme && toggleTheme()} /></Field>
      </div>
    </Glass>
  )
}

/* ── Data & keamanan ──────────────────────────────────────────── */
function DataCard() {
  const { data, reset, restore, toast, signOut, me } = useStore()
  const [confirm, setConfirm] = useState(false)
  const ref = useRef(null)
  const backup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `family-hub-cadangan-${new Date().toISOString().slice(0, 10)}.json` })
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000)
    toast('Cadangan diunduh')
  }
  const load = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    try { restore(JSON.parse(await f.text())); toast('Data dipulihkan') } catch { toast('File cadangan tidak valid', 'warn') }
  }
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle icon={Database}>Data & akun</CardTitle>
      <div className="grid gap-2">
        {!me?.member && (
          <>
            <button type="button" onClick={backup} className="glass-strong flex cursor-pointer items-center gap-3 p-3 text-left hover:border-[#62BE9A]/50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#62BE9A]/12 text-[#3E9C78]"><Download size={16} /></span>
              <span className="min-w-0 flex-1"><span className="t-med block text-sm">Cadangkan data</span><span className="block truncate text-xs opacity-60">Unduh semua catatan (.json)</span></span>
            </button>
            <button type="button" onClick={() => ref.current?.click()} className="glass-strong flex cursor-pointer items-center gap-3 p-3 text-left hover:border-[#62BE9A]/50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFD3B6]/50 text-[#B5653A]"><Upload size={16} /></span>
              <span className="min-w-0 flex-1"><span className="t-med block text-sm">Pulihkan data</span><span className="block truncate text-xs opacity-60">Dari file cadangan</span></span>
            </button>
            <input ref={ref} type="file" accept="application/json,.json" hidden onChange={load} />
          </>
        )}
        <button type="button" onClick={signOut} className="glass-strong flex cursor-pointer items-center gap-3 p-3 text-left hover:border-rose/40">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-charcoal/5 dark:bg-white/10"><LogOut size={16} /></span>
          <span className="min-w-0 flex-1"><span className="t-med block text-sm">Keluar</span><span className="block truncate text-xs opacity-60">Akhiri sesi di perangkat ini</span></span>
        </button>
        {!me?.member && (confirm ? (
          <div className="rounded-xl bg-rose/8 p-3">
            <p className="text-xs text-rose-dark">Semua catatan di semua modul akan dihapus permanen.</p>
            <div className="mt-2 flex gap-2"><Button size="sm" icon={Trash2} onClick={() => { reset(); setConfirm(false) }}>Ya, hapus semuanya</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Batal</Button></div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="flex cursor-pointer items-center gap-3 rounded-xl p-3 text-left text-rose-dark hover:bg-rose/8">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose/10"><Trash2 size={16} /></span>
            <span className="min-w-0 flex-1"><span className="t-med block text-sm">Hapus semua data</span><span className="block truncate text-xs opacity-70">Tidak bisa dibatalkan</span></span>
          </button>
        ))}
      </div>
    </Glass>
  )
}

/* ── Akun baru: buat keluarga (kepala keluarga) atau gabung dengan kode ── */
export function JoinFamily() {
  const { session, signOut, joinWithCode, joinByCode, createMyFamily, cloud, family, setUser, toast, data } = useStore()
  const [code, setCode] = useState(() => {
    const q = new URLSearchParams(location.search).get('invite')
    let p = null; try { p = sessionStorage.getItem('fh-invite') } catch { /* abaikan */ }
    return (q || p || '').toUpperCase().slice(0, 6)
  })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const canCreate = cloud && family === null
  const run = async (kind, fn) => { setErr(''); setBusy(kind); try { await fn() } catch (er) { setErr(er.message) } finally { setBusy('') } }
  const join = (e) => {
    e.preventDefault()
    run('join', async () => {
      if (cloud) { await joinByCode(code); toast('Selamat bergabung') }
      else { const id = joinWithCode(code, session.email, session.name); setUser(id); toast(`Selamat bergabung di ${data?.settings.familyName?.trim() || APP_NAME}`) }
    })
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="t-bold text-[28px] leading-tight md:text-[32px]">Halo{session?.name ? `, ${session.name}` : ''} 👋</h1>
        <p className="mt-1.5 text-sm opacity-70">Akun <span className="t-med">{session?.email}</span> belum terhubung ke keluarga. Pilih salah satu:</p>
        {cloud && <p className="mt-2 text-sm opacity-70">Data keluarga baru mulai tersimpan dan tersinkron ke Supabase setelah Anda membuat keluarga atau berhasil bergabung dengan kode undangan.</p>}
        <div className={cx('mt-6 grid gap-4', canCreate && 'md:grid-cols-2')}>
          {canCreate && (
            <div className="glass flex flex-col p-5">
              <img src={IMG.home} alt="" className="h-14 w-14" />
              <h2 className="t-bold mt-3 text-lg">Buat keluarga baru</h2>
              <p className="mt-1 flex-1 text-sm opacity-70">Untuk kepala keluarga. Kamu menjadi pemilik, lalu mengundang pasangan dan anak.</p>
              <Button className="mt-4" icon={Crown} disabled={!!busy} onClick={() => run('create', async () => { await createMyFamily(); toast('Keluarga dibuat') })}>{busy === 'create' ? 'Membuat…' : 'Buat keluarga'}</Button>
            </div>
          )}
          <form onSubmit={join} className="glass flex flex-col p-5">
            <img src={IMG.guests} alt="" className="h-14 w-14" />
            <h2 className="t-bold mt-3 text-lg">Gabung dengan kode</h2>
            <p className="mt-1 text-sm opacity-70">Untuk pasangan, anak, atau keluarga yang diundang.</p>
            <input className="input t-bold mt-4 uppercase tracking-[0.3em]" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" aria-label="Kode undangan" />
            <Button type="submit" className="mt-3" variant={canCreate ? 'ghost' : 'primary'} icon={Send} disabled={code.trim().length < 4 || !!busy}>{busy === 'join' ? 'Menghubungkan…' : 'Gabung'}</Button>
          </form>
        </div>
        {err && <p role="alert" className="mt-4 rounded-xl bg-rose/10 px-3 py-2 text-sm text-rose-dark">{err}</p>}
        <button onClick={signOut} className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-xs opacity-60 hover:opacity-100"><LogOut size={13} /> Keluar dan pakai akun lain</button>
      </motion.div>
    </div>
  )
}

/* ── Halaman Profil ───────────────────────────────────────────── */
export default function SettingsPage() {
  const { session, me } = useStore()
  return (
    <div className="fit flex flex-col gap-4">
      <PageHeader img={STILL.pengaturan} icon={Settings} title="Profil" subtitle={`Masuk sebagai ${session?.email}`} />
      {!me?.member && <Workflow />}
      <div className="fit-fill grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="fit-scroll flex flex-col gap-4 pr-1">
          <MyProfile />
          <PrefsCard />
        </div>
        <div className="fit-scroll flex flex-col gap-4 pr-1">
          {!me?.member && <WeddingCard />}
          {!me?.member && <FamilyCard />}
          <DataCard />
        </div>
        {!me?.member && <div className="fit-scroll pr-1 md:col-span-2 xl:col-span-1"><Members /></div>}
      </div>
    </div>
  )
}

/** Alur singkat: buat akun → lengkapi profil → undang pasangan → undang anak */
function Workflow() {
  const { data } = useStore()
  const s = data.settings
  const steps = [
    { label: 'Akun pemilik dibuat', done: true },
    { label: 'Lengkapi profil', done: !!s.name1?.trim() && !!s.weddingDate },
    { label: 'Undang pasangan', done: !!s.partner?.code, joined: s.partner?.status === 'joined' },
    { label: 'Undang anak / keluarga', done: data.members.length > 0 },
  ]
  return (
    <ol className="grid shrink-0 grid-cols-2 gap-2 md:grid-cols-4" aria-label="Langkah menyiapkan keluarga">
      {steps.map((st, i) => (
        <li key={st.label} className={cx('flex min-w-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-xs', st.done ? 'bg-[#62BE9A]/12 text-[#3E9C78]' : 'glass-strong')}>
          <span className={cx('t-bold flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px]', st.done ? 'bg-[#62BE9A] text-white' : 'bg-rose/12 text-rose-dark')}>{st.done ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
          <span className="t-med truncate">{st.label}{st.joined ? ' · bergabung' : ''}</span>
        </li>
      ))}
    </ol>
  )
}

/* ── Anggota: pemilik, pasangan, anak & keluarga ─────────────── */
function Members() {
  const { data, setPath, toast, newCode, session, user } = useStore()
  const [edit, setEdit] = useState(null)
  const [invP, setInvP] = useState(false)
  const [sendTo, setSendTo] = useState(null)
  const family = data.settings.familyName?.trim() || APP_NAME
  const partner = data.settings.partner
  const save = (m) => {
    const fresh = !m.id
    const rec = fresh ? { ...m, id: 'm_' + Math.random().toString(36).slice(2, 8), code: newCode(), status: 'pending' } : m
    setPath('members', fresh ? [...data.members, rec] : data.members.map((x) => (x.id === m.id ? rec : x)), fresh ? `mengundang ${m.name}` : `memperbarui anggota ${m.name}`)
    toast(fresh ? 'Undangan dibuat' : 'Anggota disimpan'); setEdit(null)
    if (fresh) setSendTo({ name: rec.name, code: rec.code, email: rec.inviteEmail, phone: rec.invitePhone })
  }
  const del = (m) => { setPath('members', data.members.filter((x) => x.id !== m.id), `menghapus anggota ${m.name}`); toast('Anggota dihapus', 'delete'); setEdit(null) }
  const status = (st) => st === 'joined' ? <Pill color="#3E9C78"><Check size={11} /> Bergabung</Pill> : <Pill color="#D95F6B"><Clock size={11} /> Menunggu</Pill>
  const resend = (x) => setSendTo({ name: x.name, code: x.code, email: x.inviteEmail, phone: x.invitePhone })

  return (
    <Glass className="p-4 md:p-5">
      <CardTitle icon={Users} right={<Button size="sm" variant="ghost" icon={UserPlus} onClick={() => setEdit({ name: '', role: 'Anak', modules: ['kids', 'operations', 'faith', 'games', 'diary'], inviteEmail: '', invitePhone: '' })}>Undang</Button>}>Anggota keluarga</CardTitle>
      <ul className="space-y-2">
        <li className="glass-strong flex items-center gap-3 p-3">
          <Avatar who="p1" size={36} />
          <div className="min-w-0 flex-1"><p translate="no" className="t-med truncate text-sm">{USERS.p1.name} {user === 'p1' && <span className="opacity-50">(kamu)</span>}</p><p className="truncate text-xs opacity-65">{data.settings.ownerEmail || session?.email}</p></div>
          <Pill color="#D95F6B"><Crown size={11} /> Pemilik</Pill>
        </li>
        <li className="glass-strong p-3">
          <div className="flex items-center gap-3">
            <Avatar who="p2" size={36} />
            <div className="min-w-0 flex-1"><p translate="no" className="t-med truncate text-sm">{partner?.name || data.settings.name2 || 'Pasangan'}</p><p className="truncate text-xs opacity-65">{partner?.email || partner?.inviteEmail || partner?.invitePhone || USERS.p2.role}</p></div>
            {partner?.code ? status(partner.status) : <Button size="sm" icon={HeartHandshake} onClick={() => setInvP(true)}>Undang</Button>}
          </div>
          {partner?.code && partner.status !== 'joined' && (
            <div className="mt-2 flex items-center gap-3 text-[11px]">
              <button onClick={() => resend(partner)} className="t-med inline-flex cursor-pointer items-center gap-1 text-[#3E9C78] hover:underline"><Send size={12} /> Kirim undangan</button>
              <button onClick={() => { setPath('settings', (s) => ({ ...s, partner: null })); toast('Undangan dibatalkan', 'info') }} className="cursor-pointer text-rose-dark hover:underline">Batalkan</button>
            </div>
          )}
        </li>
        {data.members.map((m) => (
          <li key={m.id} className="glass-strong p-3">
            <button onClick={() => setEdit(m)} className="flex w-full cursor-pointer items-center gap-3 text-left">
              <Avatar who={m.id} size={36} />
              <div className="min-w-0 flex-1"><p translate="no" className="t-med truncate text-sm">{m.name}</p><p className="truncate text-xs opacity-65">{m.role} · {m.modules.length} modul</p></div>
              {status(m.status)}
            </button>
            {m.code && m.status !== 'joined' && (
              <button onClick={() => resend(m)} className="t-med mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#3E9C78] hover:underline"><Send size={12} /> Kirim undangan</button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 flex gap-2 text-[11px] leading-relaxed opacity-60"><ShieldCheck size={14} className="mt-px shrink-0" /> Undangan dikirim lewat aplikasi pilihanmu. Penerima mendaftar dengan tautan/kode; pasangan mendapat akses penuh, anggota lain hanya modul yang kamu pilih.</p>
      {invP && <PartnerInvite onClose={() => setInvP(false)} onCreated={(p) => { setInvP(false); setSendTo(p) }} />}
      {edit && <MemberForm initial={edit} onSave={save} onDelete={edit.id ? () => del(edit) : null} onClose={() => setEdit(null)} />}
      {sendTo && (
        <Modal img={IMG.guests} open onClose={() => setSendTo(null)} title="Kirim undangan" subtitle={`Untuk ${sendTo.name} · kode ${sendTo.code}`}>
          <div className="rounded-xl border border-charcoal/[0.06] bg-[#FBF8F6] p-3 text-xs leading-relaxed whitespace-pre-line dark:border-white/10 dark:bg-white/5">{inviteText(sendTo.name, sendTo.code, family)}</div>
          <p className="t-med mb-2 mt-4 text-xs text-[#6E5562] dark:text-white/70">Kirim lewat</p>
          <SendInvite {...sendTo} family={family} />
          <div className="mt-5 flex justify-end"><Button onClick={() => setSendTo(null)}>Selesai</Button></div>
        </Modal>
      )}
    </Glass>
  )
}

function PartnerInvite({ onClose, onCreated }) {
  const { data, setPath, toast, newCode } = useStore()
  const [f, setF] = useState({ name: data.settings.name2 || '', email: '', phone: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Isi nama pasangan', 'warn')
    const code = newCode()
    setPath('settings', (s) => ({ ...s, name2: s.name2 || f.name.trim(), partner: { name: f.name.trim(), code, status: 'pending', inviteEmail: f.email.trim(), invitePhone: f.phone.trim() } }), `mengundang pasangan ${f.name.trim()}`)
    toast('Undangan dibuat')
    onCreated({ name: f.name.trim(), code, email: f.email.trim(), phone: f.phone.trim() })
  }
  return (
    <Modal img={IMG.marriage} open onClose={onClose} title="Undang pasangan" subtitle="Akses penuh ke semua modul">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama pasangan" req className="sm:col-span-2"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Email"><input type="email" className="input" placeholder="nama@email.com" value={f.email} onChange={set('email')} /></Field>
        <Field label="WhatsApp"><input type="tel" inputMode="tel" className="input" placeholder="08…" value={f.phone} onChange={set('phone')} /></Field>
        <p className="text-xs opacity-65 sm:col-span-2">Setelah dibuat, pilih kirim lewat WhatsApp, Email, SMS, atau Telegram.</p>
        <FormActions onCancel={onClose} submitLabel="Buat & kirim" />
      </form>
    </Modal>
  )
}

function MemberForm({ initial, onSave, onDelete, onClose }) {
  const [f, setF] = useState({ inviteEmail: '', invitePhone: '', ...initial })
  const toggle = (id) => setF({ ...f, modules: f.modules.includes(id) ? f.modules.filter((x) => x !== id) : [...f.modules, id] })
  return (
    <Modal img={IMG.kids} open onClose={onClose} title={initial.id ? 'Ubah anggota' : 'Undang anggota'} subtitle="Akses hanya ke modul yang dipilih">
      <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) onSave(f) }} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama" req><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Peran"><select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{['Anak', 'Orang tua', 'Mertua', 'Saudara', 'Asisten rumah tangga', 'Lainnya'].map((r) => <option key={r}>{r}</option>)}</select></Field>
        <Field label="Email"><input type="email" className="input" placeholder="nama@email.com" value={f.inviteEmail} onChange={(e) => setF({ ...f, inviteEmail: e.target.value })} /></Field>
        <Field label="WhatsApp"><input type="tel" inputMode="tel" className="input" placeholder="08…" value={f.invitePhone} onChange={(e) => setF({ ...f, invitePhone: e.target.value })} /></Field>
        <Field label={`Modul yang boleh dibuka · ${f.modules.length}`} className="sm:col-span-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MODULES.map((m) => {
              const on = f.modules.includes(m.id)
              return (
                <button type="button" key={m.id} onClick={() => toggle(m.id)} aria-pressed={on}
                  className={cx('flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-2.5 text-left text-sm transition', on ? 'border-[#62BE9A]/60 bg-[#62BE9A]/10' : 'border-charcoal/10 bg-white hover:border-charcoal/20 dark:border-white/10 dark:bg-white/5')}>
                  <img src={m.icon} alt="" className="h-6 w-6 shrink-0" /><span className="min-w-0 flex-1 truncate">{m.short ?? m.name}</span>
                  {on && <Check size={14} className="shrink-0 text-[#3E9C78]" />}
                </button>
              )
            })}
          </div>
        </Field>
        <FormActions onCancel={onClose} onDelete={onDelete} submitLabel={initial.id ? 'Simpan' : 'Buat & kirim'} />
      </form>
    </Modal>
  )
}
