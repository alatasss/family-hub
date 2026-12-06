/* Laporan keluarga: mingguan, bulanan, tahunan.
 * Angka & ulasan dihitung langsung dari data terbaru. Laporan yang disimpan (otomatis saat periode selesai,
 * atau manual) masuk arsip dan bisa ditinjau berdua: tandai sudah dibaca + catatan tindak lanjut. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown, Download, Printer, FileSpreadsheet, Save, Check, Send, Sparkles } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Pill, Toggle } from '../components/ui'
import { InsightList, MetricGrid } from '../components/Insights'
import { MODULES } from '../data/modules'
import { USERS } from '../data/constants'
import { IMG } from '../data/illus'
import { buildReport, periodOf, shiftPeriod, KINDS, KIND_LABEL, TONE, fmtMetric } from '../lib/insights'
import { snapshot, reportHTML, printHTML, downloadText, reportCSV, fileBase, autoCfg, reportName } from '../lib/reports'
import { downloadCSV } from '../lib/files'
import { stillOf } from '../lib/icons'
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
    <div className="flex flex-col gap-3 sm:gap-4">
      <PageHeader img={IMG.aktivitas} title="Laporan keluarga" subtitle={`${KIND_LABEL[kind]} · ${p.label}`}
        info={p.current ? <Pill color="#C9773F">periode berjalan</Pill> : saved ? <Pill color="#3E9C78">tersimpan</Pill> : null}
        actions={<>
          <ExportMenu onHTML={exportHTML} onPDF={exportPDF} onCSV={exportCSV} />
          {parent && <Button icon={Save} onClick={save}>{saved ? 'Perbarui' : 'Simpan laporan'}</Button>}
        </>} />

      {/* Pilihan periode & modul: satu baris ringkas */}
      <Glass className="flex flex-wrap items-center gap-2 p-2">
        <div role="tablist" aria-label="Jenis laporan" className="flex rounded-xl bg-charcoal/5 p-1 dark:bg-white/8">
          {KINDS.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => pickKind(k)}
              className={cx('t-med cursor-pointer rounded-lg px-3 py-1.5 text-sm transition', kind === k ? 'bg-white text-rose-dark shadow-sm dark:bg-white/15 dark:text-white' : 'opacity-65 hover:opacity-100')}>{KIND_LABEL[k]}</button>
          ))}
        </div>
        <div className="flex items-center">
          <button type="button" onClick={() => go(-1)} aria-label="Periode sebelumnya" className="cursor-pointer rounded-lg p-2 hover:bg-charcoal/5 dark:hover:bg-white/10"><ChevronLeft size={18} /></button>
          <span className="t-med min-w-36 text-center text-sm">{p.label}</span>
          <button type="button" onClick={() => go(1)} disabled={p.current} aria-label="Periode berikutnya" className="cursor-pointer rounded-lg p-2 hover:bg-charcoal/5 disabled:cursor-default disabled:opacity-30 dark:hover:bg-white/10"><ChevronRight size={18} /></button>
          {!p.current && <button type="button" onClick={() => setStart(null)} className="t-med ml-1 cursor-pointer rounded-lg px-2 py-1 text-xs text-rose-dark hover:bg-rose/10">Periode ini</button>}
        </div>
        <select className="input !h-9 !w-auto max-w-full text-sm sm:ml-auto" value={mod} onChange={(e) => { setMod(e.target.value); setOpenIds(new Set()) }} aria-label="Modul">
          <option value="all">Semua modul</option>
          {MODULES.filter((m) => allowed.includes(m.id)).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </Glass>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <Summary report={report} />

          {report.sections.length > 0 && (
            <section aria-label="Rincian per modul">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="t-bold text-sm">Rincian per modul <span className="t-reg opacity-50">· {report.sections.length}</span></h2>
                {!single && (
                  <button type="button" onClick={() => setOpenIds(allOpen ? new Set() : new Set(report.sections.map((s) => s.id)))}
                    className="t-med cursor-pointer rounded-lg px-2 py-1 text-xs text-rose-dark hover:bg-rose/10">{allOpen ? 'Tutup semua' : 'Buka semua'}</button>
                )}
              </div>
              <Glass className="divide-y divide-charcoal/8 overflow-hidden dark:divide-white/8">
                {report.sections.map((s) => <ModuleSection key={s.id} s={s} open={isOpen(s.id)} onToggle={single ? null : () => toggle(s.id)} />)}
              </Glass>
            </section>
          )}
        </div>

        <SidePanel saved={saved} parent={parent} current={p.key} onSave={save} onRead={markRead}
          onOpen={(r) => { setKind(r.kind); setStart(r.start) }}
          onComment={(text) => patchSaved((r) => ({ ...r, comments: [...(r.comments ?? []), { id: uid(), who: user, text, at: new Date().toISOString() }] }), `memberi catatan pada ${reportName(p).toLowerCase()}`)} />
      </div>
    </div>
  )
}

