/* Rundown hari H: susunan acara per jam, penanggung jawab & vendor. Bisa dicetak untuk keluarga / panitia. */
import { useState } from 'react'
import { Plus, Pencil, Printer, Clock, MapPin, UserRound, Store, ListOrdered, Sparkles } from 'lucide-react'
import { useStore } from '../store/store'
import { STILL } from '../assets/icons/still'
import { Glass, Button, Modal, Field, FormActions, Empty, PageHeader, Pill } from '../components/ui'
import { categoryName } from '../data/constants'
import { fmtDate, cx, isoDay } from '../lib/utils'

export const RUNDOWN_DAYS = ['Akad', 'Resepsi', 'Persiapan', 'Lainnya']
const DAY_COLOR = { Akad: '#E2546A', Resepsi: '#4C86E8', Persiapan: '#D99A1E', Lainnya: '#8A8F98' }
const TEMPLATE = [
  ['Akad', '06:30', '08:00', 'Rias & busana pengantin', 'MUA'],
  ['Akad', '08:00', '08:30', 'Kedatangan keluarga & tamu akad', 'Penerima tamu'],
  ['Akad', '08:30', '09:30', 'Prosesi akad nikah', 'Penghulu & wali'],
  ['Akad', '09:30', '10:00', 'Sungkeman & foto keluarga', 'Fotografer'],
  ['Resepsi', '10:30', '11:00', 'Cek dekorasi, sound & katering', 'Koordinator acara'],
  ['Resepsi', '11:00', '11:30', 'Pengantin memasuki pelaminan', 'MC'],
  ['Resepsi', '11:30', '13:00', 'Ramah tamah & makan bersama', 'Katering'],
  ['Resepsi', '13:00', '13:30', 'Foto bersama tamu', 'Fotografer'],
  ['Resepsi', '13:30', '14:00', 'Doa & penutupan', 'MC'],
]
const byTime = (a, b) => String(a.start ?? '').localeCompare(String(b.start ?? '')) || String(a.end ?? '').localeCompare(String(b.end ?? ''))
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function ItemForm({ initial, onClose }) {
  const { data, add, update, remove, toast } = useStore()
  const vendors = data.vendors ?? []
  const [f, setF] = useState(initial?.id ? initial : { day: initial?.day ?? 'Akad', start: '', end: '', title: '', place: '', pic: '', vendorId: '', notes: '', done: false })
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim() || !f.start) return toast('Isi jam mulai dan nama acara', 'warn')
    if (f.end && f.end < f.start) return toast('Jam selesai lebih awal dari jam mulai', 'warn')
    if (initial?.id) { update('rundown', f.id, f, `mengubah rundown '${f.title}'`); toast('Rundown disimpan') }
    else { add('rundown', f, `menambahkan rundown ${f.day.toLowerCase()} '${f.title}'`); toast('Acara ditambahkan ke rundown') }
    onClose()
  }
  return (
    <Modal img={STILL.rundown} open onClose={onClose} title={initial?.id ? 'Ubah susunan acara' : 'Tambah susunan acara'} subtitle="Satu baris rundown hari H">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Nama acara"><input className="input" placeholder="Mis. Prosesi akad nikah" value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Bagian"><select className="input" value={f.day} onChange={set('day')}>{RUNDOWN_DAYS.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Mulai"><input type="time" className="input" value={f.start} onChange={set('start')} /></Field>
          <Field label="Selesai"><input type="time" className="input" value={f.end} onChange={set('end')} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tempat"><input className="input" placeholder="Mis. Masjid / gedung" value={f.place} onChange={set('place')} /></Field>
          <Field label="Penanggung jawab"><input className="input" placeholder="Mis. Om Budi, MC" value={f.pic} onChange={set('pic')} /></Field>
        </div>
        <Field label="Vendor terkait (opsional)">
          <select className="input" value={f.vendorId ?? ''} onChange={set('vendorId')}>
            <option value="">Tanpa vendor</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name} · {categoryName(v.category)}</option>)}
          </select>
        </Field>
        <Field label="Catatan"><textarea className="input min-h-16" value={f.notes} onChange={set('notes')} /></Field>
        <FormActions onCancel={onClose} onDelete={initial?.id ? () => { remove('rundown', f.id, `menghapus rundown '${f.title}'`); toast('Dihapus dari rundown', 'delete'); onClose() } : null} />
      </form>
    </Modal>
  )
}

