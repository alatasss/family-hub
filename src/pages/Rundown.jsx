/* Rundown hari H: susunan acara per jam, penanggung jawab & vendor. Bisa dicetak untuk keluarga / panitia. */
import { useState } from 'react'
import { Plus, Printer, ListOrdered } from 'lucide-react'
import { useStore } from '../store/store'
import { Button, Modal, Field, FormActions, Empty, PageHeader, Pill } from '../components/ui'
import { Section, Cell, CheckDot, ItemRow } from '../components/ios'
import { categoryName } from '../data/constants'
import { fmtDate, cx, isoDay } from '../lib/utils'

export const RUNDOWN_DAYS = ['Akad', 'Resepsi', 'Persiapan', 'Lainnya']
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
    <Modal open onClose={onClose} title={initial?.id ? 'Ubah susunan acara' : 'Tambah susunan acara'} subtitle="Satu baris rundown hari H">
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
  const { data, add, update, remove, toast } = useStore()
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
      h2{font-size:15px;margin:22px 0 8px;color:#C24E5B}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #E5E5EA;padding:6px 8px;text-align:left;vertical-align:top}
      th{background:#F2F2F7}td.t{white-space:nowrap;font-variant-numeric:tabular-nums}@media print{body{margin:12mm}}</style></head><body>
      <h1>Rundown ${esc(names || 'pernikahan')}</h1><p class="sub">${wedding ? esc(fmtDate(wedding, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : ''}</p>
      ${sections || '<p>Belum ada susunan acara.</p>'}</body></html>`)
    w.document.close()
    // dipanggil dari sini, bukan script di halaman cetak (diblokir CSP)
    w.focus(); setTimeout(() => w.print(), 300)
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-4 pb-4">
      <PageHeader title="Rundown" actions={<><Button variant="ghost" icon={Printer} onClick={print} disabled={!items.length}>Cetak rundown</Button><Button icon={Plus} onClick={() => setEdit({})}>Tambah acara</Button></>} />
      {!items.length ? (
        <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={ListOrdered} title="Belum ada rundown" text="Susun acara hari H per jam, lengkap dengan penanggung jawab & vendornya."
          action={<div className="grid gap-2"><Button onClick={() => setEdit({})}>Tambah acara</Button><Button variant="ghost" onClick={useTemplate}>Pakai contoh susunan</Button></div>} /></div>
      ) : (
        <div className="grid items-start gap-6 pt-1 md:grid-cols-2">
          {days.map((d) => {
            const list = items.filter((x) => x.day === d).sort(byTime)
            const venue = d === 'Akad' ? s.akadVenue : d === 'Resepsi' ? s.resepsiVenue : ''
            return (
              <Section key={d} title={d} action="Tambah" onAction={() => setEdit({ day: d })}>
                {venue && <p translate="no" className="-mt-1.5 mb-2 truncate px-1 text-sm text-[var(--label2)]">{venue}</p>}
                <ul className="ios-group">
                  {!list.length && <li><Cell title={<span className="text-[var(--label2)]">{`Belum ada susunan acara ${d.toLowerCase()}.`}</span>} /></li>}
                  {list.map((x) => {
                    const live = isToday && x.start <= nowHM && (!x.end || nowHM < x.end)
                    return (
                      <ItemRow key={x.id} done={x.done} title={x.title} sub={[x.pic, x.place !== venue && x.place, vendorName(x.vendorId)].filter(Boolean).join(' · ') || null} onOpen={() => setEdit(x)}
                        onDelete={() => { remove('rundown', x.id, `menghapus rundown '${x.title}'`); toast('Acara dihapus', 'delete') }}
                        lead={<span className={cx('w-[46px] text-[15px] leading-tight tabular-nums', live ? 't-bold text-rose-dark' : 't-med')}>{x.start}{x.end && <span className="block text-[13px] font-normal text-[var(--label2)]">{x.end}</span>}</span>}
                        right={<>{live && <Pill color="var(--ac)">Sekarang</Pill>}<CheckDot done={!!x.done} onClick={() => update('rundown', x.id, { done: !x.done })} label={`Tandai '${x.title}' sudah berjalan`} /></>}
                        footer={x.notes && <p translate="no" className="mt-0.5 line-clamp-2 text-sm leading-snug text-[var(--label2)] md:text-[13px]">{x.notes}</p>} />
                    )
                  })}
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
