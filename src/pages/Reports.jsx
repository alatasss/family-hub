/* Laporan keluarga: mingguan, bulanan, tahunan.
 * Angka & ulasan dihitung langsung dari data terbaru. Laporan yang disimpan (otomatis saat periode selesai,
 * atau manual) masuk arsip dan bisa ditinjau berdua: tandai sudah dibaca + catatan tindak lanjut. */
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown, Download, Printer, FileText, RefreshCw, Check, ArrowUp } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Button, Avatar } from '../components/ui'
import { Section, Group, Cell, Switch } from '../components/ios'
import { InsightList, MetricGrid } from '../components/Insights'
import { MODULES } from '../data/modules'
import { USERS } from '../data/constants'
import { buildReport, periodOf, shiftPeriod, KINDS, KIND_LABEL, fmtMetric } from '../lib/insights'
import { snapshot, reportHTML, printHTML, downloadText, reportCSV, fileBase, autoCfg, reportName } from '../lib/reports'
import { downloadCSV } from '../lib/files'
import { uid, timeAgo, cx } from '../lib/utils'

export default function ReportsPage({ initial }) {
  const { data, me, user, setPath, toast } = useStore()
  const parent = user === 'p1' || user === 'p2'
  const allowed = (me?.member ? MODULES.filter((m) => me.modules.includes(m.id)) : MODULES).map((m) => m.id)
  const [kind, setKind] = useState(initial?.kind ?? 'month')
  const [start, setStart] = useState(initial?.start ?? null) // null = periode berjalan
  const [mod, setMod] = useState(initial?.module && allowed.includes(initial.module) ? initial.module : 'all')
  const p = useMemo(() => (start ? periodOf(kind, new Date(`${start}T00:00:00`)) : periodOf(kind)), [kind, start])
  const modules = mod === 'all' ? allowed : [mod]
  const report = useMemo(() => buildReport(data, p, modules), [data, p, modules.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const saved = (data.reports ?? []).find((r) => r.id === p.key)
  const family = data.settings?.familyName || 'Keluarga'
  const names = { p1: USERS.p1?.name, p2: USERS.p2?.name }

  const go = (n) => setStart(shiftPeriod(p, n).start)
  const pickKind = (k) => { setKind(k); setStart(null) }
  const save = () => {
    setPath('reports', (list = []) => [snapshot(data, p, { by: user, prev: saved }), ...list.filter((r) => r.id !== p.key)].slice(0, 150),
      saved ? null : `menyimpan ${reportName(p).toLowerCase()} untuk ditinjau`)
    toast(saved ? 'Laporan diperbarui' : 'Laporan disimpan ke arsip')
  }
  const patchSaved = (fn, logText) => setPath('reports', (list = []) => list.map((r) => (r.id === p.key ? fn(r) : r)), logText)
  const markRead = () => { patchSaved((r) => ({ ...r, reviews: { ...r.reviews, [user]: { at: new Date().toISOString() } } }), `meninjau ${reportName(p).toLowerCase()}`); toast('Ditandai sudah ditinjau') }
  const exportHTML = () => downloadText(`${fileBase(p)}.html`, reportHTML(report, { family, saved, names }), 'text/html;charset=utf-8')
  const exportPDF = () => printHTML(reportHTML(report, { family, saved, names }))
  const exportCSV = () => downloadCSV(`${fileBase(p)}.csv`, reportCSV(report))

  const [openIds, setOpenIds] = useState(() => new Set(initial?.module ? [initial.module] : []))
  const single = report.sections.length === 1
  const isOpen = (id) => single || openIds.has(id)
  const toggle = (id) => setOpenIds((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const allOpen = report.sections.every((s) => openIds.has(s.id))

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Laporan keluarga" actions={<>
        {parent && saved && <Button icon={RefreshCw} onClick={save}>Perbarui laporan tersimpan</Button>}
        <Button icon={Printer} onClick={exportPDF}>Cetak atau simpan PDF</Button>
        <Button icon={FileText} onClick={exportHTML}>Unduh dokumen (HTML)</Button>
        <Button icon={Download} onClick={exportCSV}>Unduh tabel (CSV)</Button>
      </>} />

      {/* periode: jenis, lalu mundur / maju */}
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
        <div role="tablist" aria-label="Jenis laporan" className="flex">
          {KINDS.map((k) => <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => pickKind(k)} className="t-med h-9 flex-1 cursor-pointer text-[15px] md:h-8 md:text-[13px]">{KIND_LABEL[k]}</button>)}
        </div>
        <div className="flex items-center rounded-full bg-[var(--card)] p-1">
          <button type="button" onClick={() => go(-1)} aria-label="Periode sebelumnya" className={STEP}><ChevronLeft size={20} strokeWidth={2.4} /></button>
          <button type="button" onClick={() => setStart(null)} disabled={p.current} title={p.current ? undefined : 'Kembali ke periode ini'} className="min-w-0 flex-1 cursor-pointer text-center leading-tight disabled:cursor-default">
            <span className="t-bold block truncate text-base">{p.label}</span>
            <span className="block text-[12px] text-[var(--label2)]">{p.current ? 'Berjalan' : saved ? 'Tersimpan' : 'Selesai'}</span>
          </button>
          <button type="button" onClick={() => go(1)} disabled={p.current} aria-label="Periode berikutnya" className={STEP}><ChevronRight size={20} strokeWidth={2.4} /></button>
        </div>
        <select className="select !h-11 md:!h-10" value={mod} onChange={(e) => { setMod(e.target.value); setOpenIds(new Set()) }} aria-label="Modul">
          <option value="all">Semua modul</option>
          {MODULES.filter((m) => allowed.includes(m.id)).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>

      <div className="mt-6 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        <div className="grid gap-7">
          <Summary report={report} />
          {report.sections.length > 0 && (
            <Section title="Rincian per modul" action={single ? undefined : allOpen ? 'Tutup semua' : 'Buka semua'} onAction={() => setOpenIds(allOpen ? new Set() : new Set(report.sections.map((x) => x.id)))}>
              <Group>{report.sections.map((x) => <ModuleSection key={x.id} s={x} open={isOpen(x.id)} onToggle={single ? null : () => toggle(x.id)} />)}</Group>
            </Section>
          )}
        </div>
        <SidePanel saved={saved} parent={parent} current={p.key} onSave={save} onRead={markRead}
          onOpen={(r) => { setKind(r.kind); setStart(r.start); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
          onComment={(text) => patchSaved((r) => ({ ...r, comments: [...(r.comments ?? []), { id: uid(), who: user, text, at: new Date().toISOString() }] }), `memberi catatan pada ${reportName(p).toLowerCase()}`)} />
      </div>
    </div>
  )
}

const STEP = 'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-rose-dark transition active:scale-95 active:bg-[var(--fill)] disabled:cursor-default disabled:opacity-25'
const GROUPS = [['alert', 'Segera ditangani'], ['warn', 'Perlu diperhatikan'], ['good', 'Berjalan baik']]

/** Ringkasan: tiga angka besar lalu sorotan dikelompokkan per tingkat, supaya mudah dipindai */
function Summary({ report }) {
  const groups = GROUPS.map(([t, label]) => [t, label, report.highlights.filter((x) => x.tone === t)]).filter(([, , xs]) => xs.length)
  const people = Object.entries(report.people)
  return (
    <section aria-label="Ringkasan" className="rounded-[26px] bg-[var(--card)] p-4">
      <dl className="grid grid-cols-3 text-center">
        {GROUPS.map(([t, label], i) => (
          <div key={t} className={cx('flex flex-col px-1.5', i > 0 && 'border-l-[.5px] border-[var(--line)]')}>
            <dd className={cx('t-bold text-[34px] leading-none tabular-nums', !report.counts[t] ? 'opacity-25' : t === 'alert' ? 'text-blush-dark' : t === 'good' && 'text-rose-dark')}>{report.counts[t]}</dd>
            <dt className="mt-1.5 text-[13px] leading-tight text-[var(--label2)]">{label}</dt>
          </div>
        ))}
      </dl>
      {groups.length ? groups.map(([t, label, xs]) => (
        <div key={t} className="mt-4 border-t-[.5px] border-[var(--line)] pt-3.5">
          <p className="t-bold mb-2 text-[15px]">{label}</p>
          <InsightList items={xs} />
        </div>
      )) : <p className="mt-4 border-t-[.5px] border-[var(--line)] pt-3.5 text-center text-sm text-[var(--label2)]">{report.sections.length ? 'Tidak ada hal mendesak. Pertahankan!' : 'Belum ada catatan di periode ini.'}</p>}
      {people.length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-[.5px] border-[var(--line)] pt-3.5 text-sm">
          <span className="text-[var(--label2)]">Aktivitas</span>
          {people.map(([who, n]) => <span key={who} className="inline-flex items-center gap-1.5"><Avatar who={who} size={22} ring={false} /><span translate="no">{USERS[who]?.short ?? 'Anggota'}</span> <span className="tabular-nums text-[var(--label2)]">{n}</span></span>)}
        </p>
      )}
    </section>
  )
}

/** Satu modul: baris ringkas (judul, angka utama, jumlah yang perlu dilihat); rinciannya terbuka saat diketuk */
function ModuleSection({ s, open, onToggle }) {
  const n = s.insights.filter((x) => x.tone === 'alert' || x.tone === 'warn').length
  const urgent = s.insights.some((x) => x.tone === 'alert')
  const head = s.metrics[0]
  return (
    <div className="swipe-row">
      <Cell img={s.icon} title={s.title} sub={head && `${head.label}: ${fmtMetric(head)}`} onClick={onToggle ?? undefined} aria-expanded={onToggle ? open : undefined} chevron={false}
        right={<>
          {n > 0 && <span aria-label={`${n} perlu dilihat`} className={cx('t-bold flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full px-1.5 text-[13px]', urgent ? 'bg-sun text-[#2A1E00]' : 'bg-[var(--fill)]')}>{n}</span>}
          {onToggle && <ChevronDown size={18} strokeWidth={2.4} aria-hidden="true" className={cx('shrink-0 opacity-30 transition-transform', open && 'rotate-180')} />}
        </>} />
      {open && (
        <div className="grid gap-4 px-4 pb-5 pt-2">
          <MetricGrid metrics={s.metrics} />
          {s.insights.length > 0 && <InsightList items={s.insights} />}
          {s.tables.map((t) => (
            <div key={t.title} className="overflow-x-auto">
              <p className="t-bold mb-1 text-[15px]">{t.title}</p>
              <table className="w-full text-sm">
                <thead><tr>{t.cols.map((c, j) => <th key={c} className={cx('py-1.5 text-[13px] font-normal text-[var(--label2)]', j ? 'pl-3 text-right' : 'text-left')}>{c}</th>)}</tr></thead>
                <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} translate={j ? undefined : 'no'} className={cx('border-t-[.5px] border-[var(--line)] py-2', j ? 'pl-3 text-right tabular-nums' : 'text-left')}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Tinjauan, arsip, dan pengaturan otomatis dalam satu panel bertab (tidak bertumpuk) */
function SidePanel({ saved, parent, current, onSave, onRead, onComment, onOpen }) {
  const { data, user } = useStore()
  const waiting = (data.reports ?? []).filter((r) => !r.reviews?.[user]).length
  const tabs = [['review', 'Tinjauan'], ['archive', 'Arsip'], ...(parent ? [['auto', 'Otomatis']] : [])]
  const [tab, setTab] = useState('review')
  return (
    <aside className="grid gap-3 lg:sticky lg:top-0">
      <div role="tablist" aria-label="Panel laporan" className="flex">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="t-med flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 text-[15px] md:h-8 md:text-[13px]">
            {l}{k === 'archive' && parent && waiting > 0 && <span className="h-2 w-2 rounded-full bg-sun" aria-label={`${waiting} belum ditinjau`} />}
          </button>
        ))}
      </div>
      {tab === 'review' && <ReviewPanel saved={saved} parent={parent} onSave={onSave} onRead={onRead} onComment={onComment} />}
      {tab === 'archive' && <Archive current={current} onOpen={onOpen} />}
      {tab === 'auto' && <AutoSettings />}
    </aside>
  )
}

function ReviewPanel({ saved, parent, onSave, onRead, onComment }) {
  const { user } = useStore()
  const [text, setText] = useState('')
  if (!saved) return (
    <div className="rounded-[22px] bg-[var(--card)] p-4">
      <p className="text-[15px] leading-snug text-[var(--label2)]">Simpan laporan periode ini supaya bisa ditinjau berdua dan diberi catatan tindak lanjut.</p>
      {parent && <Button className="mt-4 !h-[50px] w-full" onClick={onSave}>Simpan untuk ditinjau</Button>}
    </div>
  )
  const send = (e) => { e.preventDefault(); if (!text.trim()) return; onComment(text.trim()); setText('') }
  return (
    <>
      <Group>
        {['p1', 'p2'].map((who) => {
          const r = saved.reviews?.[who]
          return <Cell key={who} tx lead={<Avatar who={who} size={32} ring={false} />} title={USERS[who]?.short} value={r ? <span className="text-sm text-rose-dark">{timeAgo(r.at)}</span> : <span className="text-sm">Belum ditinjau</span>} />
        })}
      </Group>
      {parent && !saved.reviews?.[user] && <Button icon={Check} className="!h-[50px] w-full" onClick={onRead}>Tandai sudah ditinjau</Button>}
      <div className="rounded-[22px] bg-[var(--card)] p-4">
        <p className="t-bold mb-3 text-[17px]">Rencana tindak lanjut</p>
        {(saved.comments ?? []).length > 0 && (
          <ul className="mb-3 grid gap-2">
            {saved.comments.map((c) => (
              <li key={c.id} className={cx('max-w-[88%] rounded-[18px] px-3.5 py-2.5', c.who === user ? 'justify-self-end bg-[var(--solid)] text-white' : 'justify-self-start bg-[var(--inner)]')}>
                <p translate="no" className="whitespace-pre-wrap text-[15px] leading-snug">{c.text}</p>
                <p className={cx('mt-0.5 text-[12px]', c.who === user ? 'text-white/80' : 'text-[var(--label2)]')}><span translate="no">{USERS[c.who]?.short ?? 'Anggota'}</span> · {timeAgo(c.at)}</p>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={send} className="flex items-end gap-2">
          <textarea rows={1} className="min-h-11 min-w-0 flex-1 resize-none rounded-[22px] bg-[var(--inner)] px-4 py-2.5 text-base leading-snug outline-none [field-sizing:content] placeholder:text-[var(--label2)] focus:ring-2 focus:ring-[var(--solid)]" aria-label="Catatan tindak lanjut" placeholder="Mis. kurangi jajan" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" disabled={!text.trim()} aria-label="Kirim catatan" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--solid)] text-white transition active:scale-95 disabled:opacity-35"><ArrowUp size={21} strokeWidth={2.4} aria-hidden="true" /></button>
        </form>
      </div>
    </>
  )
}

function Archive({ current, onOpen }) {
  const { data, user } = useStore()
  const list = [...(data.reports ?? [])].sort((a, b) => b.end.localeCompare(a.end) || a.kind.localeCompare(b.kind))
  if (!list.length) return <p className="rounded-[22px] bg-[var(--card)] p-4 text-[15px] leading-snug text-[var(--label2)]">Belum ada. Laporan dibuat otomatis setiap minggu, bulan, dan tahun berakhir, atau simpan manual kapan saja.</p>
  return (
    <Group>{list.map((r) => (
      <Cell key={r.id} title={r.label} sub={`${KIND_LABEL[r.kind]} · ${r.auto ? 'otomatis' : 'manual'}${r.comments?.length ? ` · ${r.comments.length} catatan` : ''}`} onClick={() => onOpen(r)} aria-current={r.id === current ? 'true' : undefined} chevron={r.id !== current}
        right={<>{!r.reviews?.[user] && (user === 'p1' || user === 'p2') && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sun" title="Belum kamu tinjau" />}{r.id === current && <Check size={20} strokeWidth={2.4} className="shrink-0 text-rose-dark" aria-hidden="true" />}</>} />
    ))}</Group>
  )
}

function AutoSettings() {
  const { data, setPath, toast } = useStore()
  const cfg = autoCfg(data.settings)
  const set = (k, v) => { setPath('settings', (s) => ({ ...s, reportsAuto: { ...cfg, [k]: v } })); toast(v ? `Laporan ${KIND_LABEL[k].toLowerCase()} otomatis aktif` : `Laporan ${KIND_LABEL[k].toLowerCase()} otomatis nonaktif`) }
  return (
    <div>
      <Group>{KINDS.map((k) => <Cell key={k} title={KIND_LABEL[k]} right={<Switch checked={cfg[k]} onChange={(v) => set(k, v)} label={KIND_LABEL[k]} />} />)}</Group>
      <p className="mt-2 px-4 text-[13px] leading-snug text-[var(--label2)]">Dibuat sendiri saat periode berakhir, lalu muncul di Kabar untuk ditinjau berdua.</p>
    </div>
  )
}
