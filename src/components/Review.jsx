/* Persetujuan bersama & kabar keluarga.
 * ReviewBadge  : status + tombol di setiap baris (Setuju · Minta revisi · Tolak | Edit · Batalkan)
 * ReviewButton : ikon kotak masuk di bilah samping (layar lebar) · useInbox : jumlahnya, untuk lencana di tab Akun
 * ReviewCenter : daftar "Perlu ditinjau", "Pengajuanku", dan "Kabar" (semua aktivitas anggota lain)
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { IMG } from '../data/illus'
import { Inbox, Check, X, RotateCcw, Pencil, Ban, Trash2, ArrowRight, ChevronRight, MessageSquareText } from 'lucide-react'
import { useStore } from '../store/store'
import { prefs } from '../store/adapter'
import { Modal, Avatar, Pill } from './ui'
import { USERS } from '../data/constants'
import { moduleById } from '../data/modules'
import { cx, timeAgo } from '../lib/utils'
import { REVIEW_COLS, STATUS, ACTION_LABEL, canReview, isMine, isOpen, colInfo, titleOf, diffOf } from '../lib/approval'

const OPEN_EVENT = 'fh-open-review'
export const openReviewCenter = (tab) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: tab }))
const seenKey = (user) => `seen-${user}`

/** Semua record yang sedang dalam proses persetujuan */
export function useReviews() {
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
// waktu terakhir Kabar dibuka; semua lencana ikut berubah bersamaan
const seenSubs = new Set()
const watchSeen = (f) => { seenSubs.add(f); return () => seenSubs.delete(f) }
export function useUnseenNews() {
  const { data, user } = useStore()
  const seen = useSyncExternalStore(watchSeen, () => prefs.get(seenKey(user), ''))
  const news = (data?.activity ?? []).filter((a) => a.user !== user)
  const unseen = news.filter((a) => a.at > seen).length
  const markSeen = () => { prefs.set(seenKey(user), new Date().toISOString()); seenSubs.forEach((f) => f()) }
  return { news, unseen, seen, markSeen }
}
/** Jumlah yang perlu dilihat: menunggu persetujuanku + jawaban atas pengajuanku + kabar baru */
export function useInbox() {
  const { toReview, mine } = useReviews()
  const { unseen } = useUnseenNews()
  return toReview.length + mine.filter((x) => x.item.review.status !== 'pending').length + unseen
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
  const btn = 't-med inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] transition active:scale-95 disabled:opacity-50'
  return (
    <div className="mt-2.5 rounded-[16px] bg-[var(--inner)] p-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Pill color={st.color}>{st.label}</Pill>
        <span className="opacity-70"><span translate="no" className="t-med">{USERS[rv.by]?.short ?? 'Seseorang'}</span> {ACTION_LABEL[rv.action].toLowerCase()} · {rv.reason}</span>
      </div>
      {!compact && diff.length > 0 && (
        <ul className="mt-2 grid gap-1">
          {diff.map((d) => (
            <li key={d.k} className="flex flex-wrap items-center gap-1.5"><span className="opacity-65">{d.label}:</span><span translate="no" className="line-through opacity-50">{d.from}</span><ArrowRight size={11} className="opacity-50" /><span translate="no" className="t-med">{d.to}</span></li>
          ))}
        </ul>
      )}
      {last && <p className="mt-1.5 flex gap-1.5 opacity-80"><MessageSquareText size={13} className="mt-px shrink-0" /><span><span translate="no" className="t-med">{USERS[last.who]?.short}</span>: <span translate="no">{last.note}</span></span></p>}
      {mode ? (
        <div className="mt-2 grid gap-2">
          <textarea autoFocus className="input min-h-16 text-sm" placeholder={mode === 'revise' ? 'Apa yang perlu diperbaiki?' : 'Alasan menolak (opsional)'} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setMode(null); setNote('') }} className={cx(btn, 'bg-[var(--fill)]')}>Batal</button>
            <button type="button" disabled={mode === 'revise' && !note.trim()} onClick={send} className={cx(btn, mode === 'revise' ? 'bg-[var(--solid)] text-white' : 'bg-blush-dark text-white')}>{mode === 'revise' ? 'Kirim permintaan revisi' : 'Tolak'}</button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {reviewer && <>
            <button type="button" onClick={() => review(col, item.id, 'approve')} className={cx(btn, 'bg-[var(--solid)] text-white')}><Check size={13} /> Setuju</button>
            <button type="button" onClick={() => setMode('revise')} className={cx(btn, 'bg-[var(--fill)]')}><RotateCcw size={13} /> Minta revisi</button>
            <button type="button" onClick={() => setMode('reject')} className={cx(btn, 'bg-[var(--fill)] text-blush-dark')}><X size={13} /> Tolak</button>
          </>}
          {mine && rv.action !== 'delete' && onEdit && <button type="button" onClick={onEdit} className={cx(btn, 'bg-[var(--fill)]')}><Pencil size={13} /> {rv.status === 'pending' ? 'Edit' : 'Revisi & ajukan ulang'}</button>}
          {mine && isOpen(rv) && <button type="button" onClick={() => review(col, item.id, 'cancel')} className={cx(btn, 'bg-[var(--fill)] text-blush-dark')}><Ban size={13} /> Batalkan</button>}
          {mine && rv.status === 'rejected' && <button type="button" onClick={() => review(col, item.id, 'dismiss')} className={cx(btn, 'bg-[var(--fill)] text-blush-dark')}><Trash2 size={13} /> Hapus</button>}
          {!reviewer && !mine && rv.status === 'pending' && <span className="opacity-65">Menunggu tinjauan.</span>}
        </div>
      )}
    </div>
  )
}

