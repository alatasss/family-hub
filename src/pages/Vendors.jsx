import { useState } from 'react'
import { ReviewBadge } from '../components/Review'
import { isOpen } from '../lib/approval'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import { Store, Plus, Phone, Pencil, Scale, X, Search as SearchIcon, Handshake, BadgeCheck, Star, Receipt } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Modal, Field, FormActions, Empty, Stars, IconBadge, MoneyInput } from '../components/ui'
import { StatCard } from '../components/Dash'
import { BUDGET_CATEGORIES, CATEGORY_ICON, VENDOR_STATUS, categoryName } from '../data/constants'
import { rupiah, rupiahShort, cx, fmtDate } from '../lib/utils'
import { vendorPayments } from '../lib/premarital'
import { PRICE_UNITS, guestCounts } from '../lib/links'
import { TxForm } from './Budget'

const STATUS_COLOR = { Survei: '#9A8A88', Negosiasi: '#D9883E', Booking: '#D95F6B', Lunas: '#3E9C78' }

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
    <Modal img={IMG.vendor} open onClose={onClose} title={initial?.id ? 'Ubah vendor' : 'Tambah vendor'}>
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
          <p className="-mt-1 rounded-xl bg-[#62BE9A]/10 px-3 py-2 text-xs text-[#287A5A] dark:text-[#6FD8AE]">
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

