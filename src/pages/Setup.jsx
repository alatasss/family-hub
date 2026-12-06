import { useEffect, useRef, useState } from 'react'
import { stillOf } from '../lib/icons'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import {
  Settings, Trash2, Copy, UserPlus, Users, Crown, HeartHandshake, Send, KeyRound, LogOut, Check, Clock, UserRound, Camera,
  Mail, MessageCircle, MessageSquare, Share2, Link2, Download, Upload, Palette, Database, Sun, Moon, Globe, ShieldCheck, RefreshCw, UserMinus,
} from 'lucide-react'
import { useStore } from '../store/store'
import { Button, Field, Glass, PageHeader, Avatar, Modal, FormActions, Pill, CardTitle, Toggle } from '../components/ui'
import { approvalCfg, REVIEW_COLS, colInfo } from '../lib/approval'
import { APP_NAME, USERS } from '../data/constants'
import { MODULES } from '../data/modules'
import { cx } from '../lib/utils'
import { LANGS, useLang } from '../lib/i18n'

const roleOf = (who) => (who === 'p1' ? 'Kepala keluarga' : who === 'p2' ? 'Pasangan' : USERS[who]?.role || 'Anggota')
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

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
const inviteLink = (code) => `${location.origin}${location.pathname}?invite=${code}`
const inviteText = ({ name, code, expires_at: expires, partner }, family) =>
  `Assalamu'alaikum${name ? ` ${name}` : ''}, aku mengundangmu bergabung di ${family}${partner ? ' sebagai pasangan' : ''}.\n\n`
  + `1. Buka tautan ini: ${inviteLink(code)}\n2. Daftar akun (atau masuk jika sudah punya)\n3. Kode undangan: ${code}\n\n`
  + `Kode hanya bisa dipakai sekali${expires ? ` dan berlaku sampai ${fmtDate(expires)}` : ''}.`

