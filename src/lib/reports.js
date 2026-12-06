/* Arsip laporan: snapshot ringkas yang disimpan di data keluarga (data.reports),
 * supaya kedua orang tua bisa meninjau, memberi catatan, dan menandai sudah dibaca.
 * Angka lengkap selalu dihitung ulang dari data terbaru (lib/insights.js). */
import { buildReport, lastCompleted, hasData, KINDS, KIND_LABEL, TONE, fmtMetric } from './insights'

export const DEFAULT_AUTO = { week: true, month: true, year: true }
export const autoCfg = (settings) => ({ ...DEFAULT_AUTO, ...(settings?.reportsAuto ?? {}) })
export const reportName = (r) => `Laporan ${KIND_LABEL[r.kind].toLowerCase()} ${r.label}`

/** Ringkasan untuk arsip: sorotan + angka utama tiap modul */
export function snapshot(data, p, { modules, auto, by, prev } = {}) {
  const r = buildReport(data, p, modules)
  return {
    id: p.key, kind: p.kind, start: p.start, end: p.end, label: p.label,
    auto: prev?.auto ?? !!auto, createdBy: prev?.createdBy ?? by, createdAt: prev?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString(),
    counts: r.counts,
    highlights: r.highlights.map(({ tone, text, module }) => ({ tone, text, module })),
    metrics: r.sections.map((s) => ({ id: s.id, title: s.title, metrics: s.metrics.slice(0, 4).map(({ label, value, kind }) => ({ label, value, kind })) })),
    reviews: prev?.reviews ?? {}, comments: prev?.comments ?? [],
  }
}

/** Periode yang baru selesai dan belum punya laporan → dibuat otomatis */
export function dueAutoReports(data) {
  const cfg = autoCfg(data?.settings)
  const have = new Set((data?.reports ?? []).map((r) => r.id))
  return KINDS.filter((k) => cfg[k]).map(lastCompleted).filter((p) => !have.has(p.key) && hasData(data, p))
}

export const unreviewed = (data, user) => (data?.reports ?? []).filter((r) => !r.reviews?.[user]).sort((a, b) => b.end.localeCompare(a.end))

// ── Ekspor ──────────────────────────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** Dokumen HTML mandiri: bisa dibuka di mana saja, dicetak, atau disimpan sebagai PDF */
export function reportHTML(report, { family = 'Keluarga', saved, names = {} } = {}) {
  const p = report.period
  const insight = (x) => `<li><span class="tag" style="background:${TONE[x.tone].color}">${TONE[x.tone].label}</span>${esc(x.text)}</li>`
  const delta = (d) => (d ? ` <small style="color:${d.good ? '#3E9C78' : '#D2465A'}">${d.pct > 0 ? '▲' : '▼'} ${Math.round(Math.abs(d.pct) * 100)}%</small>` : '')
  const sections = report.sections.map((s) => `
    <section>
      <h2>${esc(s.title)}</h2>
      ${s.metrics.length ? `<table class="m"><tr>${s.metrics.map((m) => `<td><div class="l">${esc(m.label)}</div><div class="v">${esc(fmtMetric(m))}${delta(m.delta)}</div></td>`).join('')}</tr></table>` : ''}
      ${s.insights.length ? `<ul>${s.insights.map(insight).join('')}</ul>` : '<p class="muted">Tidak ada catatan khusus.</p>'}
      ${s.tables.map((t) => `<h3>${esc(t.title)}</h3><table class="t"><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`).join('')}
    </section>`).join('')
  const reviews = saved ? Object.entries(saved.reviews ?? {}).map(([who, r]) => `<li>${esc(names[who] ?? who)} meninjau pada ${esc(new Date(r.at).toLocaleString('id-ID'))}</li>`).join('') : ''
  const comments = saved?.comments?.length ? `<h3>Catatan &amp; rencana tindak lanjut</h3><ul>${saved.comments.map((c) => `<li><b>${esc(names[c.who] ?? c.who)}:</b> ${esc(c.text)}</li>`).join('')}</ul>` : ''
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${esc(family)} · Laporan ${esc(KIND_LABEL[p.kind].toLowerCase())} ${esc(p.label)}</title>
<style>
  body{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#2B2233;max-width:860px;margin:32px auto;padding:0 24px}
  h1{font-size:24px;margin:0} h2{font-size:17px;margin:0 0 10px;padding-bottom:6px;border-bottom:2px solid #FF8B94} h3{font-size:13px;margin:14px 0 6px}
  .sub{color:#7A6A74;margin:4px 0 20px} section{margin:22px 0;page-break-inside:avoid}
  .counts span{display:inline-block;margin-right:14px} ul{padding-left:0;list-style:none;margin:8px 0} li{margin:6px 0}
  .tag{display:inline-block;color:#fff;font-size:10px;font-weight:600;border-radius:99px;padding:1px 7px;margin-right:8px;vertical-align:1px}
  table{border-collapse:collapse;width:100%} .m td{border:1px solid #EEE4E0;padding:8px 10px;vertical-align:top;width:25%}
  .l{font-size:11px;color:#7A6A74} .v{font-weight:600;font-size:15px} .t th,.t td{border-bottom:1px solid #EEE4E0;padding:6px 8px;text-align:left;font-size:13px}
  .muted{color:#9A8A94} .box{background:#FFF6EE;border-radius:10px;padding:12px 16px}
  @media print{body{margin:0}}
</style></head><body>
<h1>${esc(family)} · Laporan ${esc(KIND_LABEL[p.kind].toLowerCase())}</h1>
<p class="sub">${esc(p.label)} (${esc(p.start)} s.d. ${esc(p.end)})${p.current ? ' · periode masih berjalan' : ''} · dibuat ${esc(new Date().toLocaleString('id-ID'))}</p>
<div class="box"><div class="counts"><span>Segera: <b>${report.counts.alert}</b></span><span>Perhatikan: <b>${report.counts.warn}</b></span><span>Baik: <b>${report.counts.good}</b></span></div>
${report.highlights.length ? `<ul>${report.highlights.map(insight).join('')}</ul>` : '<p class="muted">Tidak ada hal mendesak.</p>'}</div>
${sections}
${reviews || comments ? `<section><h2>Tinjauan</h2><ul>${reviews}</ul>${comments}</section>` : ''}
</body></html>`
}

export function downloadText(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Cetak lewat iframe tersembunyi (tanpa jendela pop-up): pilih "Simpan sebagai PDF" di dialog cetak */
export function printHTML(html) {
  const f = Object.assign(document.createElement('iframe'), { title: 'Cetak laporan' })
  Object.assign(f.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' })
  document.body.appendChild(f)
  const doc = f.contentWindow.document
  doc.open(); doc.write(html); doc.close()
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000) }, 250)
}

export function reportCSV(report) {
  const rows = [['Modul', 'Jenis', 'Keterangan', 'Nilai']]
  for (const s of report.sections) {
    for (const m of s.metrics) rows.push([s.title, 'Angka', m.label, fmtMetric(m)])
    for (const x of s.insights) rows.push([s.title, TONE[x.tone].label, x.text, ''])
    for (const t of s.tables) for (const r of t.rows) rows.push([s.title, t.title, r[0], r.slice(1).join(' · ')])
  }
  return rows
}

export const fileBase = (p) => `laporan-${p.kind === 'week' ? 'mingguan' : p.kind === 'month' ? 'bulanan' : 'tahunan'}-${p.start}`
