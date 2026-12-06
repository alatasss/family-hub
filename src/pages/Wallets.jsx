/* Dompet & Kantong — ke mana uang keluarga disimpan, mengalir, dan dibagi.
 * Saldo dihitung otomatis dari Arus Kas (lib/finance.js): pemasukan, pengeluaran, dan pindah dana antar dompet. */
import { useMemo, useState } from 'react'
import {
  Plus, ArrowLeftRight, Split, Pencil, Trash2, Landmark, Wallet, Smartphone, PiggyBank, Mail,
  TriangleAlert, ChevronDown, ArrowDownLeft, ArrowUpRight, Sparkles,
} from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Modal, Field, FormActions, Empty, ProgressBar, Pill, Avatar, CardTitle } from '../components/ui'
import { ReviewBadge } from '../components/Review'
import { COL_IMG } from '../data/illus'
import { ItemForm } from './Collection'
import { walletStats, txOfWallet, isTransfer, isIncome, isLive, TRANSFER, walletName } from '../lib/finance'
import { locale } from '../lib/i18n'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

const PALETTE = ['#FF8B94', '#62BE9A', '#F2A774', '#8FA8E8', '#C79BE0', '#E3B341', '#4FB8CC', '#D97F9E']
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

export default function WalletsPage({ setPage }) {
  const { data } = useStore()
  const wallets = data.fin_wallets ?? []
  const st = useMemo(() => walletStats(data), [data])
  const [form, setForm] = useState(null) // { col, initial }
  const [split, setSplit] = useState(false)
  const [del, setDel] = useState(null)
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

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={COL_IMG.fin_wallets} title="Dompet & Kantong"
        subtitle={wallets.length ? `${wallets.length} dompet · total ${rupiah(st.total)}` : 'Atur ke mana uang keluarga disimpan'}
        actions={<>
          {wallets.length > 1 && <Button variant="ghost" icon={ArrowLeftRight} onClick={() => newTx({ type: TRANSFER })}>Pindah dana</Button>}
          {wallets.length > 1 && <Button variant="ghost" icon={Split} onClick={() => setSplit(true)}>Bagi pemasukan</Button>}
          <Button icon={Plus} onClick={() => newWallet()}>Tambah dompet</Button>
        </>} />

      {wallets.length === 0 ? (
        <Glass className="fit-fill flex flex-col items-center justify-center p-5">
          <Empty img={COL_IMG.fin_wallets} title="Belum ada dompet" text="Pisahkan uang ke rekening, dompet tunai, e-wallet, dan kantong anggaran. Saldonya terhitung otomatis dari Arus Kas." />
          <Presets list={PRESETS} onPick={newWallet} />
        </Glass>
      ) : (
        <div className="fit-scroll -mr-1 space-y-4 pr-1">
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Distribusi saldo */}
            <Glass className="p-4 md:p-5 lg:col-span-2">
              <CardTitle img={COL_IMG.fin_wallets} right={<span className="t-bold text-sm">{rupiah(st.total)}</span>}>Distribusi saldo</CardTitle>
              <Distribution wallets={wallets} st={st} colorOf={colorOf} />
              {st.none.count > 0 && (
                <div className="tone-peach tone-bg mt-4 flex flex-wrap items-center gap-2 rounded-xl p-3 text-sm">
                  <TriangleAlert size={15} className="tone-fg shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1"><span className="t-med">{st.none.count} transaksi</span> belum dimasukkan ke dompet, jadi belum ikut saldo mana pun.</span>
                  <button type="button" onClick={() => setPage('fin_tx')} className="t-med tone-fg cursor-pointer text-xs underline underline-offset-2">Atur di Arus Kas</button>
                </div>
              )}
            </Glass>

            {/* Alur bulan ini */}
            <Glass className="p-4 md:p-5">
              <CardTitle img={COL_IMG.fin_tx}>Alur {monthName}</CardTitle>
              <ul className="space-y-2.5 text-sm">
                <FlowRow icon={ArrowDownLeft} tone="text-[#3E9C78]" label="Uang masuk" value={flow.in} />
                <FlowRow icon={ArrowUpRight} tone="text-rose-dark" label="Uang keluar" value={flow.out} />
                <FlowRow icon={ArrowLeftRight} tone="opacity-70" label="Dipindah antar dompet" value={flow.moved} />
                <li className="flex items-center justify-between border-t border-charcoal/10 pt-2.5 dark:border-white/10">
                  <span className="t-med">Selisih</span>
                  <span className={cx('t-bold', flow.in - flow.out < 0 && 'text-rose-dark')}>{rupiah(flow.in - flow.out)}</span>
                </li>
              </ul>
              {pocketBudget > 0 && (
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs"><span className="opacity-70">Jatah kantong terpakai</span><span className="t-med">{rupiahShort(pocketUsed)} / {rupiahShort(pocketBudget)}</span></div>
                  <ProgressBar value={(pocketUsed / pocketBudget) * 100} color="#62BE9A" over={pocketUsed > pocketBudget} />
                </div>
              )}
            </Glass>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {wallets.map((w) => (
              <WalletCard key={w.id} w={w} s={st.by.get(w.id)} color={colorOf(w.id)}
                onEdit={() => setForm({ col: 'fin_wallets', initial: w })} onDelete={() => setDel(w)}
                onTx={() => newTx({ wallet: w.id })} onMove={() => newTx({ type: TRANSFER, wallet: w.id })}
                onOpenTx={(t) => setForm({ col: 'fin_tx', initial: t })} canMove={wallets.length > 1} />
            ))}
          </ul>

          {unused.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pb-2 text-xs">
              <span className="inline-flex items-center gap-1 opacity-60"><Sparkles size={13} aria-hidden="true" /> Tambah cepat:</span>
              <Presets list={unused} onPick={newWallet} inline />
            </div>
          )}
        </div>
      )}

      {form && <ItemForm col={form.col} initial={form.initial} onClose={() => setForm(null)} />}
      {split && <SplitModal onClose={() => setSplit(false)} />}
      {del && <DeleteWallet w={del} used={txOfWallet(data, del.id).length} onClose={() => setDel(null)} />}
    </div>
  )
}

