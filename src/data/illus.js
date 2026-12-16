/* Gambar bergaya 3D (src/assets/art, dibuat oleh scripts/art.mjs). Warnanya sudah mengikuti modul masing-masing. */
import { Activity, BarChart3, Bell, CalendarCheck, CalendarDays, CalendarHeart, ChartColumn, ChartPie, Check, ClipboardList, Gem, Gift, History, Home, Images, Inbox, LayoutGrid, ListChecks, ListTodo, PieChart, PiggyBank, Quote, Receipt, ReceiptText, Settings, StickyNote, Store, Target, Trash2, UserPlus, UserRound, Users, Wallet } from 'lucide-react'

const files = import.meta.glob('../assets/art/*.webp', { eager: true, import: 'default' })
/** ART.finance, ART.bills, ART['man-head'], … = nama berkas */
export const ART = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.slice(k.lastIndexOf('/') + 1, -5), v]))

/** Per koleksi (sub-menu modul): nama berkas = nama koleksi */
export const COL_IMG = { ...ART, conflicts: ART.conflict }

/** Nama umum yang dipakai di beberapa halaman */
export const IMG = { ...ART, calendar: ART.family_events, vendor: ART.vendors, couple: ART.marriage }

/** Ikon garis (lucide) → gambar */
export const ILLU = new Map([
  [Gift, ART.seserahan], [Gem, ART.premarital], [Users, ART.guests], [UserPlus, ART.guests], [UserRound, ART.user], [Trash2, ART.trash],
  [Activity, ART.aktivitas], [History, ART.aktivitas], [Inbox, ART.inbox], [Check, ART.checklist], [ListChecks, ART.checklist], [ListTodo, ART.checklist], [ClipboardList, ART.checklist],
  [CalendarDays, ART.family_events], [CalendarHeart, ART.family_events], [CalendarCheck, ART.family_events], [Images, ART.moodboard], [PieChart, ART.pie], [ChartPie, ART.pie],
  [Wallet, ART.finance], [BarChart3, ART.chart], [ChartColumn, ART.chart], [Receipt, ART.bills], [ReceiptText, ART.bills], [Quote, ART.quote],
  [Bell, ART.bell], [Store, ART.vendors], [StickyNote, ART.notes], [Settings, ART.pengaturan], [PiggyBank, ART.fin_accounts], [Target, ART.goals], [Home, ART.beranda], [LayoutGrid, ART.beranda],
].filter(([k, v]) => k && v))
export const illuOf = (Icon) => (Icon ? ILLU.get(Icon) : undefined)