export default function Vendors() {
  const { data, update, toast } = useStore()
  const [cat, setCat] = useState('semua')
  const [edit, setEdit] = useState(null)
  const [compare, setCompare] = useState([])
  const [showCmp, setShowCmp] = useState(false)
  const [pay, setPay] = useState(null)
  const cats = BUDGET_CATEGORIES.filter((c) => data.vendors.some((v) => v.category === c.id))
  const list = data.vendors.filter((v) => cat === 'semua' || v.category === cat)
  const cmpList = data.vendors.filter((v) => compare.includes(v.id))
  const toggleCmp = (id) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id]))
  const nextStatus = (v) => {
    const s = VENDOR_STATUS[(VENDOR_STATUS.indexOf(v.status) + 1) % VENDOR_STATUS.length]
    update('vendors', v.id, { status: s }, `mengubah status ${v.name} menjadi ${s}`); toast(`${v.name}: ${s}`, 'info')
  }
  const minPrice = Math.min(...cmpList.map((v) => v.price))
  const maxRating = Math.max(...cmpList.map((v) => v.rating))

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.vendor} icon={Store} title="Vendor"
        actions={<><Button variant="ghost" icon={Scale} disabled={compare.length < 2} onClick={() => setShowCmp(true)}>Bandingkan{compare.length > 0 && <span className="act-badge">{compare.length}</span>}</Button><Button icon={Plus} onClick={() => setEdit({})}>Tambah vendor</Button></>} />

      <section aria-label="Ringkasan vendor" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { img: STILL.vendor, icon: Store, label: 'Total vendor', num: data.vendors.length, fmt: (n) => String(Math.round(n)), sub: `${cats.length} kategori` },
          { img: STILL.operations, icon: SearchIcon, label: 'Survei & nego', num: data.vendors.filter((v) => v.status === 'Survei' || v.status === 'Negosiasi').length, fmt: (n) => String(Math.round(n)), sub: 'Masih dipertimbangkan' },
          { img: STILL.goals, icon: Handshake, label: 'Dibooking', num: data.vendors.filter((v) => v.status === 'Booking' || v.status === 'Lunas').length, fmt: (n) => String(Math.round(n)), sub: `${data.vendors.filter((v) => v.status === 'Lunas').length} sudah lunas`, pct: data.vendors.length ? (data.vendors.filter((v) => v.status === 'Booking' || v.status === 'Lunas').length / data.vendors.length) * 100 : 0 },
          { img: STILL.finance, icon: BadgeCheck, label: 'Nilai booking', num: data.vendors.filter((v) => v.status === 'Booking' || v.status === 'Lunas').reduce((n, v) => n + (Number(v.price) || 0), 0), fmt: rupiahShort, sub: 'Total harga vendor terpilih' },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>

      <div className="flex shrink-0 flex-wrap gap-2">
        {[{ id: 'semua', name: 'Semua' }, ...cats].map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={cx('t-med rounded-full px-3 py-1.5 text-xs transition cursor-pointer', cat === c.id ? 'rose-grad' : 'glass-strong')}>
            {c.name} {c.id !== 'semua' && <span className="opacity-70">· {data.vendors.filter((v) => v.category === c.id).length}</span>}
          </button>
        ))}
      </div>
      {compare.length > 0 && compare.length < 2 && <p className="text-xs opacity-70">Pilih minimal 2 vendor (sebaiknya dalam kategori yang sama) untuk dibandingkan.</p>}

      {list.length === 0 ? <Glass className="fit-fill"><Empty icon={Store} title="Belum ada vendor" text="Catat vendor yang sedang kalian survei." action={<Button icon={Plus} onClick={() => setEdit({})}>Tambah vendor</Button>} /></Glass> : (
        <div className="fit-fill fit-scroll grid content-start gap-3 pr-1 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((v, i) => {
            const I = CATEGORY_ICON[v.category] ?? Store
            const picked = compare.includes(v.id)
            return (
              <motion.div key={v.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className={cx('glass glass-hover flex flex-col p-4', picked && 'ring-2 ring-rose')}>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose text-white"><I size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="t-bold truncate text-sm">{v.name}</h3>
                    <p className="truncate text-xs opacity-65">{categoryName(v.category)}</p>
                  </div>
                  <button onClick={() => nextStatus(v)} title="Klik untuk ubah status" className="cursor-pointer"><Pill color={STATUS_COLOR[v.status]}>{v.status}</Pill></button>
                </div>
                <p className="t-bold mt-3 text-2xl text-rose-dark">{rupiah(v.price)}</p>
                {PRICE_UNITS[v.unit] && <p className="text-[11px] opacity-65">{rupiah(v.unitPrice)}/{UNIT_SHORT[v.unit]} × {v.qty ?? 0} {UNIT_SHORT[v.unit]}{Number(v.basePrice) ? ` + ${rupiahShort(v.basePrice)}` : ''} · dari daftar tamu</p>}
                {v.payDue && v.status !== 'Lunas' && <p className="t-med mt-1 text-[11px] text-[#B5653A]">Lunasi sebelum {fmtDate(v.payDue, { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
                {(() => {
                  const vp = vendorPayments(data, v.id)
                  const price = Number(v.price) || 0
                  if (!vp.paid && !['Booking', 'Lunas'].includes(v.status)) return null
                  return (
                    <div className="mt-2">
                      <div className="h-1.5 overflow-hidden rounded-full bg-rose/12"><div className="h-full rounded-full bg-[#62BE9A]" style={{ width: `${price ? Math.min(100, (vp.paid / price) * 100) : 0}%` }} /></div>
                      <p className="mt-1 flex justify-between gap-2 text-[11px]"><span className="t-med text-[#3E9C78]">Dibayar {rupiahShort(vp.paid)}</span><span className="opacity-65">{price - vp.paid > 0 ? `sisa ${rupiahShort(price - vp.paid)}` : 'lunas'}</span></p>
                    </div>
                  )
                })()}
                <div className="mt-1 flex items-center justify-between">
                  <Stars value={v.rating} />
                  <a href={`tel:${v.contact}`} className="t-med flex items-center gap-1 text-xs text-[#3E9C78] hover:underline"><Phone size={12} />{v.contact}</a>
                </div>
                {v.notes && <p className="mt-3 flex-1 rounded-xl bg-[#62BE9A]/8 p-3 text-xs leading-relaxed">{v.notes}</p>}
                <ReviewBadge col="vendors" item={v} onEdit={() => setEdit(v)} compact />
                <div className="mt-3 flex items-center justify-between border-t border-rose/10 pt-3">
                  <span className="flex items-center gap-1.5 text-xs opacity-65"><Avatar who={v.createdBy} size={18} ring={false} />Dicatat</span>
                  <div className="flex gap-1">
                    <label className="t-med flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs hover:bg-white/40 dark:hover:bg-white/10">
                      <input type="checkbox" checked={picked} onChange={() => toggleCmp(v.id)} className="accent-rose" /> Bandingkan
                    </label>
                    <button onClick={() => setPay({ vendorId: v.id, category: v.category, title: `${vendorPayments(data, v.id).paid > 0 ? 'Pelunasan' : 'DP'} ${v.name}` })} aria-label={`Catat pembayaran ${v.name}`} title="Catat pembayaran" className="rounded-lg p-1.5 opacity-60 hover:opacity-100 cursor-pointer"><Receipt size={14} /></button>
                    <button onClick={() => setEdit(v)} aria-label={`Ubah ${v.name}`} className="rounded-lg p-1.5 opacity-60 hover:opacity-100 cursor-pointer"><Pencil size={14} /></button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {pay && <TxForm initial={pay} onClose={() => setPay(null)} />}
      <Modal img={IMG.vendor} open={showCmp} onClose={() => setShowCmp(false)} title="Bandingkan Vendor" wide>
        <div className="overflow-x-auto scrollbar-thin">
          <div className="grid min-w-[520px] gap-3" style={{ gridTemplateColumns: `110px repeat(${cmpList.length}, minmax(0,1fr))` }}>
            <div />
            {cmpList.map((v) => (
              <div key={v.id} className="glass p-3 text-center">
                <button onClick={() => toggleCmp(v.id)} aria-label={`Keluarkan ${v.name}`} className="float-right opacity-50 hover:opacity-100 cursor-pointer"><X size={14} /></button>
                <p className="t-bold truncate text-sm">{v.name}</p>
                <p className="truncate text-xs opacity-65">{categoryName(v.category)}</p>
              </div>
            ))}
            {[
              ['Harga', (v) => <span className={cx('t-bold', v.price === minPrice && 'text-[#3E9C78]')}>{rupiah(v.price)}{v.price === minPrice && <span className="t-med block text-[11px]">termurah</span>}</span>],
              ['Rating', (v) => <div className="flex flex-col items-center"><Stars value={v.rating} />{v.rating === maxRating && <span className="t-med text-[11px] text-rose-dark">favorit</span>}</div>],
              ['Status', (v) => <Pill color={STATUS_COLOR[v.status]}>{v.status}</Pill>],
              ['Kontak', (v) => <span className="text-xs">{v.contact}</span>],
              ['Catatan', (v) => <span className="text-xs opacity-75">{v.notes || '-'}</span>],
            ].map(([label, render]) => (
              <div key={label} className="contents">
                <div className="t-med flex items-center text-[11px] uppercase tracking-wide opacity-55">{label}</div>
                {cmpList.map((v) => <div key={v.id} className="glass-strong flex items-center justify-center p-3 text-center text-sm">{render(v)}</div>)}
              </div>
            ))}
          </div>
        </div>
      </Modal>
      {edit && <VendorForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
