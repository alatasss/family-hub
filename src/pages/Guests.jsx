import { useState } from 'react'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { Users, Plus, Search, Download, Pencil, UserPlus, MessageCircle, Heart, Briefcase, GraduationCap, Home as HomeIcon, Mail, Gift, Wallet, HeartHandshake, Send } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, MoneyInput, Toggle, WalletSelect, defaultWallet } from '../components/ui'
import { StatCard } from '../components/Dash'
import { GUEST_CATEGORIES, RSVP, USERS } from '../data/constants'
import { downloadCSV, cx, rupiah, rupiahShort, addDays, fmtDate } from '../lib/utils'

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

/* ── Amplop & hadiah dari tamu ── */
const GIFT_KINDS = ['Amplop', 'Transfer', 'Barang']
const GIFT_COLOR = { Amplop: '#D99A1E', Transfer: '#4C86E8', Barang: '#9B6AD6' }
const waLink = (phone, text) => `https://wa.me/62${String(phone).replace(/\D/g, '').replace(/^(62|0)/, '')}?text=${encodeURIComponent(text)}`

function GiftForm({ initial, onClose }) {
  const { data, add, update, remove, toast, user } = useStore()
  const wedding = String(data.settings?.weddingDate ?? '').slice(0, 10)
  const [f, setF] = useState(initial?.id ? initial : { from: '', guestId: '', kind: 'Amplop', amount: '', item: '', date: wedding && wedding <= addDays(0) ? wedding : addDays(0), receivedBy: user, walletId: defaultWallet(data), thanked: false, notes: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const pickFrom = (name) => { const g = data.guests.find((x) => x.name.toLowerCase() === name.trim().toLowerCase()); setF({ ...f, from: name, guestId: g?.id ?? '' }) }
  const money = f.kind !== 'Barang'
  const submit = (e) => {
    e.preventDefault()
    if (!f.from.trim()) return toast('Isi nama pemberi', 'warn')
    if (money && !Number(f.amount)) return toast('Isi nominalnya', 'warn')
    if (!money && !f.item.trim()) return toast('Isi nama barangnya', 'warn')
    const rec = { ...f, amount: money ? Number(f.amount) : 0, item: money ? '' : f.item, walletId: money ? f.walletId : '' }
    if (initial?.id) { update('gifts_received', f.id, rec, `mengubah hadiah dari ${f.from}`); toast('Disimpan') }
    else { add('gifts_received', rec, `mencatat ${f.kind.toLowerCase()} dari ${f.from}`); toast(`${f.kind} dari ${f.from} dicatat`) }
    onClose()
  }
  return (
    <Modal img={IMG.guests} open onClose={onClose} title={initial?.id ? 'Ubah amplop / hadiah' : 'Catat amplop / hadiah'} subtitle="Amplop & transfer bisa langsung masuk Keuangan">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Dari" hint={f.guestId ? 'Terhubung ke daftar tamu' : 'Ketik nama tamu supaya terhubung ke daftar tamu'}>
          <input className="input" list="guest-names" value={f.from} onChange={(e) => pickFrom(e.target.value)} placeholder="Nama tamu / keluarga" />
          <datalist id="guest-names">{data.guests.map((g) => <option key={g.id} value={g.name} />)}</datalist>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jenis"><select className="input" value={f.kind} onChange={set('kind')}>{GIFT_KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
          {money ? <Field label="Nominal"><MoneyInput value={f.amount} onChange={set('amount')} /></Field>
            : <Field label="Barang"><input className="input" placeholder="Mis. set piring" value={f.item} onChange={set('item')} /></Field>}
          <Field label="Tanggal"><input type="date" className="input" value={f.date} onChange={set('date')} /></Field>
          <Field label="Diterima oleh"><WhoSelect value={f.receivedBy} onChange={set('receivedBy')} /></Field>
        </div>
        {money && <WalletSelect label="Masuk ke dompet" income value={f.walletId} onChange={(v) => setF({ ...f, walletId: v })} />}
        <Field label="Ucapan terima kasih"><Toggle checked={f.thanked} onChange={(b) => setF({ ...f, thanked: b })} on="Sudah dikirim" off="Belum dikirim" label="Ucapan terima kasih sudah dikirim" /></Field>
        <Field label="Catatan"><input className="input" value={f.notes} onChange={set('notes')} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('gifts_received', f.id, `menghapus hadiah dari ${f.from}`); toast('Dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

function GiftsPanel({ onEdit }) {
  const { data, update, toast } = useStore()
  const [filter, setFilter] = useState('Semua')
  const list = (data.gifts_received ?? []).filter((g) => filter === 'Semua' || (filter === 'Belum' ? !g.thanked : g.kind === filter))
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))
  const all = data.gifts_received ?? []
  const names = [data.settings?.name1, data.settings?.name2].filter((x) => x?.trim()).join(' & ')
  const thank = (g) => {
    const guest = data.guests.find((x) => x.id === g.guestId)
    if (guest?.phone) window.open(waLink(guest.phone, `Assalamu'alaikum ${g.from}, terima kasih banyak atas doa${g.kind === 'Barang' ? ` dan hadiah ${g.item}` : ' dan hadiahnya'} di hari pernikahan kami. Semoga Allah membalas kebaikannya. ${names}`), '_blank', 'noopener')
    update('gifts_received', g.id, { thanked: true }, `mengirim ucapan terima kasih ke ${g.from}`)
    toast(guest?.phone ? `Ucapan untuk ${g.from} dibuka di WhatsApp` : `${g.from} ditandai sudah diberi ucapan`)
  }
  const walletName = (id) => data.fin_wallets?.find((w) => w.id === id)?.name
  if (!all.length) return <Empty icon={Mail} title="Belum ada amplop atau hadiah" text="Catat amplop, transfer, dan hadiah dari tamu. Nominalnya bisa langsung masuk Keuangan, lalu jadi daftar ucapan terima kasih." action={<Button icon={Plus} onClick={() => onEdit({})}>Catat amplop / hadiah</Button>} />
  return (
    <>
      <div className="mb-3 flex shrink-0 flex-wrap gap-2">
        {['Semua', 'Belum', ...GIFT_KINDS].map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={cx('t-med cursor-pointer rounded-full px-3 py-1.5 text-xs transition', filter === k ? 'rose-grad' : 'glass-strong')}>
            {k === 'Belum' ? `Belum diberi ucapan · ${all.filter((g) => !g.thanked).length}` : k}
          </button>
        ))}
      </div>
      <div className="fit-scroll flex-1 overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur dark:bg-[#131316]/95"><tr className="t-med text-left text-[11px] uppercase tracking-wide opacity-55">
            {['Dari', 'Jenis', 'Nominal / barang', 'Tanggal', 'Keuangan', 'Ucapan', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}
          </tr></thead>
          <tbody>
            {list.map((g) => (
              <tr key={g.id} className="border-t border-rose/10 transition hover:bg-rose/5 dark:border-white/10 dark:hover:bg-white/5">
                <td className="t-med px-3 py-2.5">{g.from}{g.guestId && <span className="block text-[11px] font-normal opacity-55">{data.guests.find((x) => x.id === g.guestId)?.category}</span>}</td>
                <td className="px-3 py-2.5"><Pill color={GIFT_COLOR[g.kind]}>{g.kind}</Pill></td>
                <td className="px-3 py-2.5 tabular-nums">{g.kind === 'Barang' ? g.item : <span className="t-bold">{rupiah(g.amount)}</span>}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{g.date ? fmtDate(g.date, { day: 'numeric', month: 'short' }) : '-'}</td>
                <td className="px-3 py-2.5 text-xs">{g.kind !== 'Barang' && walletName(g.walletId) ? <span className="flex items-center gap-1 text-[#3E9C78]"><Wallet size={12} />{walletName(g.walletId)}</span> : <span className="opacity-45">-</span>}</td>
                <td className="px-3 py-2.5">{g.thanked ? <Pill color="#3E9C78">Sudah</Pill>
                  : <button type="button" onClick={() => thank(g)} className="t-med inline-flex cursor-pointer items-center gap-1 rounded-full bg-rose/10 px-2.5 py-1 text-[11px] text-rose-dark hover:bg-rose/20"><Send size={11} /> Kirim ucapan</button>}</td>
                <td className="px-3 py-2.5"><button type="button" onClick={() => onEdit(g)} aria-label={`Ubah hadiah dari ${g.from}`} className="cursor-pointer opacity-60 hover:opacity-100"><Pencil size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default function Guests({ autoNew }) {
  const { data, update, toast } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Semua')
  const [rsvp, setRsvp] = useState('Semua')
  // dibuka dari Tambah cepat: langsung buka formnya
  const [edit, setEdit] = useState(autoNew === true ? {} : null)
  const [tab, setTab] = useState(autoNew === 'amplop' ? 'amplop' : 'tamu')
  const [giftEdit, setGiftEdit] = useState(autoNew === 'amplop' ? {} : null)
  const { guests } = data
  const gifts = data.gifts_received ?? []
  const giftTotal = gifts.reduce((s, g) => s + (Number(g.amount) || 0), 0)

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
        actions={tab === 'tamu'
          ? <><Button variant="ghost" icon={Download} onClick={exportCSV}>Ekspor CSV</Button><Button icon={Plus} onClick={() => setEdit({})}>Tambah tamu</Button></>
          : <Button icon={Plus} onClick={() => setGiftEdit({})}>Catat amplop / hadiah</Button>} />

      <div role="tablist" aria-label="Bagian tamu" className="flex shrink-0 gap-1 self-start rounded-2xl bg-[#62BE9A]/12 p-1">
        {[['tamu', 'Daftar tamu', Users, guests.length], ['amplop', 'Amplop & hadiah', Gift, gifts.length]].map(([id, label, I, n]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cx('t-med flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm transition', tab === id ? 'bg-white shadow-sm dark:bg-white/15' : 'opacity-70 hover:opacity-100')}>
            <I size={14} aria-hidden="true" />{label}<span className="text-xs opacity-60">{n}</span>
          </button>
        ))}
      </div>

      {tab === 'amplop' ? (
        <>
          <section aria-label="Ringkasan amplop & hadiah" className="grid shrink-0 grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { img: STILL.finance, icon: Wallet, label: 'Total amplop & transfer', num: giftTotal, fmt: rupiahShort, sub: `${gifts.filter((g) => g.kind !== 'Barang').length} pemberi` },
              { img: STILL.seserahan, icon: Gift, label: 'Hadiah barang', num: gifts.filter((g) => g.kind === 'Barang').length, fmt: (n) => String(Math.round(n)), sub: 'Barang dari tamu' },
              { img: STILL.couple, icon: HeartHandshake, label: 'Sudah diberi ucapan', num: gifts.filter((g) => g.thanked).length, fmt: (n) => String(Math.round(n)), sub: `dari ${gifts.length} pemberi`, pct: gifts.length ? (gifts.filter((g) => g.thanked).length / gifts.length) * 100 : 0 },
              { img: STILL.budget, icon: Wallet, label: 'Masuk Keuangan', num: gifts.filter((g) => g.kind !== 'Barang' && g.walletId).reduce((s, g) => s + (Number(g.amount) || 0), 0), fmt: rupiahShort, sub: 'Tercatat sebagai pemasukan' },
            ].map((st, i) => <StatCard key={st.label} s={st} i={i} />)}
          </section>
          <Glass className="fit-fill flex flex-col p-4 md:p-5"><GiftsPanel onEdit={setGiftEdit} /></Glass>
        </>
      ) : (<>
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
      </>)}
      {edit && <GuestForm initial={edit} onClose={() => setEdit(null)} />}
      {giftEdit && <GiftForm initial={giftEdit} onClose={() => setGiftEdit(null)} />}
    </div>
  )
}