/* ── Kirim undangan: WhatsApp, Email, SMS, Telegram, salin, bagikan ─ */
function SendInvite({ invite, family, compact }) {
  const { toast } = useStore()
  const { code, email, phone } = invite
  const text = inviteText(invite, family)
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
        <button type="button" onClick={() => ref.current?.click()} aria-label="Ganti foto" className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#62BE9A] text-white shadow ring-2 ring-white dark:ring-[#141417]"><Camera size={15} /></button>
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

/* ── Profil saya (tabel profiles di Supabase) ─────────────────── */
const EDU = ['', 'SD', 'SMP', 'SMA/SMK', 'D3', 'D4/S1', 'S2', 'S3']
const LOVE = ['', 'Kata-kata', 'Waktu bersama', 'Hadiah', 'Bantuan', 'Sentuhan']
const SIZES = ['', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const PROFILE_TABS = [
  { id: 'id', label: 'Identitas', keys: ['full_name', 'nickname', 'gender', 'birth_place', 'birth_date', 'occupation', 'company', 'education', 'bio'] },
  { id: 'contact', label: 'Kontak', keys: ['phone', 'phone_alt', 'instagram', 'city', 'address'] },
  { id: 'health', label: 'Kesehatan', keys: ['blood_type', 'rhesus', 'allergies', 'medical_notes', 'emergency_name', 'emergency_relation', 'emergency_phone'] },
  { id: 'pref', label: 'Preferensi', keys: ['hobbies', 'favorite_food', 'love_language', 'clothing_size', 'shoe_size'] },
]
const ALL_KEYS = PROFILE_TABS.flatMap((t) => t.keys)

function MyProfile() {
  const { data, toast, session, user, roster, saveMyProfile } = useStore()
  const s = data.settings
  const member = data.members.find((m) => m.id === user)
  const row = roster.profiles?.[session.uid] ?? {}
  const legacy = (member ? member.profile : s.profiles?.[user]) ?? {}
  const [tab, setTab] = useState('id')
  const [busy, setBusy] = useState(false)
  const [f, setF] = useState(() => ({
    ...Object.fromEntries(ALL_KEYS.map((k) => [k, row[k] ?? ''])),
    full_name: row.full_name || (member ? member.name : user === 'p2' ? s.name2 : s.name1) || session?.name || '',
    phone: row.phone || legacy.phone || '',
    birth_date: row.birth_date || legacy.birth || '',
    city: row.city || legacy.city || '',
    bio: row.bio || legacy.bio || '',
    avatar: row.avatar || (member ? member.photo : s.profiles?.[user]?.photo) || '',
  }))
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const filled = ALL_KEYS.filter((k) => String(f[k] ?? '').trim()).length
  const pct = Math.round((filled / ALL_KEYS.length) * 100)
  const submit = async (e) => {
    e.preventDefault()
    if (!f.full_name.trim()) { setTab('id'); return toast('Isi nama lengkap', 'warn') }
    setBusy(true)
    try { await saveMyProfile(f); toast('Profil disimpan') } catch (er) { toast(er.message, 'warn') } finally { setBusy(false) }
  }
  const inp = (k, props = {}) => <input className="input" value={f[k]} onChange={set(k)} {...props} />
  const sel = (k, opts, labels = {}) => <select className="input" value={f[k]} onChange={set(k)}>{opts.map((o) => <option key={o} value={o}>{labels[o] ?? (o || 'Pilih')}</option>)}</select>
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle icon={UserRound} right={<span className="t-med text-xs text-[#3E9C78]">{pct}% lengkap</span>}>Profil saya</CardTitle>
      <form onSubmit={submit} className="grid gap-4">
        <PhotoPicker who={user} value={f.avatar} onChange={set('avatar')} />
        <div className="h-1.5 overflow-hidden rounded-full bg-[#62BE9A]/12" aria-hidden="true"><div className="h-full rounded-full bg-[#62BE9A] transition-all" style={{ width: `${pct}%` }} /></div>
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-charcoal/10 bg-white p-1 dark:border-white/10 dark:bg-white/5" role="tablist">
          {PROFILE_TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cx('t-med h-8 cursor-pointer truncate rounded-lg px-1 text-xs transition', tab === t.id ? 'bg-[#62BE9A] text-white' : 'opacity-65 hover:opacity-100')}>{t.label}</button>
          ))}
        </div>
        {tab === 'id' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama lengkap" req>{inp('full_name', { autoComplete: 'name' })}</Field>
            <Field label="Nama panggilan">{inp('nickname', { placeholder: 'Mis. Ali' })}</Field>
            <Field label="Peran"><input className="input opacity-70" value={roleOf(user)} disabled /></Field>
            <Field label="Email"><input className="input opacity-70" value={session?.email ?? ''} disabled /></Field>
            <Field label="Jenis kelamin">{sel('gender', ['', 'L', 'P'], { L: 'Laki-laki', P: 'Perempuan' })}</Field>
            <Field label="Pendidikan terakhir">{sel('education', EDU)}</Field>
            <Field label="Tempat lahir">{inp('birth_place', { placeholder: 'Mis. Bandung' })}</Field>
            <Field label="Tanggal lahir">{inp('birth_date', { type: 'date' })}</Field>
            <Field label="Pekerjaan">{inp('occupation', { placeholder: 'Mis. Guru' })}</Field>
            <Field label="Instansi / perusahaan">{inp('company')}</Field>
            <Field label="Tentang aku" className="sm:col-span-2"><textarea className="input min-h-20" maxLength={200} placeholder="Satu-dua kalimat tentang dirimu" value={f.bio} onChange={set('bio')} /></Field>
          </div>
        )}
        {tab === 'contact' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="WhatsApp">{inp('phone', { type: 'tel', inputMode: 'tel', placeholder: '08…' })}</Field>
            <Field label="Nomor lain">{inp('phone_alt', { type: 'tel', inputMode: 'tel', placeholder: 'Opsional' })}</Field>
            <Field label="Instagram">{inp('instagram', { placeholder: '@nama' })}</Field>
            <Field label="Kota">{inp('city', { placeholder: 'Mis. Bandung' })}</Field>
            <Field label="Alamat" className="sm:col-span-2"><textarea className="input min-h-16" placeholder="Jalan, kota, kode pos" value={f.address} onChange={set('address')} /></Field>
          </div>
        )}
        {tab === 'health' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Golongan darah">{sel('blood_type', ['', 'A', 'B', 'AB', 'O'])}</Field>
            <Field label="Rhesus">{sel('rhesus', ['', '+', '-'], { '+': 'Positif (+)', '-': 'Negatif (−)' })}</Field>
            <Field label="Alergi" className="sm:col-span-2">{inp('allergies', { placeholder: 'Mis. udang, debu, penisilin' })}</Field>
            <Field label="Catatan medis" className="sm:col-span-2"><textarea className="input min-h-16" placeholder="Penyakit bawaan, obat rutin…" value={f.medical_notes} onChange={set('medical_notes')} /></Field>
            <p className="t-med -mb-1 text-xs text-[#6E5562] sm:col-span-2 dark:text-white/70">Kontak darurat</p>
            <Field label="Nama">{inp('emergency_name')}</Field>
            <Field label="Hubungan">{inp('emergency_relation', { placeholder: 'Mis. Ibu' })}</Field>
            <Field label="Nomor" className="sm:col-span-2">{inp('emergency_phone', { type: 'tel', inputMode: 'tel', placeholder: '08…' })}</Field>
          </div>
        )}
        {tab === 'pref' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Hobi" className="sm:col-span-2">{inp('hobbies', { placeholder: 'Mis. membaca, bersepeda' })}</Field>
            <Field label="Makanan favorit">{inp('favorite_food')}</Field>
            <Field label="Bahasa cinta">{sel('love_language', LOVE)}</Field>
            <Field label="Ukuran baju">{sel('clothing_size', SIZES)}</Field>
            <Field label="Ukuran sepatu">{inp('shoe_size', { inputMode: 'numeric', placeholder: 'Mis. 42' })}</Field>
          </div>
        )}
        <p className="flex gap-2 text-[11px] leading-relaxed opacity-60"><ShieldCheck size={14} className="mt-px shrink-0" /> Hanya anggota keluargamu yang bisa melihat profil ini.</p>
        <div className="flex justify-end"><Button type="submit" icon={Check} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan profil'}</Button></div>
      </form>
    </Glass>
  )
}

