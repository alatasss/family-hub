import { useState } from 'react'
import { STILL } from '../assets/icons/still'
import { AnimatePresence, motion } from 'framer-motion'
import { StickyNote, Plus, Pin, Trash2, Send, Lightbulb, MessageCircleHeart, AlertCircle } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Avatar, Empty, Button } from '../components/ui'
import { StatCard } from '../components/Dash'
import { NOTE_TYPES, USERS } from '../data/constants'
import { timeAgo, cx } from '../lib/utils'

export default function Notes() {
  const { data, add, update, remove, toast, user } = useStore()
  const [text, setText] = useState('')
  const [type, setType] = useState('ide')
  const notes = [...data.notes].sort((a, b) => (b.pinned - a.pinned) || b.createdAt.localeCompare(a.createdAt))
  const submit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    add('notes', { text: text.trim(), type, author: user, pinned: false }, `menulis catatan ${NOTE_TYPES[type].label.toLowerCase()}`)
    setText(''); toast('Catatan ditempel')
  }

  return (
    <div className="fit flex flex-col gap-3 sm:gap-4">
      <PageHeader img={STILL.notes} icon={StickyNote} title="Catatan" subtitle="Ide, pesan, hal penting" />
      <section aria-label="Ringkasan catatan" className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { img: STILL.notes, icon: StickyNote, label: 'Semua catatan', num: data.notes.length, fmt: (n) => String(Math.round(n)), sub: `${data.notes.filter((n) => n.pinned).length} disematkan` },
          { img: STILL.diary, icon: Lightbulb, label: 'Ide', num: data.notes.filter((n) => n.type === 'ide').length, fmt: (n) => String(Math.round(n)), sub: 'Ide persiapan' },
          { img: STILL.marriage, icon: MessageCircleHeart, label: 'Pesan pasangan', num: data.notes.filter((n) => n.type === 'pesan').length, fmt: (n) => String(Math.round(n)), sub: 'Untuk satu sama lain' },
          { img: STILL.goals, icon: AlertCircle, label: 'Penting', num: data.notes.filter((n) => n.type === 'penting').length, fmt: (n) => String(Math.round(n)), sub: 'Jangan sampai lupa' },
        ].map((s, i) => <StatCard key={s.label} s={s} i={i} />)}
      </section>
      <div className="fit-fill grid gap-4 md:grid-cols-[300px_minmax(0,1fr)]">
      <Glass as="form" onSubmit={submit} className="flex flex-col self-start p-4">
        <label htmlFor="note" className="sr-only">Tulis catatan</label>
        <textarea id="note" className="input min-h-32 resize-none" placeholder="Tulis catatan…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {Object.entries(NOTE_TYPES).map(([k, v]) => (
              <button type="button" key={k} onClick={() => setType(k)} aria-pressed={type === k} className={cx('t-med rounded-full px-3 py-1.5 text-xs transition cursor-pointer', type === k ? 'rose-grad' : 'glass-strong')}>{v.label}</button>
            ))}
          </div>
          <Button type="submit" icon={Send} className="w-full">Tempel catatan</Button>
        </div>
      </Glass>

      {notes.length === 0 ? <Glass className="flex items-center justify-center"><Empty icon={StickyNote} title="Papan masih kosong" text="Tempel ide pertama kalian di sini." /></Glass> : (
        <div className="fit-scroll grid content-start gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {notes.map((n, i) => (
              <motion.div key={n.id} layout initial={{ opacity: 0, scale: 0.9, rotate: 0 }} animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 1 : -1 }} exit={{ opacity: 0, scale: 0.8 }} whileHover={{ rotate: 0, y: -4 }}
                className={`tone-${NOTE_TYPES[n.type]?.tone} tone-bg relative flex min-h-[170px] flex-col rounded-[20px] p-4 shadow-[0_12px_28px_-14px_rgba(150,90,90,0.3)]`}>
                {n.pinned && <Pin size={18} className="absolute -top-2 left-1/2 -translate-x-1/2 rotate-12 text-rose" fill="currentColor" />}
                <span className="t-med tone-fg text-[11px] uppercase tracking-wide">{NOTE_TYPES[n.type]?.label}</span>
                <p className="mt-2 flex-1 whitespace-pre-wrap text-sm leading-relaxed">{n.text}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-xs opacity-75"><Avatar who={n.author} size={20} /><span className="truncate">{USERS[n.author]?.short} · {timeAgo(n.createdAt)}</span></span>
                  <div className="flex gap-1">
                    <button onClick={() => update('notes', n.id, { pinned: !n.pinned })} aria-label={n.pinned ? 'Lepas sematan' : 'Sematkan'} className="rounded-lg p-1.5 opacity-60 hover:opacity-100 cursor-pointer"><Pin size={14} /></button>
                    <button onClick={() => { remove('notes', n.id, 'menghapus sebuah catatan'); toast('Catatan dihapus', 'delete') }} aria-label="Hapus catatan" className="rounded-lg p-1.5 opacity-60 hover:opacity-100 cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      </div>
    </div>
  )
}
