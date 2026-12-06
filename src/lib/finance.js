/* Perhitungan keuangan bersama: jenis transaksi, transaksi yang sudah berlaku, dan saldo per dompet.
 *
 * Alur uang:
 *   Pemasukan    → masuk ke satu dompet
 *   Pengeluaran  → keluar dari satu dompet
 *   Pindah dana  → dari dompet A ke dompet B (tidak dihitung sebagai pemasukan / pengeluaran keluarga)
 * Saldo dompet = saldo awal + pemasukan − pengeluaran + dana masuk − dana keluar,
 * hanya untuk transaksi sejak tanggal saldo awal (transaksi sebelumnya sudah termasuk di saldo awal).
 */
export const TRANSFER = 'Pindah dana'
export const INCOME_CATS = ['Gaji', 'Usaha', 'Bonus/THR', 'Hadiah', 'Hasil investasi', 'Lainnya']
export const EXPENSE_CATS = ['Makan', 'Belanja Rumah', 'Transport', 'Tagihan', 'Cicilan', 'Pendidikan', 'Kesehatan', 'Pakaian', 'Sedekah', 'Hiburan', 'Pernikahan', 'Lainnya']
export const WALLET_KINDS = ['Rekening bank', 'Dompet tunai', 'E-wallet', 'Kantong anggaran', 'Kantong tabungan']

export const isTransfer = (t) => t?.type === TRANSFER
export const isIncome = (t) => t?.type === 'Pemasukan'
export const isExpense = (t) => !isIncome(t) && !isTransfer(t)
/** Sudah berlaku: bukan catatan baru yang masih menunggu / ditolak persetujuannya */
export const isLive = (it) => !(it?.review?.action === 'create' && it.review.status !== 'approved')

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const amt = (t) => Number(t.amount) || 0

/** Saldo & arus per dompet. none = transaksi yang belum dimasukkan ke dompet mana pun */
export function walletStats(data, month = monthKey()) {
  const wallets = data?.fin_wallets ?? []
  const by = new Map(wallets.map((w) => [w.id, {
    opening: Number(w.opening) || 0, since: w.since || '',
    in: 0, out: 0, tin: 0, tout: 0, mIn: 0, mOut: 0, mTin: 0, mTout: 0, count: 0,
  }]))
  const none = { in: 0, out: 0, count: 0 }
  const counts = (s, t) => !s.since || !t.date || t.date >= s.since
  for (const t of data?.fin_tx ?? []) {
    if (!isLive(t)) continue
    const a = amt(t)
    const inMonth = (t.date ?? '').startsWith(month)
    if (isTransfer(t)) {
      const from = by.get(t.wallet), to = by.get(t.to_wallet)
      if (from && counts(from, t)) { from.tout += a; from.count++; if (inMonth) from.mTout += a }
      if (to && counts(to, t)) { to.tin += a; to.count++; if (inMonth) to.mTin += a }
      continue
    }
    const w = by.get(t.wallet)
    if (!w) { none[isIncome(t) ? 'in' : 'out'] += a; none.count++; continue }
    if (!counts(w, t)) continue
    w.count++
    if (isIncome(t)) { w.in += a; if (inMonth) w.mIn += a } else { w.out += a; if (inMonth) w.mOut += a }
  }
  let total = 0
  for (const s of by.values()) { s.balance = s.opening + s.in - s.out + s.tin - s.tout; total += s.balance }
  return { by, none, total }
}

/** Transaksi yang menyentuh satu dompet, terbaru dulu */
export const txOfWallet = (data, id) => (data?.fin_tx ?? [])
  .filter((t) => t.wallet === id || t.to_wallet === id)
  .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')) || String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))

export const walletName = (data, id) => data?.fin_wallets?.find((w) => w.id === id)?.name
