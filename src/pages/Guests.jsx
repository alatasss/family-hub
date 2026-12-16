import { useState } from 'react'
import { Plus, Download, UserPlus, MessageCircle, Mail, Gift, Wallet, Send, CheckCheck } from 'lucide-react'
import { IMG } from '../data/illus'
import { useStore } from '../store/store'
import { PageHeader, Button, Modal, Field, WhoSelect, FormActions, Empty, MoneyInput, SearchField, Toggle, WalletSelect, defaultWallet } from '../components/ui'
import { Chips, ItemRow } from '../components/ios'
import { Stats } from '../components/Dash'
import { GUEST_CATEGORIES, RSVP, USERS } from '../data/constants'
import { downloadCSV, cx, rupiahShort, addDays, fmtDate } from '../lib/utils'

const num = (n) => String(Math.round(n))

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
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah tamu' : 'Tambah tamu'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Nama"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="No. WhatsApp"><input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{GUEST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Jumlah orang"><input type="number" min="1" className="input" value={f.pax} onChange={set('pax')} /></Field>
          <Field label="No. meja"><input type="number" min="1" className="input" value={f.table ?? ''} onChange={set('table')} /></Field>
        </div>
        <Field label="Status RSVP">
          <div role="tablist" aria-label="Status RSVP" className="flex">{RSVP.map((r) => <button type="button" role="tab" aria-selected={f.rsvp === r} key={r} onClick={() => setF({ ...f, rsvp: r })} className="t-med h-10 flex-1 cursor-pointer text-base md:text-sm">{r}</button>)}</div>
        </Field>
        <Field label="Diundang oleh"><WhoSelect value={f.invitedBy} onChange={set('invitedBy')} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('guests', f.id, `menghapus tamu ${f.name}`); toast('Tamu dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

/* ── Amplop & hadiah dari tamu ── */
const GIFT_KINDS = ['Amplop', 'Transfer', 'Barang']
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
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah amplop / hadiah' : 'Catat amplop / hadiah'} subtitle="Amplop & transfer bisa langsung masuk Keuangan">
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

/** Amplop & hadiah: daftar pemberi, dengan tombol ucapan terima kasih */
function GiftList({ onEdit }) {
  const { data, update, remove, toast } = useStore()
  const [filter, setFilter] = useState('Semua')
  const all = data.gifts_received ?? []
  const list = all.filter((g) => filter === 'Semua' || (filter === 'Belum' ? !g.thanked : g.kind === filter)).sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))
  const names = [data.settings?.name1, data.settings?.name2].filter((x) => x?.trim()).join(' & ')
  const thank = (g) => {
    const guest = data.guests.find((x) => x.id === g.guestId)
    if (guest?.phone) window.open(waLink(guest.phone, `Assalamu'alaikum ${g.from}, terima kasih banyak atas doa${g.kind === 'Barang' ? ` dan hadiah ${g.item}` : ' dan hadiahnya'} di hari pernikahan kami. Semoga Allah membalas kebaikannya. ${names}`), '_blank', 'noopener')
    update('gifts_received', g.id, { thanked: true }, `mengirim ucapan terima kasih ke ${g.from}`)
    toast(guest?.phone ? `Ucapan untuk ${g.from} dibuka di WhatsApp` : `${g.from} ditandai sudah diberi ucapan`)
  }
  const sum = (xs) => xs.reduce((n, g) => n + (Number(g.amount) || 0), 0)
  const thanked = all.filter((g) => g.thanked).length
  if (!all.length) return <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={Mail} title="Belum ada amplop atau hadiah" text="Nominalnya bisa langsung masuk Keuangan, lalu jadi daftar ucapan terima kasih." action={<Button onClick={() => onEdit({})}>Catat amplop / hadiah</Button>} /></div>
  return (
    <>
      <Stats label="Ringkasan amplop & hadiah" items={[
        { img: IMG.finance, label: 'Amplop & transfer', num: sum(all), fmt: rupiahShort, sub: `${all.filter((g) => g.kind !== 'Barang').length} pemberi` },
        { img: IMG.budget, label: 'Masuk Keuangan', num: sum(all.filter((g) => g.kind !== 'Barang' && g.walletId)), fmt: rupiahShort, sub: 'Tercatat sebagai pemasukan' },
        { img: IMG.seserahan, label: 'Hadiah barang', num: all.filter((g) => g.kind === 'Barang').length, fmt: num, sub: 'Barang dari tamu' },
        { img: IMG.couple, label: 'Sudah diberi ucapan', short: 'Diberi ucapan', num: thanked, fmt: (n) => `${Math.round(n)}/${all.length}`, sub: `dari ${all.length} pemberi`, pct: (thanked / all.length) * 100 },
      ]} />
      <Chips label="Jenis hadiah" value={filter} onChange={setFilter} options={[{ id: 'Semua', label: 'Semua' }, { id: 'Belum', label: 'Belum diberi ucapan', count: all.length - thanked }, ...GIFT_KINDS]} />
      <ul className="ios-group">
        {list.map((g) => (
          <ItemRow key={g.id} title={g.from} onOpen={() => onEdit(g)} onDelete={() => { remove('gifts_received', g.id, `menghapus hadiah dari ${g.from}`); toast('Dihapus', 'delete') }}
            lead={<span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--fill)] text-rose-dark">{g.kind === 'Barang' ? <Gift size={19} aria-hidden="true" /> : g.kind === 'Transfer' ? <Wallet size={19} aria-hidden="true" /> : <Mail size={19} aria-hidden="true" />}</span>}
            sub={<><span>{g.kind}</span>{g.date ? ` · ${fmtDate(g.date, { day: 'numeric', month: 'short' })}` : ''}{g.kind === 'Barang' && <span translate="no"> · {g.item}</span>}</>}
            value={g.kind === 'Barang' ? null : rupiahShort(g.amount)}
            right={g.thanked ? <CheckCheck size={20} className="shrink-0 text-rose-dark" aria-label="Ucapan terima kasih sudah dikirim" /> : <button type="button" onClick={() => thank(g)} aria-label={`Kirim ucapan ke ${g.from}`} title="Kirim ucapan" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--solid)] text-white active:scale-95"><Send size={17} aria-hidden="true" /></button>} />
        ))}
        {!list.length && <li className="px-4 py-8 text-center text-base text-[var(--label2)]">Tidak ada yang cocok.</li>}
      </ul>
    </>
  )
}

