/* Ulasan & laporan keluarga.
 * buildReport(data, period) menghitung angka penting setiap modul untuk satu periode (minggu / bulan / tahun),
 * lalu menulis ulasan singkat: apa yang baik, apa yang perlu diperhatikan, dan apa yang jauh dari target.
 * Nada ulasan: alert (segera tindak) · warn (perlu perhatian) · good (baik) · info (catatan)
 */
import { COLLECTIONS, MODULES } from '../data/modules'
import { USERS } from '../data/constants'
import { isoDay, rupiah, rupiahShort } from './utils'
import { weddingBudget, vendorPayments, engagementStats, isPaid } from './premarital'
import { locale } from './i18n'
import { isLive, isIncome, isExpense, walletStats } from './finance'

// ── Periode ─────────────────────────────────────────────────────────────
export const KINDS = ['week', 'month', 'year']
export const KIND_LABEL = { week: 'Mingguan', month: 'Bulanan', year: 'Tahunan' }
const day = (s) => new Date(`${s}T00:00:00`)
const fmt = (d, o) => d.toLocaleDateString(locale(), o)

export function periodOf(kind, ref = new Date()) {
  const d = new Date(ref); d.setHours(0, 0, 0, 0)
  let start, end
  if (kind === 'week') { start = new Date(d); start.setDate(d.getDate() - ((d.getDay() + 6) % 7)); end = new Date(start); end.setDate(start.getDate() + 6) }
  else if (kind === 'month') { start = new Date(d.getFullYear(), d.getMonth(), 1); end = new Date(d.getFullYear(), d.getMonth() + 1, 0) }
  else { start = new Date(d.getFullYear(), 0, 1); end = new Date(d.getFullYear(), 11, 31) }
  const s = isoDay(start), e = isoDay(end), today = isoDay(new Date())
  const days = Math.round((end - start) / 864e5) + 1
  const label = kind === 'week'
    ? `${fmt(start, { day: 'numeric', month: 'short' })} – ${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`
    : kind === 'month' ? fmt(start, { month: 'long', year: 'numeric' }) : String(start.getFullYear())
  const elapsed = s > today ? 0 : e < today ? 1 : (Math.round((day(today) - start) / 864e5) + 1) / days
  return { kind, start: s, end: e, days, label, key: `${kind}-${s}`, current: s <= today && today <= e, elapsed }
}
export function shiftPeriod(p, n) {
  const ref = day(p.start)
  if (p.kind === 'week') ref.setDate(ref.getDate() + 7 * n)
  else if (p.kind === 'month') ref.setMonth(ref.getMonth() + n)
  else ref.setFullYear(ref.getFullYear() + n)
  return periodOf(p.kind, ref)
}
export const lastCompleted = (kind) => shiftPeriod(periodOf(kind), -1)

// ── Alat bantu ──────────────────────────────────────────────────────────
const inP = (p, s) => !!s && s >= p.start && s <= p.end
const createdIn = (p, it) => inP(p, String(it.createdAt ?? '').slice(0, 10))
const sum = (list, f) => list.reduce((n, x) => n + (Number(f(x)) || 0), 0)
const pct = (v) => `${Math.round(v * 100)}%`
const today = () => isoDay(new Date())
const daysUntil = (s) => Math.round((day(s) - day(today())) / 864e5)
const name = (s) => `‘${String(s ?? '').slice(0, 40)}’`
const ORDER = { alert: 0, warn: 1, good: 2, info: 3 }
const money = (label, value, delta) => ({ label, value, kind: 'money', delta })
const num = (label, value, delta) => ({ label, value, kind: 'num', delta })

/** Perubahan dibanding periode sebelumnya. good: arah naik itu baik? */
const change = (now, prev, upIsGood = true, prevLabel = '') => {
  if (!prev) return null
  const r = (now - prev) / prev
  if (!Number.isFinite(r) || Math.abs(r) < 0.005) return null
  return { pct: r, good: upIsGood ? r > 0 : r < 0, prevLabel }
}

