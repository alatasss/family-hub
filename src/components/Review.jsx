/* Persetujuan bersama & kabar keluarga.
 * ReviewBadge  : status + tombol di setiap baris (Setuju · Minta revisi · Tolak | Edit · Batalkan)
 * ReviewButton : ikon kotak masuk di header, dengan jumlah yang perlu perhatian
 * ReviewCenter : daftar "Perlu ditinjau", "Pengajuanku", dan "Kabar" (semua aktivitas anggota lain)
 */
import { useEffect, useMemo, useState } from 'react'
import { stillOf } from '../lib/icons'
import { Inbox, Check, X, RotateCcw, Pencil, Ban, Trash2, ArrowRight, MessageSquareText } from 'lucide-react'
import { useStore } from '../store/store'
import { prefs } from '../store/adapter'
import { Modal, Avatar, Pill, Button } from './ui'
import { USERS } from '../data/constants'
import { moduleById } from '../data/modules'
import { cx, timeAgo } from '../lib/utils'
import { REVIEW_COLS, STATUS, ACTION_LABEL, canReview, isMine, isOpen, colInfo, titleOf, diffOf } from '../lib/approval'

const OPEN_EVENT = 'fh-open-review'
export const openReviewCenter = (tab) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: tab }))
const seenKey = (user) => `seen-${user}`

/** Semua record yang sedang dalam proses persetujuan */
function useReviews() {
  const { data, user } = useStore()
  return useMemo(() => {
    const all = []
    for (const col of REVIEW_COLS) for (const item of data?.[col] ?? []) if (item.review && (isOpen(item.review) || item.review.status === 'rejected')) all.push({ col, item })
    all.sort((a, b) => String(b.item.review.at ?? '').localeCompare(String(a.item.review.at ?? '')))
    return {
      toReview: all.filter((x) => canReview(x.item.review, user)),
      mine: all.filter((x) => isMine(x.item.review, user)),
      waiting: all.filter((x) => isOpen(x.item.review) && x.item.review.by !== user && !canReview(x.item.review, user)),
    }
  }, [data, user])
}
function useUnseenNews() {
  const { data, user } = useStore()
  const [seen, setSeen] = useState(() => prefs.get(seenKey(user), ''))
  useEffect(() => { setSeen(prefs.get(seenKey(user), '')) }, [user])
  const news = (data?.activity ?? []).filter((a) => a.user !== user)
  const unseen = news.filter((a) => a.at > seen).length
  const markSeen = () => { const t = new Date().toISOString(); prefs.set(seenKey(user), t); setSeen(t) }
  return { news, unseen, seen, markSeen }
}

