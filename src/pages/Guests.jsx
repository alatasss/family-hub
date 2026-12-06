import { useState } from 'react'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { Users, Plus, Search, Download, Pencil, UserPlus, MessageCircle, Heart, Briefcase, GraduationCap, Home as HomeIcon } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty } from '../components/ui'
import { StatCard } from '../components/Dash'
import { GUEST_CATEGORIES, RSVP, USERS } from '../data/constants'
import { downloadCSV, cx } from '../lib/utils'

const RSVP_COLOR = { Hadir: '#3E9C78', Tidak: '#D95F6B', Belum: '#9A8A88' }
const CAT_ICON = [HomeIcon, Heart, Briefcase, GraduationCap]

function GuestForm({ initial, onClose }) {
  const { add, update, remove, toast, user } = useStore()
  const [f, setF] = useState(initial?.id ? initial : { name: '', phone: '', category: 'Teman', invitedBy: user, pax: 1, rsvp: 'Belum', table: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Nama tamu wajib diisi', 'warn')
    const rec = { ...f, pax: Number(f.pax) || 1, table: f.table === '' ? null : Number(f.table) }
    if (initial?.id) { update('guests', f.id, rec, `memperbarui data tamu ${f.name}`); toast('Data tamu disimpan') }
    else { add('guests', rec, `menambahkan tamu ${f.name}`); toast('Tamu ditambahkan') }
    onClose()
  }
  return (
    <Modal img={IMG.guests} open onClose={onClose} title={initial?.id ? 'Ubah tamu' : 'Tambah tamu'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Nama"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="No. WhatsApp"><input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{GUEST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Jumlah orang"><input type="number" min="1" className="input" value={f.pax} onChange={set('pax')} /></Field>
          <Field label="No. meja"><input type="number" min="1" className="input" value={f.table ?? ''} onChange={set('table')} /></Field>
        </div>
        <Field label="Status RSVP">
          <div className="flex gap-2">{RSVP.map((r) => <button type="button" key={r} onClick={() => setF({ ...f, rsvp: r })} className={cx('t-med h-10 flex-1 rounded-xl text-sm cursor-pointer', f.rsvp === r ? 'text-white' : 'glass-strong')} style={f.rsvp === r ? { background: RSVP_COLOR[r] } : {}}>{r}</button>)}</div>
        </Field>
        <Field label="Diundang oleh"><WhoSelect value={f.invitedBy} onChange={set('invitedBy')} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('guests', f.id, `menghapus tamu ${f.name}`); toast('Tamu dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

export default function Guests() {
  const { data, update, toast } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Semua')
  const [rsvp, setRsvp] = useState('Semua')
  const [edit, setEdit] = useState(null)
  const { guests } = data

  const list = guests.filter((g) =>
    (cat === 'Semua' || g.category === cat) && (rsvp === 'Semua' || g.rsvp === rsvp) &&
    (g.name.toLowerCase().includes(q.toLowerCase()) || g.phone?.includes(q)))
  const pax = (arr) => arr.reduce((s, g) => s + Number(g.pax || 1), 0)

  const exportCSV = () => {
    downloadCSV('daftar-tamu.csv', [
      ['Nama', 'WhatsApp', 'Kategori', 'Diundang oleh', 'Jumlah orang', 'RSVP', 'Meja'],
      ...list.map((g) => [g.name, g.phone, g.category, USERS[g.invitedBy]?.name, g.pax, g.rsvp, g.table ?? '']),
    ])
    toast(`${list.length} tamu diekspor ke CSV`)
  }
  const cycleRsvp = (g) => {
    const next = RSVP[(RSVP.indexOf(g.rsvp) + 1) % RSVP.length]
    update('guests', g.id, { rsvp: next }, `mengubah RSVP ${g.name} menjadi ${next}`)
    toast(`RSVP ${g.name}: ${next}`, 'info')
  }

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.guests} icon={Users} title="Tamu" subtitle={`${guests.length} undangan · ${pax(guests)} orang · ${pax(guests.filter((g) => g.rsvp === 'Hadir'))} hadir`}
        actions={<><Button variant="ghost" icon={Download} onClick={exportCSV}>Ekspor CSV</Button><Button icon={Plus} onClick={() => setEdit({})}>Tambah tamu</Button></>} />

      <section aria-label="Tamu per kategori" className="grid shrink-0 grid-cols-2 gap-3 md:grid-cols-4">
        {GUEST_CATEGORIES.map((c, i) => {
          const g = guests.filter((x) => x.category === c)
          const hadir = pax(g.filter((x) => x.rsvp === 'Hadir'))
          return (
            <div key={c} className={cx('rounded-2xl transition', cat === c && 'ring-2 ring-[#62BE9A] ring-offset-2 ring-offset-white dark:ring-offset-transparent')}>
              <StatCard i={i} onOpen={() => setCat(cat === c ? 'Semua' : c)}
                s={{ img: [STILL.circle, STILL.home, STILL.couple, STILL.guests][i % 4], icon: CAT_ICON[i % CAT_ICON.length], label: c, num: pax(g), fmt: (n) => `${Math.round(n)} orang`, sub: `${g.length} undangan · ${hadir} hadir`, pct: pax(g) ? (hadir / pax(g)) * 100 : 0 }} />
            </div>
          )
        })}
      </section>

      <Glass className="fit-fill flex flex-col p-4 md:p-5">
        <div className="mb-3 flex shrink-0 flex-wrap gap-2">
          <label className="relative min-w-[200px] flex-1">
            <span className="sr-only">Cari tamu</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input className="input !pl-10" placeholder="Cari nama atau nomor…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <select className="input !w-auto min-w-[180px]" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter kategori"><option value="Semua">Semua kategori</option>{GUEST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input !w-auto min-w-[140px]" value={rsvp} onChange={(e) => setRsvp(e.target.value)} aria-label="Filter RSVP"><option value="Semua">Semua RSVP</option>{RSVP.map((c) => <option key={c}>{c}</option>)}</select>
        </div>

        {list.length === 0 ? <Empty icon={UserPlus} title="Tidak ada tamu yang cocok" text="Ubah filter atau tambahkan tamu baru." action={<Button icon={Plus} onClick={() => setEdit({})}>Tambah tamu</Button>} /> : (
          <div className="fit-scroll flex-1 overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur dark:bg-[#131316]/95"><tr className="t-med text-left text-[11px] uppercase tracking-wide opacity-55">
                {['Nama', 'WhatsApp', 'Kategori', 'Pengundang', 'Orang', 'RSVP', 'Meja', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}
              </tr></thead>
              <tbody>
                {list.map((g) => (
                  <tr key={g.id} className="border-t border-rose/10 transition hover:bg-rose/5 dark:border-white/10 dark:hover:bg-white/5">
                    <td className="t-med px-3 py-2.5">{g.name}</td>
                    <td className="px-3 py-2.5">
                      {g.phone ? <a className="inline-flex items-center gap-1 text-[#3E9C78] hover:underline" href={`https://wa.me/62${g.phone.replace(/^0/, '')}`} target="_blank" rel="noreferrer"><MessageCircle size={13} />{g.phone}</a> : '-'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{g.category}</td>
                    <td className="px-3 py-2.5"><Avatar who={g.invitedBy} size={22} /></td>
                    <td className="px-3 py-2.5">{g.pax}</td>
                    <td className="px-3 py-2.5"><button onClick={() => cycleRsvp(g)} title="Klik untuk ganti status" className="cursor-pointer"><Pill color={RSVP_COLOR[g.rsvp]}>{g.rsvp}</Pill></button></td>
                    <td className="px-3 py-2.5">{g.table ?? '-'}</td>
                    <td className="px-3 py-2.5"><button onClick={() => setEdit(g)} aria-label={`Ubah ${g.name}`} className="opacity-60 hover:opacity-100 cursor-pointer"><Pencil size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Glass>
      {edit && <GuestForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
