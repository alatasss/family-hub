/* Dompet & Kantong — ke mana uang keluarga disimpan, mengalir, dan dibagi.
 * Saldo dihitung otomatis dari Arus Kas (lib/finance.js): pemasukan, pengeluaran, dan pindah dana antar dompet. */
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, ArrowLeftRight, Split, Pencil, Trash2, Landmark, Wallet, Smartphone, PiggyBank, Mail, TriangleAlert, ArrowDownLeft, ArrowUpRight, ReceiptText } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Button, Modal, Field, FormActions, Empty, ProgressBar, Avatar, MoneyInput } from '../components/ui'
import { Section, Group, Cell, ItemRow, QuickActions } from '../components/ios'
import { ReviewBadge } from '../components/Review'
import { COL_IMG } from '../data/illus'
import { ItemForm } from './Collection'
import { walletStats, txOfWallet, isTransfer, isIncome, isLive, TRANSFER, walletName } from '../lib/finance'
import { locale } from '../lib/i18n'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

// semuanya cukup gelap untuk teks putih di atas kartu (≥ 4,5:1)
const PALETTE = ['#00883A', '#0B5C33', '#177A52', '#2F6B2A', '#0A6B5C', '#17362A']
const KIND_ICON = { 'Rekening bank': Landmark, 'Dompet tunai': Wallet, 'E-wallet': Smartphone, 'Kantong anggaran': Mail, 'Kantong tabungan': PiggyBank }
const PRESETS = [
  { name: 'Rekening utama', kind: 'Rekening bank' },
  { name: 'Dompet tunai', kind: 'Dompet tunai' },
  { name: 'E-wallet', kind: 'E-wallet' },
  { name: 'Kantong belanja dapur', kind: 'Kantong anggaran' },
  { name: 'Kantong tagihan', kind: 'Kantong anggaran' },
  { name: 'Kantong darurat', kind: 'Kantong tabungan' },
]
const masked = (n) => (n && String(n).length > 4 ? `••${String(n).slice(-4)}` : n)
const sum = (list, f) => list.reduce((n, x) => n + (Number(f(x)) || 0), 0)