/* ── Tombol kotak masuk (layar lebar) ─────────────────────────────── */
export function ReviewButton({ className }) {
  const { toReview, mine } = useReviews()
  const n = useInbox()
  return (
    <button type="button" onClick={() => openReviewCenter(toReview.length ? 'review' : mine.length ? 'mine' : 'news')}
      aria-label={`Kabar & persetujuan${n ? `, ${n} baru` : ''}`} title="Kabar & persetujuan"
      className={cx('relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--fill)]', className)}>
      <Inbox size={19} aria-hidden="true" />
      {n > 0 && <span className="t-bold absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-sun px-1 text-[10px] leading-none text-[#2A1E00]">{n > 9 ? '9+' : n}</span>}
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
  const Card = ({ col, item }) => (
    <li className="rounded-[20px] bg-[var(--card)] p-4">
      <button type="button" onClick={() => go(col)} className="flex w-full cursor-pointer items-center gap-2 text-left">
        <span className="min-w-0 flex-1">
          <span translate="no" className="t-med block truncate text-base">{titleOf(col, item, data)}</span>
          <span className="block truncate text-[13px] text-[var(--label2)]"><span>{colInfo(col)?.title}</span> · {timeAgo(item.review.at)}</span>
        </span>
        <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" className="shrink-0 opacity-30" />
      </button>
      <ReviewBadge col={col} item={item} onEdit={() => go(col)} />
    </li>
  )
  const list = tab === 'review' ? toReview : tab === 'mine' ? mine : []
  const Nothing = ({ img, title, text }) => <div className="rounded-[22px] bg-[var(--card)] px-6 py-10 text-center"><img src={img} alt="" className="mx-auto h-20 w-20" /><p className="t-bold mt-3 text-[17px]">{title}</p>{text && <p className="mt-1 text-sm text-[var(--label2)]">{text}</p>}</div>
  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Kabar & persetujuan">
      <div className="flex" role="tablist" aria-label="Kabar & persetujuan">
        {tabs.map(([id, label, n]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className="t-med flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 px-1 text-sm">
            <span className="truncate">{label}</span>{n > 0 && <span className="t-bold flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-sun px-1 text-[11px] leading-none text-[#2A1E00]">{n}</span>}
          </button>
        ))}
      </div>
      <div className="mt-4 min-h-40">
        {tab !== 'news' ? (
          list.length ? <ul className="grid gap-3">{list.map((x) => <Card key={x.col + x.item.id} {...x} />)}</ul>
            : <Nothing img={IMG.checklist} title={tab === 'review' ? 'Tidak ada yang perlu ditinjau' : 'Tidak ada pengajuan yang menunggu'} text={tab === 'mine' && waiting.length > 0 ? `${waiting.length} pengajuan anggota lain sedang ditinjau.` : null} />
        ) : news.length ? (
          <ul className="ios-group">
            {news.slice(0, 40).map((a) => (
              <li key={a.id} className="swipe-row flex items-start gap-3 pl-4">
                <span className="pt-3"><Avatar who={a.user} size={32} ring={false} /></span>
                <span className="row-body flex min-w-0 flex-1 items-start gap-3 py-3 pr-4">
                  <span className="min-w-0 flex-1 text-[15px] leading-snug"><span translate="no" className="t-med">{USERS[a.user]?.short ?? 'Seseorang'}</span> <span translate="no">{a.text}</span>
                    <span className="block text-[13px] text-[var(--label2)]">{timeAgo(a.at)}{a.module ? <> · <span>{moduleById(a.module)?.short ?? moduleById(a.module)?.name ?? ''}</span></> : ''}</span></span>
                  {a.at > lastSeen && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--solid)]" aria-label="baru" />}
                </span>
              </li>
            ))}
          </ul>
        ) : <Nothing img={IMG.aktivitas} title="Belum ada kabar dari anggota lain." />}
      </div>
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