const GROUPS = [['alert', 'Segera ditangani'], ['warn', 'Perlu diperhatikan'], ['good', 'Berjalan baik']]

/** Ringkasan: tiga angka besar lalu sorotan dikelompokkan per tingkat, supaya mudah dipindai */
function Summary({ report }) {
  const groups = GROUPS.map(([t, label]) => [t, label, report.highlights.filter((x) => x.tone === t)]).filter(([, , xs]) => xs.length)
  return (
    <Glass className="p-4 md:p-5">
      <h2 className="t-bold mb-3 flex items-center gap-2 text-sm"><Sparkles size={16} className="text-rose-dark" aria-hidden="true" /> Ringkasan</h2>
      <dl className="grid grid-cols-3 gap-2">
        {GROUPS.map(([t, label]) => (
          <div key={t} className="rounded-xl px-3 py-2.5" style={{ background: `${TONE[t].color}14` }}>
            <dd className="t-bold text-2xl leading-none" style={{ color: TONE[t].color }}>{report.counts[t]}</dd>
            <dt className="mt-1 text-xs opacity-75">{label}</dt>
          </div>
        ))}
      </dl>
      {groups.length ? (
        <div className="mt-4 space-y-3">
          {groups.map(([t, label, xs]) => (
            <div key={t}>
              <p className="t-med mb-1.5 text-[11px] uppercase tracking-wide" style={{ color: TONE[t].color }}>{label}</p>
              <InsightList items={xs} />
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm opacity-65">{report.sections.length ? 'Tidak ada hal mendesak. Pertahankan!' : 'Belum ada catatan di periode ini.'}</p>
      )}
      {Object.keys(report.people).length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-charcoal/10 pt-3 text-xs dark:border-white/10">
          <span className="opacity-60">Aktivitas:</span>
          {Object.entries(report.people).map(([who, n]) => <span key={who} className="inline-flex items-center gap-1.5"><Avatar who={who} size={18} /><span translate="no">{USERS[who]?.short ?? 'Anggota'}</span> {n}</span>)}
        </p>
      )}
    </Glass>
  )
}

/** Satu modul: baris ringkas (judul, jumlah ulasan, angka utama); detail dibuka saat diklik */
function ModuleSection({ s, open, onToggle }) {
  const n = (t) => s.insights.filter((x) => x.tone === t).length
  const head = s.metrics[0]
  const Head = onToggle ? 'button' : 'div'
  return (
    <div>
      <Head {...(onToggle ? { type: 'button', onClick: onToggle, 'aria-expanded': open } : {})}
        className={cx('flex w-full items-center gap-3 px-4 py-3 text-left', onToggle && 'cursor-pointer hover:bg-charcoal/3 dark:hover:bg-white/4')}>
        {s.icon && <img src={stillOf(s.icon)} alt="" className="h-8 w-8 shrink-0" />}
        <span className="min-w-0 flex-1">
          <span className="t-bold block truncate text-[15px]">{s.title}</span>
          {head && <span className="block truncate text-xs opacity-60">{head.label}: {fmtMetric(head)}</span>}
        </span>
        <span className="flex shrink-0 gap-1">
          {['alert', 'warn', 'good'].map((t) => n(t) ? (
            <span key={t} title={TONE[t].label} className="t-med min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px]" style={{ background: `${TONE[t].color}1f`, color: TONE[t].color }}>{n(t)}</span>
          ) : null)}
        </span>
        {onToggle && <ChevronDown size={18} aria-hidden="true" className={cx('shrink-0 opacity-50 transition-transform', open && 'rotate-180')} />}
      </Head>
      {open && (
        <div className="space-y-4 px-4 pb-4 pt-1">
          <MetricGrid metrics={s.metrics} />
          {s.insights.length > 0 && <InsightList items={s.insights} />}
          {s.tables.map((t) => (
            <div key={t.title} className="overflow-x-auto">
              <p className="t-med mb-1.5 text-xs opacity-70">{t.title}</p>
              <table className="w-full text-sm">
                <thead><tr>{t.cols.map((c) => <th key={c} className="t-med border-b border-charcoal/10 px-2 py-1.5 text-left text-xs opacity-70 dark:border-white/10">{c}</th>)}</tr></thead>
                <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} translate={j ? undefined : 'no'} className="border-b border-charcoal/5 px-2 py-1.5 dark:border-white/5">{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Satu tombol "Unduh" dengan pilihan format, menggantikan tiga tombol berjajar */
function ExportMenu({ onHTML, onPDF, onCSV }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [open])
  const items = [[Download, 'Dokumen (HTML)', onHTML], [Printer, 'Cetak / PDF', onPDF], [FileSpreadsheet, 'Tabel (CSV)', onCSV]]
  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" icon={Download} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        Unduh <ChevronDown size={14} aria-hidden="true" className={cx('-mr-1 transition-transform', open && 'rotate-180')} />
      </Button>
      {open && (
        <div role="menu" className="modal-glass absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl p-1 shadow-lg">
          {items.map(([Icon, label, fn]) => (
            <button key={label} type="button" role="menuitem" onClick={() => { setOpen(false); fn() }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-rose/10">
              <Icon size={16} aria-hidden="true" className="text-rose-dark" /> {label}
            </button>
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
    <Glass as="aside" className="p-4 lg:sticky lg:top-4">
      <div role="tablist" aria-label="Panel laporan" className="mb-4 flex rounded-xl bg-charcoal/5 p-1 dark:bg-white/8">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cx('t-med flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition', tab === k ? 'bg-white text-rose-dark shadow-sm dark:bg-white/15 dark:text-white' : 'opacity-65 hover:opacity-100')}>
            {l}{k === 'archive' && parent && waiting > 0 && <span className="h-1.5 w-1.5 rounded-full bg-rose" aria-label={`${waiting} belum ditinjau`} />}
          </button>
        ))}
      </div>
      {tab === 'review' && <ReviewPanel saved={saved} parent={parent} onSave={onSave} onRead={onRead} onComment={onComment} />}
      {tab === 'archive' && <Archive current={current} onOpen={onOpen} />}
      {tab === 'auto' && <AutoSettings />}
    </Glass>
  )
}

function ReviewPanel({ saved, parent, onSave, onRead, onComment }) {
  const { user } = useStore()
  const [text, setText] = useState('')
  if (!saved) return (
    <div>
      <p className="text-sm opacity-70">Laporan periode ini belum disimpan. Simpan supaya bisa ditinjau berdua dan diberi catatan tindak lanjut.</p>
      {parent && <Button size="sm" icon={Save} className="mt-3 w-full" onClick={onSave}>Simpan untuk ditinjau</Button>}
    </div>
  )
  const send = (e) => { e.preventDefault(); if (!text.trim()) return; onComment(text.trim()); setText('') }
  return (
    <div>
      <ul className="space-y-2">
        {['p1', 'p2'].map((who) => {
          const r = saved.reviews?.[who]
          return (
            <li key={who} className="flex items-center gap-2 text-sm">
              <Avatar who={who} size={22} />
              <span translate="no" className="min-w-0 flex-1 truncate">{USERS[who]?.short}</span>
              {r ? <span className="inline-flex items-center gap-1 text-xs text-[#3E9C78]"><Check size={13} /> {timeAgo(r.at)}</span> : <span className="text-xs opacity-50">belum ditinjau</span>}
            </li>
          )
        })}
      </ul>
      {parent && !saved.reviews?.[user] && <Button size="sm" icon={Check} className="mt-3 w-full" onClick={onRead}>Tandai sudah ditinjau</Button>}
      <div className="mt-4 border-t border-charcoal/10 pt-3 dark:border-white/10">
        <p className="t-med mb-2 text-xs opacity-70">Catatan & rencana tindak lanjut</p>
        {(saved.comments ?? []).length > 0 && (
          <ul className="mb-3 space-y-2">
            {saved.comments.map((c) => (
              <li key={c.id} className="glass-strong p-2.5 text-sm">
                <p className="mb-0.5 flex items-center gap-1.5 text-[11px] opacity-60"><span translate="no" className="t-med">{USERS[c.who]?.short ?? 'Anggota'}</span> · {timeAgo(c.at)}</p>
                <p translate="no" className="whitespace-pre-wrap">{c.text}</p>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={send} className="flex items-end gap-2">
          <textarea className="input min-h-16 flex-1 text-sm" placeholder="Mis. kurangi jajan, tambah setoran dana darurat…" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" disabled={!text.trim()} aria-label="Kirim catatan" className="rose-grad flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl disabled:opacity-40"><Send size={16} /></button>
        </form>
      </div>
    </div>
  )
}

function Archive({ current, onOpen }) {
  const { data, user } = useStore()
  const list = [...(data.reports ?? [])].sort((a, b) => b.end.localeCompare(a.end) || a.kind.localeCompare(b.kind))
  return (
    <div>
      {!list.length ? <p className="text-sm opacity-60">Belum ada. Laporan dibuat otomatis setiap minggu, bulan, dan tahun berakhir, atau simpan manual kapan saja.</p> : (
        <ul className="-mr-1 max-h-96 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
          {list.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => onOpen(r)} aria-current={r.id === current ? 'true' : undefined}
                className={cx('flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left transition', r.id === current ? 'bg-rose/10' : 'hover:bg-charcoal/5 dark:hover:bg-white/5')}>
                <span className="min-w-0 flex-1">
                  <span className="t-med block truncate text-sm">{r.label}</span>
                  <span className="block truncate text-[11px] opacity-60">{KIND_LABEL[r.kind]} · {r.auto ? 'otomatis' : 'manual'}{r.comments?.length ? ` · ${r.comments.length} catatan` : ''}</span>
                </span>
                {r.counts?.alert > 0 && <span className="t-med rounded-full px-1.5 text-[10px]" style={{ background: `${TONE.alert.color}1f`, color: TONE.alert.color }}>{r.counts.alert}</span>}
                {!r.reviews?.[user] && (user === 'p1' || user === 'p2') && <span className="h-2 w-2 shrink-0 rounded-full bg-rose" title="Belum kamu tinjau" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AutoSettings() {
  const { data, setPath, toast } = useStore()
  const cfg = autoCfg(data.settings)
  const set = (k, v) => { setPath('settings', (s) => ({ ...s, reportsAuto: { ...cfg, [k]: v } })); toast(v ? `Laporan ${KIND_LABEL[k].toLowerCase()} otomatis aktif` : `Laporan ${KIND_LABEL[k].toLowerCase()} otomatis nonaktif`) }
  return (
    <div>
      <p className="mb-3 text-xs opacity-65">Dibuat sendiri saat periode berakhir, lalu muncul di Kabar untuk ditinjau berdua.</p>
      <div className="grid gap-2">
        {KINDS.map((k) => <Toggle key={k} checked={cfg[k]} onChange={(v) => set(k, v)} label={KIND_LABEL[k]} on={`${KIND_LABEL[k]} · aktif`} off={`${KIND_LABEL[k]} · nonaktif`} />)}
      </div>
    </div>
  )
}