/** autoNew 'move' = langsung membuka formulir pindah dana (dari Beranda) */
export default function WalletsPage({ setPage, autoNew }) {
  const { data } = useStore()
  const wallets = data.fin_wallets ?? []
  const st = useMemo(() => walletStats(data), [data])
  const [form, setForm] = useState(() => (autoNew === 'move' && wallets.length > 1 ? { col: 'fin_tx', initial: { date: addDays(0), type: TRANSFER } } : null)) // { col, initial }
  const [split, setSplit] = useState(false)
  const [del, setDel] = useState(null)
  const [view, setView] = useState(null) // id dompet yang dibuka
  const today = addDays(0)
  const colorOf = (id) => PALETTE[Math.max(0, wallets.findIndex((w) => w.id === id)) % PALETTE.length]

  const newWallet = (preset = {}) => setForm({ col: 'fin_wallets', initial: { since: today, ...preset } })
  const newTx = (initial) => setForm({ col: 'fin_tx', initial: { date: today, ...initial } })
  const stats = [...st.by.values()]
  const flow = { in: sum(stats, (s) => s.mIn), out: sum(stats, (s) => s.mOut), moved: sum(stats, (s) => s.mTout) }
  const pockets = wallets.filter((w) => Number(w.budget) > 0)
  const pocketBudget = sum(pockets, (w) => w.budget)
  const pocketUsed = sum(pockets, (w) => st.by.get(w.id)?.mOut)
  const unused = PRESETS.filter((p) => !wallets.some((w) => w.name.toLowerCase() === p.name.toLowerCase()))
  const monthName = new Date().toLocaleDateString(locale(), { month: 'long', year: 'numeric' })

  const cur = wallets.find((w) => w.id === view)
  const diff = flow.in - flow.out
  return (
    <div className="mx-auto max-w-6xl pb-4">
      <PageHeader title="Dompet" actions={<Button icon={Plus} onClick={() => newWallet()}>Tambah dompet</Button>} />
      {wallets.length === 0 ? (
        <div className="grid gap-6">
          <div className="rounded-[26px] bg-[var(--card)]"><Empty img={COL_IMG.fin_wallets} title="Belum ada dompet" text="Pisahkan uang ke rekening, dompet tunai, e-wallet, dan kantong anggaran. Saldonya terhitung otomatis dari Arus Kas." action={<Button onClick={() => newWallet()}>Tambah dompet</Button>} /></div>
          <Presets list={PRESETS} onPick={newWallet} />
        </div>
      ) : (
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
          <div className="grid gap-6">
            {/* tumpukan kartu seperti Apple Wallet: kepala kartu selalu terlihat, ketuk untuk membuka */}
            <ul className="md:grid md:grid-cols-2 md:gap-3" aria-label="Dompet">
              {wallets.map((w) => <WalletCard key={w.id} w={w} s={st.by.get(w.id)} color={colorOf(w.id)} onOpen={() => setView(w.id)} />)}
            </ul>
            <QuickActions items={[
              { icon: ReceiptText, label: 'Catat', onClick: () => newTx({}) },
              wallets.length > 1 && { icon: ArrowLeftRight, label: 'Pindah dana', onClick: () => newTx({ type: TRANSFER }) },
              wallets.length > 1 && { icon: Split, label: 'Bagi dana', onClick: () => setSplit(true) },
            ]} />
            {st.none.count > 0 && (
              <button type="button" onClick={() => setPage('fin_tx')} className="flex w-full cursor-pointer items-start gap-3 rounded-[22px] bg-[var(--card)] p-4 text-left text-sm leading-snug active:opacity-70">
                <TriangleAlert size={19} className="mt-0.5 shrink-0 text-blush-dark" aria-hidden="true" />
                <span className="min-w-0 flex-1"><span className="t-med">{st.none.count} transaksi</span> <span>belum dimasukkan ke dompet, jadi belum ikut saldo mana pun.</span></span>
              </button>
            )}
          </div>
          <div className="grid gap-6">
            <Section title={monthName}>
              <Group>
                <Cell title="Total saldo" value={<span className="t-bold text-[var(--label)]">{rupiah(st.total)}</span>} />
                <Cell title="Uang masuk" value={rupiah(flow.in)} />
                <Cell title="Uang keluar" value={rupiah(flow.out)} />
                {flow.moved > 0 && <Cell title="Dipindah antar dompet" value={rupiah(flow.moved)} />}
                <Cell title="Selisih" value={<span className={cx(diff < 0 ? 'text-blush-dark' : 'text-rose-dark')}>{rupiah(diff)}</span>} />
                {pocketBudget > 0 && (
                  <div className="ml-4 border-t-[.5px] border-[var(--line)] py-3.5 pr-4">
                    <div className="mb-2 flex justify-between gap-3 text-base"><span>Jatah kantong</span><span className="tabular-nums text-[var(--label2)]">{rupiahShort(pocketUsed)} / {rupiahShort(pocketBudget)}</span></div>
                    <ProgressBar value={(pocketUsed / pocketBudget) * 100} over={pocketUsed > pocketBudget} />
                  </div>
                )}
              </Group>
            </Section>
            {unused.length > 0 && <Section title="Tambah cepat"><Presets list={unused} onPick={newWallet} /></Section>}
          </div>
        </div>
      )}

      {cur && !form && !del && <WalletSheet w={cur} s={st.by.get(cur.id)} color={colorOf(cur.id)} canMove={wallets.length > 1} onClose={() => setView(null)}
        onEdit={() => setForm({ col: 'fin_wallets', initial: cur })} onDelete={() => setDel(cur)} onTx={() => newTx({ wallet: cur.id })} onMove={() => newTx({ type: TRANSFER, wallet: cur.id })} onOpenTx={(t) => setForm({ col: 'fin_tx', initial: t })} />}
      {form && <ItemForm col={form.col} initial={form.initial} onClose={() => setForm(null)} />}
      {split && <SplitModal onClose={() => setSplit(false)} />}
      {del && <DeleteWallet w={del} used={txOfWallet(data, del.id).length} onClose={() => setDel(null)} />}
    </div>
  )
}

