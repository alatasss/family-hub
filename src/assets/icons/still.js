// Versi diam (tanpa animasi) dari ikon ilustrasi — dipakai di kartu statistik.
import premarital from './premarital.svg?raw'
import finance from './finance.svg?raw'
import vault from './vault.svg?raw'
import operations from './operations.svg?raw'
import goals from './goals.svg?raw'
import faith from './faith.svg?raw'
import checklist from './pre/checklist.svg?raw'
import budget from './pre/budget.svg?raw'
import guests from './pre/guests.svg?raw'
import vendor from './pre/vendor.svg?raw'
import calendar from './pre/calendar.svg?raw'
import seserahan from './pre/seserahan.svg?raw'
import lamaran from './pre/lamaran.svg?raw'
import rundown from './pre/rundown.svg?raw'
import diary from './diary.svg?raw'
import couple from './couple.svg?raw'
import marriage from './marriage.svg?raw'
import circle from './circle.svg?raw'
import home from './home.svg?raw'
import moodboard from './pre/moodboard.svg?raw'
import notes from './pre/notes.svg?raw'
import beranda from './pre/beranda.svg?raw'
import aktivitas from './pre/aktivitas.svg?raw'
import pengaturan from './pre/pengaturan.svg?raw'

const still = (raw) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(raw.replace('<style>', '<style>*{animation:none!important}'))

export const STILL = Object.fromEntries(Object.entries({ premarital, finance, vault, operations, goals, faith, checklist, budget, guests, vendor, calendar, seserahan, lamaran, rundown, diary, couple, marriage, circle, home, moodboard, notes, beranda, aktivitas, pengaturan }).map(([k, v]) => [k, still(v)]))