/* ── Status & tombol di setiap baris ─────────────────────────────── */
export function ReviewBadge({ col, item, onEdit, compact }) {
  const { user, data, review } = useStore()
  const [mode, setMode] = useState(null) // 'revise' | 'reject'
  const [note, setNote] = useState('')
  const rv = item.review
  if (!rv || rv.status === 'approved' || rv.status === 'cancelled') return null
  if (rv.status === 'rejected' && rv.action !== 'create') return null
  const st = STATUS[rv.status]
  const reviewer = canReview(rv, user)
  const mine = rv.by === user
  const last = [...(rv.log ?? [])].reverse().find((l) => l.note)
  const diff = rv.action === 'update' ? diffOf(col, item, rv.proposed, data) : []
  const send = () => { review(col, item.id, mode, note); setMode(null); setNote('') }
  const btn = 't-med inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs transition disabled:opacity-50'
  return (
    <div className={cx('mt-2.5 rounded-xl border p-2.5 text-xs', rv.status === 'pending' ? 'border-[#F2A774]/40 bg-[#FFF6EE] dark:bg-white/5' : 'border-blush/30 bg-blush/5')}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Pill color={st.color}>{st.label}</Pill>
        <span className="opacity-70"><span translate="no" className="t-med">{USERS[rv.by]?.short ?? 'Seseorang'}</span> {ACTION_LABEL[rv.action].toLowerCase()} · {rv.reason}</span>
      </div>
      {!compact && diff.length > 0 && (
        <ul className="mt-2 grid gap-1">
          {diff.map((d) => (
            <li key={d.k} className="flex flex-wrap items-center gap-1.5"><span className="opacity-60">{d.label}:</span><span translate="no" className="line-through opacity-50">{d.from}</span><ArrowRight size={11} className="opacity-50" /><span translate="no" className="t-med">{d.to}</span></li>
          ))}
        </ul>
      )}
      {last && <p className="mt-1.5 flex gap-1.5 opacity-80"><MessageSquareText size={13} className="mt-px shrink-0" /><span><span translate="no" className="t-med">{USERS[last.who]?.short}</span>: <span translate="no">{last.note}</span></span></p>}
      {mode ? (
        <div className="mt-2 grid gap-2">
          <textarea autoFocus className="input min-h-16 text-sm" placeholder={mode === 'revise' ? 'Apa yang perlu diperbaiki?' : 'Alasan menolak (opsional)'} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setMode(null); setNote('') }} className={cx(btn, 'opacity-70 hover:bg-charcoal/5')}>Batal</button>
            <button type="button" disabled={mode === 'revise' && !note.trim()} onClick={send} className={cx(btn, mode === 'revise' ? 'bg-[#F2A774] text-white' : 'bg-blush-dark text-white')}>{mode === 'revise' ? 'Kirim permintaan revisi' : 'Tolak'}</button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {reviewer && <>
            <button type="button" onClick={() => review(col, item.id, 'approve')} className={cx(btn, 'bg-[#62BE9A] text-white hover:brightness-105')}><Check size={13} /> Setuju</button>
            <button type="button" onClick={() => setMode('revise')} className={cx(btn, 'border border-[#F2A774]/60 text-[#B5653A] hover:bg-[#F2A774]/10')}><RotateCcw size={13} /> Minta revisi</button>
            <button type="button" onClick={() => setMode('reject')} className={cx(btn, 'border border-blush/40 text-blush-dark hover:bg-blush/10')}><X size={13} /> Tolak</button>
          </>}
          {mine && rv.action !== 'delete' && onEdit && <button type="button" onClick={onEdit} className={cx(btn, 'border border-charcoal/10 hover:bg-charcoal/5 dark:border-white/15')}><Pencil size={13} /> {rv.status === 'pending' ? 'Edit' : 'Revisi & ajukan ulang'}</button>}
          {mine && isOpen(rv) && <button type="button" onClick={() => review(col, item.id, 'cancel')} className={cx(btn, 'text-blush-dark hover:bg-blush/10')}><Ban size={13} /> Batalkan</button>}
          {mine && rv.status === 'rejected' && <button type="button" onClick={() => review(col, item.id, 'dismiss')} className={cx(btn, 'text-blush-dark hover:bg-blush/10')}><Trash2 size={13} /> Hapus</button>}
          {!reviewer && !mine && rv.status === 'pending' && <span className="opacity-60">Menunggu tinjauan.</span>}
        </div>
      )}
    </div>
  )
}

/* ── Tombol di header ─────────────────────────────────────────────── */
export function ReviewButton({ className }) {
  const { toReview, mine } = useReviews()
  const { unseen } = useUnseenNews()
  const action = toReview.length + mine.filter((x) => x.item.review.status !== 'pending').length
  const n = action + unseen
  return (
    <button type="button" onClick={() => openReviewCenter(toReview.length ? 'review' : mine.length ? 'mine' : 'news')}
      aria-label={`Kabar & persetujuan${n ? `, ${n} baru` : ''}`} title="Kabar & persetujuan"
      className={cx('relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-charcoal/5 dark:hover:bg-white/10', className)}>
      <Inbox size={18} aria-hidden="true" />
      {n > 0 && <span className={cx('t-bold absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none text-white ring-2 ring-white dark:ring-[#131316]', action ? 'bg-[#E07A3F]' : 'bg-rose')}>{n > 9 ? '9+' : n}</span>}
    </button>
  )
}