const Presets = ({ list, onPick }) => (
  <Group>{list.map((p) => <Cell key={p.name} icon={KIND_ICON[p.kind] ?? Wallet} title={p.name} right={<Plus size={20} strokeWidth={2.2} className="text-rose-dark" aria-hidden="true" />} chevron={false} onClick={() => onPick(p)} />)}</Group>
)

/** Satu dompet sebagai kartu. Ponsel: bertumpuk, hanya kepala kartu yang terlihat kecuali kartu terakhir. */
function WalletCard({ w, s, color, onOpen }) {
  const Icon = KIND_ICON[w.kind] ?? Wallet
  const budget = Number(w.budget) || 0, min = Number(w.min) || 0
  const bal = s?.balance ?? 0, used = s?.mOut ?? 0
  const warn = used > budget && budget > 0 ? `Lebih ${rupiahShort(used - budget)}` : min > 0 && bal < min ? `Di bawah saldo minimum ${rupiahShort(min)}` : ''
  return (
    <li className="relative isolate max-md:[&+li]:-mt-[92px]">
      <motion.button type="button" onClick={onOpen} whileTap={{ scale: 0.98 }} style={{ background: color }} className="flex h-[168px] w-full cursor-pointer flex-col rounded-[24px] p-4 text-left text-white shadow-[0_-6px_20px_-10px_rgba(0,0,0,.45)] md:shadow-none">
        <span className="flex h-11 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/18"><Icon size={20} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span translate="no" className="t-med block truncate text-[17px] leading-tight">{w.name}</span><span className="block truncate text-[13px] text-white/80">{[w.kind, masked(w.number)].filter(Boolean).join(' · ')}</span></span>
          <span className="t-bold shrink-0 text-[19px] tabular-nums">{rupiahShort(bal)}</span>
        </span>
        <span className="mt-auto block text-[13px]">
          {budget > 0 ? <>
            <span className="mb-1.5 flex justify-between gap-3"><span>Terpakai {rupiahShort(used)} dari {rupiahShort(budget)}</span><span className="t-med">{warn || `Sisa ${rupiahShort(budget - used)}`}</span></span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-white" style={{ width: `${Math.min(100, (used / budget) * 100)}%` }} /></span>
          </> : <span className="flex items-center gap-4"><span className="flex items-center gap-1"><ArrowDownLeft size={15} aria-hidden="true" />{rupiahShort((s?.mIn ?? 0) + (s?.mTin ?? 0))}</span><span className="flex items-center gap-1"><ArrowUpRight size={15} aria-hidden="true" />{rupiahShort((s?.mOut ?? 0) + (s?.mTout ?? 0))}</span><span className="ml-auto text-white/80">{warn || 'bulan ini'}</span></span>}
        </span>
      </motion.button>
    </li>
  )
}

