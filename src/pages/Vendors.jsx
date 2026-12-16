import { useState } from 'react'
import { Store, Plus, Phone, MessageCircle, Pencil, Scale, X, Handshake, BadgeCheck, Receipt } from 'lucide-react'
import { ReviewBadge } from '../components/Review'
import { isOpen } from '../lib/approval'
import { IMG } from '../data/illus'
import { useStore } from '../store/store'
import { PageHeader, Button, Pill, Modal, Field, FormActions, Empty, Stars, MoneyInput, ProgressBar } from '../components/ui'
import { Chips, Group, Cell, ItemRow, CheckDot, QuickActions } from '../components/ios'
import { Stats } from '../components/Dash'
import { BUDGET_CATEGORIES, CATEGORY_ICON, VENDOR_STATUS, categoryName } from '../data/constants'
import { rupiah, rupiahShort, cx, fmtDate } from '../lib/utils'
import { vendorPayments } from '../lib/premarital'
import { PRICE_UNITS, guestCounts } from '../lib/links'
import { TxForm } from './Budget'

const BOOKED = ['Booking', 'Lunas']
const STATUS_COLOR = { Survei: '#6B6B70', Negosiasi: '#6B6B70', Booking: 'var(--ac)', Lunas: 'var(--ac)' }

const UNIT_SHORT = { pax: 'orang', undangan: 'undangan' }