/* ── Pusat kabar & persetujuan (dibuka dari mana saja) ─────────────── */
export function ReviewCenter({ onGo }) {
  const { data, user } = useStore()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('review')
  const { toReview, mine, waiting } = useReviews()
  const { news, seen, markSeen } = useUnseenNews()
  const [lastSeen, setLastSeen] = useState(seen)
  useEffect(() => {
    const h = (e) => { setTab(e.detail || 'review'); setOpen(true) }
    window.addEventListener(OPEN_EVENT, h)
    return () => window.removeEventListener(OPEN_EVENT, h)
  }, [])
  // buka tab Kabar = tandai sudah dibaca (sorotan "baru" tetap terlihat selama terbuka)
  useEffect(() => { if (open && tab === 'news') { setLastSeen(seen); markSeen() } }, [open, tab]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null
  const parent = user === 'p1' || user === 'p2'
  const tabs = [
    parent && ['review', 'Perlu ditinjau', toReview.length],
    ['mine', 'Pengajuanku', mine.length],
    ['news', 'Kabar', news.filter((a) => a.at > seen).length],
  ].filter(Boolean)
  const go = (col) => {
    const info = colInfo(col)
    const mod = info?.module ?? findModule(col)
    setOpen(false)
    onGo?.(mod, info?.page ?? col)
  }
  const Card = ({ col, item }) => {
    const info = colInfo(col)
    const mod = moduleById(info?.module ?? findModule(col))
    return (
      <li className="glass-strong p-3">
        <div className="flex items-start gap-3">
          {mod ? <img src={stillOf(mod.icon)} alt="" className="h-9 w-9 shrink-0" /> : <span className="h-9 w-9 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p translate="no" className="t-med truncate text-sm">{titleOf(col, item, data)}</p>
            <p className="truncate text-[11px] opacity-60">{info?.title} · {timeAgo(item.review.at)}</p>
          </div>
          <button type="button" onClick={() => go(col)} className="t-med inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#3E9C78] hover:bg-[#62BE9A]/10">Buka <ArrowRight size={12} /></button>
        </div>
        <ReviewBadge col={col} item={item} onEdit={() => go(col)} />
      </li>
    )
  }
  const list = tab === 'review' ? toReview : tab === 'mine' ? mine : []
  return (
    <Modal open={open} onClose={() => setOpen(false)} icon={Inbox} title="Kabar & persetujuan" subtitle="Semua yang terjadi di keluarga, dan keputusan yang perlu disepakati">
      <div className="grid gap-1 rounded-xl border border-charcoal/10 bg-white p-1 dark:border-white/10 dark:bg-white/5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist">
        {tabs.map(([id, label, n]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cx('t-med flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs transition', tab === id ? 'bg-[#62BE9A] text-white' : 'opacity-70 hover:opacity-100')}>
            {label}{n > 0 && <span className={cx('rounded-full px-1.5 text-[10px] leading-4', tab === id ? 'bg-white/25' : 'bg-rose/15 text-rose-dark')}>{n}</span>}
          </button>
        ))}
      </div>
      <div className="mt-4 min-h-40">
        {tab !== 'news' ? (
          list.length ? <ul className="grid gap-2">{list.map((x) => <Card key={x.col + x.item.id} {...x} />)}</ul> : (
            <div className="py-10 text-center">
              <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#62BE9A]/12 text-[#3E9C78]"><Check size={20} /></span>
              <p className="t-med text-sm">{tab === 'review' ? 'Tidak ada yang perlu ditinjau' : 'Tidak ada pengajuan yang menunggu'}</p>
              {tab === 'mine' && waiting.length > 0 && <p className="mt-1 text-xs opacity-60">{waiting.length} pengajuan anggota lain sedang ditinjau.</p>}
            </div>
          )
        ) : news.length ? (
          <ul className="grid gap-1">
            {news.slice(0, 40).map((a) => {
              const fresh = a.at > lastSeen
              return (
                <li key={a.id} className={cx('flex items-start gap-3 rounded-xl px-2.5 py-2', fresh && 'bg-[#62BE9A]/8')}>
                  <Avatar who={a.user} size={28} />
                  <span className="min-w-0 flex-1 text-sm"><span translate="no" className="t-med">{USERS[a.user]?.short ?? 'Seseorang'}</span> <span translate="no">{a.text}</span>
                    <span className="block text-[11px] opacity-55">{timeAgo(a.at)}{a.module ? ` · ${moduleById(a.module)?.short ?? moduleById(a.module)?.name ?? ''}` : ''}</span></span>
                  {fresh && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#62BE9A]" aria-label="baru" />}
                </li>
              )
            })}
          </ul>
        ) : <p className="py-10 text-center text-sm opacity-60">Belum ada kabar dari anggota lain.</p>}
      </div>
      <div className="mt-5 flex justify-end"><Button onClick={() => setOpen(false)}>Tutup</Button></div>
    </Modal>
  )
}
const findModule = (col) => {
  // modul generik: cari dari daftar koleksi modul
  for (const id of ['finance', 'goals', 'operations', 'kids', 'vault', 'marriage', 'health', 'home', 'faith', 'circle', 'travel', 'games', 'conflict', 'diary']) {
    if (moduleById(id)?.cols?.includes(col)) return id
  }
  return null
}