/** Lembar dompet: saldo, aksi cepat, dan riwayat transaksinya */
function WalletSheet({ w, s, color, canMove, onClose, onEdit, onDelete, onTx, onMove, onOpenTx }) {
  const { data } = useStore()
  const [all, setAll] = useState(false)
  const txs = txOfWallet(data, w.id)
  const min = Number(w.min) || 0, bal = s?.balance ?? 0
  return (
    <Modal open onClose={onClose} title={w.name}>
      <div className="grid gap-4">
        <div className="rounded-[24px] p-5 text-white" style={{ background: color }}>
          <div className="flex items-center justify-between gap-3"><p className="text-[15px] text-white/85">Saldo</p>{w.who && <Avatar who={w.who} size={26} ring={false} />}</div>
          <p className="t-bold text-[32px] leading-tight tabular-nums">{rupiah(bal)}</p>
          <p className="mt-1 truncate text-[13px] text-white/85">{[w.kind, w.bank, masked(w.number)].filter(Boolean).join(' · ')}</p>
          {min > 0 && bal < min && <p className="mt-2 text-[13px]">Di bawah saldo minimum {rupiahShort(min)}</p>}
        </div>
        <QuickActions items={[{ icon: Plus, label: 'Catat', onClick: onTx }, canMove && { icon: ArrowLeftRight, label: 'Pindah', onClick: onMove }, { icon: Pencil, label: 'Ubah', onClick: onEdit }, { icon: Trash2, label: 'Hapus', danger: true, onClick: onDelete }]} />
        <ReviewBadge col="fin_wallets" item={w} onEdit={onEdit} compact />
        {w.note && <p translate="no" className="rounded-[22px] bg-[var(--card)] p-4 text-base leading-snug">{w.note}</p>}
        <Section title="Riwayat" action={!all && txs.length > 8 ? 'Semua' : undefined} onAction={() => setAll(true)}>
          <ul className="ios-group">
            {(all ? txs : txs.slice(0, 8)).map((t) => {
              const inbound = isTransfer(t) ? t.to_wallet === w.id : isIncome(t)
              const other = isTransfer(t) ? walletName(data, inbound ? t.wallet : t.to_wallet) : null
              return (
                <ItemRow key={t.id} title={t.title} onOpen={() => onOpenTx(t)}
                  sub={<>{t.date ? fmtDate(t.date, { day: 'numeric', month: 'short' }) : ''}{other && !String(t.title ?? '').includes(other) && <> · <span>{inbound ? 'dari' : 'ke'}</span> <span translate="no">{other}</span></>}{!isLive(t) && <> · <span>menunggu</span></>}</>}
                  value={<span className={cx(inbound && 'text-rose-dark')}>{inbound ? '+' : '−'}{rupiahShort(Number(t.amount) || 0)}</span>} />
              )
            })}
            {!txs.length && <li><Cell title="Belum ada transaksi" onClick={onTx} /></li>}
          </ul>
        </Section>
      </div>
    </Modal>
  )
}

