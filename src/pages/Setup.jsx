/* Lembar pengaturan yang dibuka dari tab Akun: profil, anggota, keluarga, aturan persetujuan, dan cadangan data.
 * Juga berisi SendInvite (dipakai penyiapan) dan WeddingForm (dipakai modul Pra-nikah). */
import { useRef, useState } from 'react'
import {
  Trash2, Copy, UserPlus, Send, Check, Camera, Phone,
  Mail, MessageCircle, MessageSquare, Share2, Link2, Download, Upload, RefreshCw, UserMinus, X, SlidersHorizontal,
} from 'lucide-react'
import { useStore } from '../store/store'
import { Button, Field, Avatar, Modal, FormActions, Pill, MoneyInput } from '../components/ui'
import { Cell, Group, QuickActions, Switch } from '../components/ios'
import { approvalCfg, REVIEW_COLS, colInfo } from '../lib/approval'
import { APP_NAME, USERS } from '../data/constants'
import { MODULES } from '../data/modules'
import { IMG } from '../data/illus'
import { cx } from '../lib/utils'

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
export function SendInvite({ invite, family }) {
  const { toast } = useStore()
  const { code, email, phone } = invite
  const text = inviteText(invite, family)
  const subject = `Undangan bergabung di ${family}`
  const copy = async (v, msg) => { try { await navigator.clipboard.writeText(v); toast(msg) } catch { toast('Salin manual: ' + v, 'info') } }
  const share = async () => { try { await navigator.share({ title: subject, text }) } catch { /* dibatalkan */ } }
  const ch = [
    { id: 'wa', label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`, main: true },
    { id: 'mail', label: 'Email', icon: Mail, href: `mailto:${email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` },
    { id: 'sms', label: 'SMS', icon: MessageSquare, href: `sms:${phone || ''}?&body=${encodeURIComponent(text)}` },
    { id: 'tg', label: 'Telegram', icon: Send, href: `https://t.me/share/url?url=${encodeURIComponent(inviteLink(code))}&text=${encodeURIComponent(text)}` },
  ]
  const small = 't-med flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--fill)] px-3 text-[15px] text-rose-dark transition active:scale-95'
  return (
    <div className="grid gap-2">
      <button type="button" onClick={() => copy(code, 'Kode undangan disalin')} title="Salin kode" className="flex h-[60px] w-full cursor-pointer items-center justify-between gap-3 rounded-[18px] bg-[var(--fill)] pl-5 pr-4 transition active:scale-[.98]">
        <span translate="no" className="t-bold text-[22px] tabular-nums !tracking-[0.16em]">{code}</span><Copy size={19} className="text-rose-dark" aria-hidden="true" />
      </button>
      <div className="grid grid-cols-4 gap-2">
        {ch.map((c) => (
          <a key={c.id} href={c.href} target={c.id === 'mail' || c.id === 'sms' ? undefined : '_blank'} rel="noopener noreferrer"
            className={cx('flex min-w-0 flex-col items-center gap-1 rounded-[18px] px-1 py-3 text-[13px] transition active:scale-95', c.main ? 'bg-[var(--solid)] text-white' : 'bg-[var(--fill)] text-rose-dark')}>
            <c.icon size={22} strokeWidth={1.9} aria-hidden="true" /><span className="max-w-full truncate">{c.label}</span>
          </a>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => copy(inviteLink(code), 'Tautan undangan disalin')} className={small}><Link2 size={17} aria-hidden="true" />Salin tautan</button>
        {typeof navigator !== 'undefined' && navigator.share && <button type="button" onClick={share} className={small}><Share2 size={17} aria-hidden="true" />Bagikan</button>}
      </div>
    </div>
  )
}

/** Gambar yang disentuh untuk diganti, di tengah lembar (foto profil & logo keluarga) */
function PicturePicker({ value, onChange, size = 256, square, empty, labels }) {
  const { toast } = useStore()
  const ref = useRef(null)
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('Pilih file gambar', 'warn')
    try { onChange(await shrink(f, size)) } catch { toast('Gambar tidak bisa dibaca', 'warn') }
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <button type="button" onClick={() => ref.current?.click()} aria-label={value ? labels[0] : labels[1]} className="relative cursor-pointer transition active:scale-95">
        {value ? <img src={value} alt="" className={cx('h-24 w-24 object-cover', square ? 'rounded-[24px]' : 'rounded-full')} /> : empty}
        <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--solid)] text-white ring-[3px] ring-[var(--sheet)]"><Camera size={17} aria-hidden="true" /></span>
      </button>
      {value && <button type="button" onClick={() => onChange('')} className="h-9 cursor-pointer px-3 text-[15px] text-blush-dark">Hapus</button>}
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

function ProfileForm({ onDone }) {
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
    try { await saveMyProfile(f); toast('Profil disimpan'); onDone() } catch (er) { toast(er.message, 'warn') } finally { setBusy(false) }
  }
  const inp = (k, props = {}) => <input className="input" value={f[k]} onChange={set(k)} {...props} />
  const sel = (k, opts, labels = {}) => <select className="input" value={f[k]} onChange={set(k)}>{opts.map((o) => <option key={o} value={o}>{labels[o] ?? (o || 'Pilih')}</option>)}</select>
  return (
    <form onSubmit={submit} className="grid gap-4">
      <PicturePicker value={f.avatar} onChange={set('avatar')} empty={<Avatar who={user} size={96} ring={false} />} labels={['Ganti foto', 'Unggah foto']} />
      <div>
        <p className="mb-1.5 flex justify-between px-1 text-[13px] text-[var(--label2)]"><span>Kelengkapan profil</span><span className="tabular-nums">{pct}%</span></p>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--fill)]" aria-hidden="true"><div className="h-full rounded-full bg-[var(--solid)] transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="flex" role="tablist" aria-label="Bagian profil">
        {PROFILE_TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className="t-med h-9 min-w-0 flex-1 cursor-pointer truncate px-1 text-sm">{t.label}</button>)}
      </div>
      {tab === 'id' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama lengkap" req>{inp('full_name', { autoComplete: 'name' })}</Field>
          <Field label="Nama panggilan">{inp('nickname', { placeholder: 'Mis. Ali' })}</Field>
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
          <p className="t-bold -mb-1 mt-2 text-[17px] sm:col-span-2">Kontak darurat</p>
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
      <p className="px-1 text-center text-[13px] leading-snug text-[var(--label2)]">Hanya anggota keluargamu yang bisa melihat profil ini.</p>
      <FormActions onCancel={onDone} submitLabel={busy ? 'Menyimpan…' : 'Simpan profil'} />
    </form>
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
function FamilyForm({ onDone }) {
  const { data, setPath, toast } = useStore()
  const s = data.settings
  const [f, setF] = useState({ name: s.familyName || '', address: s.address || '', motto: s.motto || '', logo: s.familyLogo || '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    setPath('settings', (st) => ({ ...st, familyName: f.name.trim(), address: f.address.trim(), motto: f.motto.trim(), familyLogo: f.logo }))
    toast('Data keluarga disimpan'); onDone()
  }
  return (
    <form onSubmit={submit} className="grid gap-4">
      <PicturePicker square size={160} value={f.logo} onChange={(logo) => setF({ ...f, logo })} labels={['Ganti logo', 'Unggah logo']}
        empty={<span className="flex h-24 w-24 items-center justify-center rounded-[24px] bg-[var(--card)]"><img src={IMG.home} alt="" className="h-16 w-16" /></span>} />
      <Field label="Nama keluarga"><input className="input" placeholder={APP_NAME} value={f.name} onChange={set('name')} maxLength={40} /></Field>
      <Field label="Alamat rumah"><textarea className="input min-h-16" placeholder="Jalan, kota, kode pos" value={f.address} onChange={set('address')} /></Field>
      <Field label="Motto keluarga"><input className="input" placeholder="Mis. Sakinah, mawaddah, warahmah" value={f.motto} onChange={set('motto')} maxLength={80} /></Field>
      <FormActions onCancel={onDone} />
    </form>
  )
}

/* ── Aturan persetujuan bersama ──────────────────────────────── */
function ApprovalForm({ onDone }) {
  const { data, setPath, toast } = useStore()
  const cfg = approvalCfg(data.settings)
  const [f, setF] = useState({ enabled: cfg.enabled, threshold: String(cfg.threshold || ''), cols: cfg.cols })
  const toggle = (id) => setF({ ...f, cols: f.cols.includes(id) ? f.cols.filter((x) => x !== id) : [...f.cols, id] })
  const submit = (e) => {
    e.preventDefault()
    setPath('settings', (st) => ({ ...st, approval: { enabled: f.enabled, threshold: Number(f.threshold) || 0, cols: f.cols } }), 'memperbarui aturan persetujuan')
    toast('Aturan persetujuan disimpan'); onDone()
  }
  return (
    <form onSubmit={submit} className="grid gap-5">
      <div>
        <Group><Cell title="Wajib persetujuan" right={<Switch checked={f.enabled} onChange={(b) => setF({ ...f, enabled: b })} label="Wajib persetujuan" />} /></Group>
        <p className="mt-2 px-4 text-[13px] leading-snug text-[var(--label2)]">Hal penting baru berlaku setelah disetujui pasangan. Pasangan bisa menyetujui, meminta revisi, atau menolak.</p>
      </div>
      {f.enabled && <>
        <Field label="Butuh persetujuan jika nominal ≥" hint="Kosongkan atau 0 untuk menonaktifkan batas nominal.">
          <MoneyInput value={f.threshold} onChange={(d) => setF({ ...f, threshold: d })} />
        </Field>
        <div>
          <p className="t-med mb-1.5 text-[13px] text-[var(--label2)]">{`Selalu butuh persetujuan · ${f.cols.length}`}</p>
          <Group>{REVIEW_COLS.map((id) => {
            const on = f.cols.includes(id)
            return <Cell key={id} title={colInfo(id).title} onClick={() => toggle(id)} aria-pressed={on} chevron={false} right={<Check size={20} strokeWidth={2.6} aria-hidden="true" className={cx('text-rose-dark transition', !on && 'scale-50 opacity-0')} />} />
          })}</Group>
        </div>
      </>}
      <FormActions onCancel={onDone} />
    </form>
  )
}

/* ── Cadangan & data ──────────────────────────────────────────── */
function DataPanel({ onDone }) {
  const { data, reset, restore, toast } = useStore()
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
    try { restore(JSON.parse(await f.text())); toast('Data dipulihkan'); onDone() } catch { toast('File cadangan tidak valid', 'warn') }
  }
  return (
    <div className="grid gap-5 pb-2">
      <Group>
        <Cell icon={Download} title="Cadangkan data" sub="Unduh semua catatan (.json)" onClick={backup} chevron={false} />
        <Cell icon={Upload} title="Pulihkan data" sub="Dari file cadangan" onClick={() => ref.current?.click()} chevron={false} />
      </Group>
      <input ref={ref} type="file" accept="application/json,.json" hidden onChange={load} />
      {confirm ? (
        <div className="rounded-[22px] bg-[var(--card)] p-4 text-center">
          <p className="t-bold text-[17px]">Hapus semua data?</p>
          <p className="mt-1 text-sm text-[var(--label2)]">Semua catatan di semua modul akan dihapus permanen.</p>
          <div className="mt-4 grid gap-2"><Button variant="danger" className="!h-[50px]" onClick={() => { reset(); onDone() }}>Ya, hapus semuanya</Button><Button variant="ghost" className="!h-[50px]" onClick={() => setConfirm(false)}>Batal</Button></div>
        </div>
      ) : <Group><Cell icon={Trash2} danger title="Hapus semua data" sub="Tidak bisa dibatalkan" onClick={() => setConfirm(true)} /></Group>}
    </div>
  )
}

/* ── Anggota: kepala keluarga, pasangan, anak & keluarga ──────────
   Status diambil dari Supabase: family_members (sudah bergabung) dan family_invites (menunggu). */
const NEW_MEMBER = { name: '', role: 'Anak', modules: ['kids', 'operations', 'faith', 'games', 'diary'], inviteEmail: '', invitePhone: '' }
function MembersPanel() {
  const { data, toast, user, roster, invitePartner, inviteMember, reinvite, cancelInvite, removeFamilyMember, setPath } = useStore()
  const [edit, setEdit] = useState(null)
  const [invP, setInvP] = useState(false)
  const [sendTo, setSendTo] = useState(null)
  const [view, setView] = useState(null)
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
  const remove = (who) => act('rm', async () => {
    const was = joinedOf(who)
    await removeFamilyMember(who)
    toast(was ? 'Anggota dikeluarkan' : 'Anggota dihapus', 'delete'); setView(null)
  })
  const people = [
    { who: 'p1', name: USERS.p1.name, sub: 'Kepala keluarga' },
    { who: 'p2', name: data.settings.name2 || 'Pasangan', sub: 'Pasangan' },
    ...data.members.map((m) => ({ who: m.id, name: m.name, sub: `${m.role} · ${m.modules.length} modul`, member: m })),
  ].map((p) => { const joined = joinedOf(p.who); const row = joined ? roster.profiles?.[joined.user_id] : null; return { ...p, joined, invite: inviteOf(p.who), row, name: row?.full_name || p.name } })
  const shown = people.find((p) => p.who === view)
  const state = (p) => (p.who === 'p1' || p.joined ? null : p.invite ? <Pill>Menunggu</Pill> : parent ? <span className="t-med text-[15px] text-rose-dark">Undang</span> : null)
  // pasangan belum diundang: langsung ke formulir undangannya
  const tap = (p) => (p.who === 'p2' && !p.joined && !p.invite ? user === 'p1' && setInvP(true) : setView(p.who))

  return (
    <div className="grid gap-4 pb-2">
      <Group>
        {people.map((p) => (
          <Cell key={p.who} title={<><span translate="no">{p.name}</span>{p.who === user && <span className="text-[var(--label2)]"> (kamu)</span>}</>} sub={p.sub} onClick={() => tap(p)} right={state(p)}
            lead={p.row?.avatar ? <img src={p.row.avatar} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" /> : <Avatar who={p.who} size={44} ring={false} />} />
        ))}
      </Group>
      {parent && <Button icon={UserPlus} className="!h-[50px] w-full" onClick={() => setEdit(NEW_MEMBER)}>Undang anggota</Button>}
      <p className="px-4 text-center text-[13px] leading-snug text-[var(--label2)]">Pasangan mendapat akses penuh; anggota lain hanya modul yang dipilih. Kode undangan sekali pakai dan berlaku 14 hari.</p>

      <Modal open={!!shown} onClose={() => setView(null)} title="Anggota">
        {shown && <MemberDetail p={shown} me={user} parent={parent} busy={!!busy} onEdit={() => setEdit(shown.member)} onRemove={() => remove(shown.who)} onSend={() => open(shown.who, shown.invite)}
          onRenew={() => act('re', async () => { const n = await reinvite(shown.who); toast('Kode baru dibuat'); open(shown.who, n) })}
          onCancel={() => act('cx', async () => { await cancelInvite(shown.who); toast('Undangan dibatalkan', 'info'); if (shown.who === 'p2') setView(null) })} />}
      </Modal>
      {invP && <PartnerInvite busy={busy === 'partner'} onClose={() => setInvP(false)} onSubmit={(f) => act('partner', async () => { const inv = await invitePartner(f); toast('Undangan dibuat'); setInvP(false); open('p2', inv) })} />}
      {edit && <MemberForm initial={edit} busy={busy === 'member'} onSave={saveMember} onClose={() => setEdit(null)} />}
      <Modal open={!!sendTo} onClose={() => setSendTo(null)} title={sendTo?.partner ? 'Kirim undangan ke pasangan' : 'Kirim undangan'}>
        {sendTo && <>
          <p className="mb-3 whitespace-pre-line rounded-[20px] bg-[var(--card)] p-4 text-[15px] leading-relaxed">{inviteText(sendTo, family)}</p>
          <SendInvite invite={sendTo} family={family} />
          <Button className="mt-4 !h-[50px] w-full" onClick={() => setSendTo(null)}>Selesai</Button>
        </>}
      </Modal>
    </div>
  )
}

/** Kartu satu anggota: kontak cepat, undangan, isi profil, dan hak akses */
function MemberDetail({ p, me, parent, busy, onEdit, onRemove, onSend, onRenew, onCancel }) {
  const [confirm, setConfirm] = useState(false)
  const row = p.row ?? {}
  const email = p.joined?.email
  // pasangan hanya bisa diatur oleh kepala keluarga
  const manage = parent && p.who !== 'p1' && p.who !== me && (p.who !== 'p2' || me === 'p1')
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
    <div className="grid gap-5 pb-2">
      <div className="flex flex-col items-center text-center">
        {row.avatar ? <img src={row.avatar} alt="" className="h-24 w-24 rounded-full object-cover" /> : <Avatar who={p.who} size={96} ring={false} />}
        <p translate="no" className="t-bold mt-3 text-[26px] leading-tight">{p.name}</p>
        <p className="text-[15px] text-[var(--label2)]">{p.joined || p.who === 'p1' ? p.sub : p.invite ? 'Undangan menunggu dibuka' : 'Belum bergabung'}</p>
        {row.bio && <p translate="no" className="mt-2 max-w-sm text-[15px] leading-snug">{row.bio}</p>}
      </div>
      {p.who !== me && (row.phone || email) && <QuickActions items={[
        row.phone && { icon: MessageCircle, label: 'WhatsApp', href: `https://wa.me/${waNumber(row.phone)}` },
        row.phone && { icon: Phone, label: 'Telepon', href: `tel:${row.phone}` },
        email && { icon: Mail, label: 'Email', href: `mailto:${email}` },
      ]} />}
      {manage && !p.joined && <Group>
        {p.invite && <Cell title="Kode undangan" sub={`Berlaku sampai ${fmtDate(p.invite.expires_at)}`} value={<span translate="no" className="t-med tracking-widest text-[var(--label)]">{p.invite.code}</span>} />}
        {p.invite && <Cell icon={Send} title="Kirim undangan" onClick={onSend} />}
        <Cell icon={RefreshCw} title={p.invite ? 'Buat kode baru' : 'Undang lagi'} onClick={busy ? undefined : onRenew} chevron={false} />
        {p.invite && <Cell icon={X} danger title="Batalkan undangan" onClick={busy ? undefined : onCancel} />}
      </Group>}
      {items.length > 0 && <dl className="ios-group">{items.map(([k, v]) => <div key={k} className="swipe-row pl-4"><div className="row-body py-2.5 pr-4"><dt className="text-[13px] text-[var(--label2)]">{k}</dt><dd translate="no" className="break-words text-base">{v}</dd></div></div>)}</dl>}
      {p.joined && !items.length && <p className="text-center text-sm text-[var(--label2)]">Profil belum diisi.</p>}
      {manage && (p.member || p.joined) && (confirm ? (
        <div className="rounded-[22px] bg-[var(--card)] p-4 text-center">
          <p className="text-[15px]">{p.joined ? 'Akses akun ini ke keluarga akan dicabut.' : 'Anggota dan undangannya akan dihapus.'}</p>
          <div className="mt-4 grid gap-2"><Button variant="danger" className="!h-[50px]" disabled={busy} onClick={onRemove}>{p.joined ? 'Ya, keluarkan' : 'Ya, hapus'}</Button><Button variant="ghost" className="!h-[50px]" onClick={() => setConfirm(false)}>Batal</Button></div>
        </div>
      ) : <Group>
        {p.member && <Cell icon={SlidersHorizontal} title="Ubah data & akses" onClick={onEdit} />}
        <Cell icon={UserMinus} danger title={p.joined ? 'Keluarkan dari keluarga' : 'Hapus anggota'} onClick={() => setConfirm(true)} />
      </Group>)}
    </div>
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
    <Modal open onClose={onClose} title="Undang pasangan">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama pasangan" req className="sm:col-span-2"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Email"><input type="email" className="input" placeholder="nama@email.com" value={f.email} onChange={set('email')} /></Field>
        <Field label="WhatsApp"><input type="tel" inputMode="tel" className="input" placeholder="08…" value={f.phone} onChange={set('phone')} /></Field>
        <p className="px-1 text-[13px] text-[var(--label2)] sm:col-span-2">Setelah kode dibuat, kirim lewat WhatsApp, Email, SMS, atau Telegram.</p>
        <FormActions onCancel={onClose} submitLabel={busy ? 'Membuat…' : 'Buat & kirim'} />
      </form>
    </Modal>
  )
}

function MemberForm({ initial, onSave, onClose, busy }) {
  const [f, setF] = useState({ inviteEmail: '', invitePhone: '', ...initial })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const toggle = (id) => setF({ ...f, modules: f.modules.includes(id) ? f.modules.filter((x) => x !== id) : [...f.modules, id] })
  return (
    <Modal open onClose={onClose} title={initial.id ? 'Ubah anggota' : 'Undang anggota'}>
      <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) onSave(f) }} className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama" req><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Peran"><select className="input" value={f.role} onChange={set('role')}>{['Anak', 'Orang tua', 'Mertua', 'Saudara', 'Asisten rumah tangga', 'Lainnya'].map((r) => <option key={r}>{r}</option>)}</select></Field>
        <Field label="Email"><input type="email" className="input" placeholder="nama@email.com" value={f.inviteEmail} onChange={set('inviteEmail')} /></Field>
        <Field label="WhatsApp"><input type="tel" inputMode="tel" className="input" placeholder="08…" value={f.invitePhone} onChange={set('invitePhone')} /></Field>
        <div className="sm:col-span-2">
          <p className="t-med mb-1.5 text-[13px] text-[var(--label2)]">{`Modul yang boleh dibuka · ${f.modules.length}`}</p>
          <Group>{MODULES.map((m) => (
            <Cell key={m.id} img={m.icon} title={m.name} right={<Switch checked={f.modules.includes(m.id)} onChange={() => toggle(m.id)} label={m.name} />} />
          ))}</Group>
        </div>
        <FormActions onCancel={onClose} submitLabel={busy ? 'Menyimpan…' : initial.id ? 'Simpan' : 'Buat & kirim'} />
      </form>
    </Modal>
  )
}

/* ── Semua lembar, dibuka dari tab Akun ──────────────────────── */
const SHEETS = { profile: ['Profil saya', ProfileForm], members: ['Anggota keluarga', MembersPanel], family: ['Keluarga', FamilyForm], approval: ['Aturan persetujuan', ApprovalForm], data: ['Cadangan & data', DataPanel] }
export function AccountSheets({ sheet, onClose }) {
  return Object.entries(SHEETS).map(([id, [title, Body]]) => <Modal key={id} open={sheet === id} onClose={onClose} title={title}><Body onDone={onClose} /></Modal>)
}