/* ── Lihat profil anggota lain (hanya baca) ─────────────────────── */
function ProfileView({ who, row, email, onClose }) {
  const items = [
    ['Nama panggilan', row.nickname], ['Jenis kelamin', { L: 'Laki-laki', P: 'Perempuan' }[row.gender]],
    ['Lahir', [row.birth_place, row.birth_date && fmtDate(row.birth_date)].filter(Boolean).join(', ')],
    ['Pekerjaan', [row.occupation, row.company].filter(Boolean).join(' · ')], ['Pendidikan', row.education],
    ['Email', email], ['WhatsApp', row.phone], ['Nomor lain', row.phone_alt], ['Instagram', row.instagram], ['Kota', row.city], ['Alamat', row.address],
    ['Golongan darah', row.blood_type && `${row.blood_type}${row.rhesus || ''}`], ['Alergi', row.allergies], ['Catatan medis', row.medical_notes],
    ['Kontak darurat', [row.emergency_name, row.emergency_relation && `(${row.emergency_relation})`, row.emergency_phone].filter(Boolean).join(' ')],
    ['Hobi', row.hobbies], ['Makanan favorit', row.favorite_food], ['Bahasa cinta', row.love_language],
    ['Ukuran baju / sepatu', [row.clothing_size, row.shoe_size].filter(Boolean).join(' / ')],
  ].filter(([, v]) => v)
  return (
    <Modal open onClose={onClose} img={IMG.marriage} title={row.full_name || USERS[who]?.name} subtitle={roleOf(who)}>
      <div className="flex items-start gap-4">
        {row.avatar ? <img src={row.avatar} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" /> : <Avatar who={who} size={64} />}
        <p className="text-sm leading-relaxed opacity-80">{row.bio || 'Belum menulis tentang dirinya.'}</p>
      </div>
      <dl className="mt-4 grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
        {items.map(([k, v]) => (
          <div key={k} className="min-w-0"><dt className="text-[11px] opacity-55">{k}</dt><dd translate="no" className="t-med break-words text-sm">{v}</dd></div>
        ))}
      </dl>
      {!items.length && <p className="mt-4 text-sm opacity-60">Profil belum diisi.</p>}
      <div className="mt-5 flex justify-end"><Button onClick={onClose}>Tutup</Button></div>
    </Modal>
  )
}

/* ── Data pernikahan (dipakai di modul Pra-nikah) ───────────────── */
export function WeddingForm({ onDone }) {
  const { data, setPath, toast, user } = useStore()
  const s = data.settings
  const [date, time] = (s.weddingDate || 'T08:00').split('T')
  const [f, setF] = useState({ partner: (user === 'p2' ? s.name1 : s.name2) || '', date: date || '', time: time || '08:00', akadVenue: s.akadVenue || '', resepsiVenue: s.resepsiVenue || '', mahar: s.mahar || '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    setPath('settings', (st) => ({ ...st, ...(user === 'p2' ? { name1: f.partner.trim() || st.name1 } : { name2: f.partner.trim() || st.name2 }),
      weddingDate: f.date ? `${f.date}T${f.time || '08:00'}` : '', akadVenue: f.akadVenue.trim(), resepsiVenue: f.resepsiVenue.trim(), mahar: f.mahar.trim() }), 'memperbarui data pernikahan')
    toast('Data pernikahan disimpan')
    onDone?.()
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label="Nama pasangan" className="sm:col-span-2"><input className="input" placeholder="Boleh diisi nanti" value={f.partner} onChange={set('partner')} /></Field>
      <Field label="Tanggal akad"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
      <Field label="Jam akad"><input type="time" className="input" value={f.time} onChange={set('time')} /></Field>
      <Field label="Tempat akad"><input className="input" value={f.akadVenue} onChange={set('akadVenue')} /></Field>
      <Field label="Tempat resepsi"><input className="input" value={f.resepsiVenue} onChange={set('resepsiVenue')} /></Field>
      <Field label="Mahar" className="sm:col-span-2"><input className="input" placeholder="Mis. Seperangkat alat salat & emas 10 g" value={f.mahar} onChange={set('mahar')} /></Field>
      <FormActions onCancel={onDone} submitLabel="Simpan" />
    </form>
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
const pendingCode = () => {
  const q = new URLSearchParams(location.search).get('invite')
  let p = null; try { p = sessionStorage.getItem('fh-invite') } catch { /* abaikan */ }
  return (q || p || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
}
export function JoinFamily() {
  const { session, signOut, joinByCode, createMyFamily, toast } = useStore()
  const [code, setCode] = useState(pendingCode)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const auto = useRef(false)
  const run = async (kind, fn) => { setErr(''); setBusy(kind); try { await fn() } catch (er) { setErr(er.message) } finally { setBusy('') } }
  const doJoin = (c) => run('join', async () => {
    const inv = await joinByCode(c)
    toast(inv.profile === 'p2' ? 'Selamat bergabung sebagai pasangan' : 'Selamat bergabung')
  })
  // Datang dari tautan undangan: langsung gabung tanpa perlu klik
  useEffect(() => {
    if (auto.current || code.length !== 6) return
    auto.current = true
    doJoin(code)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const join = (e) => { e.preventDefault(); doJoin(code) }
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="t-bold text-[28px] leading-tight md:text-[32px]">Halo{session?.name ? `, ${session.name}` : ''} 👋</h1>
        <p className="mt-1.5 text-sm opacity-70">Akun <span translate="no" className="t-med">{session?.email}</span> belum terhubung ke keluarga. Pilih salah satu:</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="glass flex flex-col p-5">
            <img src={IMG.home} alt="" className="h-14 w-14" />
            <h2 className="t-bold mt-3 text-lg">Buat keluarga baru</h2>
            <p className="mt-1 flex-1 text-sm opacity-70">Untuk kepala keluarga. Kamu menjadi pemilik, lalu mengundang pasangan dan anak.</p>
            <Button className="mt-4" variant="ghost" icon={Crown} disabled={!!busy} onClick={() => run('create', async () => { await createMyFamily(); toast('Keluarga dibuat') })}>{busy === 'create' ? 'Membuat…' : 'Buat keluarga'}</Button>
          </div>
          <form onSubmit={join} className="glass flex flex-col p-5">
            <img src={IMG.guests} alt="" className="h-14 w-14" />
            <h2 className="t-bold mt-3 text-lg">Gabung dengan kode</h2>
            <p className="mt-1 text-sm opacity-70">Untuk pasangan, anak, atau keluarga yang diundang.</p>
            <input className="input t-bold mt-4 uppercase tracking-[0.3em]" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="ABC234" aria-label="Kode undangan" autoComplete="off" />
            <Button type="submit" className="mt-3" icon={Send} disabled={code.length !== 6 || !!busy}>{busy === 'join' ? 'Menghubungkan…' : 'Gabung'}</Button>
          </form>
        </div>
        {err && <p role="alert" className="mt-4 rounded-xl bg-rose/10 px-3 py-2 text-sm text-rose-dark">{err}</p>}
        <button onClick={signOut} className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-xs opacity-60 hover:opacity-100"><LogOut size={13} /> Keluar dan pakai akun lain</button>
      </motion.div>
    </div>
  )
}

/* ── Aturan persetujuan bersama ──────────────────────────────── */
function ApprovalCard() {
  const { data, setPath, toast, user } = useStore()
  const cfg = approvalCfg(data.settings)
  const [f, setF] = useState({ enabled: cfg.enabled, threshold: String(cfg.threshold || ''), cols: cfg.cols })
  const options = REVIEW_COLS.map((c) => ({ id: c, label: colInfo(c).title }))
  const toggle = (id) => setF({ ...f, cols: f.cols.includes(id) ? f.cols.filter((x) => x !== id) : [...f.cols, id] })
  const submit = (e) => {
    e.preventDefault()
    setPath('settings', (st) => ({ ...st, approval: { enabled: f.enabled, threshold: Number(f.threshold) || 0, cols: f.cols } }), 'memperbarui aturan persetujuan')
    toast('Aturan persetujuan disimpan')
  }
  return (
    <Glass className="shrink-0 p-4 md:p-5">
      <CardTitle icon={ShieldCheck}>Aturan persetujuan</CardTitle>
      <form onSubmit={submit} className="grid gap-3">
        <p className="text-xs leading-relaxed opacity-70">Hal penting baru berlaku setelah disetujui pasangan. Pasangan bisa menyetujui, meminta revisi, atau menolak; pengaju bisa mengedit atau membatalkan. Semua aktivitas lain tetap tercatat di Kabar.</p>
        <Toggle checked={f.enabled} onChange={(b) => setF({ ...f, enabled: b })} label="Wajib persetujuan" on="Persetujuan aktif" off="Persetujuan nonaktif" />
        {f.enabled && <>
          <Field label="Butuh persetujuan jika nominal ≥" hint="Kosongkan atau 0 untuk menonaktifkan batas nominal.">
            <div className="relative"><span className="t-med pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A6A78]">Rp</span>
              <input type="number" inputMode="numeric" min="0" className="input !pl-11" value={f.threshold} onChange={(e) => setF({ ...f, threshold: e.target.value })} /></div>
          </Field>
          <Field label={`Selalu butuh persetujuan · ${f.cols.length}`}>
            <div className="flex flex-wrap gap-1.5">
              {options.map((o) => {
                const on = f.cols.includes(o.id)
                return <button key={o.id} type="button" aria-pressed={on} onClick={() => toggle(o.id)}
                  className={cx('t-med inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs transition', on ? 'border-[#62BE9A] bg-[#62BE9A]/12 text-[#287A5A]' : 'border-charcoal/10 opacity-70 hover:opacity-100 dark:border-white/15')}>
                  {on && <Check size={12} />}{o.label}</button>
              })}
            </div>
          </Field>
        </>}
        {user !== 'p1' && user !== 'p2' ? null : <div className="flex justify-end"><Button type="submit" icon={Check}>Simpan</Button></div>}
      </form>
    </Glass>
  )
}

/* ── Halaman Profil ───────────────────────────────────────────── */
export default function SettingsPage() {
  const { session, me } = useStore()
  const parent = !me?.member
  return (
    <div className="fit flex flex-col gap-4">
      <PageHeader img={STILL.pengaturan} icon={Settings} title="Profil" subtitle={`Masuk sebagai ${session?.email}`} />
      {parent && <Workflow />}
      <div className="fit-fill grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="fit-scroll flex flex-col gap-4 pr-1">
          <MyProfile />
        </div>
        <div className="fit-scroll flex flex-col gap-4 pr-1">
          {parent && <FamilyCard />}
          {parent && <ApprovalCard />}
          <PrefsCard />
          <DataCard />
        </div>
        <div className="fit-scroll pr-1 md:col-span-2 xl:col-span-1"><Members /></div>
      </div>
    </div>
  )
}

/** Alur singkat: buat keluarga → lengkapi profil → undang pasangan → undang anak */
function Workflow() {
  const { data, roster, session } = useStore()
  const joined = (p) => roster.members.some((m) => m.profile === p)
  const invited = (p) => roster.invites.some((i) => i.profile === p)
  const mine = roster.profiles?.[session.uid]
  const steps = [
    { label: 'Keluarga dibuat', done: true },
    { label: 'Lengkapi profil', done: !!mine?.full_name && !!mine?.phone },
    { label: joined('p2') ? 'Pasangan bergabung' : invited('p2') ? 'Menunggu pasangan' : 'Undang pasangan', done: joined('p2') },
    { label: 'Undang anak / keluarga', done: data.members.length > 0 },
  ]
  return (
    <ol className="grid shrink-0 grid-cols-2 gap-2 md:grid-cols-4" aria-label="Langkah menyiapkan keluarga">
      {steps.map((st, i) => (
        <li key={i} className={cx('flex min-w-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-xs', st.done ? 'bg-[#62BE9A]/12 text-[#3E9C78]' : 'glass-strong')}>
          <span className={cx('t-bold flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px]', st.done ? 'bg-[#62BE9A] text-white' : 'bg-rose/12 text-rose-dark')}>{st.done ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
          <span className="t-med truncate">{st.label}</span>
        </li>
      ))}
    </ol>
  )
}

/* ── Anggota: kepala keluarga, pasangan, anak & keluarga ──────────
   Status diambil dari Supabase: family_members (sudah bergabung) dan family_invites (menunggu). */
function Members() {
  const { data, toast, user, roster, invitePartner, inviteMember, reinvite, cancelInvite, removeFamilyMember, setPath } = useStore()
  const [edit, setEdit] = useState(null)
  const [invP, setInvP] = useState(false)
  const [sendTo, setSendTo] = useState(null)
  const [view, setView] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState('')
  const parent = user === 'p1' || user === 'p2'
  const family = data.settings.familyName?.trim() || APP_NAME
  const joinedOf = (p) => roster.members.find((m) => m.profile === p)
  const inviteOf = (p) => roster.invites.find((i) => i.profile === p)
  const act = async (key, fn) => { setBusy(key); try { return await fn() } catch (e) { toast(e.message, 'warn') } finally { setBusy('') } }
  const open = (who, inv) => setSendTo({ ...inv, partner: who === 'p2' })

  const saveMember = (m) => act('member', async () => {
    if (m.id) {
      setPath('members', data.members.map((x) => (x.id === m.id ? { ...x, name: m.name.trim(), role: m.role, modules: m.modules, inviteEmail: m.inviteEmail, invitePhone: m.invitePhone } : x)), `memperbarui anggota ${m.name}`)
      toast('Anggota disimpan'); setEdit(null); return
    }
    const inv = await inviteMember({ name: m.name, role: m.role, modules: m.modules, email: m.inviteEmail, phone: m.invitePhone })
    toast('Undangan dibuat'); setEdit(null); open(null, inv)
  })
  const remove = (who) => act('rm-' + who, async () => {
    await removeFamilyMember(who)
    toast(joinedOf(who) ? 'Anggota dikeluarkan' : 'Anggota dihapus', 'delete'); setConfirm(null); setEdit(null)
  })

  const Status = ({ who }) => {
    const j = joinedOf(who)
    const inv = inviteOf(who)
    if (j) return <Pill color="#3E9C78"><Check size={11} /> Bergabung</Pill>
    if (inv) return <Pill color="#D95F6B"><Clock size={11} /> Menunggu</Pill>
    return parent ? <Pill color="#8A6A78">Belum diundang</Pill> : null
  }
  const Actions = ({ who }) => {
    if (!parent || who === 'p1' || who === user) return null
    const j = joinedOf(who)
    const inv = inviteOf(who)
    const partnerByP2 = who === 'p2' && user !== 'p1'
    if (partnerByP2) return null
    if (confirm === who) return (
      <div className="mt-2 rounded-xl bg-rose/8 p-2.5 text-[11px]">
        <p className="text-rose-dark">{j ? 'Akses akun ini ke keluarga akan dicabut.' : 'Anggota dan undangannya akan dihapus.'}</p>
        <div className="mt-2 flex gap-2"><Button size="sm" icon={UserMinus} disabled={!!busy} onClick={() => remove(who)}>{j ? 'Ya, keluarkan' : 'Ya, hapus'}</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(null)}>Batal</Button></div>
      </div>
    )
    const link = 't-med inline-flex cursor-pointer items-center gap-1 hover:underline disabled:opacity-50'
    return (
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        {inv && <span className="opacity-60">Kode <b translate="no" className="tracking-widest">{inv.code}</b> · s.d. {fmtDate(inv.expires_at)}</span>}
        {inv && <button type="button" onClick={() => open(who, inv)} className={cx(link, 'text-[#3E9C78]')}><Send size={12} /> Kirim</button>}
        {!j && (who !== 'p2' || inv) && <button type="button" disabled={!!busy} onClick={() => act('re-' + who, async () => { const n = await reinvite(who); toast('Kode baru dibuat'); open(who, n) })} className={cx(link, 'text-[#3E9C78]')}><RefreshCw size={12} /> {inv ? 'Kode baru' : 'Undang lagi'}</button>}
        {inv && <button type="button" disabled={!!busy} onClick={() => act('cx-' + who, async () => { await cancelInvite(who); toast('Undangan dibatalkan', 'info') })} className={cx(link, 'text-rose-dark')}>Batalkan</button>}
        {(j || who.startsWith('m_')) && <button type="button" onClick={() => setConfirm(who)} className={cx(link, 'text-rose-dark')}><UserMinus size={12} /> {j ? 'Keluarkan' : 'Hapus'}</button>}
      </div>
    )
  }
  const Row = ({ who, name, sub, badge, onEdit }) => {
    const j = joinedOf(who)
    const row = j ? roster.profiles?.[j.user_id] : null
    return (
      <li className="glass-strong p-3">
        <div className="flex items-center gap-3">
          <button type="button" disabled={!j} onClick={() => setView({ who, row: row ?? {}, email: j?.email })} title={j ? 'Lihat profil' : undefined} className="shrink-0 cursor-pointer disabled:cursor-default">
            {row?.avatar ? <img src={row.avatar} alt="" className="h-9 w-9 rounded-full object-cover" /> : <Avatar who={who} size={36} />}
          </button>
          <button type="button" disabled={!onEdit} onClick={onEdit} className="min-w-0 flex-1 cursor-pointer text-left disabled:cursor-default">
            <p translate="no" className="t-med truncate text-sm">{row?.full_name || name} {who === user && <span className="opacity-50">(kamu)</span>}</p>
            <p className="truncate text-xs opacity-65">{j?.email || sub}</p>
          </button>
          {badge ?? <Status who={who} />}
        </div>
        <Actions who={who} />
      </li>
    )
  }
  const pj = joinedOf('p2')
  const pinv = inviteOf('p2')

  return (
    <Glass className="p-4 md:p-5">
      <CardTitle icon={Users} right={parent && <Button size="sm" variant="ghost" icon={UserPlus} onClick={() => setEdit({ name: '', role: 'Anak', modules: ['kids', 'operations', 'faith', 'games', 'diary'], inviteEmail: '', invitePhone: '' })}>Undang</Button>}>Anggota keluarga</CardTitle>
      <ul className="space-y-2">
        <Row who="p1" name={USERS.p1.name} sub="Kepala keluarga" badge={<Pill color="#D95F6B"><Crown size={11} /> Kepala keluarga</Pill>} />
        <Row who="p2" name={data.settings.name2 || 'Pasangan'} sub={pinv ? pinv.email || pinv.phone || 'Pasangan' : 'Pasangan · akses penuh'}
          badge={!pj && !pinv && user === 'p1' ? <Button size="sm" icon={HeartHandshake} onClick={() => setInvP(true)}>Undang</Button> : undefined} />
        {data.members.map((m) => (
          <Row key={m.id} who={m.id} name={m.name} sub={`${m.role} · ${m.modules.length} modul`} onEdit={parent ? () => setEdit(m) : undefined} />
        ))}
      </ul>
      <p className="mt-3 flex gap-2 text-[11px] leading-relaxed opacity-60"><ShieldCheck size={14} className="mt-px shrink-0" /> Kode undangan dibuat server, hanya bisa dipakai sekali, dan berlaku 14 hari. Pasangan mendapat akses penuh; anggota lain hanya modul yang dipilih.</p>
      {invP && <PartnerInvite busy={busy === 'partner'} onClose={() => setInvP(false)} onSubmit={(f) => act('partner', async () => { const inv = await invitePartner(f); toast('Undangan dibuat'); setInvP(false); open('p2', inv) })} />}
      {edit && <MemberForm initial={edit} busy={busy === 'member'} onSave={saveMember} onDelete={edit.id ? () => { setEdit(null); setConfirm(edit.id) } : null} onClose={() => setEdit(null)} />}
      {view && <ProfileView {...view} onClose={() => setView(null)} />}
      {sendTo && (
        <Modal img={IMG.guests} open onClose={() => setSendTo(null)} title={sendTo.partner ? 'Kirim undangan ke pasangan' : 'Kirim undangan'} subtitle={`${sendTo.name ? `${sendTo.name} · ` : ''}kode ${sendTo.code}`}>
          <div className="rounded-xl border border-charcoal/[0.06] bg-[#FBF8F6] p-3 text-xs leading-relaxed whitespace-pre-line dark:border-white/10 dark:bg-white/5">{inviteText(sendTo, family)}</div>
          <p className="t-med mb-2 mt-4 text-xs text-[#6E5562] dark:text-white/70">Kirim lewat</p>
          <SendInvite invite={sendTo} family={family} />
          <div className="mt-5 flex justify-end"><Button onClick={() => setSendTo(null)}>Selesai</Button></div>
        </Modal>
      )}
    </Glass>
  )
}

function PartnerInvite({ onClose, onSubmit, busy }) {
  const { data, toast } = useStore()
  const [f, setF] = useState({ name: data.settings.name2 || '', email: '', phone: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Isi nama pasangan', 'warn')
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return toast('Format email belum benar', 'warn')
    onSubmit({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() })
  }
  return (
    <Modal img={IMG.marriage} open onClose={onClose} title="Undang pasangan" subtitle="Akses penuh ke semua modul">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama pasangan" req className="sm:col-span-2"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Email"><input type="email" className="input" placeholder="nama@email.com" value={f.email} onChange={set('email')} /></Field>
        <Field label="WhatsApp"><input type="tel" inputMode="tel" className="input" placeholder="08…" value={f.phone} onChange={set('phone')} /></Field>
        <p className="text-xs opacity-65 sm:col-span-2">Setelah kode dibuat, kirim lewat WhatsApp, Email, SMS, atau Telegram.</p>
        <FormActions onCancel={onClose} submitLabel={busy ? 'Membuat…' : 'Buat & kirim'} />
      </form>
    </Modal>
  )
}

function MemberForm({ initial, onSave, onDelete, onClose, busy }) {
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
                  <img src={stillOf(m.icon)} alt="" className="h-6 w-6 shrink-0" /><span className="min-w-0 flex-1 truncate">{m.short ?? m.name}</span>
                  {on && <Check size={14} className="shrink-0 text-[#3E9C78]" />}
                </button>
              )
            })}
          </div>
        </Field>
        <FormActions onCancel={onClose} onDelete={onDelete} submitLabel={busy ? 'Menyimpan…' : initial.id ? 'Simpan' : 'Buat & kirim'} />
      </form>
    </Modal>
  )
}