function Presets({ list, onPick, inline }) {
  return (
    <div className={cx('flex flex-wrap gap-2', !inline && 'mt-2 justify-center')}>
      {list.map((p) => {
        const Icon = KIND_ICON[p.kind] ?? Wallet
        return (
          <button key={p.name} type="button" onClick={() => onPick(p)}
            className="glass-strong t-med inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs transition hover:border-rose/40">
            <Icon size={13} aria-hidden="true" className="text-rose-dark" />{p.name}
          </button>
        )
      })}
    </div>
  )
}

const FlowRow = ({ icon: Icon, tone, label, value }) => (
  <li className="flex items-center justify-between gap-3">
    <span className="flex items-center gap-2"><Icon size={15} aria-hidden="true" className={tone} />{label}</span>
    <span className="t-med">{rupiah(value)}</span>
  </li>
)

/** Bar bertumpuk: porsi saldo setiap dompet dari total */
function Distribution({ wallets, st, colorOf }) {
  const rows = wallets.map((w) => ({ w, bal: st.by.get(w.id)?.balance ?? 0 }))
  const pos = rows.reduce((n, r) => n + Math.max(0, r.bal), 0)
  return (
    <>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-charcoal/5 dark:bg-white/10" role="img"
        aria-label={rows.map((r) => `${r.w.name} ${rupiah(r.bal)}`).join(', ')}>
        {pos > 0 && rows.filter((r) => r.bal > 0).map((r) => (
          <span key={r.w.id} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(r.bal / pos) * 100}%`, background: colorOf(r.w.id) }} title={`${r.w.name}: ${rupiah(r.bal)}`} />
        ))}
      </div>
      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.w.id} className="flex min-w-0 items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorOf(r.w.id) }} aria-hidden="true" />
            <span translate="no" className="min-w-0 flex-1 truncate">{r.w.name}</span>
            <span className="shrink-0 text-xs opacity-60">{pos > 0 && r.bal > 0 ? `${Math.round((r.bal / pos) * 100)}%` : ''}</span>
            <span className={cx('t-med w-24 shrink-0 text-right', r.bal < 0 && 'text-rose-dark')}>{rupiahShort(r.bal)}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function WalletCard({ w, s, color, onEdit, onDelete, onTx, onMove, onOpenTx, canMove }) {
  const { data } = useStore()
  const [open, setOpen] = useState(false)
  const Icon = KIND_ICON[w.kind] ?? Wallet
  const budget = Number(w.budget) || 0
  const min = Number(w.min) || 0
  const bal = s?.balance ?? 0
  const used = s?.mOut ?? 0
  const history = open ? txOfWallet(data, w.id).slice(0, 8) : []
  const sub = [w.kind, w.bank, masked(w.number)].filter(Boolean).join(' · ')
  return (
    <li className="glass flex flex-col p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color}22`, color }}><Icon size={19} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p translate="no" className="t-bold truncate text-[15px] leading-tight">{w.name}</p>
          {sub && <p className="mt-0.5 truncate text-xs opacity-60">{sub}</p>}
        </div>
        {w.who && <Avatar who={w.who} size={24} />}
        <div className="-mr-1 flex shrink-0 items-center">
          <button type="button" onClick={onEdit} aria-label={`Ubah ${w.name}`} title="Ubah" className="cursor-pointer rounded-lg p-1.5 opacity-60 hover:bg-charcoal/5 hover:opacity-100 dark:hover:bg-white/10"><Pencil size={15} /></button>
          <button type="button" onClick={onDelete} aria-label={`Hapus ${w.name}`} title="Hapus" className="cursor-pointer rounded-lg p-1.5 opacity-60 hover:bg-rose/10 hover:text-rose-dark hover:opacity-100"><Trash2 size={15} /></button>
        </div>
      </div>

      <p className="mt-3 text-[11px] opacity-60">Saldo</p>
      <p className={cx('t-bold text-2xl leading-tight', bal < 0 && 'text-rose-dark')}>{rupiah(bal)}</p>
      <p className="mt-1 flex flex-wrap gap-x-3 text-xs opacity-75">
        <span className="inline-flex items-center gap-1"><ArrowDownLeft size={12} className="text-[#3E9C78]" aria-hidden="true" />{rupiahShort((s?.mIn ?? 0) + (s?.mTin ?? 0))}</span>
        <span className="inline-flex items-center gap-1"><ArrowUpRight size={12} className="text-rose-dark" aria-hidden="true" />{rupiahShort((s?.mOut ?? 0) + (s?.mTout ?? 0))}</span>
        <span className="opacity-70">bulan ini</span>
      </p>

      {budget > 0 && (
        <div className="mt-3">
          <ProgressBar value={(used / budget) * 100} color={color} over={used > budget} />
          <p className="mt-1.5 flex justify-between text-xs">
            <span className="opacity-70">Terpakai {rupiahShort(used)} dari jatah {rupiahShort(budget)}</span>
            <span className={cx('t-med', used > budget && 'text-rose-dark')}>{used > budget ? `Lebih ${rupiahShort(used - budget)}` : `Sisa ${rupiahShort(budget - used)}`}</span>
          </p>
        </div>
      )}
      {min > 0 && bal < min && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-rose-dark"><TriangleAlert size={13} aria-hidden="true" /> Di bawah saldo minimum {rupiahShort(min)}</p>
      )}
      {w.note && <p translate="no" className="mt-2 line-clamp-2 text-xs opacity-70">{w.note}</p>}
      <ReviewBadge col="fin_wallets" item={w} onEdit={onEdit} compact />

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Button size="sm" variant="ghost" icon={Plus} onClick={onTx}>Catat</Button>
        {canMove && <Button size="sm" variant="ghost" icon={ArrowLeftRight} onClick={onMove}>Pindah</Button>}
        {(s?.count ?? 0) > 0 && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
            className="t-med ml-auto inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 text-xs opacity-70 hover:opacity-100">
            Riwayat ({s.count}) <ChevronDown size={14} className={cx('transition', open && 'rotate-180')} aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <ul className="mt-3 space-y-1.5 border-t border-charcoal/10 pt-3 dark:border-white/10">
          {history.map((t) => {
            const inbound = isTransfer(t) ? t.to_wallet === w.id : isIncome(t)
            const other = isTransfer(t) ? walletName(data, inbound ? t.wallet : t.to_wallet) : null
            return (
              <li key={t.id}>
                <button type="button" onClick={() => onOpenTx(t)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs hover:bg-charcoal/5 dark:hover:bg-white/5">
                  {isTransfer(t) ? <ArrowLeftRight size={13} className="shrink-0 opacity-60" aria-hidden="true" />
                    : inbound ? <ArrowDownLeft size={13} className="shrink-0 text-[#3E9C78]" aria-hidden="true" />
                    : <ArrowUpRight size={13} className="shrink-0 text-rose-dark" aria-hidden="true" />}
                  <span className="min-w-0 flex-1 truncate">
                    <span translate="no">{t.title}</span>
                    {other && !String(t.title ?? '').includes(other) && <span className="opacity-60"> · {inbound ? 'dari' : 'ke'} {other}</span>}
                  </span>
                  {!isLive(t) && <Pill color="#C9773F">menunggu</Pill>}
                  <span className="shrink-0 opacity-55">{t.date ? fmtDate(t.date, { day: 'numeric', month: 'short' }) : ''}</span>
                  <span className={cx('t-med w-20 shrink-0 text-right', inbound ? 'text-[#3E9C78]' : '')}>{inbound ? '+' : '−'}{rupiahShort(Number(t.amount) || 0)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </li>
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
    <Modal open onClose={onClose} img={COL_IMG.fin_wallets} title="Bagi pemasukan" subtitle="Pindahkan dari satu dompet ke beberapa kantong sekaligus">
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
            <span className="t-med text-xs text-[#6E5562] dark:text-white/70">Dibagi ke</span>
            <span className="flex gap-3 text-xs">
              <button type="button" onClick={() => setAmounts(byBudget())} className="t-med cursor-pointer text-rose-dark hover:underline">Isi sesuai jatah</button>
              <button type="button" onClick={() => setAmounts({})} className="cursor-pointer opacity-60 hover:opacity-100">Kosongkan</button>
            </span>
          </div>
          <ul className="space-y-2">
            {targets.map((w) => (
              <li key={w.id} className="glass-strong flex items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span translate="no" className="t-med block truncate text-sm">{w.name}</span>
                  <span className="block truncate text-[11px] opacity-60">{[w.kind, Number(w.budget) > 0 && `jatah ${rupiahShort(w.budget)}/bln`, `saldo ${rupiahShort(st.by.get(w.id)?.balance ?? 0)}`].filter(Boolean).join(' · ')}</span>
                </span>
                <div className="relative w-36 shrink-0">
                  <span className="t-med pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#8A6A78]">Rp</span>
                  <input type="number" inputMode="numeric" min="0" placeholder="0" aria-label={`Nominal untuk ${w.name}`} className="input !h-10 !pl-9 text-sm"
                    value={amounts[w.id] ?? ''} onChange={(e) => setAmounts((a) => ({ ...a, [w.id]: e.target.value }))} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="glass-strong grid gap-1.5 p-3 text-sm">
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
      <p className="text-sm opacity-80">“{w.name}” akan dihapus.{used > 0 && ` ${used} transaksi yang memakai dompet ini tetap tersimpan, tapi jadi tanpa dompet.`}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Batal</Button>
        <Button type="button" icon={Trash2} onClick={yes}>Hapus</Button>
      </div>
    </Modal>
  )
}
