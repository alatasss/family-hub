/* Pencarian di semua modul: dibuka dari tab Modul, bilah samping, atau Ctrl/Cmd + K. */
import { useEffect, useState } from 'react'
import { useStore } from '../store/store'
import { Modal, SearchField } from './ui'
import { Cell, Group } from './ios'
import { searchAll } from '../lib/collections'
import { moduleById } from '../data/modules'
import { IMG } from '../data/illus'

const PREMARITAL_PAGE = { tasks: 'checklist', guests: 'guests', vendors: 'vendors', notes: 'notes', seserahan: 'seserahan', engagement_costs: 'lamaran', engagement_gifts: 'lamaran', rundown: 'rundown', gifts_received: 'guests' }

export default function SearchModal({ open, onClose, onGo }) {
  const { data } = useStore()
  const [q, setQ] = useState('')
  useEffect(() => { if (open) setQ('') }, [open])
  const results = open ? searchAll(data, q) : []
  const typed = q.trim().length >= 2
  return (
    <Modal open={open} onClose={onClose} title="Cari">
      <SearchField label="Cari di semua modul" value={q} onChange={setQ} />
      <div className="mt-4 min-h-[46vh]">
        {results.length > 0 ? (
          <Group>{results.map((r) => (
            <Cell key={r.col + r.id} tx img={moduleById(r.module)?.icon} title={r.title} sub={<><span>{moduleById(r.module)?.name}</span> · <span>{r.label}</span></>} onClick={() => { onGo(r.module, PREMARITAL_PAGE[r.col] ?? r.col); onClose() }} />
          ))}</Group>
        ) : (
          <div className="pt-8 text-center"><img src={IMG.vault} alt="" className="mx-auto h-20 w-20" /><p className="mt-3 text-base text-[var(--label2)]">{typed ? 'Tidak ditemukan.' : 'Ketik minimal dua huruf.'}</p></div>
        )}
      </div>
    </Modal>
  )
}
