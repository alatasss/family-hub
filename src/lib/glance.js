/* Informasi singkat tiap modul untuk kartu Beranda: saldo, hari tersisa, persen, atau jumlah. */
import { walletStats } from './finance'
import { rupiahShort, isoDay } from './utils'

export const dayDiff = (d) => Math.round((new Date(`${String(d).slice(0, 10)}T00:00`) - new Date(`${isoDay(new Date())}T00:00`)) / 864e5)
/** Rp 1,5 jt → 1,5 jt */
export const short = (n) => rupiahShort(n).replace('Rp ', '')
/** rata-rata kemajuan daftar yang punya target, 0–100 (null bila tidak ada) */
export const progressOf = (list = []) => {
  const l = list.filter((g) => Number(g.target) > 0)
  return l.length ? Math.round((l.reduce((n, g) => n + Math.min(1, (Number(g.current) || 0) / Number(g.target)), 0) / l.length) * 100) : null
}

/** Informasi kartu modul: { main, sub, tx (sub = tulisan pengguna), late }.
 * reminders = getReminders(data) yang sudah diurutkan; cols = koleksi modul itu */
export function glance(data, { id, cols = [] }, reminders, { hide, income } = {}) {
  const mine = reminders.filter((r) => r.module === id)
  const late = mine.filter((r) => r.overdue).length
  const out = (main, sub, tx) => ({ main, sub, tx, late })
  if (id === 'finance') {
    const t = walletStats(data).total
    return hide ? out('Rp ••••', '••••') : out(rupiahShort(t), income ? `Masuk ${short(income)}` : 'Total saldo')
  }
  if (id === 'premarital') {
    const d = data.settings?.weddingDate, tasks = data.tasks ?? []
    const ready = tasks.length ? `${Math.round(tasks.filter((x) => x.status === 'done').length / tasks.length * 100)}% siap` : 'Menuju akad'
    if (d && dayDiff(d) >= 0) return out(dayDiff(d) ? `${dayDiff(d)} hari lagi` : 'Hari ini', ready)
    return out(tasks.length ? ready : 'Atur tanggal', 'Menuju akad')
  }
  if (id === 'goals' || id === 'faith') {
    const list = data[id === 'goals' ? 'goals' : 'worship_goals'] ?? [], p = progressOf(list)
    if (p != null) return out(`${p}%`, `${list.length} target`)
  }
  const next = mine.find((r) => !r.overdue) ?? mine[0]
  if (next) { const n = dayDiff(next.when); return out(n < 0 ? 'Terlewat' : n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : `${n} hari lagi`, next.title, true) }
  const n = cols.reduce((k, c) => k + (data[c]?.length ?? 0), 0)
  return n ? out(`${n} catatan`, 'Lihat semua') : out('Mulai isi', 'Belum ada catatan')
}
