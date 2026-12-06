// Pemetaan ikon garis (lucide) → ilustrasi bergaya halaman awal.
// Dipakai otomatis oleh PageHeader, CardTitle, Panel, Empty, dan nav.
import { Activity, BarChart3, Bell, CalendarCheck, CalendarDays, CalendarHeart, ChartColumn, ChartPie, Check, ClipboardList, Gem, Gift, History, Home, Images, Inbox, LayoutGrid, ListChecks, ListTodo, PieChart, PiggyBank, Quote, Receipt, ReceiptText, Settings, StickyNote, Store, Target, Trash2, UserPlus, UserRound, Users, Wallet } from 'lucide-react'
import finance from '../assets/icons/finance.svg'
import goals from '../assets/icons/goals.svg'
import operations from '../assets/icons/operations.svg'
import kids from '../assets/icons/kids.svg'
import vault from '../assets/icons/vault.svg'
import marriage from '../assets/icons/marriage.svg'
import health from '../assets/icons/health.svg'
import home from '../assets/icons/home.svg'
import faith from '../assets/icons/faith.svg'
import circle from '../assets/icons/circle.svg'
import travel from '../assets/icons/travel.svg'
import games from '../assets/icons/games.svg'
import conflict from '../assets/icons/conflict.svg'
import diary from '../assets/icons/diary.svg'
import premarital from '../assets/icons/premarital.svg'
import checklist from '../assets/icons/pre/checklist.svg'
import budget from '../assets/icons/pre/budget.svg'
import guests from '../assets/icons/pre/guests.svg'
import vendor from '../assets/icons/pre/vendor.svg'
import calendar from '../assets/icons/pre/calendar.svg'
import moodboard from '../assets/icons/pre/moodboard.svg'
import seserahan from '../assets/icons/pre/seserahan.svg'
import notes from '../assets/icons/pre/notes.svg'
import beranda from '../assets/icons/pre/beranda.svg'
import aktivitas from '../assets/icons/pre/aktivitas.svg'
import pengaturan from '../assets/icons/pre/pengaturan.svg'

const C = import.meta.glob('../assets/icons/col/*.svg', { eager: true, import: 'default' })
const col = (n) => C[`../assets/icons/col/${n}.svg`]

export const IMG = { finance, goals, operations, kids, vault, marriage, health, home, faith, circle, travel, games, conflict, diary, premarital, checklist, budget, guests, vendor, calendar, moodboard, seserahan, notes, beranda, aktivitas, pengaturan }

/** Ilustrasi per koleksi (sub-menu modul) */
export const COL_IMG = {
  fin_tx: budget, fin_wallets: col('coins'), fin_accounts: col('piggy'), fin_debts: col('card'), fin_zis: col('handheart'), fin_insurance: col('shield'), fin_assets: col('bank'),
  goals, chores: col('broom'), meals: col('bowl'), groceries: col('basket'), bills: col('receipt'), family_events: calendar,
  children: col('baby'), pregnancy: health, growth: col('ruler'), immunization: col('syringe'), school: col('school'), milestones: col('star'),
  documents: col('doc'), contacts: col('phone'), legacy: col('scroll'),
  date_nights: marriage, checkins: col('quote'), anniversaries: calendar,
  health_records: health, medications: col('pill'),
  maintenance: col('wrench'), inventory: col('boxes'), vehicles: col('car'),
  worship_goals: faith, memorization: col('book'), study: col('book'), prayers: col('handheart'),
  relatives: circle, arisan: col('coins'),
  trips: col('plane'), packing: travel,
  games, game_nights: col('trophy'), word_catch: col('abc'),
  conflicts: conflict, diary,
}

/** Ikon garis → ilustrasi (fallback otomatis) */
export const ILLU = new Map([
  [Gift, seserahan], [Gem, premarital], [Users, guests], [UserPlus, guests], [UserRound, col('user')], [Trash2, col('trash')],
  [Activity, aktivitas], [History, aktivitas], [Inbox, col('inbox')], [Check, checklist], [ListChecks, checklist], [ListTodo, checklist], [ClipboardList, checklist],
  [CalendarDays, calendar], [CalendarHeart, calendar], [CalendarCheck, calendar], [Images, moodboard], [PieChart, col('pie')], [ChartPie, col('pie')],
  [Wallet, budget], [BarChart3, col('chart')], [ChartColumn, col('chart')], [Receipt, col('receipt')], [ReceiptText, col('receipt')], [Quote, col('quote')],
  [Bell, col('bell')], [Store, vendor], [StickyNote, notes], [Settings, pengaturan], [PiggyBank, col('piggy')], [Target, goals], [Home, beranda], [LayoutGrid, beranda],
].filter(([k, v]) => k && v))
export const illuOf = (Icon) => (Icon ? ILLU.get(Icon) : undefined)