/** Laju menuju target bertenggat: ulasan "sesuai jalur" / "jauh dari target" */
function pace({ title, current, target, deadline, start, monthly, unit = 'money' }) {
  const t = Number(target) || 0
  if (t <= 0) return null
  const c = Number(current) || 0
  const p = c / t
  const show = (v) => (unit === 'money' ? rupiahShort(v) : `${Math.round(v)}`)
  if (p >= 1) return { tone: 'good', text: `${name(title)} sudah tercapai (${pct(p)}).` }
  const now = today()
  if (deadline && deadline < now) return { tone: 'alert', text: `Tenggat ${name(title)} sudah lewat, baru ${pct(p)} tercapai. Tetapkan tenggat baru atau tambah setoran.` }
  if (deadline) {
    const monthsLeft = Math.max(0.5, daysUntil(deadline) / 30.4)
    const need = (t - c) / monthsLeft
    const s = start && start < deadline ? start : null
    const expected = s ? Math.min(1, Math.max(0, (day(now) - day(s)) / (day(deadline) - day(s)))) : null
    if (expected !== null && p < expected - 0.15)
      return { tone: 'alert', text: `${name(title)} jauh dari target: baru ${pct(p)}, seharusnya sekitar ${pct(expected)} di titik ini. Perlu ${show(need)} per bulan sampai tenggat.` }
    if (unit === 'money' && monthly && Number(monthly) < need * 0.95)
      return { tone: 'warn', text: `${name(title)} butuh ${show(need)} per bulan agar tepat waktu, setoran sekarang ${show(monthly)}.` }
    return { tone: 'good', text: `${name(title)} sesuai jalur: ${pct(p)} tercapai${unit === 'money' ? `, perlu ${show(need)} per bulan` : ''}.` }
  }
  if (p < 0.25) return { tone: 'info', text: `${name(title)} baru ${pct(p)}. Tetapkan tenggat${unit === 'money' ? ' dan setoran bulanan' : ''} supaya terukur.` }
  return { tone: 'info', text: `${name(title)} ${pct(p)} tercapai.` }
}

/** Rata-rata pengeluaran & pemasukan bulanan 3 bulan terakhir */
function monthlyAvg(data) {
  const from = isoDay(new Date(Date.now() - 91 * 864e5))
  const tx = (data.fin_tx ?? []).filter((t) => isLive(t) && t.date && t.date >= from && t.date <= today())
  return { expense: sum(tx.filter(isExpense), (t) => t.amount) / 3, income: sum(tx.filter(isIncome), (t) => t.amount) / 3 }
}

