import { useEffect, useRef, useState } from 'react'
import { stillOf } from '../lib/icons'
import { Search } from 'lucide-react'
import { useStore } from '../store/store'
import { Modal } from './ui'
import { searchAll } from '../lib/collections'
import { moduleById } from '../data/modules'

const PREMARITAL_PAGE = { tasks: 'checklist', guests: 'guests', vendors: 'vendors', notes: 'notes', seserahan: 'seserahan', engagement_costs: 'lamaran', engagement_gifts: 'lamaran', rundown: 'rundown', gifts_received: 'guests' }

export default function SearchModal({ open, onClose, onGo }) {
  const { data } = useStore()
  const [q, setQ] = useState('')
  const ref = useRef(null)
  useEffect(() => { if (open) { setQ(''); setTimeout(() => ref.current?.focus(), 60) } }, [open])
  const results = open ? searchAll(data, q) : []
  return (
    <Modal open={open} onClose={onClose} title="Cari di semua modul">
      <label className="relative block">
        <span className="sr-only">Kata kunci</span>
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
        <input ref={ref} className="input !pl-10" placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <ul className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto scrollbar-thin">
        {q.trim().length >= 2 && results.length === 0 && <li className="t-light py-6 text-center text-sm opacity-70">Tidak ditemukan.</li>}
        {results.map((r) => (
          <li key={r.col + r.id}>
            <button onClick={() => { onGo(r.module, PREMARITAL_PAGE[r.col] ?? r.col); onClose() }} className="glass-strong flex w-full items-center gap-3 p-3 text-left cursor-pointer hover:border-rose/40">
              {r.module && <img src={stillOf(moduleById(r.module)?.icon)} alt="" className="h-8 w-8 shrink-0 rounded-lg" />}
              <div className="min-w-0">
                <p className="truncate text-sm">{r.title}</p>
                <p className="t-light truncate text-xs opacity-70">{moduleById(r.module)?.name} · {r.label}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
