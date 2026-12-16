import { useState } from 'react'
import { motion } from 'framer-motion'
import { Images, Plus, Heart, Trash2, Flower2, Shirt, Cake, Palette, Building2, Mail, Sparkles, Upload } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar, Modal, Field, FormActions, Empty } from '../components/ui'
import { Chips, QuickActions } from '../components/ios'
import { MOOD_TAGS, USERS } from '../data/constants'
import { cx } from '../lib/utils'

const TAG_ICON = { Dekorasi: Sparkles, Gaun: Shirt, Kue: Cake, 'Tema Warna': Palette, Venue: Building2, Bunga: Flower2, Undangan: Mail }
const GRADS = [['#2BD46F', '#00883A'], ['#8FE8AE', '#00B548'], ['#00B548', '#0B5C33']]

function MoodForm({ onClose }) {
  const { add, toast } = useStore()
  const [f, setF] = useState({ title: '', tag: 'Dekorasi', image: '' })
  const onFile = (e) => {
    const file = e.target.files?.[0]; if (!file) return
    if (file.size > 1.5e6) return toast('Gambar maks. 1,5 MB', 'warn')
    const r = new FileReader(); r.onload = () => setF((x) => ({ ...x, image: r.result })); r.readAsDataURL(file)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return toast('Beri judul inspirasinya', 'warn')
    add('moodboard', { ...f, grad: GRADS[Math.floor(Math.random() * GRADS.length)], h: 200 + Math.round(Math.random() * 140), likes: { p1: false, p2: false } }, `menambahkan inspirasi "${f.title}"`)
    toast('Inspirasi disimpan'); onClose()
  }
  return (
    <Modal open onClose={onClose} title="Tambah inspirasi">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Judul"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Tag"><Chips label="Tag" options={MOOD_TAGS} value={f.tag} onChange={(t) => setF({ ...f, tag: t })} /></Field>
        <Field label="URL gambar (opsional)"><input className="input" value={f.image.startsWith('data:') ? '' : f.image} onChange={(e) => setF({ ...f, image: e.target.value })} placeholder="https://…" /></Field>
        <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[var(--field)] text-base text-rose-dark md:text-sm">
          <Upload size={16} /> {f.image.startsWith('data:') ? 'Gambar terpilih ✓' : 'atau unggah dari perangkat'}
          <input type="file" accept="image/*" className="sr-only" onChange={onFile} />
        </label>
        {f.image && <img src={f.image} alt="Pratinjau" className="max-h-48 w-full rounded-2xl object-cover" />}
        <FormActions onCancel={onClose} />
      </form>
    </Modal>
  )
}

export default function Moodboard() {
  const { data, update, remove, user, toast } = useStore()
  const [tag, setTag] = useState('Semua')
  const [fav, setFav] = useState('semua')
  const [view, setView] = useState(null) // inspirasi yang dibuka
  const [adding, setAdding] = useState(false)
  const list = data.moodboard.filter((m) => (tag === 'Semua' || m.tag === tag) && (fav === 'semua' || (fav === 'kompak' ? m.likes.p1 && m.likes.p2 : m.likes[fav])))

  const like = (m) => {
    const v = !m.likes[user]
    update('moodboard', m.id, { likes: { ...m.likes, [user]: v } }, v ? `menyukai inspirasi "${m.title}"` : null)
    if (v && m.likes[user === 'p1' ? 'p2' : 'p1']) toast('Kalian berdua suka ini! ♥')
  }

  const cur = data.moodboard.find((m) => m.id === view)
  const Art = ({ m, big }) => {
    const I = TAG_ICON[m.tag] ?? Sparkles
    return m.image ? <img src={m.image} alt={m.title} className={cx('w-full object-cover', big && 'max-h-[60vh] rounded-[22px] object-contain')} style={{ minHeight: 140 }} loading="lazy" />
      : <span className={cx('flex items-center justify-center', big && 'rounded-[22px]')} style={{ height: big ? 260 : m.h, background: `linear-gradient(160deg, ${GRADS[m.title.length % GRADS.length].join(', ')})` }}><I size={48} strokeWidth={1.2} className="text-white/80" /></span>
  }
  return (
    <div className="mx-auto grid max-w-6xl gap-4 pb-4">
      <PageHeader title="Moodboard" actions={<Button icon={Plus} onClick={() => setAdding(true)}>Tambah inspirasi</Button>} />
      {data.moodboard.length > 0 && (
        <Chips label="Tag" options={['Semua', ...MOOD_TAGS.filter((t) => data.moodboard.some((m) => m.tag === t))]} value={tag} onChange={setTag}>
          <select className="select" value={fav} onChange={(e) => setFav(e.target.value)} aria-label="Filter favorit">
            <option value="semua">Semua orang</option><option value="p1">Favorit {USERS.p1.short}</option><option value="p2">Favorit {USERS.p2.short}</option><option value="kompak">Disukai berdua</option>
          </select>
        </Chips>
      )}
      {list.length === 0 ? <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={Images} title="Belum ada inspirasi di sini" text="Simpan gambar yang bikin kalian berdua berbinar." action={<Button onClick={() => setAdding(true)}>Tambah inspirasi</Button>} /></div> : (
        <div className="columns-2 gap-3 md:columns-3 xl:columns-4">
          {list.map((m, i) => (
            <motion.figure key={m.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }} className="relative mb-3 break-inside-avoid overflow-hidden rounded-[22px] bg-[var(--card)]">
              <button type="button" onClick={() => setView(m.id)} aria-label={`Buka ${m.title}`} className="block w-full cursor-pointer"><Art m={m} /></button>
              <figcaption className="flex items-center gap-2 py-1.5 pl-3.5 pr-1">
                <span className="min-w-0 flex-1"><span translate="no" className="t-med block truncate text-[15px] leading-tight">{m.title}</span><span className="block truncate text-[13px] text-[var(--label2)]">{m.tag}</span></span>
                <button type="button" onClick={() => like(m)} aria-label={m.likes[user] ? 'Batal suka' : 'Suka'} aria-pressed={!!m.likes[user]} className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center active:scale-90"><Heart size={21} className="text-rose" fill={m.likes[user] ? 'currentColor' : 'none'} /></button>
              </figcaption>
              {['p1', 'p2'].some((w) => m.likes[w]) && <span className="absolute left-2.5 top-2.5 flex -space-x-1.5">{['p1', 'p2'].map((w) => m.likes[w] && <span key={w} title={`Disukai ${USERS[w].name}`}><Avatar who={w} size={24} /></span>)}</span>}
            </motion.figure>
          ))}
        </div>
      )}
      {adding && <MoodForm onClose={() => setAdding(false)} />}
      <Modal open={!!cur} onClose={() => setView(null)} title={cur?.title ?? ''}>
        {cur && <div className="grid gap-4"><div className="[&>span]:w-full"><Art m={cur} big /></div>
          <QuickActions items={[{ icon: Heart, label: cur.likes[user] ? 'Batal suka' : 'Suka', onClick: () => like(cur) }, { icon: Trash2, label: 'Hapus', danger: true, onClick: () => { remove('moodboard', cur.id, `menghapus inspirasi "${cur.title}"`); toast('Inspirasi dihapus', 'delete'); setView(null) } }]} /></div>}
      </Modal>
    </div>
  )
}
