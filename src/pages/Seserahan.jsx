import { useState } from 'react'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import { Gift, Plus, Check, Pencil, Gem, ShoppingBag, Wallet } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, CardTitle, Toggle, MoneyInput, WalletSelect, defaultWallet } from '../components/ui'
import { StatCard } from '../components/Dash'
import { rupiah, rupiahShort, cx, addDays } from '../lib/utils'

function ItemForm({ initial, onClose }) {
  const { data, add, update, remove, toast, user } = useStore()
  const [f, setF] = useState(initial?.id ? initial : { name: '', type: 'Seserahan', price: '', bought: false, buyer: user, walletId: defaultWallet(data) })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast('Nama barang wajib diisi', 'warn')
    const rec = { ...f, price: Number(f.price) || 0, boughtAt: f.bought ? f.boughtAt || addDays(0) : '' }
    if (initial?.id) { update('seserahan', f.id, rec, `memperbarui ${f.type.toLowerCase()} '${f.name}'`); toast('Barang disimpan') }
    else { add('seserahan', rec, `menambahkan ${f.type.toLowerCase()} '${f.name}'`); toast('Barang ditambahkan') }
    onClose()
  }
  return (
    <Modal img={IMG.seserahan} open onClose={onClose} title={initial?.id ? 'Ubah barang' : 'Tambah barang'} subtitle="Yang sudah dibeli otomatis masuk Anggaran (Mahar & Seserahan)">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Nama barang"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jenis"><select className="input" value={f.type} onChange={set('type')}><option>Mahar</option><option>Seserahan</option></select></Field>
          <Field label="Harga"><MoneyInput value={f.price} onChange={set('price')} /></Field>
        </div>
        <Field label="Dibeli oleh"><WhoSelect value={f.buyer} onChange={set('buyer')} /></Field>
        <Field label="Status"><Toggle checked={f.bought} onChange={(b) => setF({ ...f, bought: b })} on="Sudah dibeli" off="Belum dibeli" label="Sudah dibeli" /></Field>
        {f.bought && <WalletSelect value={f.walletId} onChange={(v) => setF({ ...f, walletId: v })} />}
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('seserahan', f.id, `menghapus '${f.name}'`); toast('Barang dihapus', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

export default function Seserahan() {
  const { data, update, toast, celebrate } = useStore()
  const [edit, setEdit] = useState(null)
  const items = data.seserahan
  const total = items.reduce((s, i) => s + i.price, 0)
  const bought = items.filter((i) => i.bought)
  const toggle = (i) => {
    update('seserahan', i.id, { bought: !i.bought, boughtAt: !i.bought ? addDays(0) : '' }, !i.bought ? `membeli '${i.name}'` : `menandai '${i.name}' belum dibeli`)
    if (!i.bought) { toast(`'${i.name}' sudah dibeli`); if (bought.length + 1 === items.length) celebrate() }
  }

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.seserahan} icon={Gift} title="Seserahan" subtitle="Mahar & barang seserahan · otomatis masuk Anggaran"
        actions={<Button icon={Plus} onClick={() => setEdit({})}>Tambah barang</Button>} />
      <section aria-label="Ringkasan seserahan" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { img: STILL.premarital, icon: Gem, label: 'Mahar', num: items.filter((i) => i.type === 'Mahar').length, fmt: (n) => `${Math.round(n)} barang`, sub: rupiahShort(items.filter((i) => i.type === 'Mahar').reduce((s, i) => s + i.price, 0)) },
          { img: STILL.seserahan, icon: Gift, label: 'Total estimasi', num: total, fmt: rupiahShort, sub: `${items.length} barang` },
          { img: STILL.checklist, icon: ShoppingBag, label: 'Sudah dibeli', num: bought.length, fmt: (n) => `${Math.round(n)}/${items.length}`, sub: items.length ? `${Math.round((bought.length / items.length) * 100)}% terbeli` : 'Belum ada barang', pct: items.length ? (bought.length / items.length) * 100 : 0 },
          { img: STILL.budget, icon: Wallet, label: 'Sisa belanja', num: items.filter((i) => !i.bought).reduce((s, i) => s + i.price, 0), fmt: rupiahShort, sub: `${items.length - bought.length} barang lagi` },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>

      {items.length === 0 ? <Glass className="fit-fill"><Empty icon={Gift} title="Daftar masih kosong" text="Mulai catat mahar dan isi seserahan." action={<Button icon={Plus} onClick={() => setEdit({})}>Tambah barang</Button>} /></Glass> : <div className="fit-fill grid gap-4 md:grid-cols-2">{['Mahar', 'Seserahan'].map((type) => (
        <Glass key={type} className="flex min-h-0 flex-col p-4">
          <CardTitle icon={type === 'Mahar' ? Gem : Gift} right={<span className="t-med rounded-full bg-[#62BE9A]/12 px-2 py-0.5 text-[11px] text-[#3E9C78]">{items.filter((i) => i.type === type && i.bought).length}/{items.filter((i) => i.type === type).length} dibeli</span>}>{type}</CardTitle>
          <ul className="fit-scroll flex-1 space-y-2 pr-1">
            {items.filter((i) => i.type === type).map((i) => (
              <motion.li layout key={i.id} className={cx('glass-strong flex items-center gap-3 p-3', i.bought && 'opacity-75')}>
                <button onClick={() => toggle(i)} aria-label={i.bought ? `Tandai '${i.name}' belum dibeli` : `Tandai '${i.name}' sudah dibeli`}
                  className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition cursor-pointer', i.bought ? 'rose-grad border-transparent' : 'border-rose/60 hover:bg-rose/15')}>
                  {i.bought && <Check size={12} strokeWidth={3} />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={cx('t-med truncate text-sm', i.bought && 'line-through')}>{i.name}</p>
                  <p className="text-xs opacity-65">{rupiah(i.price)}</p>
                </div>
                <Pill color={i.bought ? '#3E9C78' : '#D95F6B'}>{i.bought ? 'Sudah' : 'Belum'}</Pill>
                <Avatar who={i.buyer} size={24} />
                <button onClick={() => setEdit(i)} aria-label={`Ubah ${i.name}`} className="opacity-60 hover:opacity-100 cursor-pointer"><Pencil size={14} /></button>
              </motion.li>
            ))}
          </ul>
        </Glass>
      ))}</div>}
      {edit && <ItemForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
