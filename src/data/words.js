/* Kosakata game "Tangkap Kata".
 * Satu baris per kata: 'gambar|inggris|indonesia|contoh kalimat'.
 * Semua kata dasar sehari-hari, cocok untuk anak sampai dewasa. */

const W = (rows) => rows.trim().split('\n').map((r) => { const [pic, en, id, ex] = r.trim().split('|'); return { pic, en, id, ex } })

export const WORD_CATS = [
  { id: 'hewan', name: 'Hewan', en: 'animals', pic: '🐾', words: W(`
🐱|cat|kucing|The cat is sleeping on the sofa.
🐶|dog|anjing|The dog runs in the garden.
🐔|chicken|ayam|The chicken lays an egg.
🐄|cow|sapi|A cow gives us milk.
🐐|goat|kambing|The goat eats grass.
🐴|horse|kuda|The horse runs very fast.
🐟|fish|ikan|The fish swims in the water.
🐦|bird|burung|A bird is singing in the tree.
🐘|elephant|gajah|An elephant has a long trunk.
🐒|monkey|monyet|The monkey likes bananas.
🐰|rabbit|kelinci|The rabbit has long ears.
🦆|duck|bebek|The duck swims in the pond.
🦋|butterfly|kupu-kupu|A butterfly sits on the flower.
🐢|turtle|kura-kura|The turtle walks slowly.
🐸|frog|katak|The frog jumps into the pond.
🦁|lion|singa|The lion is the king of the jungle.
🐜|ant|semut|An ant is small but strong.
🐫|camel|unta|A camel lives in the desert.`) },

  { id: 'buah', name: 'Buah', en: 'fruits', pic: '🍎', words: W(`
🍎|apple|apel|I eat an apple every day.
🍌|banana|pisang|The banana is yellow.
🍊|orange|jeruk|This orange is sweet.
🍇|grapes|anggur|We buy some grapes at the market.
🍉|watermelon|semangka|Watermelon is fresh on a hot day.
🥭|mango|mangga|My mother cuts a mango.
🍍|pineapple|nanas|The pineapple is sweet and sour.
🍓|strawberry|stroberi|The strawberry is red.
🥥|coconut|kelapa|Coconut water is very fresh.
🥑|avocado|alpukat|I like avocado juice.
🍋|lemon|lemon|The lemon is sour.
🍐|pear|pir|The pear is green and juicy.
🍒|cherry|ceri|There is a cherry on the cake.
🍑|peach|persik|The peach is soft.`) },

  { id: 'warna', name: 'Warna', en: 'colors', pic: '🎨', words: W(`
🔴|red|merah|My bag is red.
🔵|blue|biru|The sky is blue.
🟢|green|hijau|The leaves are green.
🟡|yellow|kuning|The sun looks yellow.
🟠|orange|oranye|The carrot is orange.
🟣|purple|ungu|She wears a purple dress.
🟤|brown|cokelat|The table is brown.
⚫|black|hitam|My cat is black.
⚪|white|putih|The cloud is white.
💗|pink|merah muda|The flower is pink.`) },

  { id: 'keluarga', name: 'Keluarga', en: 'family members', pic: '👪', words: W(`
👨|father|ayah|My father goes to work.
👩|mother|ibu|My mother cooks in the kitchen.
👦|brother|saudara laki-laki|My brother plays football.
👧|sister|saudara perempuan|My sister reads a book.
👴|grandfather|kakek|My grandfather tells a story.
👵|grandmother|nenek|My grandmother makes a cake.
👶|baby|bayi|The baby is sleeping.
🧒|child|anak|The child is happy.
🧔|uncle|paman|My uncle lives in the village.
👩‍🦰|aunt|bibi|My aunt visits us on Sunday.
🤵|husband|suami|Her husband is kind.
👰|wife|istri|His wife is a teacher.
👪|family|keluarga|I love my family.`) },

  { id: 'rumah', name: 'Benda di rumah', en: 'things at home', pic: '🏠', words: W(`
🪑|chair|kursi|Please sit on the chair.
🛏️|bed|tempat tidur|I make my bed every morning.
🚪|door|pintu|Please close the door.
🪟|window|jendela|Open the window, please.
🔑|key|kunci|Where is the key?
💡|lamp|lampu|Turn off the lamp before you sleep.
⏰|clock|jam|The clock says seven o'clock.
🪞|mirror|cermin|She looks in the mirror.
🛋️|sofa|sofa|We watch TV on the sofa.
☂️|umbrella|payung|Bring an umbrella, it is raining.
✂️|scissors|gunting|Cut the paper with scissors.
🧹|broom|sapu|I clean the floor with a broom.
🧼|soap|sabun|Wash your hands with soap.
📺|television|televisi|The television is in the living room.
🥄|spoon|sendok|I eat soup with a spoon.
🍽️|plate|piring|Put the rice on the plate.
🧺|basket|keranjang|The clothes are in the basket.
🕯️|candle|lilin|We light a candle.`) },

  { id: 'kerja', name: 'Kata kerja sehari-hari', short: 'Kata kerja', en: 'daily verbs', pic: '🏃', words: W(`
😋|eat|makan|We eat dinner together.
🥤|drink|minum|Drink a glass of water.
😴|sleep|tidur|I sleep at nine o'clock.
🍳|cook|memasak|Mother cooks fried rice.
📖|read|membaca|I read a book before bed.
✍️|write|menulis|Write your name here.
🚶|walk|berjalan|We walk to the mosque.
🏃|run|berlari|He runs every morning.
🏊|swim|berenang|The children swim in the pool.
🤲|pray|berdoa|We pray before eating.
🧽|wash|mencuci|I wash the dishes after dinner.
📚|study|belajar|I study English at home.
⚽|play|bermain|They play in the park.
🎤|sing|bernyanyi|She sings a happy song.
💃|dance|menari|The girls dance together.
🚗|drive|menyetir|My father drives the car.
😂|laugh|tertawa|We laugh at the funny story.
😢|cry|menangis|The baby cries at night.
👂|listen|mendengar|Listen to your teacher.
🌅|wake up|bangun|I wake up at five o'clock.`) },

  { id: 'tumbuhan', name: 'Tumbuhan', en: 'plants', pic: '🌿', words: W(`
🌳|tree|pohon|The tree is very tall.
🌼|flower|bunga|The flower smells nice.
🌹|rose|mawar|She gives me a red rose.
🌻|sunflower|bunga matahari|The sunflower is big and yellow.
🌷|tulip|tulip|The tulip is beautiful.
🌵|cactus|kaktus|A cactus needs little water.
🍃|leaf|daun|The leaf falls from the tree.
🌴|palm tree|pohon palem|There is a palm tree on the beach.
🍄|mushroom|jamur|A mushroom grows after the rain.
🌱|seed|benih|Plant the seed in the soil.
🌿|grass|rumput|The grass is green and soft.
🌾|rice plant|padi|The rice plant grows in the field.
🌺|hibiscus|kembang sepatu|The hibiscus is red.`) },
]

export const catById = (id) => WORD_CATS.find((c) => c.id === id)
export const allWords = () => WORD_CATS.flatMap((c) => c.words.map((w) => ({ ...w, cat: c.id })))
