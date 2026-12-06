/* Palet warna aksen. Tiap modul punya warna sendiri supaya tampilan tidak monoton,
 * tapi tetap satu keluarga pastel. [warna utama, tinta teks (kontras ≥ 4.5:1 di atas putih)] */
export const HUES = {
  rose: ['#F26B78', '#B83A48'],
  teal: ['#2FB38A', '#1D7559'],
  amber: ['#F0A93B', '#8A5A0E'],
  sky: ['#4C9BE8', '#235E99'],
  coral: ['#F2855A', '#A84A1C'],
  violet: ['#9B7BE0', '#5E42A8'],
  pink: ['#E86AA8', '#A3356D'],
  cherry: ['#E5566A', '#AD2F43'],
  lime: ['#8DBE3F', '#4A7215'],
  emerald: ['#33B5A0', '#1A7062'],
  indigo: ['#6E7FE0', '#3B4AA6'],
  cyan: ['#2DB3D2', '#176A80'],
  grape: ['#B16BE0', '#733AA3'],
  slate: ['#7D8CA3', '#4A566A'],
  lilac: ['#C98BDD', '#834896'],
}
export const MODULE_HUE = {
  premarital: 'rose', finance: 'teal', goals: 'amber', operations: 'sky', kids: 'coral',
  vault: 'violet', marriage: 'pink', health: 'cherry', home: 'lime', faith: 'emerald',
  circle: 'indigo', travel: 'cyan', games: 'grape', conflict: 'slate', diary: 'lilac',
}
/** Urutan warna untuk kartu ringkasan / ubin yang berjajar (berganti-ganti, tidak berdempetan sama) */
// hijau = warna utama, jadi selalu muncul pertama
export const SEQ_HUES = ['teal', 'sky', 'amber', 'rose', 'violet', 'lime', 'coral', 'indigo', 'pink', 'cyan']
/** Variabel CSS untuk elemen ber-aksen: --h (warna), --hi (tinta teks) */
export const hueVars = (h) => { const [c, ink] = HUES[h] ?? HUES.rose; return { '--h': c, '--hi': ink } }
