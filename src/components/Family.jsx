/* Logo & nama keluarga: dipakai di Beranda dan bilah samping. Bisa diganti langsung dari sana. */
import { useRef, useState } from 'react'
import { ImagePlus, Pencil, X } from 'lucide-react'
import { useStore } from '../store/store'
import { APP_NAME } from '../data/constants'
import { cx } from '../lib/utils'

/** Perkecil gambar jadi persegi 160px (data URL) supaya ringan disimpan */
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const size = 160
        const c = document.createElement('canvas'); c.width = size; c.height = size
        const k = Math.max(size / img.width, size / img.height)
        const w = img.width * k, h = img.height * k
        c.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        resolve(c.toDataURL('image/png'))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

/** Logo keluarga: kosong secara bawaan, klik untuk unggah / ganti, x untuk hapus */
export function FamilyLogo({ editable }) {
  const { data, setPath, toast } = useStore()
  const input = useRef(null)
  const logo = data.settings.familyLogo
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('Pilih file gambar', 'warn')
    try { const url = await shrinkImage(f); setPath('settings', (st) => ({ ...st, familyLogo: url })); toast('Logo keluarga diperbarui') }
    catch { toast('Gambar tidak bisa dibaca', 'warn') }
  }
  return (
    <div className="group relative shrink-0">
      <button type="button" disabled={!editable} onClick={() => input.current?.click()}
        aria-label={logo ? 'Ganti logo keluarga' : 'Unggah logo keluarga'} title={editable ? (logo ? 'Ganti logo' : 'Unggah logo') : undefined}
        className={cx('flex h-10 w-10 items-center justify-center overflow-hidden rounded-[12px] transition', logo ? '' : 'bg-[var(--fill)] text-rose-dark', editable && 'cursor-pointer')}>
        {logo ? <img src={logo} alt="" className="h-full w-full object-cover" /> : editable && <ImagePlus size={16} aria-hidden="true" />}
      </button>
      {logo && editable && (
        <button type="button" onClick={() => setPath('settings', (st) => ({ ...st, familyLogo: '' }))} aria-label="Hapus logo"
          className="absolute -right-1.5 -top-1.5 hidden h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-charcoal text-white group-hover:flex"><X size={10} /></button>
      )}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  )
}

/** Nama keluarga yang bisa diganti langsung di judul */
export function FamilyName({ editable, className, as: Tag = 'h1' }) {
  const { data, setPath, toast } = useStore()
  const name = data.settings.familyName?.trim() || APP_NAME
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(name)
  const save = () => {
    const n = v.trim()
    setEdit(false)
    if (!n || n === name) return setV(name)
    setPath('settings', (st) => ({ ...st, familyName: n })); toast('Nama keluarga disimpan')
  }
  if (edit) return (
    <form onSubmit={(e) => { e.preventDefault(); save() }} className="min-w-0">
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Escape') { setV(name); setEdit(false) } }}
        maxLength={40} aria-label="Nama keluarga"
        className={cx('t-bold w-full rounded-xl bg-[var(--fill)] px-2 leading-tight outline-none', className)} />
    </form>
  )
  return (
    <Tag className="group flex min-w-0 items-center gap-1">
      <span translate="no" className={cx('t-bold truncate leading-tight', className)}>{name}</span>
      {editable && (
        <button type="button" onClick={() => { setV(name); setEdit(true) }} aria-label="Ganti nama keluarga" title="Ganti nama keluarga"
          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--fill)] text-rose-dark opacity-0 transition group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100"><Pencil size={14} /></button>
      )}
    </Tag>
  )
}