export default function Guests({ autoNew }) {
  const { data, update, remove, toast } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Semua')
  const [rsvp, setRsvp] = useState('Semua')
  // dibuka dari Tambah cepat: langsung buka formnya
  const [edit, setEdit] = useState(autoNew === true ? {} : null)
  const [tab, setTab] = useState(autoNew === 'amplop' ? 'amplop' : 'tamu')
  const [giftEdit, setGiftEdit] = useState(autoNew === 'amplop' ? {} : null)
  const { guests } = data
  const pax = (arr) => arr.reduce((n, g) => n + Number(g.pax || 1), 0)
  const inCat = guests.filter((g) => (cat === 'Semua' || g.category === cat) && (g.name.toLowerCase().includes(q.toLowerCase()) || g.phone?.includes(q)))
  const list = inCat.filter((g) => rsvp === 'Semua' || g.rsvp === rsvp).sort((a, b) => a.name.localeCompare(b.name, 'id'))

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
    <div className="mx-auto grid max-w-4xl gap-4 pb-4">
      <PageHeader title="Tamu" actions={tab === 'tamu'
          ? <>{guests.length > 0 && <Button variant="ghost" icon={Download} onClick={exportCSV}>Unduh daftar tamu (CSV)</Button>}<Button icon={Plus} onClick={() => setEdit({})}>Tambah tamu</Button></>
          : <Button icon={Plus} onClick={() => setGiftEdit({})}>Catat amplop / hadiah</Button>} />
      <div role="tablist" aria-label="Bagian tamu" className="flex md:w-80">
        {[['tamu', 'Daftar tamu'], ['amplop', 'Amplop & hadiah']].map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className="t-med h-9 flex-1 cursor-pointer text-[15px] md:h-8 md:text-[13px]">{label}</button>)}
      </div>
      {tab === 'amplop' ? <GiftList onEdit={setGiftEdit} />
        : !guests.length ? <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={UserPlus} title="Belum ada tamu" text="Catat nama, jumlah orang, dan siapa yang mengundang." action={<Button onClick={() => setEdit({})}>Tambah tamu</Button>} /></div>
          : <>
            <Stats label="Ringkasan tamu" items={[
              { img: IMG.guests, label: 'Orang', num: pax(guests), fmt: num, sub: `${guests.length} undangan` },
              ...RSVP.map((r) => ({ img: r === 'Hadir' ? IMG.couple : r === 'Belum' ? IMG.calendar : IMG.home, label: r === 'Belum' ? 'Belum menjawab' : r === 'Tidak' ? 'Tidak hadir' : 'Hadir', num: pax(guests.filter((g) => g.rsvp === r)), fmt: num, sub: `${guests.filter((g) => g.rsvp === r).length} undangan` })),
            ]} />
            {guests.length > 4 && <SearchField label="Cari nama atau nomor" value={q} onChange={setQ} />}
            <Chips label="Status RSVP" value={rsvp} onChange={setRsvp} options={[{ id: 'Semua', label: 'Semua' }, ...RSVP.map((r) => ({ id: r, label: r === 'Belum' ? 'Belum menjawab' : r === 'Tidak' ? 'Tidak hadir' : r, count: inCat.filter((g) => g.rsvp === r).length }))]}>
              <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter kategori"><option value="Semua">Semua kategori</option>{GUEST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Chips>
            <ul className="ios-group">
              {list.map((g) => (
                <ItemRow key={g.id} title={g.name} onOpen={() => setEdit(g)} onDelete={() => { remove('guests', g.id, `menghapus tamu ${g.name}`); toast('Tamu dihapus', 'delete') }}
                  lead={<span aria-hidden="true" className="t-med flex h-10 w-10 items-center justify-center rounded-full bg-[var(--fill)] text-[17px] text-rose-dark">{g.name.replace(/^(pak|bu|bapak|ibu|mas|mbak|kak|om|tante)\s+/i, '')[0]?.toUpperCase()}</span>}
                  sub={<>{g.pax || 1} orang{g.table ? <> · <span>meja {g.table}</span></> : null} · <span>{g.category}</span></>}
                  right={<>
                    {g.phone && <a href={`https://wa.me/62${String(g.phone).replace(/\D/g, '').replace(/^(62|0)/, '')}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${g.name}`} className="-mr-1 flex h-10 w-9 shrink-0 items-center justify-center text-rose-dark active:opacity-50"><MessageCircle size={20} aria-hidden="true" /></a>}
                    <button type="button" onClick={() => cycleRsvp(g)} aria-label={`RSVP ${g.name}: ${g.rsvp}. Ketuk untuk mengganti`} className={cx('t-med h-8 shrink-0 cursor-pointer rounded-full px-3 text-[13px] active:scale-95', g.rsvp === 'Hadir' ? 'bg-[var(--solid)]/12 text-rose-dark' : g.rsvp === 'Tidak' ? 'bg-blush/12 text-blush-dark' : 'bg-[var(--fill)] text-[var(--label2)]')}>{g.rsvp}</button>
                  </>} />
              ))}
              {!list.length && <li className="px-4 py-8 text-center text-base text-[var(--label2)]">Tidak ada tamu yang cocok.</li>}
            </ul>
          </>}
      {edit && <GuestForm initial={edit} onClose={() => setEdit(null)} />}
      {giftEdit && <GiftForm initial={giftEdit} onClose={() => setGiftEdit(null)} />}
    </div>
  )
}
