import { useMemo, useRef, useState } from 'react'
import { COL_IMG } from '../data/illus'
import { motion } from 'framer-motion'
import { Plus, Pencil, Check, Search, Trash2, Download, Paperclip, Upload, X, Phone, MessageCircle, FileText, ImageIcon } from 'lucide-react'
import { saveFile, deleteFiles, downloadFile, openFile, fmtSize, MAX_FILE, downloadCSV } from '../lib/files'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Modal, Field, WhoSelect, FormActions, Empty, ProgressBar, IconBadge, Toggle } from '../components/ui'
import { COLLECTIONS } from '../data/modules'
import { PAST_COLS, ANNUAL } from '../lib/collections'
import { rupiah, rupiahShort, fmtDate, addDays, cx } from '../lib/utils'

const blankFor = (def, user) => Object.fromEntries(def.fields.map((f) => [f.k,
  f.type === 'bool' ? false : f.type === 'files' ? [] : f.type === 'who' ? (user?.startsWith('m_') ? 'berdua' : user ?? 'berdua') : f.type === 'select' ? f.options[0] : '']))

export function ItemForm({ col, initial, onClose }) {
  const { data, add, update, remove, toast, user } = useStore()
  const def = COLLECTIONS[col]
  const [f, setF] = useState(() => {
    const b = blankFor(def, user)
    if (def.date && PAST_COLS.has(col)) b[def.date] = addDays(0)
    return initial?.id ? { ...b, ...initial } : b
  })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const fileKeys = def.fields.filter((x) => x.type === 'files').map((x) => x.k)
  const filesOf = (rec) => fileKeys.flatMap((k) => rec?.[k] ?? [])
  // Batal: hapus file yang baru diunggah tapi tidak disimpan
  const cancel = () => {
    const keep = new Set(filesOf(initial).map((x) => x.id))
    deleteFiles(filesOf(f).filter((x) => !keep.has(x.id)))
    onClose()
  }
  const submit = (e) => {
    e.preventDefault()
    const missing = def.fields.find((x) => x.req && !String(f[x.k] ?? '').trim())
    if (missing) return toast(`${missing.label} wajib diisi`, 'warn')
    const rec = { ...f }
    def.fields.forEach((x) => { if (x.type === 'money' || x.type === 'number') rec[x.k] = rec[x.k] === '' ? '' : Number(rec[x.k]) })
    const name = String(rec[def.primary] ?? def.singular).slice(0, 40)
    const now = new Set(filesOf(rec).map((x) => x.id))
    deleteFiles(filesOf(initial).filter((x) => !now.has(x.id)))
    if (initial?.id) { update(col, initial.id, rec, `memperbarui ${def.singular} '${name}'`); toast('Tersimpan') }
    else { add(col, rec, `menambahkan ${def.singular} '${name}'`); toast(`${def.singular[0].toUpperCase() + def.singular.slice(1)} ditambahkan`) }
    onClose()
  }
  const input = (x) => {
    const v = f[x.k] ?? ''
    switch (x.type) {
      case 'textarea': return <textarea className="input min-h-24" placeholder="Tulis di sini…" value={v} onChange={(e) => set(x.k, e.target.value)} />
      case 'select': return <select className="input" value={v} onChange={(e) => set(x.k, e.target.value)}>{x.options.map((o) => <option key={o}>{o}</option>)}</select>
      case 'child': return (
        <select className="input" value={v} onChange={(e) => set(x.k, e.target.value)}>
          <option value="">{data.children.length ? 'Pilih anak' : 'Tambahkan profil anak dulu'}</option>
          {data.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>)
      case 'who': return <WhoSelect value={v} onChange={(w) => set(x.k, w)} />
      case 'files': return <FilesInput value={v || []} onChange={(list) => set(x.k, list)} accept={x.accept} />
      case 'tel': return <input type="tel" inputMode="tel" className="input" placeholder="08…" value={v} onChange={(e) => set(x.k, e.target.value)} />
      case 'bool': return <Toggle checked={!!v} onChange={(b) => set(x.k, b)} label={x.label} on={x.label} off={/^sudah$/i.test(x.label) ? 'Belum' : `Belum ${x.label.toLowerCase()}`} />
      case 'money': return <div className="relative"><span className="t-med pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#8A6A78]">Rp</span><input type="number" inputMode="numeric" min="0" placeholder="0" className="input !pl-11" value={v} onChange={(e) => set(x.k, e.target.value)} /></div>
      default: return <input type={x.type === 'number' ? 'number' : x.type} inputMode={x.type === 'number' ? 'decimal' : undefined} className="input" value={v} onChange={(e) => set(x.k, e.target.value)} />
    }
  }
  return (
    <Modal open onClose={cancel} img={COL_IMG[col]} title={`${initial?.id ? 'Ubah' : 'Tambah'} ${def.singular}`} subtitle={`${def.title} · ${def.empty}`}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {def.fields.map((x) => <Field key={x.k} label={x.label} req={x.req} className={x.wide || x.type === 'who' || x.type === 'textarea' || x.type === 'files' ? 'sm:col-span-2' : ''}>{input(x)}</Field>)}
        <div className="sm:col-span-2"><FormActions onCancel={cancel} onDelete={initial?.id ? () => { deleteFiles(filesOf(initial)); remove(col, initial.id, `menghapus ${def.singular}`); toast('Dihapus', 'delete'); onClose() } : null} /></div>
      </form>
    </Modal>
  )
}

/** Unggah banyak file (drag & drop atau pilih) — disimpan di perangkat (IndexedDB) */
function FilesInput({ value, onChange, accept }) {
  const { toast } = useStore()
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const addFiles = async (list) => {
    const files = [...list]
    const big = files.filter((x) => x.size > MAX_FILE)
    if (big.length) toast(`${big.length} file melebihi ${fmtSize(MAX_FILE)}`, 'warn')
    setBusy(true)
    try {
      const saved = await Promise.all(files.filter((x) => x.size <= MAX_FILE).map(saveFile))
      onChange([...value, ...saved])
    } catch { toast('Gagal menyimpan file', 'warn') }
    setBusy(false)
  }
  return (
    <div>
      <button type="button" onClick={() => ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files) }}
        className={cx('flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3 text-left transition', over ? 'border-[#62BE9A] bg-[#62BE9A]/8' : 'border-[#EDE5E1] bg-white hover:border-[#62BE9A]/60 dark:border-white/15 dark:bg-white/5')}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#62BE9A]/12 text-[#3E9C78]"><Upload size={16} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="t-med block text-sm">{busy ? 'Menyimpan…' : 'Klik atau seret file ke sini'}</span>
          <span className="block text-[11px] opacity-60">Foto atau PDF · maks {fmtSize(MAX_FILE)} per file</span>
        </span>
      </button>
      <input ref={ref} type="file" multiple hidden accept={accept ?? 'image/*,application/pdf,.doc,.docx,.xls,.xlsx'} onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
      {value.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {value.map((m) => (
            <li key={m.id} className="glass-strong flex items-center gap-2 px-2.5 py-1.5 text-xs">
              {m.type?.startsWith('image/') ? <ImageIcon size={14} className="shrink-0 text-[#3E9C78]" /> : <FileText size={14} className="shrink-0 text-rose-dark" />}
              <span className="min-w-0 flex-1 truncate">{m.name}</span>
              <span className="shrink-0 opacity-55">{fmtSize(m.size)}</span>
              <button type="button" onClick={() => onChange(value.filter((x) => x.id !== m.id))} aria-label={`Hapus ${m.name}`} className="shrink-0 cursor-pointer rounded p-0.5 opacity-60 hover:text-rose-dark hover:opacity-100"><X size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Lampiran di baris: lihat & unduh */
function FileChips({ files }) {
  const { toast } = useStore()
  const run = async (fn, m) => { if (!(await fn(m))) toast('File tidak ditemukan di perangkat ini', 'warn') }
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {files.map((m) => (
        <span key={m.id} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-charcoal/10 bg-white py-0.5 pl-2 pr-0.5 text-[11px] dark:border-white/10 dark:bg-white/5">
          <Paperclip size={11} className="shrink-0 opacity-60" />
          <button type="button" onClick={() => run(openFile, m)} title="Lihat" className="min-w-0 max-w-[160px] cursor-pointer truncate hover:underline">{m.name}</button>
          <button type="button" onClick={() => run(downloadFile, m)} aria-label={`Unduh ${m.name}`} title="Unduh" className="shrink-0 cursor-pointer rounded-md p-1 text-[#3E9C78] hover:bg-[#62BE9A]/12"><Download size={12} /></button>
        </span>
      ))}
    </div>
  )
}

const waNumber = (p) => String(p).replace(/\D/g, '').replace(/^0/, '62')

/** Konfirmasi hapus */
function ConfirmDelete({ what, onYes, onClose }) {
  return (
    <Modal open onClose={onClose} title="Hapus data?">
      <p className="text-sm opacity-80">“{what}” beserta lampirannya akan dihapus permanen.</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Batal</Button>
        <Button type="button" icon={Trash2} onClick={onYes}>Hapus</Button>
      </div>
    </Modal>
  )
}

export function useCollectionStats(col) {
  const { data } = useStore()
  const def = COLLECTIONS[col]
  return useMemo(() => {
    const items = data[col] ?? []
    const total = col === 'fin_tx'
      ? items.reduce((s, i) => s + (i.type === 'Pemasukan' ? 1 : -1) * (Number(i.amount) || 0), 0)
      : def.amount ? items.reduce((s, i) => s + (Number(i[def.amount]) || 0), 0) : null
    const open = def.done ? items.filter((i) => !i[def.done]).length : null
    return { count: items.length, total, open }
  }, [data, col, def])
}

function Row({ col, item, onEdit }) {
  const { data, update, remove, toast, celebrate } = useStore()
  const [ask, setAsk] = useState(false)
  const def = COLLECTIONS[col]
  const title = def.fields.find((f) => f.k === def.primary)?.type === 'child' ? data.children.find((c) => c.id === item[def.primary])?.name ?? 'Anak' : item[def.primary]
  const meta = []
  for (const x of def.fields) {
    if (x.k === def.primary || x.k === def.amount || x.k === def.done) continue
    const v = item[x.k]
    if (v === '' || v == null || x.type === 'who' || x.type === 'textarea' || x.type === 'bool' || x.type === 'files') continue
    if (x.type === 'tel') { meta.push(
      <span key={x.k} className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <a href={`tel:${v}`} className="inline-flex items-center gap-1 hover:text-rose-dark"><Phone size={12} />{v}</a>
        <a href={`https://wa.me/${waNumber(v)}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="inline-flex items-center rounded-md p-0.5 text-[#3E9C78] hover:bg-[#62BE9A]/12"><MessageCircle size={13} /></a>
      </span>); continue }
    if (def.progress?.includes(x.k)) continue
    if (x.type === 'select') meta.push(<Pill key={x.k} color="#D95F6B">{v}</Pill>)
    else if (x.type === 'date') meta.push(<span key={x.k} className="whitespace-nowrap">{x.label}: {fmtDate(v)}</span>)
    else if (x.type === 'money') meta.push(<span key={x.k} className="whitespace-nowrap">{x.label}: {rupiah(v)}</span>)
    else if (x.type === 'child') meta.push(<span key={x.k}>{data.children.find((c) => c.id === v)?.name}</span>)
    else meta.push(<span key={x.k} className="whitespace-nowrap">{x.type === 'number' ? `${x.label}: ${v}` : v}</span>)
  }
  const note = def.fields.find((x) => x.type === 'textarea' && x.k !== def.primary && item[x.k])
  const who = def.fields.find((x) => x.type === 'who')
  const isIn = def.amount === 'amount' && col === 'fin_tx' && item.type === 'Pemasukan'
  const prog = def.progress && Number(item[def.progress[1]]) > 0 ? Math.min(100, (Number(item[def.progress[0]]) || 0) / Number(item[def.progress[1]]) * 100) : null
  const done = def.done ? !!item[def.done] : false
  const files = def.fields.filter((x) => x.type === 'files').flatMap((x) => item[x.k] ?? [])
  const del = () => { deleteFiles(files); remove(col, item.id, `menghapus ${def.singular} '${String(title).slice(0, 40)}'`); toast('Dihapus', 'delete'); setAsk(false) }
  const toggle = () => {
    update(col, item.id, { [def.done]: !done }, !done ? `menandai '${String(title).slice(0, 40)}' selesai` : null)
    if (!done) { toast('Selesai'); celebrate() }
  }
  return (
    <motion.li layout className={cx('glass-strong flex items-start gap-3 p-4', done && 'opacity-60')}>
      {def.done && (
        <button onClick={toggle} aria-label={done ? 'Tandai belum' : 'Tandai selesai'} aria-pressed={done}
          className={cx('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition cursor-pointer', done ? 'rose-grad border-transparent text-white' : 'border-rose/50 hover:bg-rose/10')}>
          {done && <Check size={14} strokeWidth={3} />}
        </button>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p translate="no" className={cx('min-w-0 break-words text-[15px] leading-snug', done && 'line-through')}>{title}</p>
          {def.amount && item[def.amount] !== '' && item[def.amount] != null && (
            <p className={cx('t-med shrink-0 whitespace-nowrap text-[15px]', isIn && 'text-rose')}>{isIn ? '+' : ''}{rupiah(item[def.amount])}</p>
          )}
        </div>
        {meta.length > 0 && <div className="t-light mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] opacity-80">{meta}</div>}
        {prog !== null && (
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1"><ProgressBar value={prog} /></div>
            <span className="t-med w-10 shrink-0 text-right text-xs">{Math.round(prog)}%</span>
          </div>
        )}
        {def.progress && <p className="t-light mt-1 text-xs opacity-70">{fmtVal(def, item, def.progress[0])} dari {fmtVal(def, item, def.progress[1])}</p>}
        {note && <p translate="no" className="t-light mt-2 line-clamp-3 whitespace-pre-wrap text-[13px] leading-relaxed opacity-80">{item[note.k]}</p>}
        {files.length > 0 && <FileChips files={files} />}
      </div>
      {who && item[who.k] && <Avatar who={item[who.k]} size={24} />}
      <div className="flex shrink-0 items-center gap-0.5">
        {files.length > 0 && <button onClick={() => files.forEach((m) => downloadFile(m))} aria-label="Unduh lampiran" title="Unduh lampiran" className="cursor-pointer rounded-lg p-1.5 text-[#3E9C78] opacity-70 hover:bg-[#62BE9A]/12 hover:opacity-100"><Download size={15} /></button>}
        <button onClick={() => onEdit(item)} aria-label="Ubah" title="Ubah" className="cursor-pointer rounded-lg p-1.5 opacity-60 hover:bg-charcoal/5 hover:opacity-100 dark:hover:bg-white/10"><Pencil size={15} /></button>
        <button onClick={() => setAsk(true)} aria-label="Hapus" title="Hapus" className="cursor-pointer rounded-lg p-1.5 opacity-60 hover:bg-rose/10 hover:text-rose-dark hover:opacity-100"><Trash2 size={15} /></button>
      </div>
      {ask && <ConfirmDelete what={String(title)} onYes={del} onClose={() => setAsk(false)} />}
    </motion.li>
  )
}
const fmtVal = (def, item, k) => {
  const f = def.fields.find((x) => x.k === k); const v = item[k]
  if (v === '' || v == null) return '-'
  return f?.type === 'money' ? rupiahShort(v) : v
}

export function CollectionList({ col, limit, onEdit }) {
  const { data } = useStore()
  const def = COLLECTIONS[col]
  const key = ANNUAL[col] ?? def.date
  let items = [...(data[col] ?? [])]
  if (key) items.sort((a, b) => (PAST_COLS.has(col) ? String(b[key] ?? '').localeCompare(String(a[key] ?? '')) : String(a[key] || '9999').localeCompare(String(b[key] || '9999'))))
  if (def.done) items.sort((a, b) => Number(!!a[def.done]) - Number(!!b[def.done]))
  if (limit) items = items.slice(0, limit)
  return <ul className="space-y-2">{items.map((it) => <Row key={it.id} col={col} item={it} onEdit={onEdit} />)}</ul>
}

export default function CollectionPage({ col, autoNew }) {
  const { data } = useStore()
  const def = COLLECTIONS[col]
  const [edit, setEdit] = useState(autoNew ? {} : null)
  const [q, setQ] = useState('')
  const stats = useCollectionStats(col)
  const all = data[col] ?? []
  const exportCSV = () => {
    const cols = def.fields.filter((x) => x.type !== 'files')
    const val = (x, it) => x.type === 'child' ? data.children.find((c) => c.id === it[x.k])?.name ?? '' : x.type === 'bool' ? (it[x.k] ? 'Ya' : 'Tidak') : it[x.k]
    const hasFiles = def.fields.some((x) => x.type === 'files')
    downloadCSV(`${def.title.toLowerCase().replace(/\W+/g, '-')}.csv`, [
      [...cols.map((x) => x.label), ...(hasFiles ? ['Lampiran'] : [])],
      ...all.map((it) => [...cols.map((x) => val(x, it)), ...(hasFiles ? [def.fields.filter((x) => x.type === 'files').flatMap((x) => (it[x.k] ?? []).map((m) => m.name)).join(', ')] : [])]),
    ])
  }
  return (
    <div className="fit flex flex-col gap-4">
      <PageHeader img={COL_IMG[col]} title={def.title} subtitle={`${stats.count} ${def.singular}${stats.total !== null ? ` · ${rupiah(stats.total)}` : ''}${stats.open !== null ? ` · ${stats.open} belum selesai` : ''}`}
        actions={<>{all.length > 0 && <Button variant="ghost" icon={Download} onClick={exportCSV}>Ekspor</Button>}<Button icon={Plus} onClick={() => setEdit({})}>Tambah</Button></>} />
      <Glass className="fit-fill flex flex-col p-4 md:p-5">
        {all.length === 0 ? (
          <Empty img={COL_IMG[col]} icon={def.icon} title={`Belum ada ${def.singular}`} text={def.empty} action={<Button icon={Plus} onClick={() => setEdit({})}>Tambah {def.singular}</Button>} />
        ) : (
          <>
            {all.length > 4 && (
              <label className="relative mb-3 block shrink-0">
                <span className="sr-only">Cari</span>
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input className="input !pl-10" placeholder={`Cari ${def.singular}…`} value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
            )}
            <div className="fit-scroll -mr-1 pr-1"><FilteredList col={col} q={q} onEdit={setEdit} /></div>
          </>
        )}
      </Glass>
      {edit && <ItemForm col={col} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function FilteredList({ col, q, onEdit }) {
  const { data } = useStore()
  if (!q.trim()) return <CollectionList col={col} onEdit={onEdit} />
  const s = q.toLowerCase()
  const items = (data[col] ?? []).filter((it) => Object.values(it).some((v) => typeof v === 'string' && v.toLowerCase().includes(s)))
  if (!items.length) return <p className="t-light py-6 text-center text-sm opacity-70">Tidak ada yang cocok dengan “{q}”.</p>
  return <ul className="space-y-2">{items.map((it) => <Row key={it.id} col={col} item={it} onEdit={onEdit} />)}</ul>
}

export { IconBadge }
