import { useState } from 'react'
import { Gift, Plus, ShoppingBag, Wallet } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar, Modal, Field, WhoSelect, FormActions, Empty, Toggle, MoneyInput, WalletSelect, defaultWallet } from '../components/ui'
import { Section, CheckDot, ItemRow } from '../components/ios'
import { Stats } from '../components/Dash'
import { rupiah, rupiahShort, addDays } from '../lib/utils'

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
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah barang' : 'Tambah barang'} subtitle="Yang sudah dibeli otomatis masuk Anggaran (Mahar & Seserahan)">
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
  const { data, update, remove, toast, celebrate } = useStore()
  const [edit, setEdit] = useState(null)
  const items = data.seserahan
  const total = items.reduce((s, i) => s + i.price, 0)
  const bought = items.filter((i) => i.bought)
  const toggle = (i) => {
    update('seserahan', i.id, { bought: !i.bought, boughtAt: !i.bought ? addDays(0) : '' }, !i.bought ? `membeli '${i.name}'` : `menandai '${i.name}' belum dibeli`)
    if (!i.bought) { toast(`'${i.name}' sudah dibeli`); if (bought.length + 1 === items.length) celebrate() }
  }

  const sum = (list) => list.reduce((n, i) => n + (Number(i.price) || 0), 0)
  return (
    <div className="mx-auto grid max-w-4xl gap-4 pb-4">
      <PageHeader title="Seserahan" actions={<Button icon={Plus} onClick={() => setEdit({})}>Tambah barang</Button>} />
      <Stats label="Ringkasan seserahan" items={[
        { icon: ShoppingBag, label: 'Sudah dibeli', num: bought.length, fmt: (n) => `${Math.round(n)}/${items.length}`, sub: items.length ? `${Math.round((bought.length / items.length) * 100)}% terbeli` : 'Belum ada barang', pct: items.length ? (bought.length / items.length) * 100 : 0 },
        { icon: Gift, label: 'Total estimasi', num: total, fmt: rupiahShort, sub: `${items.length} barang` },
        { icon: Wallet, label: 'Sisa belanja', num: sum(items.filter((i) => !i.bought)), fmt: rupiahShort, sub: `${items.length - bought.length} barang lagi` },
      ]} />
      {items.length === 0 ? <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={Gift} title="Daftar masih kosong" text="Mulai catat mahar dan isi seserahan." action={<Button onClick={() => setEdit({})}>Tambah barang</Button>} /></div> : (
        <div className="grid gap-6 pt-1">
          {['Mahar', 'Seserahan'].map((type) => {
            const list = items.filter((i) => (type === 'Mahar' ? i.type === 'Mahar' : i.type !== 'Mahar')).sort((a, b) => Number(!!a.bought) - Number(!!b.bought))
            return list.length > 0 && (
              <Section key={type} title={type} right={<span className="t-med text-sm tabular-nums text-[var(--label2)]">{rupiahShort(sum(list))}</span>}>
                <ul className="ios-group">
                  {list.map((i) => (
                    <ItemRow key={i.id} title={i.name} done={i.bought} sub={rupiah(i.price)} right={<Avatar who={i.buyer} size={26} ring={false} />} onOpen={() => setEdit(i)}
                      onDelete={() => { remove('seserahan', i.id, `menghapus '${i.name}'`); toast('Barang dihapus', 'delete') }}
                      lead={<CheckDot done={i.bought} onClick={() => toggle(i)} label={i.bought ? `Tandai '${i.name}' belum dibeli` : `Tandai '${i.name}' sudah dibeli`} />} />
                  ))}
                </ul>
              </Section>
            )
          })}
        </div>
      )}
      {edit && <ItemForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