// ── Ulasan per modul ────────────────────────────────────────────────────
const RULES = {
  finance(data, p, prev, live) {
    const m = [], ins = [], tables = []
    const txAll = (data.fin_tx ?? []).filter(isLive)
    const tx = txAll.filter((t) => inP(p, t.date)), ptx = txAll.filter((t) => inP(prev, t.date))
    const income = sum(tx.filter(isIncome), (t) => t.amount), expense = sum(tx.filter(isExpense), (t) => t.amount)
    const pIncome = sum(ptx.filter(isIncome), (t) => t.amount), pExpense = sum(ptx.filter(isExpense), (t) => t.amount)
    const net = income - expense
    m.push(money('Pemasukan', income, change(income, p.current ? pIncome * p.elapsed : pIncome, true, prev.label)))
    m.push(money('Pengeluaran', expense, change(expense, p.current ? pExpense * p.elapsed : pExpense, false, prev.label)))
    m.push(money('Selisih', net))
    if (income > 0) m.push({ label: 'Rasio menabung', value: net / income, kind: 'pct' })

    if (!tx.length) ins.push({ tone: 'info', text: 'Belum ada transaksi di periode ini. Catat pemasukan & pengeluaran supaya ulasan lebih akurat.' })
    if (expense > income && income > 0) ins.push({ tone: 'alert', text: `Pengeluaran melebihi pemasukan ${rupiah(expense - income)}.` })
    else if (expense > 0 && income === 0 && tx.length) ins.push({ tone: 'warn', text: 'Ada pengeluaran tapi belum ada pemasukan tercatat di periode ini.' })
    if (income > 0 && net >= 0) {
      const r = net / income
      ins.push(r >= 0.2 ? { tone: 'good', text: `Menyisihkan ${pct(r)} pemasukan, di atas anjuran 20%.` } : { tone: 'warn', text: `Baru menyisihkan ${pct(r)} pemasukan. Idealnya minimal 20% (${rupiahShort(income * 0.2)}).` })
    }
    // laju pengeluaran dibanding periode sebelumnya
    if (pExpense > 0 && expense > 0) {
      const projected = p.current && p.elapsed > 0 ? expense / p.elapsed : expense
      const r = (projected - pExpense) / pExpense
      if (r > 0.2) ins.push({ tone: 'warn', text: `${p.current ? 'Dengan laju sekarang, pengeluaran diperkirakan' : 'Pengeluaran'} ${rupiahShort(projected)}, naik ${pct(r)} dari ${prev.label}.` })
      else if (r < -0.1) ins.push({ tone: 'good', text: `Pengeluaran ${p.current ? 'diperkirakan ' : ''}turun ${pct(-r)} dari ${prev.label}.` })
    }
    // kategori terbesar
    const cats = {}
    for (const t of tx.filter(isExpense)) cats[t.category || 'Lainnya'] = (cats[t.category || 'Lainnya'] ?? 0) + (Number(t.amount) || 0)
    const top = Object.entries(cats).sort((a, b) => b[1] - a[1])
    if (top.length) {
      tables.push({ title: 'Pengeluaran per kategori', cols: ['Kategori', 'Nominal', 'Porsi'], rows: top.slice(0, 8).map(([k, v]) => [k, rupiah(v), pct(v / expense)]) })
      if (top[0][1] / expense > 0.4 && top.length > 1) ins.push({ tone: 'info', text: `${top[0][0]} menyerap ${pct(top[0][1] / expense)} pengeluaran.` })
    }
    // kantong & dompet
    const ws = data.fin_wallets ?? []
    if (ws.length) {
      const st = walletStats(data)
      const scale = p.kind === 'week' ? 7 / 30.4 : p.kind === 'year' ? 12 : 1
      for (const w of ws) {
        const budget = (Number(w.budget) || 0) * scale
        if (!budget) continue
        const spent = sum(tx.filter((t) => isExpense(t) && t.wallet === w.id), (t) => t.amount)
        if (spent > budget) ins.push({ tone: 'alert', text: `${name(w.name)} melebihi jatah ${pct(spent / budget - 1)} (${rupiahShort(spent)} dari ${rupiahShort(budget)}).` })
        else if (p.current && spent > budget * p.elapsed * 1.25 && spent > budget * 0.5) ins.push({ tone: 'warn', text: `${name(w.name)} terpakai ${pct(spent / budget)} padahal periode baru berjalan ${pct(p.elapsed)}.` })
      }
      if (live) {
        for (const w of ws) {
          const b = st.by.get(w.id)?.balance ?? 0
          if (b < 0) ins.push({ tone: 'alert', text: `Saldo ${name(w.name)} minus ${rupiah(-b)}. Isi lewat Pindah dana atau periksa catatannya.` })
          else if (Number(w.min) > 0 && b < Number(w.min)) ins.push({ tone: 'warn', text: `Saldo ${name(w.name)} di bawah minimum ${rupiahShort(w.min)}.` })
        }
        m.push(money('Total saldo dompet', st.total))
      }
      const loose = tx.filter((t) => !t.wallet && !t.to_wallet).length
      if (loose) ins.push({ tone: 'info', text: `${loose} transaksi belum dimasukkan ke dompet, jadi saldo dompet belum lengkap.` })
    }
    if (live) {
      const avg = monthlyAvg(data)
      // dana darurat
      const ef = (data.fin_accounts ?? []).filter((a) => a.kind === 'Dana Darurat')
      const efBal = sum(ef, (a) => a.balance)
      if (avg.expense > 0) {
        const months = efBal / avg.expense
        if (!ef.length) ins.push({ tone: 'warn', text: `Belum ada dana darurat. Idealnya 3–6× pengeluaran bulanan (${rupiahShort(avg.expense * 3)}–${rupiahShort(avg.expense * 6)}).` })
        else if (months < 3) ins.push({ tone: 'warn', text: `Dana darurat ${rupiahShort(efBal)} baru cukup ${months.toLocaleString(locale(), { maximumFractionDigits: 1 })} bulan pengeluaran; idealnya 3–6 bulan.` })
        else ins.push({ tone: 'good', text: `Dana darurat cukup untuk ${Math.floor(months)} bulan pengeluaran.` })
      }
      for (const a of data.fin_accounts ?? []) {
        const x = pace({ title: a.name, current: a.balance, target: a.target, deadline: a.deadline, start: String(a.createdAt ?? '').slice(0, 10), monthly: a.monthly })
        if (x && x.tone !== 'info') ins.push(x)
      }
      // cicilan
      const debts = (data.fin_debts ?? []).filter((d) => Number(d.remaining) > 0)
      if (debts.length) {
        const monthly = sum(debts, (d) => d.monthly)
        m.push(money('Sisa cicilan', sum(debts, (d) => d.remaining)))
        if (avg.income > 0 && monthly > 0) {
          const r = monthly / avg.income
          if (r > 0.35) ins.push({ tone: 'alert', text: `Cicilan ${rupiahShort(monthly)}/bulan = ${pct(r)} pemasukan, di atas batas sehat 30%.` })
          else if (r > 0.3) ins.push({ tone: 'warn', text: `Cicilan ${pct(r)} dari pemasukan, mendekati batas 30%.` })
        }
        for (const d of debts) if (d.due && d.due < today()) ins.push({ tone: 'alert', text: `Cicilan ${name(d.name)} lewat jatuh tempo (${d.due}).` })
        const costly = debts.filter((d) => ['Kartu kredit', 'Paylater'].includes(d.kind))
        if (costly.length) ins.push({ tone: 'info', text: `Utamakan melunasi ${costly.map((d) => d.name).join(', ')} karena bunganya biasanya paling tinggi.` })
      }
      for (const i of data.fin_insurance ?? []) if (i.renew && daysUntil(i.renew) >= 0 && daysUntil(i.renew) <= 30) ins.push({ tone: 'warn', text: `Polis ${name(i.name)} perlu diperpanjang dalam ${daysUntil(i.renew)} hari.` })
    }
    const zis = sum((data.fin_zis ?? []).filter((z) => isLive(z) && inP(p, z.date)), (z) => z.amount)
    if (zis > 0) { m.push(money('Zakat & sedekah', zis)); if (income > 0) ins.push({ tone: 'good', text: `Zakat & sedekah ${rupiahShort(zis)} (${pct(zis / income)} pemasukan).` }) }
    const waiting = (data.fin_tx ?? []).filter((t) => t.review && ['pending', 'revision'].includes(t.review.status)).length
    if (waiting) ins.push({ tone: 'info', text: `${waiting} transaksi masih menunggu persetujuan dan belum dihitung.` })
    return { metrics: m, insights: ins, tables }
  },

  goals(data, p) {
    const gs = data.goals ?? []
    const ins = gs.map((g) => pace({ title: g.title, current: g.current, target: g.target, deadline: g.deadline, start: String(g.createdAt ?? '').slice(0, 10), monthly: g.monthly })).filter(Boolean)
    const withT = gs.filter((g) => Number(g.target) > 0)
    const avg = withT.length ? sum(withT, (g) => Math.min(1, (Number(g.current) || 0) / Number(g.target))) / withT.length : 0
    if (!gs.length) ins.push({ tone: 'info', text: 'Belum ada target keluarga. Tulis satu mimpi besar beserta tenggatnya.' })
    return {
      metrics: [num('Target', gs.length), { label: 'Rata-rata progres', value: avg, kind: 'pct' }, num('Tercapai', withT.filter((g) => Number(g.current) >= Number(g.target)).length)],
      insights: ins,
      tables: withT.length ? [{ title: 'Progres target', cols: ['Target', 'Terkumpul', 'Progres', 'Tenggat'], rows: withT.map((g) => [g.title, `${rupiahShort(g.current)} / ${rupiahShort(g.target)}`, pct(Math.min(1, (Number(g.current) || 0) / Number(g.target))), g.deadline || '-']) }] : [],
    }
  },

  operations(data, p, prev, live) {
    const ins = [], m = []
    const bills = data.bills ?? []
    const late = bills.filter((b) => !b.paid && b.due && b.due < today())
    const soon = bills.filter((b) => !b.paid && b.due && b.due >= today() && daysUntil(b.due) <= 7)
    const paidIn = bills.filter((b) => b.paid && inP(p, String(b.completedAt ?? b.due ?? '').slice(0, 10)))
    m.push(num('Tagihan belum lunas', bills.filter((b) => !b.paid).length), money('Tagihan dibayar', sum(paidIn, (b) => b.amount)))
    if (late.length) ins.push({ tone: 'alert', text: `${late.length} tagihan lewat jatuh tempo (${rupiahShort(sum(late, (b) => b.amount))}): ${late.slice(0, 3).map((b) => b.name).join(', ')}.` })
    if (live && soon.length) ins.push({ tone: 'warn', text: `${soon.length} tagihan jatuh tempo minggu ini (${rupiahShort(sum(soon, (b) => b.amount))}).` })
    if (bills.length && !late.length) ins.push({ tone: 'good', text: 'Tidak ada tagihan yang terlambat.' })
    const ch = data.chores ?? []
    if (ch.length) {
      const done = ch.filter((c) => c.done).length
      m.push({ label: 'Tugas rumah selesai', value: done / ch.length, kind: 'pct' })
      if (done / ch.length < 0.5) ins.push({ tone: 'warn', text: `Baru ${done} dari ${ch.length} tugas rumah selesai.` })
      const by = { p1: ch.filter((c) => c.who === 'p1').length, p2: ch.filter((c) => c.who === 'p2').length }
      const tot = by.p1 + by.p2
      if (tot >= 4) {
        const heavy = by.p1 / tot > 0.7 ? 'p1' : by.p2 / tot > 0.7 ? 'p2' : null
        ins.push(heavy ? { tone: 'info', text: `${pct(by[heavy] / tot)} tugas rumah dipegang ${USERS[heavy]?.short}. Coba bagi lebih seimbang.` } : { tone: 'good', text: 'Pembagian tugas rumah cukup seimbang.' })
      }
    }
    const shop = (data.groceries ?? []).filter((g) => !g.bought).length
    if (shop) ins.push({ tone: 'info', text: `${shop} barang belanja belum dibeli.` })
    m.push(num('Agenda', (data.family_events ?? []).filter((e) => inP(p, e.date)).length))
    return { metrics: m, insights: ins }
  },

  kids(data, p) {
    const ins = []
    const late = (data.immunization ?? []).filter((i) => !i.done && i.date && i.date < today())
    if (late.length) ins.push({ tone: 'alert', text: `${late.length} jadwal imunisasi terlewat: ${late.slice(0, 3).map((i) => i.vaccine).join(', ')}.` })
    const growth = (data.growth ?? []).filter((g) => inP(p, g.date)).length
    const moments = (data.milestones ?? []).filter((x) => inP(p, x.date)).length
    if (moments) ins.push({ tone: 'good', text: `${moments} momen berharga anak tercatat.` })
    if ((data.children ?? []).length && !growth && p.kind !== 'week') ins.push({ tone: 'info', text: 'Belum ada catatan tinggi & berat badan di periode ini.' })
    return { metrics: [num('Anak', (data.children ?? []).length), num('Catatan tumbuh kembang', growth), num('Momen', moments)], insights: ins }
  },

  vault(data, p, prev, live) {
    const ins = []
    for (const d of data.documents ?? []) {
      if (!d.expiry) continue
      const n = daysUntil(d.expiry)
      if (n < 0) ins.push({ tone: 'alert', text: `Dokumen ${name(d.name)} sudah kedaluwarsa.` })
      else if (live && n <= 60) ins.push({ tone: 'warn', text: `Dokumen ${name(d.name)} habis masa berlaku dalam ${n} hari.` })
    }
    if (p.kind === 'year' && !(data.legacy ?? []).length) ins.push({ tone: 'info', text: 'Wasiat & amanah belum dicatat. Tinjau bersama sekali setahun.' })
    return { metrics: [num('Dokumen', (data.documents ?? []).length), num('Kontak penting', (data.contacts ?? []).length)], insights: ins }
  },

  marriage(data, p) {
    const ins = []
    const dates = (data.date_nights ?? []).filter((d) => inP(p, d.date))
    const checks = (data.checkins ?? []).filter((c) => inP(p, c.date))
    if (p.kind !== 'week') ins.push(dates.length ? { tone: 'good', text: `${dates.length} date night di periode ini.` } : { tone: 'warn', text: 'Belum ada date night di periode ini. Jadwalkan waktu berdua.' })
    if (!checks.length) ins.push({ tone: 'info', text: 'Belum ada check-in pasangan. Luangkan 15 menit untuk saling bercerita.' })
    else {
      const heavy = checks.filter((c) => ['Lelah', 'Berat'].includes(c.mood)).length
      if (heavy / checks.length >= 0.5) ins.push({ tone: 'warn', text: `${heavy} dari ${checks.length} check-in terasa lelah atau berat. Saling dukung dan kurangi beban.` })
      else ins.push({ tone: 'good', text: `${checks.length} check-in, suasana hati umumnya baik.` })
    }
    return { metrics: [num('Date night', dates.length), num('Check-in', checks.length)], insights: ins }
  },

  health(data, p) {
    const active = (data.medications ?? []).filter((x) => !x.until || x.until >= today())
    const recs = (data.health_records ?? []).filter((r) => inP(p, r.date))
    const ins = active.length ? [{ tone: 'info', text: `${active.length} obat/vitamin sedang dikonsumsi.` }] : []
    return { metrics: [num('Rekam medis', recs.length), num('Obat aktif', active.length)], insights: ins }
  },

  home(data, p) {
    const ins = []
    const late = (data.maintenance ?? []).filter((x) => !x.done && x.date && x.date < today())
    if (late.length) ins.push({ tone: 'warn', text: `${late.length} perawatan rumah terlewat: ${late.slice(0, 3).map((x) => x.title).join(', ')}.` })
    for (const v of data.vehicles ?? []) if (v.service && v.service < today()) ins.push({ tone: 'warn', text: `Servis ${name(v.name)} sudah lewat jadwal.` })
    const cost = sum((data.maintenance ?? []).filter((x) => inP(p, x.date)), (x) => x.cost)
    return { metrics: [money('Biaya perawatan', cost), num('Inventaris', (data.inventory ?? []).length)], insights: ins }
  },

  faith(data, p) {
    const ins = []
    for (const g of data.worship_goals ?? []) { const x = pace({ title: g.title, current: g.current, target: g.target, unit: 'num' }); if (x && (x.tone !== 'info' || (Number(g.current) || 0) / (Number(g.target) || 1) < 0.5)) ins.push(x.tone === 'info' ? { tone: 'warn', text: x.text } : x) }
    for (const h of data.memorization ?? []) { const x = pace({ title: h.title, current: h.current, target: h.target, unit: 'num' }); if (x?.tone === 'good') ins.push(x) }
    const study = (data.study ?? []).filter((s) => inP(p, s.date)).length
    if (p.kind !== 'week' && !study) ins.push({ tone: 'info', text: 'Belum ada kajian tercatat di periode ini.' })
    return { metrics: [num('Target ibadah', (data.worship_goals ?? []).length), num('Kajian', study)], insights: ins }
  },

  circle(data) {
    const ins = []
    const soon = (data.relatives ?? []).filter((r) => {
      if (!r.birthday) return false
      const b = day(r.birthday), n = new Date(); const next = new Date(n.getFullYear(), b.getMonth(), b.getDate())
      if (next < new Date(n.getFullYear(), n.getMonth(), n.getDate())) next.setFullYear(n.getFullYear() + 1)
      return (next - n) / 864e5 <= 30
    })
    if (soon.length) ins.push({ tone: 'info', text: `${soon.length} kerabat berulang tahun dalam 30 hari: ${soon.slice(0, 3).map((r) => r.name).join(', ')}.` })
    return { metrics: [num('Kerabat', (data.relatives ?? []).length)], insights: ins }
  },

  travel(data) {
    const ins = []
    const next = (data.trips ?? []).filter((t) => !t.done && t.start && t.start >= today()).sort((a, b) => a.start.localeCompare(b.start))[0]
    if (next) {
      const pk = data.packing ?? []
      ins.push({ tone: 'info', text: `Perjalanan berikutnya ${name(next.title)} dalam ${daysUntil(next.start)} hari${Number(next.budget) ? `, anggaran ${rupiahShort(next.budget)}` : ''}.` })
      if (pk.length && daysUntil(next.start) <= 7 && pk.some((x) => !x.done)) ins.push({ tone: 'warn', text: `${pk.filter((x) => !x.done).length} barang bawaan belum siap.` })
    }
    return { metrics: [num('Perjalanan', (data.trips ?? []).length)], insights: ins }
  },

  games(data, p) {
    const n = (data.game_nights ?? []).filter((g) => inP(p, g.date)).length
    return { metrics: [num('Sesi main', n)], insights: n ? [{ tone: 'good', text: `${n} kali main bersama.` }] : [] }
  },

  conflict(data, p) {
    const all = data.conflicts ?? []
    const open = all.filter((c) => !c.resolved)
    const fixed = all.filter((c) => c.resolved && inP(p, String(c.completedAt ?? '').slice(0, 10))).length
    const ins = []
    if (open.length) ins.push({ tone: 'warn', text: `${open.length} konflik belum selesai. Sepakati waktu untuk membicarakannya dengan tenang.` })
    else if (all.length) ins.push({ tone: 'good', text: 'Semua konflik tercatat sudah selesai.' })
    if (fixed) ins.push({ tone: 'good', text: `${fixed} konflik diselesaikan di periode ini.` })
    return { metrics: [num('Belum selesai', open.length), num('Diselesaikan', fixed)], insights: ins }
  },

  diary(data, p) {
    const es = (data.diary ?? []).filter((d) => inP(p, d.date))
    const moods = {}
    for (const e of es) if (e.mood) moods[e.mood] = (moods[e.mood] ?? 0) + 1
    const top = Object.entries(moods).sort((a, b) => b[1] - a[1])[0]
    const ins = top ? [{ tone: ['Sedih', 'Kesal', 'Lelah'].includes(top[0]) ? 'warn' : 'good', text: `Suasana hati paling sering: ${top[0]} (${top[1]} catatan).` }] : []
    return { metrics: [num('Catatan harian', es.length)], insights: ins }
  },
}