export default function Rundown() {
  const { data, add, update, toast } = useStore()
  const [edit, setEdit] = useState(null)
  const items = data.rundown ?? []
  const vendorName = (id) => data.vendors?.find((v) => v.id === id)?.name
  const s = data.settings ?? {}
  const wedding = String(s.weddingDate ?? '').slice(0, 10)
  const isToday = wedding && wedding === isoDay(new Date())
  const nowHM = new Date().toTimeString().slice(0, 5)
  const days = RUNDOWN_DAYS.filter((d) => d === 'Akad' || d === 'Resepsi' || items.some((x) => x.day === d))

  const useTemplate = () => {
    TEMPLATE.forEach(([day, start, end, title, pic]) => add('rundown', { day, start, end, title, pic, place: day === 'Akad' ? s.akadVenue ?? '' : s.resepsiVenue ?? '', vendorId: '', notes: '', done: false }))
    toast('Contoh rundown ditambahkan. Sesuaikan jam & penanggung jawabnya.')
  }

  const print = () => {
    const names = [s.name1, s.name2].filter((x) => x?.trim()).join(' & ')
    const sections = days.filter((d) => items.some((x) => x.day === d)).map((d) => `
      <h2>${esc(d)}${d === 'Akad' && s.akadVenue ? ` · ${esc(s.akadVenue)}` : d === 'Resepsi' && s.resepsiVenue ? ` · ${esc(s.resepsiVenue)}` : ''}</h2>
      <table><thead><tr><th>Jam</th><th>Acara</th><th>Tempat</th><th>Penanggung jawab</th><th>Vendor</th><th>Catatan</th></tr></thead><tbody>
      ${items.filter((x) => x.day === d).sort(byTime).map((x) => `<tr><td class="t">${esc(x.start)}${x.end ? `–${esc(x.end)}` : ''}</td><td><b>${esc(x.title)}</b></td><td>${esc(x.place)}</td><td>${esc(x.pic)}</td><td>${esc(vendorName(x.vendorId))}</td><td>${esc(x.notes)}</td></tr>`).join('')}
      </tbody></table>`).join('')
    const w = window.open('', '_blank')
    if (!w) return toast('Izinkan pop-up untuk mencetak rundown', 'warn')
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Rundown ${esc(names || 'pernikahan')}</title><style>
      body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#2B2233;margin:32px}h1{margin:0;font-size:22px}p.sub{margin:4px 0 20px;color:#4F6159}
      h2{font-size:15px;margin:22px 0 8px;color:#C24E5B}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #E8D9DC;padding:6px 8px;text-align:left;vertical-align:top}
      th{background:#FBEFF0}td.t{white-space:nowrap;font-variant-numeric:tabular-nums}@media print{body{margin:12mm}}</style></head><body>
      <h1>Rundown ${esc(names || 'pernikahan')}</h1><p class="sub">${wedding ? esc(fmtDate(wedding, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : ''}</p>
      ${sections || '<p>Belum ada susunan acara.</p>'}</body></html>`)
    w.document.close()
    // dipanggil dari sini, bukan script di halaman cetak (diblokir CSP)
    w.focus(); setTimeout(() => w.print(), 300)
  }

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.rundown} icon={ListOrdered} title="Rundown hari H"
        subtitle={wedding ? `${fmtDate(wedding, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${items.length} susunan acara` : 'Susunan acara akad & resepsi'}
        actions={<><Button variant="ghost" icon={Printer} onClick={print} disabled={!items.length}>Cetak</Button><Button icon={Plus} onClick={() => setEdit({})}>Tambah acara</Button></>} />

      {!items.length ? (
        <Glass className="fit-fill"><Empty icon={ListOrdered} title="Belum ada rundown" text="Susun acara hari H per jam, lengkap dengan penanggung jawab & vendornya."
          action={<div className="flex flex-wrap justify-center gap-2"><Button icon={Sparkles} variant="ghost" onClick={useTemplate}>Pakai contoh susunan</Button><Button icon={Plus} onClick={() => setEdit({})}>Tambah acara</Button></div>} /></Glass>
      ) : (
        <div className={cx('fit-fill grid gap-3 sm:gap-4', days.length > 2 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-2')}>
          {days.map((d) => {
            const list = items.filter((x) => x.day === d).sort(byTime)
            const venue = d === 'Akad' ? s.akadVenue : d === 'Resepsi' ? s.resepsiVenue : ''
            return (
              <Glass key={d} className="flex min-h-0 flex-col p-4 md:p-5">
                <div className="mb-3 flex shrink-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: DAY_COLOR[d] }} aria-hidden="true" />
                  <h2 className="t-bold text-[15px]">{d}</h2>
                  {venue && <span className="truncate text-xs opacity-60">· {venue}</span>}
                  <button type="button" onClick={() => setEdit({ day: d })} className="t-med ml-auto flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-rose-dark hover:bg-rose/10"><Plus size={13} /> Tambah</button>
                </div>
                {!list.length ? <p className="py-6 text-center text-sm opacity-55">Belum ada susunan acara {d.toLowerCase()}.</p> : (
                  <ol className="fit-scroll -mr-1 grid content-start gap-2 pr-1 md:flex-1">
                    {list.map((x) => {
                      const live = isToday && x.start <= nowHM && (!x.end || nowHM < x.end)
                      return (
                        <li key={x.id} className={cx('flex gap-3 rounded-xl p-2.5 transition', live ? 'bg-rose/10 ring-1 ring-rose/40' : 'bg-charcoal/[0.03] dark:bg-white/[0.04]', x.done && 'opacity-55')}>
                          <span className="t-bold w-[86px] shrink-0 text-[13px] tabular-nums leading-tight" style={{ color: DAY_COLOR[d] }}>
                            {x.start}{x.end && <span className="block text-[11px] opacity-70">s.d. {x.end}</span>}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className={cx('t-bold text-sm leading-snug', x.done && 'line-through')}>{x.title}{live && <Pill color="#E2546A" className="ml-1.5 align-middle">Sekarang</Pill>}</p>
                            <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] opacity-70">
                              {x.place && <span className="flex items-center gap-1"><MapPin size={11} />{x.place}</span>}
                              {x.pic && <span className="flex items-center gap-1"><UserRound size={11} />{x.pic}</span>}
                              {vendorName(x.vendorId) && <span className="flex items-center gap-1"><Store size={11} />{vendorName(x.vendorId)}</span>}
                            </p>
                            {x.notes && <p className="mt-1 text-xs opacity-75">{x.notes}</p>}
                          </div>
                          <div className="flex shrink-0 flex-col items-center gap-1">
                            <label className="flex cursor-pointer items-center" title="Tandai sudah berjalan">
                              <input type="checkbox" className="h-4 w-4 accent-rose" checked={!!x.done} onChange={() => update('rundown', x.id, { done: !x.done })} aria-label={`Tandai '${x.title}' sudah berjalan`} />
                            </label>
                            <button type="button" onClick={() => setEdit(x)} aria-label={`Ubah ${x.title}`} className="cursor-pointer rounded-lg p-1 opacity-60 hover:opacity-100"><Pencil size={13} /></button>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
                {list.length > 0 && <p className="mt-2 flex shrink-0 items-center gap-1 text-[11px] opacity-60"><Clock size={11} /> {list[0].start} – {list.at(-1).end || list.at(-1).start} · {list.length} acara</p>}
              </Glass>
            )
          })}
        </div>
      )}
      {edit && <ItemForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
