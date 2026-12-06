import { useState } from 'react'
import { IMG } from '../data/illus'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import { Images, Plus, Heart, Trash2, Flower2, Shirt, Cake, Palette, Building2, Mail, Sparkles, Upload, HeartHandshake, Tags } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar, Modal, Field, FormActions, Empty, Glass } from '../components/ui'
import { StatCard } from '../components/Dash'
import { MOOD_TAGS, USERS } from '../data/constants'
import { cx } from '../lib/utils'

const TAG_ICON = { Dekorasi: Sparkles, Gaun: Shirt, Kue: Cake, 'Tema Warna': Palette, Venue: Building2, Bunga: Flower2, Undangan: Mail }
const GRADS = [['#FFD3B6', '#FFAAA5'], ['#FFE6E4', '#FFAAA5'], ['#FFE6E4', '#FFAAA5'], ['#FFE6E4', '#FFAAA5'], ['#FFE6E4', '#FFAAA5'], ['#FFE6E4', '#FFAAA5']]

function MoodForm({ onClose }) {
  const { add, toast } = useStore()
  const [f, setF] = useState({ title: '', tag: 'Dekorasi', image: '' })
  const onFile = (e) => {
    const file = e.target.files?.[0]; if (!file) return
    if (file.size > 1.5e6) return toast('Gambar maks. 1,5 MB untuk versi demo', 'warn')
    const r = new FileReader(); r.onload = () => setF((x) => ({ ...x, image: r.result })); r.readAsDataURL(file)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return toast('Beri judul inspirasinya', 'warn')
    add('moodboard', { ...f, grad: GRADS[Math.floor(Math.random() * GRADS.length)], h: 200 + Math.round(Math.random() * 140), likes: { p1: false, p2: false } }, `menambahkan inspirasi "${f.title}"`)
    toast('Inspirasi disimpan'); onClose()
  }
  return (
    <Modal img={IMG.moodboard} open onClose={onClose} title="Inspirasi Baru">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Judul"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Tag"><div className="flex flex-wrap gap-2">{MOOD_TAGS.map((t) => <button type="button" key={t} onClick={() => setF({ ...f, tag: t })} className={cx('t-med rounded-full px-3 py-1.5 text-xs cursor-pointer', f.tag === t ? 'rose-grad' : 'glass-strong')}>{t}</button>)}</div></Field>
        <Field label="URL gambar (opsional)"><input className="input" value={f.image.startsWith('data:') ? '' : f.image} onChange={(e) => setF({ ...f, image: e.target.value })} placeholder="https://…" /></Field>
        <label className="glass-strong flex cursor-pointer items-center justify-center gap-2 p-4 text-sm">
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
  const [adding, setAdding] = useState(false)
  const list = data.moodboard.filter((m) => (tag === 'Semua' || m.tag === tag) && (fav === 'semua' || (fav === 'kompak' ? m.likes.p1 && m.likes.p2 : m.likes[fav])))

  const like = (m) => {
    const v = !m.likes[user]
    update('moodboard', m.id, { likes: { ...m.likes, [user]: v } }, v ? `menyukai inspirasi "${m.title}"` : null)
    if (v && m.likes[user === 'p1' ? 'p2' : 'p1']) toast('Kalian berdua suka ini! ♥')
  }

  return (
    <div className="fit flex flex-col gap-4">
      <PageHeader img={STILL.moodboard} icon={Images} title="Moodboard" subtitle="Dekorasi, gaun, kue, warna"
        actions={<Button icon={Plus} onClick={() => setAdding(true)}>Tambah Inspirasi</Button>} />
      <section aria-label="Ringkasan moodboard" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { img: STILL.moodboard, icon: Images, label: 'Inspirasi', num: data.moodboard.length, fmt: (n) => String(Math.round(n)), sub: 'Tersimpan di papan' },
          { img: STILL.couple, icon: HeartHandshake, label: 'Disukai berdua', num: data.moodboard.filter((m) => m.likes.p1 && m.likes.p2).length, fmt: (n) => String(Math.round(n)), sub: 'Kalian kompak', pct: data.moodboard.length ? (data.moodboard.filter((m) => m.likes.p1 && m.likes.p2).length / data.moodboard.length) * 100 : 0 },
          { img: STILL.marriage, icon: Heart, label: `Favorit ${USERS[user]?.short ?? ''}`, num: data.moodboard.filter((m) => m.likes[user]).length, fmt: (n) => String(Math.round(n)), sub: 'Yang kamu sukai' },
          { img: STILL.notes, icon: Tags, label: 'Tag terpakai', num: new Set(data.moodboard.map((m) => m.tag)).size, fmt: (n) => `${Math.round(n)}/${MOOD_TAGS.length}`, sub: 'Kategori inspirasi' },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['Semua', ...MOOD_TAGS].map((t) => <button key={t} onClick={() => setTag(t)} className={cx('t-med rounded-full px-3 py-1.5 text-xs transition cursor-pointer', tag === t ? 'rose-grad' : 'glass-strong')}>{t}</button>)}
        </div>
        <select className="select min-w-[180px]" value={fav} onChange={(e) => setFav(e.target.value)} aria-label="Filter favorit">
          <option value="semua">Semua</option><option value="p1">Favorit {USERS.p1.short}</option><option value="p2">Favorit {USERS.p2.short}</option><option value="kompak">Disukai berdua</option>
        </select>
      </div>

      {list.length === 0 ? <Glass className="fit-fill"><Empty icon={Images} title="Belum ada inspirasi di sini" text="Simpan gambar yang bikin kalian berdua berbinar." action={<Button icon={Plus} onClick={() => setAdding(true)}>Tambah inspirasi</Button>} /></Glass> : (
        <div className="fit-fill fit-scroll columns-2 gap-3 pr-1 md:columns-3 xl:columns-4">
          {list.map((m, i) => {
            const I = TAG_ICON[m.tag] ?? Sparkles
            return (
              <motion.figure key={m.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="glass glass-hover group relative mb-3 break-inside-avoid overflow-hidden !rounded-[20px]">
                {m.image ? <img src={m.image} alt={m.title} className="w-full object-cover" style={{ minHeight: 140 }} loading="lazy" /> : (
                  <div className="flex items-center justify-center" style={{ height: m.h, background: `linear-gradient(160deg, ${m.grad[0]}, ${m.grad[1]})` }}>
                    <I size={48} strokeWidth={1} className="text-white/80 drop-shadow" />
                  </div>
                )}
                <figcaption className="glass-strong !rounded-none !border-x-0 !border-b-0 p-3">
                  <p className="t-bold truncate text-sm" title={m.title}>{m.title}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="t-med rounded-full bg-[#62BE9A]/12 px-2 py-0.5 text-[11px] text-[#3E9C78]">#{m.tag}</span>
                    <div className="flex items-center gap-1">
                      {['p1', 'p2'].map((w) => m.likes[w] && <span key={w} title={`Disukai ${USERS[w].name}`}><Avatar who={w} size={18} ring={false} /></span>)}
                      <button onClick={() => like(m)} aria-label={m.likes[user] ? 'Batal suka' : 'Suka'} aria-pressed={!!m.likes[user]} className="ml-1 rounded-full p-1 transition hover:scale-110 cursor-pointer">
                        <Heart size={18} className="text-rose" fill={m.likes[user] ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>
                </figcaption>
                <button onClick={() => { remove('moodboard', m.id, `menghapus inspirasi "${m.title}"`); toast('Inspirasi dihapus', 'delete') }} aria-label={`Hapus ${m.title}`}
                  className="glass-strong absolute right-2 top-2 rounded-full p-2 opacity-0 transition group-hover:opacity-100 focus:opacity-100 cursor-pointer"><Trash2 size={14} /></button>
              </motion.figure>
            )
          })}
        </div>
      )}
      {adding && <MoodForm onClose={() => setAdding(false)} />}
    </div>
  )
}
