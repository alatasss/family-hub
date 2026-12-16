/* Sapaan bergantian di langit Beranda: pendek, hangat, sesuai jam dan siapa yang membuka.
 * {p} = nama pasangan, {n} = hari menuju akad. Terjemahannya ada di lib/i18n.js. */
const NIKAH = {
  pagi: ['Sudah peluk {p} pagi ini?', 'Semangat ya, kamu nggak sendirian', 'Pagi terasa lengkap ada kamu'],
  siang: ['Kabari {p}, pasti senang', 'Jangan lupa makan, ya', 'Pelan-pelan saja, kamu hebat'],
  sore: ['Sebentar lagi ketemu {p}', 'Capekmu pasti terbayar', 'Pulang, ada yang menunggumu'],
  malam: ['Peluk {p} sebelum tidur', 'Terima kasih sudah berjuang hari ini', 'Istirahat, besok kita lanjut lagi'],
  kapan: ['{p} beruntung punya kamu', 'Bilang sayang ke {p}, yuk', 'Rumah itu kamu dan {p}', 'Jatuh cinta lagi, tiap hari'],
}
const PRA = {
  pagi: ['Semangat ya, calon pengantin'], siang: ['Jangan lupa makan, ya'], sore: ['Capekmu pasti terbayar'], malam: ['Doakan {p} malam ini'],
  kapan: ['{n} hari lagi bersama {p}', 'Pelan-pelan, yang penting berdua', '{p} beruntung punya kamu', 'Sebentar lagi satu rumah'],
}
const ANAK = {
  pagi: ['Semangat hari ini, ya!'], siang: ['Jangan lupa makan, ya'], sore: ['Cerita harimu, yuk'], malam: ['Mimpi indah, ya'],
  kapan: ['Kamu kebanggaan keluarga', 'Ada yang sayang kamu di sini'],
}
/** Jawaban saat suami atau istri di gambar disentuh */
export const REPLIES = ['Aku di sini, ya', 'Makasih sudah jadi kamu', 'Kita tim terbaik', 'Aku bangga sama kamu']

/** kind: 'nikah' | 'pra' | 'anak' */
export function greetings({ time, kind, partner, days }) {
  const set = { nikah: NIKAH, pra: PRA, anak: ANAK }[kind]
  return [...set[time], ...set.kapan].filter((t) => partner || !t.includes('{p}')).map((t) => t.replace('{p}', partner).replace('{n}', days))
}
