/* Lirik karaoke untuk lagu di halaman pembuka.
 *
 * Isi sendiri baris-baris liriknya di sini. Setiap baris punya:
 *   t    : detik saat baris mulai dinyanyikan (posisi di video YouTube)
 *   text : teks baris itu
 *
 * Lagu mulai dari 2:25 (= 145 detik), jadi baris pertama biasanya t: 145 ke atas.
 * Cara cepat cari waktunya: putar videonya di YouTube, lihat menit:detik saat
 * baris dimulai, lalu ubah ke detik (contoh 2:31 = 2*60 + 31 = 151).
 *
 * Contoh:
 *   { t: 151, text: 'Baris lirik pertama' },
 *   { t: 155.5, text: 'Baris lirik kedua' },
 *
 * Selama daftar ini kosong, karaoke tidak ditampilkan.
 */
export const LYRICS = [
]