/** Ulasan pra-nikah: checklist & anggaran */
RULES.premarital = (data) => {
  const tasks = data.tasks ?? []
  const done = tasks.filter((t) => t.status === 'done').length
  const late = tasks.filter((t) => t.status !== 'done' && t.due && t.due < today())
  const ins = []
  if (late.length) ins.push({ tone: 'alert', text: `${late.length} tugas persiapan lewat tenggat.` })
  // anggaran pernikahan: dibayar + vendor terpesan + seserahan (lib/premarital)
  const wb = weddingBudget(data)
  if (wb.total > 0) ins.push(wb.paid > wb.total ? { tone: 'alert', text: `Anggaran pernikahan terlampaui ${rupiahShort(wb.paid - wb.total)}.` } : { tone: wb.paid / wb.total > 0.8 ? 'warn' : 'good', text: `Anggaran pernikahan terpakai ${pct(wb.paid / wb.total)}.` })
  if (wb.total > 0 && wb.estimate > wb.total && wb.paid <= wb.total) ins.push({ tone: 'warn', text: `Perkiraan total biaya ${rupiahShort(wb.estimate)} melebihi anggaran ${rupiahShort(wb.total)}.` })
  const overCat = wb.rows.filter((r) => r.overEst)
  if (overCat.length) ins.push({ tone: 'warn', text: `Perkiraan biaya melebihi alokasi: ${overCat.slice(0, 3).map((r) => r.name).join(', ')}.` })
  const unpaid = (data.vendors ?? []).filter((v) => isLive(v) && v.status === 'Booking' && !vendorPayments(data, v.id).paid)
  if (unpaid.length) ins.push({ tone: 'info', text: `${unpaid.length} vendor sudah dibooking tapi belum ada pembayaran tercatat: ${unpaid.slice(0, 3).map((v) => v.name).join(', ')}.` })
  const wd = String(data.settings?.weddingDate ?? '').slice(0, 10)
  const toWedding = wd ? Math.ceil((new Date(`${wd}T00:00`) - new Date(`${today()}T00:00`)) / 864e5) : null
  if (toWedding != null && toWedding >= 0) {
    if (toWedding <= 60 && wb.toPay > 0) ins.push({ tone: 'warn', text: `${toWedding} hari menuju akad, masih ada ${rupiahShort(wb.toPay)} yang harus dibayar.` })
    const notBought = (data.seserahan ?? []).filter((i) => isLive(i) && !i.bought).length
    if (toWedding <= 30 && notBought) ins.push({ tone: 'warn', text: `${notBought} barang seserahan belum dibeli, ${toWedding} hari lagi menuju akad.` })
    const rsvp = (data.guests ?? []).filter((g) => !g.rsvp || g.rsvp === 'Belum').length
    if (toWedding <= 30 && rsvp) ins.push({ tone: 'info', text: `${rsvp} tamu belum konfirmasi kehadiran.` })
    if (toWedding <= 30 && !(data.rundown ?? []).length) ins.push({ tone: 'warn', text: `Rundown hari H belum disusun, ${toWedding} hari lagi menuju akad.` })
    const unlinked = (data.transactions ?? []).filter((t) => isLive(t) && isPaid(t) && !t.walletId).length
    if (unlinked && (data.fin_wallets ?? []).length) ins.push({ tone: 'info', text: `${unlinked} pembayaran pernikahan belum dipilih dompetnya, jadi belum tercatat di Keuangan.` })
  }
  const unthanked = (data.gifts_received ?? []).filter((g) => !g.thanked).length
  if (unthanked) ins.push({ tone: 'info', text: `${unthanked} pemberi amplop/hadiah belum diberi ucapan terima kasih.` })
  // Lamaran: anggaran sendiri + persiapan
  const eg = engagementStats(data)
  if (eg.budget > 0 && eg.spent > 0) ins.push(eg.spent > eg.budget ? { tone: 'alert', text: `Anggaran lamaran terlampaui ${rupiahShort(eg.spent - eg.budget)}.` } : { tone: eg.spent / eg.budget > 0.8 ? 'warn' : 'good', text: `Anggaran lamaran terpakai ${pct(eg.spent / eg.budget)}.` })
  const egOpen = eg.tasks.length - eg.tasksDone
  if (eg.days != null && eg.days >= 0 && eg.days <= 14 && egOpen) ins.push({ tone: 'warn', text: `Lamaran ${eg.days ? `${eg.days} hari lagi` : 'hari ini'}, ${egOpen} persiapan belum selesai.` })
  const metrics = [{ label: 'Checklist selesai', value: tasks.length ? done / tasks.length : 0, kind: 'pct' }, money('Sudah dibayar', wb.paid)]
  if (wb.estimate > wb.paid) metrics.push(money('Perkiraan total', wb.estimate))
  if (eg.spent > 0) metrics.push(money('Biaya lamaran', eg.spent))
  return { metrics, insights: ins }
}