/** Bagi pemasukan: pindahkan dari satu dompet ke beberapa kantong sekaligus, sesuai jatahnya */
function SplitModal({ onClose }) {
  const { data, add, toast, user } = useStore()
  const wallets = data.fin_wallets ?? []
  const st = useMemo(() => walletStats(data), [data])
  const start = wallets.find((w) => w.kind === 'Rekening bank') ?? [...wallets].sort((a, b) => (st.by.get(b.id)?.balance ?? 0) - (st.by.get(a.id)?.balance ?? 0))[0]
  const [src, setSrc] = useState(start?.id ?? '')
  const [date, setDate] = useState(addDays(0))
  const byBudget = () => Object.fromEntries(wallets.map((w) => [w.id, Number(w.budget) > 0 ? String(w.budget) : '']))
  const [amounts, setAmounts] = useState(byBudget)
  const targets = wallets.filter((w) => w.id !== src)
  const total = targets.reduce((n, w) => n + (Number(amounts[w.id]) || 0), 0)
  const srcBal = st.by.get(src)?.balance ?? 0
  const srcName = walletName(data, src) ?? 'dompet'
  const submit = (e) => {
    e.preventDefault()
    const list = targets.filter((w) => Number(amounts[w.id]) > 0)
    if (!src) return toast('Pilih dompet sumber', 'warn')
    if (!list.length) return toast('Isi nominal untuk minimal satu kantong', 'warn')
    list.forEach((w, i) => add('fin_tx', {
      title: `Bagi ke ${w.name}`, type: TRANSFER, category: '', amount: Number(amounts[w.id]), date,
      wallet: src, to_wallet: w.id, method: 'Transfer', merchant: '', who: user, note: 'Pembagian pemasukan', files: [],
    }, i === list.length - 1 ? `membagi ${rupiah(total)} dari '${srcName}' ke ${list.length} dompet` : null))
    toast(`${rupiah(total)} dibagi ke ${list.length} dompet`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Bagi pemasukan" subtitle="Pindahkan dari satu dompet ke beberapa kantong sekaligus">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dari dompet" req>
            <select className="input" value={src} onChange={(e) => setSrc(e.target.value)}>
              {wallets.map((w) => <option key={w.id} value={w.id}>{w.name} · {rupiahShort(st.by.get(w.id)?.balance ?? 0)}</option>)}
            </select>
          </Field>
          <Field label="Tanggal"><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="t-med text-[13px] text-[var(--label2)]">Dibagi ke</span>
            <span className="flex gap-3 text-xs">
              <button type="button" onClick={() => setAmounts(byBudget())} className="t-med cursor-pointer text-rose-dark hover:underline">Isi sesuai jatah</button>
              <button type="button" onClick={() => setAmounts({})} className="cursor-pointer opacity-65 hover:opacity-100">Kosongkan</button>
            </span>
          </div>
          <ul className="space-y-2">
            {targets.map((w) => (
              <li key={w.id} className="flex items-center gap-3 rounded-[18px] bg-[var(--card)] px-3.5 py-2.5">
                <span className="min-w-0 flex-1">
                  <span translate="no" className="t-med block truncate text-sm">{w.name}</span>
                  <span className="block truncate text-[11px] opacity-65">{[w.kind, Number(w.budget) > 0 && `jatah ${rupiahShort(w.budget)}`, `saldo ${rupiahShort(st.by.get(w.id)?.balance ?? 0)}`].filter(Boolean).join(' · ')}</span>
                </span>
                <div className="w-36 shrink-0">
                  <MoneyInput small aria-label={`Nominal untuk ${w.name}`} className="!h-10 !bg-[var(--inner)] text-sm"
                    value={amounts[w.id] ?? ''} onChange={(d) => setAmounts((a) => ({ ...a, [w.id]: d }))} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-1.5 rounded-[18px] bg-[var(--card)] p-4 text-base md:text-sm">
          <div className="flex justify-between"><span className="opacity-70">Total dibagi</span><span className="t-bold">{rupiah(total)}</span></div>
          <div className="flex justify-between"><span className="opacity-70">Sisa di {srcName}</span><span className={cx('t-med', srcBal - total < 0 && 'text-rose-dark')}>{rupiah(srcBal - total)}</span></div>
          {srcBal - total < 0 && <p className="text-xs text-rose-dark">Saldo sumber tidak cukup. Tetap bisa disimpan bila pemasukannya belum dicatat.</p>}
        </div>
        <FormActions onCancel={onClose} submitLabel="Bagi sekarang" />
      </form>
    </Modal>
  )
}

function DeleteWallet({ w, used, onClose }) {
  const { remove, toast } = useStore()
  const yes = () => { if (remove('fin_wallets', w.id, `menghapus dompet '${w.name}'`)) toast('Dompet dihapus', 'delete'); onClose() }
  return (
    <Modal open onClose={onClose} title="Hapus dompet?">
      <p className="text-center text-base leading-snug text-[var(--label2)]">“<span translate="no">{w.name}</span>” <span>akan dihapus.</span>{used > 0 && <span>{` ${used} transaksi yang memakai dompet ini tetap tersimpan, tapi jadi tanpa dompet.`}</span>}</p>
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        <Button type="button" variant="danger" onClick={yes} className="!h-[50px] sm:order-2 sm:!h-11">Hapus</Button>
        <Button type="button" variant="ghost" onClick={onClose} className="!h-[50px] sm:!h-11">Batal</Button>
      </div>
    </Modal>
  )
}