function VendorForm({ initial, onClose }) {
  const { data, add, update, remove, toast } = useStore()
  const [f, setF] = useState(initial?.id ? (initial.review?.action === 'update' && isOpen(initial.review) ? { ...initial, ...initial.review.proposed } : initial) : { name: '', category: 'katering', contact: '', price: '', unit: '', unitPrice: '', basePrice: '', payDue: '', status: 'Survei', rating: 3, notes: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const counts = guestCounts(data)
  const unit = PRICE_UNITS[f.unit] ? f.unit : ''
  const qty = unit ? counts[unit] : 0
  const autoPrice = unit ? (Number(f.unitPrice) || 0) * qty + (Number(f.basePrice) || 0) : null
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Nama vendor wajib diisi', 'warn')
    // harga per orang / per undangan: total dihitung dari daftar tamu dan ikut berubah saat tamu berubah
    const rec = { ...f, unit, unitPrice: Number(f.unitPrice) || 0, basePrice: Number(f.basePrice) || 0, price: unit ? autoPrice : Number(f.price) || 0, qty: unit ? qty : undefined }
    if (initial?.id) { update('vendors', f.id, rec, `memperbarui vendor ${f.name}`); toast('Vendor disimpan') }
    else { add('vendors', rec, `menambahkan vendor ${categoryName(f.category).toLowerCase()} baru: ${f.name}`); toast('Vendor ditambahkan') }
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah vendor' : 'Tambah vendor'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Nama vendor"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori"><select className="input" value={f.category} onChange={set('category')}>{BUDGET_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Kontak"><input className="input" value={f.contact} onChange={set('contact')} /></Field>
          <Field label="Cara hitung harga"><select className="input" value={unit} onChange={set('unit')}><option value="">Harga tetap</option>{Object.entries(PRICE_UNITS).map(([k, l]) => <option key={k} value={k}>{l[0].toUpperCase() + l.slice(1)}</option>)}</select></Field>
          {unit
            ? <Field label={`Harga per ${UNIT_SHORT[unit]}`}><MoneyInput value={f.unitPrice} onChange={set('unitPrice')} /></Field>
            : <Field label="Harga"><MoneyInput value={f.price} onChange={set('price')} /></Field>}
          {unit && <Field label="Biaya tetap (opsional)" hint="Mis. ongkos kirim, sewa alat"><MoneyInput value={f.basePrice} onChange={set('basePrice')} /></Field>}
          <Field label="Status"><select className="input" value={f.status} onChange={set('status')}>{VENDOR_STATUS.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Tenggat pelunasan" hint="Muncul di Kalender & pengingat"><input type="date" className="input" value={f.payDue ?? ''} onChange={set('payDue')} /></Field>
        </div>
        {unit && (
          <p className="-mt-1 rounded-xl bg-[var(--solid)]/10 px-3 py-2 text-xs text-rose-dark ">
            {qty} {UNIT_SHORT[unit]} dari daftar Tamu{unit === 'pax' ? ' (tanpa yang tidak hadir)' : ''} × {rupiah(Number(f.unitPrice) || 0)}{Number(f.basePrice) ? ` + ${rupiah(Number(f.basePrice))}` : ''} = <b>{rupiah(autoPrice)}</b>. Total ikut berubah otomatis saat daftar tamu berubah.
          </p>
        )}
        <Field label="Rating pribadi"><Stars value={f.rating} onChange={(n) => setF({ ...f, rating: n })} size={24} /></Field>
        <Field label="Catatan"><textarea className="input min-h-20" value={f.notes} onChange={set('notes')} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { if (remove('vendors', f.id, `menghapus vendor ${f.name}`)) toast('Vendor dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

/** Lembar detail vendor: harga, status, aksi cepat, dan pembayaran, seperti kartu kontak */
function VendorSheet({ v, onClose, onEdit, onPay }) {
  const { data, update, toast } = useStore()
  const paid = vendorPayments(data, v.id).paid
  const price = Number(v.price) || 0
  const phone = String(v.contact ?? '').replace(/[^\d+]/g, '')
  const setStatus = (status) => { if (status === v.status) return; update('vendors', v.id, { status }, `mengubah status ${v.name} menjadi ${status}`); toast(`${v.name}: ${status}`, 'info') }
  return (
    <Modal open onClose={onClose} title={v.name}>
      <div className="grid gap-4">
        <div className="text-center">
          <p className="text-sm text-[var(--label2)]">{categoryName(v.category)}</p>
          <p className="t-bold text-[34px] leading-tight tabular-nums">{rupiah(price)}</p>
          {PRICE_UNITS[v.unit] && <p className="text-[13px] text-[var(--label2)]">{rupiah(v.unitPrice)}/{UNIT_SHORT[v.unit]} × {v.qty ?? 0} {UNIT_SHORT[v.unit]}{Number(v.basePrice) ? ` + ${rupiahShort(v.basePrice)}` : ''} · dari daftar tamu</p>}
          <div className="mt-1.5 flex justify-center"><Stars value={v.rating} /></div>
        </div>
        <QuickActions items={[
          phone.length > 5 && { icon: Phone, label: 'Telepon', href: `tel:${phone}` },
          phone.length > 5 && { icon: MessageCircle, label: 'WhatsApp', href: `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '62')}` },
          { icon: Receipt, label: 'Catat bayar', onClick: () => onPay({ vendorId: v.id, category: v.category, title: `${paid > 0 ? 'Pelunasan' : 'DP'} ${v.name}` }) },
          { icon: Pencil, label: 'Ubah', onClick: onEdit },
        ]} />
        <div role="tablist" aria-label="Status vendor" className="flex">{VENDOR_STATUS.map((x) => <button key={x} type="button" role="tab" aria-selected={v.status === x} onClick={() => setStatus(x)} className="t-med h-9 min-w-0 flex-1 cursor-pointer truncate text-sm md:text-[13px]">{x}</button>)}</div>
        <Group>
          <div className="px-4 pb-4 pt-3.5"><div className="mb-2 flex justify-between gap-3 text-base"><span>Dibayar</span><span className="tabular-nums text-[var(--label2)]">{rupiahShort(paid)} / {rupiahShort(price)}</span></div><ProgressBar value={price ? (paid / price) * 100 : 0} /></div>
          {price > paid && <Cell title="Sisa bayar" value={rupiah(price - paid)} />}
          {v.payDue && v.status !== 'Lunas' && <Cell title="Lunasi sebelum" value={fmtDate(v.payDue)} />}
        </Group>
        {v.notes && <p translate="no" className="whitespace-pre-wrap rounded-[22px] bg-[var(--card)] p-4 text-base leading-snug">{v.notes}</p>}
        <ReviewBadge col="vendors" item={v} onEdit={onEdit} compact />
      </div>
    </Modal>
  )
}

export default function Vendors() {
  const { data, remove, toast } = useStore()
  const [cat, setCat] = useState('semua')
  const [edit, setEdit] = useState(null)
  const [view, setView] = useState(null) // id vendor yang dibuka
  const [picking, setPicking] = useState(false) // mode pilih untuk membandingkan
  const [compare, setCompare] = useState([])
  const [showCmp, setShowCmp] = useState(false)
  const [pay, setPay] = useState(null)
  const cats = BUDGET_CATEGORIES.filter((c) => data.vendors.some((v) => v.category === c.id))
  const list = data.vendors.filter((v) => cat === 'semua' || v.category === cat)
  const cmpList = data.vendors.filter((v) => compare.includes(v.id))
  const toggleCmp = (id) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id]))
  const minPrice = Math.min(...cmpList.map((v) => v.price))
  const maxRating = Math.max(...cmpList.map((v) => v.rating))
  const num = (n) => String(Math.round(n))
  const booked = data.vendors.filter((v) => BOOKED.includes(v.status))
  const cur = data.vendors.find((v) => v.id === view)

  return (
    <div className="mx-auto grid max-w-4xl gap-4 pb-4">
      <PageHeader title="Vendor"
        actions={<>{data.vendors.length > 1 && !picking && <Button icon={Scale} onClick={() => { setPicking(true); setCompare([]); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Bandingkan vendor</Button>}<Button icon={Plus} onClick={() => setEdit({})}>Tambah vendor</Button></>} />
      <Stats label="Ringkasan vendor" items={[
        { img: IMG.operations, label: 'Survei & nego', num: data.vendors.length - booked.length, fmt: num, sub: 'Masih dipertimbangkan' },
        { icon: Handshake, label: 'Dibooking', num: booked.length, fmt: num, sub: `${booked.filter((v) => v.status === 'Lunas').length} sudah lunas`, pct: data.vendors.length ? (booked.length / data.vendors.length) * 100 : 0 },
        { icon: BadgeCheck, label: 'Nilai booking', num: booked.reduce((n, v) => n + (Number(v.price) || 0), 0), fmt: rupiahShort, sub: 'Total harga vendor terpilih' },
      ]} />
      {cats.length > 1 && <Chips label="Kategori vendor" value={cat} onChange={setCat} options={[{ id: 'semua', label: 'Semua' }, ...cats.map((c) => ({ id: c.id, label: c.name, count: data.vendors.filter((v) => v.category === c.id).length }))]} />}
      {picking && <div className="flex items-center gap-3 rounded-[22px] bg-[var(--card)] py-2 pl-4 pr-2"><p className="min-w-0 flex-1 text-sm leading-snug">{compare.length < 2 ? 'Pilih 2 sampai 4 vendor untuk dibandingkan.' : `${compare.length} vendor dipilih`}</p><Button size="sm" variant="ghost" onClick={() => { setPicking(false); setCompare([]) }}>Batal</Button><Button size="sm" disabled={compare.length < 2} onClick={() => setShowCmp(true)}>Bandingkan</Button></div>}

      {list.length === 0 ? <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={Store} title="Belum ada vendor" text="Catat vendor yang sedang kalian survei." action={<Button onClick={() => setEdit({})}>Tambah vendor</Button>} /></div> : (
        <ul className="ios-group">
          {list.map((v) => {
            const I = CATEGORY_ICON[v.category] ?? Store
            const price = Number(v.price) || 0, paid = vendorPayments(data, v.id).paid
            return (
              <ItemRow key={v.id} title={v.name} value={rupiahShort(price)} onOpen={() => (picking ? toggleCmp(v.id) : setView(v.id))} onDelete={picking ? undefined : () => { if (remove('vendors', v.id, `menghapus vendor ${v.name}`)) toast('Vendor dihapus', 'delete') }}
                lead={picking ? <CheckDot done={compare.includes(v.id)} onClick={() => toggleCmp(v.id)} label={`Bandingkan ${v.name}`} /> : <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--solid)] text-white"><I size={20} aria-hidden="true" /></span>}
                sub={<><span className={cx(BOOKED.includes(v.status) && 'text-rose-dark')}>{v.status}</span> · <span>{categoryName(v.category)}</span>{v.rating ? ` · ★ ${v.rating}` : ''}</>}
                footer={<>{(paid > 0 || BOOKED.includes(v.status)) && <div className="mt-2 flex items-center gap-3"><div className="flex-1"><ProgressBar value={price ? (paid / price) * 100 : 0} /></div><span className="text-[13px] text-[var(--label2)]">{price - paid > 0 ? `sisa ${rupiahShort(price - paid)}` : 'lunas'}</span></div>}<ReviewBadge col="vendors" item={v} onEdit={() => setEdit(v)} compact /></>} />
            )
          })}
        </ul>
      )}

      {cur && !edit && !pay && <VendorSheet v={cur} onClose={() => setView(null)} onEdit={() => setEdit(cur)} onPay={setPay} />}
      {pay && <TxForm initial={pay} onClose={() => setPay(null)} />}
      <Modal open={showCmp} onClose={() => setShowCmp(false)} title="Bandingkan vendor" wide>
        <div className="overflow-x-auto scrollbar-thin">
          <div className="grid min-w-[520px] gap-3" style={{ gridTemplateColumns: `110px repeat(${cmpList.length}, minmax(0,1fr))` }}>
            <div />
            {cmpList.map((v) => (
              <div key={v.id} className="rounded-[14px] bg-[var(--card)] p-3 text-center">
                <button onClick={() => toggleCmp(v.id)} aria-label={`Keluarkan ${v.name}`} className="float-right opacity-50 hover:opacity-100 cursor-pointer"><X size={14} /></button>
                <p className="t-bold truncate text-sm">{v.name}</p>
                <p className="truncate text-xs opacity-65">{categoryName(v.category)}</p>
              </div>
            ))}
            {[
              ['Harga', (v) => <span className={cx('t-bold', v.price === minPrice && 'text-rose-dark')}>{rupiah(v.price)}{v.price === minPrice && <span className="t-med block text-[11px]">termurah</span>}</span>],
              ['Rating', (v) => <div className="flex flex-col items-center"><Stars value={v.rating} />{v.rating === maxRating && <span className="t-med text-[11px] text-rose-dark">favorit</span>}</div>],
              ['Status', (v) => <Pill color={STATUS_COLOR[v.status]}>{v.status}</Pill>],
              ['Kontak', (v) => <span className="text-xs">{v.contact}</span>],
              ['Catatan', (v) => <span className="text-xs opacity-75">{v.notes || '-'}</span>],
            ].map(([label, render]) => (
              <div key={label} className="contents">
                <div className="t-med flex items-center text-[13px] text-[var(--label2)]">{label}</div>
                {cmpList.map((v) => <div key={v.id} className="flex items-center justify-center rounded-[14px] bg-[var(--card)] p-3 text-center text-sm">{render(v)}</div>)}
              </div>
            ))}
          </div>
        </div>
      </Modal>
      {edit && <VendorForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