/** Satu bagian laporan per modul */
export function moduleReview(data, moduleId, p) {
  const prev = shiftPeriod(p, -1)
  const live = p.current || shiftPeriod(p, 1).current // kondisi saat ini hanya untuk periode terbaru
  const mod = MODULES.find((m) => m.id === moduleId)
  const r = RULES[moduleId]?.(data, p, prev, live) ?? { metrics: [], insights: [] }
  const created = (mod?.cols ?? []).reduce((n, c) => n + (data[c] ?? []).filter((it) => createdIn(p, it)).length, 0)
  const metrics = [...r.metrics]
  if (mod?.cols) metrics.push(num('Catatan baru', created))
  const insights = r.insights.map((x) => ({ ...x, module: moduleId })).sort((a, b) => ORDER[a.tone] - ORDER[b.tone])
  return { id: moduleId, title: mod?.name ?? moduleId, icon: mod?.icon, metrics, insights, tables: r.tables ?? [], created }
}

/** Laporan lengkap satu periode */
export function buildReport(data, p, modules = MODULES.map((m) => m.id)) {
  const sections = modules.map((id) => moduleReview(data, id, p))
    .filter((s) => s.insights.length || s.created || s.metrics.some((x) => x.kind === 'money' && x.value))
  const all = sections.flatMap((s) => s.insights)
  const counts = { alert: 0, warn: 0, good: 0, info: 0 }
  for (const x of all) counts[x.tone]++
  const highlights = [...all].sort((a, b) => ORDER[a.tone] - ORDER[b.tone]).filter((x) => x.tone !== 'info').slice(0, 6)
  // aktivitas anggota keluarga di periode ini
  const acts = (data.activity ?? []).filter((a) => inP(p, String(a.at ?? '').slice(0, 10)))
  const people = {}
  for (const a of acts) people[a.user] = (people[a.user] ?? 0) + 1
  return { period: p, sections, highlights, counts, people, generatedAt: new Date().toISOString() }
}

/** Ada isinya? (laporan otomatis hanya dibuat bila periode itu punya catatan) */
export const hasData = (data, p) =>
  (data.activity ?? []).some((a) => inP(p, String(a.at ?? '').slice(0, 10)))
  || (data.fin_tx ?? []).some((t) => inP(p, t.date))
  || Object.keys(COLLECTIONS).some((c) => (data[c] ?? []).some((it) => createdIn(p, it)))

export const TONE = {
  alert: { label: 'Segera', color: '#C9303E' },
  warn: { label: 'Perhatikan', color: '#6B6B70' },
  good: { label: 'Baik', color: 'var(--ac)' },
  info: { label: 'Catatan', color: '#6B6B70' },
}

export function fmtMetric(x) {
  if (x.kind === 'money') return rupiah(x.value)
  if (x.kind === 'pct') return pct(x.value)
  return String(x.value)
}
