/* Catatan bersama: kartu dua kolom; menulis lewat lembar, supaya halaman hanya berisi catatannya. */
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { StickyNote, Plus, Pin, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Avatar, Empty, Button, Modal, FormActions } from '../components/ui'
import { Chips } from '../components/ios'
import { NOTE_TYPES, USERS } from '../data/constants'
import { timeAgo, cx } from '../lib/utils'

const TYPES = Object.entries(NOTE_TYPES).map(([id, v]) => ({ id, label: v.label }))

function NoteForm({ onClose }) {
  const { add, toast, user } = useStore()
  const [text, setText] = useState('')
  const [type, setType] = useState('ide')
  const submit = (e) => {
    e.preventDefault()
    if (!text.trim()) return toast('Tulis catatannya dulu', 'warn')
    add('notes', { text: text.trim(), type, author: user, pinned: false }, `menulis catatan ${NOTE_TYPES[type].label.toLowerCase()}`)
    toast('Catatan ditempel'); onClose()
  }
  return (
    <Modal open onClose={onClose} title="Catatan baru">
      <form onSubmit={submit} className="grid gap-4">
        <textarea aria-label="Tulis catatan" className="input min-h-40 resize-none" placeholder="Tulis catatan…" value={text} onChange={(e) => setText(e.target.value)} />
        <Chips label="Jenis catatan" options={TYPES} value={type} onChange={setType} />
        <FormActions onCancel={onClose} submitLabel="Tempel catatan" />
      </form>
    </Modal>
  )
}

export default function Notes() {
  const { data, update, remove, toast } = useStore()
  const [writing, setWriting] = useState(false)
  const [type, setType] = useState('semua')
  const all = [...data.notes].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || String(b.createdAt).localeCompare(String(a.createdAt)))
  const notes = all.filter((n) => type === 'semua' || n.type === type)
  const icon = 'flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--label2)] hover:bg-[var(--fill)] active:bg-[var(--fill)]'
  return (
    <div className="mx-auto grid max-w-5xl gap-4 pb-4">
      <PageHeader title="Catatan" actions={<Button icon={Plus} onClick={() => setWriting(true)}>Tulis catatan</Button>} />
      {all.length === 0 ? <div className="rounded-[26px] bg-[var(--card)]"><Empty icon={StickyNote} title="Papan masih kosong" text="Tempel ide pertama kalian di sini." action={<Button onClick={() => setWriting(true)}>Tulis catatan</Button>} /></div> : <>
        <Chips label="Jenis catatan" options={[{ id: 'semua', label: 'Semua', count: all.length }, ...TYPES.map((t) => ({ ...t, count: all.filter((n) => n.type === t.id).length })).filter((t) => t.count)]} value={type} onChange={setType} />
        <div className="columns-2 gap-3 md:columns-3">
          <AnimatePresence initial={false}>
            {notes.map((n) => (
              <motion.article key={n.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="mb-3 flex break-inside-avoid flex-col rounded-[22px] bg-[var(--card)] p-4 pb-2">
                <p className={cx('t-med text-[13px]', n.type === 'penting' ? 'text-blush-dark' : 'text-rose-dark')}>{NOTE_TYPES[n.type]?.label}</p>
                <p translate="no" className="mt-1 whitespace-pre-wrap break-words text-base leading-snug">{n.text}</p>
                <div className="mt-2 flex items-center gap-2 text-[13px] text-[var(--label2)]">
                  <Avatar who={n.author} size={20} ring={false} /><span className="min-w-0 flex-1 truncate" title={USERS[n.author]?.short}>{timeAgo(n.createdAt)}</span>
                </div>
                <div className="-mx-2 mt-1 flex justify-end">
                  <button type="button" onClick={() => update('notes', n.id, { pinned: !n.pinned })} aria-label={n.pinned ? 'Lepas sematan' : 'Sematkan'} aria-pressed={!!n.pinned} className={cx(icon, n.pinned && 'text-rose-dark')}><Pin size={17} fill={n.pinned ? 'currentColor' : 'none'} /></button>
                  <button type="button" onClick={() => { remove('notes', n.id, 'menghapus sebuah catatan'); toast('Catatan dihapus', 'delete') }} aria-label="Hapus catatan" className={icon}><Trash2 size={17} /></button>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      </>}
      {writing && <NoteForm onClose={() => setWriting(false)} />}
    </div>
  )
}
