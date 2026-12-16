import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { CheckCircle2, Info, Trash2, X, AlertTriangle, Globe, ChevronDown, Users, Plus, Search } from 'lucide-react'
import { illuOf } from '../data/illus'
import { LANGS, useLang } from '../lib/i18n'
import { Children, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from '../store/store'
import { USERS } from '../data/constants'
import { cx, rupiah } from '../lib/utils'
import { prefs } from '../store/adapter'
import { useBack } from '../lib/back'
import { ShellCtx, usePhone } from '../lib/shell'
import { Cell, Group, Switch } from './ios'

export const Glass = ({ as: Tag = 'div', className, hover, strong, children, ...p }) => (
  <Tag className={cx(strong ? 'glass-strong' : 'glass', hover && 'glass-hover', className)} {...p}>{children}</Tag>
)

export const IconBadge = ({ icon: Icon, size = 40, className, tone = 'mint', color }) => (
  <span
    className={cx('inline-flex shrink-0 items-center justify-center rounded-full', !color && `tone-${tone} tone-bg tone-fg`, className)}
    style={{ width: size, height: size, ...(color ? { background: color + '22', color } : {}) }}
    aria-hidden="true"
  >
    <Icon size={size * 0.5} strokeWidth={1.7} />
  </span>
)

const textOf = (c) => [].concat(c).filter((x) => typeof x === 'string' || typeof x === 'number').join('').trim()
export const Button = ({ variant = 'primary', className, children, icon: Icon, size = 'md', ...p }) => (
  <button title={Icon ? textOf(children) || undefined : undefined}
    className={cx(
      'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full t-med transition duration-200 active:scale-[.97] disabled:opacity-50 cursor-pointer',
      size === 'sm' ? 'h-9 px-4 text-sm' : 'h-11 px-5 text-base md:h-10 md:text-sm',
      variant === 'primary' && 'bg-[var(--solid)] text-white hover:brightness-110',
      variant === 'ghost' && 'bg-[var(--fill)] text-rose-dark hover:brightness-95',
      variant === 'danger' && 'bg-blush text-white hover:brightness-110',
      className,
    )}
    {...p}
  >
    {Icon && <Icon size={16} strokeWidth={1.8} aria-hidden="true" />}
    {children}
  </button>
)

/** Tombol aksi berikon 32px (tambah, ubah, atur, buka): satu bentuk untuk semua kartu. Nama tampil sebagai tooltip. */
export const ActIcon = ({ icon: I, label, primary, className, ...p }) => (
  <button type="button" aria-label={label} title={label} {...p}
    className={cx('inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition disabled:cursor-default disabled:opacity-40',
      primary ? 'bg-[var(--solid)] text-white' : 'bg-[var(--fill)] text-rose-dark', 'active:scale-95', className)}>
    <I size={18} strokeWidth={2} aria-hidden="true" />
  </button>
)

export const IconButton = ({ icon: Icon, label, className, ...p }) => (
  <button aria-label={label} title={label} className={cx('inline-flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-[var(--fill)] cursor-pointer', className)} {...p}>
    <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
  </button>
)

export const Avatar = ({ who, size = 28, ring = true }) => {
  if (who === 'berdua') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1" title={USERS.berdua.role}>
        <Avatar who="p1" size={size} ring={ring} />
        <Avatar who="p2" size={size} ring={ring} />
      </span>
    )
  }
  const u = USERS[who] ?? USERS.berdua
  if (u.photo) return <img src={u.photo} alt="" title={u.name} className={cx('shrink-0 rounded-full object-cover', ring && 'ring-2 ring-[var(--card)]')} style={{ width: size, height: size }} />
  return (
    <span
      title={u.name}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full text-white t-bold leading-none', ring && 'ring-2 ring-[var(--card)]')}
      style={{ width: size, height: size, fontSize: size * 0.42, background: u.color }}
    >
      {u.initial}
    </span>
  )
}

// label kecil: hijau = beres, merah = perlu tindakan, selain itu abu-abu
const PILL_TONE = { 'var(--ac)': 'bg-[var(--solid)]/12 text-rose-dark', '#C9303E': 'bg-blush/12 text-blush-dark' }
export const Pill = ({ children, color = '#6B6B70', className }) => (
  <span className={cx('inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11px] leading-none t-med', PILL_TONE[color] ?? 'bg-[var(--fill)] text-[var(--label2)]', className)}>
    {children}
  </span>
)

/* ── Skala tipografi (dipakai di semua halaman) ──────────────────
 * Judul halaman  : t-bold 28/32px      · Judul kartu : t-bold 14px
 * Isi            : 14px (text-sm)      · Keterangan  : 12px (text-xs) redup
 * Label / badge  : 11px t-med          · Angka besar : t-bold 24px (text-2xl)
 */

const flat = (n) => Children.toArray(n).flatMap((c) => (c?.type === Fragment ? flat(c.props.children) : [c]))
/** Halaman tidak punya kepala: judul hanya untuk pembaca layar. Aksi "tambah" menjadi tombol + di tab bar,
 *  aksi lain (ekspor, cetak, ubah) menjadi baris di bagian paling bawah halaman. Letaknya diatur components/Layout.jsx. */
export function PageHeader({ title, actions }) {
  const { slot, setNav } = useContext(ShellCtx) ?? {}
  const list = flat(actions)
  const main = list.find((c) => c.props?.icon === Plus)
  const rest = list.filter((c) => c !== main)
  const label = main ? textOf(main.props.children) : ''
  const run = useRef(null)
  run.current = main?.props.onClick
  useLayoutEffect(() => {
    setNav?.(label ? { label, run: () => run.current?.() } : null)
    return () => setNav?.(null)
  }, [setNav, label])
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      {slot && rest.length > 0 && createPortal(<Group>{rest.map((c) => <Cell key={textOf(c.props.children)} icon={c.props.icon} title={textOf(c.props.children)} onClick={c.props.onClick} disabled={c.props.disabled} chevron={false} />)}</Group>, slot)}
    </>
  )
}

/** Kartu yang bisa dibuka-tutup. Pilihan terakhir diingat per perangkat; di ponsel bisa mulai tertutup. */
const isPhone = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767.98px)').matches
export function useCollapse(id, { defaultOpen = true, phoneOpen = defaultOpen } = {}) {
  const key = `fh-open-${id}`
  const [open, setOpen] = useState(() => {
    try { const v = localStorage.getItem(key); if (v != null) return v === '1' } catch { /* abaikan */ }
    return isPhone() ? phoneOpen : defaultOpen
  })
  const toggle = () => setOpen((o) => { try { localStorage.setItem(key, o ? '0' : '1') } catch { /* abaikan */ } return !o })
  return [open, toggle]
}
/** scroll: untuk halaman pas-layar (desktop): kartu mengisi kolom, isinya yang di-scroll */
export function Collapsible({ id, title, icon, img, tone, right, defaultOpen = true, phoneOpen, className, scroll, children }) {
  const [open, toggle] = useCollapse(id, { defaultOpen, phoneOpen })
  return (
    <Glass className={cx('p-4 md:p-5', scroll ? 'max-md:shrink-0 md:flex md:min-h-0 md:flex-col' : 'shrink-0', className)}>
      {/* urutan tetap: judul · aksi · panah (panah selalu di ujung kanan) */}
      <div className="flex min-h-8 shrink-0 items-center gap-2">
        <button type="button" onClick={toggle} aria-expanded={open} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left">
          <TitleIcon icon={icon} img={img} tone={tone} />
          <span className="t-bold truncate text-[17px] md:text-[15px]">{title}</span>
        </button>
        {right && <div className="card-action">{right}</div>}
        <button type="button" onClick={toggle} aria-expanded={open} aria-label={open ? `Tutup ${title}` : `Buka ${title}`}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-65 transition hover:bg-[var(--fill)]">
          <ChevronDown size={16} aria-hidden="true" className={cx('transition-transform', open && 'rotate-180')} />
        </button>
      </div>
      {open && <div className={cx('mt-3', scroll && 'fit-scroll -mr-1 pr-1 md:flex-1')}>{children}</div>}
    </Glass>
  )
}

/** Judul kartu: ikon dalam kotak kecil berwarna + teks tebal 14px */
export const TitleIcon = ({ icon: Icon, img, tone = 'mint' }) => {
  const src = img || illuOf(Icon)
  if (src) return <img src={src} alt="" aria-hidden="true" className="h-6 w-6 shrink-0" draggable="false" />
  return Icon ? <span className={`tone-${tone} tone-fg flex shrink-0 items-center`}><Icon size={17} strokeWidth={2} aria-hidden="true" /></span> : null
}

export const CardTitle = ({ icon: Icon, img, children, right, tone = 'mint' }) => (
  <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
    <h2 className="t-bold flex min-w-0 items-center gap-2 text-[17px] md:text-[15px]">
      <TitleIcon icon={Icon} img={img} tone={tone} />
      <span className="truncate">{children}</span>
    </h2>
    {right && <div className="card-action">{right}</div>}
  </div>
)

export const Empty = ({ icon: Icon, img, title, text, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
    <div className="relative mb-3">
      {(img || illuOf(Icon)) ? <img src={img || illuOf(Icon)} alt="" aria-hidden="true" className="h-20 w-20" draggable="false" /> : <IconBadge icon={Icon} size={52} tone="mint" />}
    </div>
    <p className="t-bold text-[17px]">{title}</p>
    {text && <p className="mt-1 max-w-xs text-sm text-[var(--label2)]">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)

/** Kolom cari kapsul, seperti di aplikasi iPhone */
export const SearchField = ({ label, value, onChange, className }) => (
  <label className={cx('relative block min-w-0', className)}>
    <span className="sr-only">{label}</span>
    <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--label2)]" />
    <input type="search" enterKeyHint="search" className="h-11 w-full appearance-none rounded-full bg-[var(--fill)] pl-11 pr-11 text-base outline-none placeholder:text-[var(--label2)] focus:ring-2 focus:ring-[var(--solid)] md:h-10 md:text-sm [&::-webkit-search-cancel-button]:hidden" placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
    {value && <button type="button" onClick={(e) => { e.preventDefault(); onChange('') }} aria-label="Hapus pencarian" className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-[var(--label2)]"><X size={17} aria-hidden="true" /></button>}
  </label>
)

/** Input nominal rupiah: ada awalan "Rp" dan titik ribuan otomatis (1.500.000). onChange menerima angka mentah ("1500000"). */
const digitsOf = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? String(Math.round(Math.abs(v))) : '') : String(v ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, ''))
const groupId = (d) => d.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
export function MoneyInput({ value, onChange, className, small, placeholder = '0', ...rest }) {
  const ref = useRef(null)
  const caret = useRef(null)
  const shown = groupId(digitsOf(value))
  useEffect(() => {
    const el = ref.current
    if (caret.current == null || !el || document.activeElement !== el) return
    // letakkan kursor setelah jumlah digit yang sama seperti sebelum diformat ulang
    let n = caret.current, i = 0
    while (i < el.value.length && n > 0) { if (/\d/.test(el.value[i])) n--; i++ }
    el.setSelectionRange(i, i)
    caret.current = null
  }, [shown])
  return (
    <div className="relative">
      <span aria-hidden="true" className={cx('t-med pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#5F7268] dark:text-white/55', small ? 'left-3 text-xs' : 'left-3.5 text-sm')}>Rp</span>
      <input ref={ref} type="text" inputMode="numeric" autoComplete="off" placeholder={placeholder} {...rest}
        className={cx('input tabular-nums', small ? '!pl-9' : '!pl-11', className)} value={shown}
        onChange={(e) => {
          const el = e.target
          caret.current = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, '').length
          onChange?.(digitsOf(el.value))
        }} />
    </div>
  )
}

export function Field({ label, children, className, req, hint }) {
  const [tip, setTip] = useState(false)
  return (
    <label className={cx('block min-w-0', className)}>
      <span className="t-med mb-1.5 flex items-center gap-1 text-[13px] text-[var(--label2)]">
        <span className="truncate">{label}</span>{req && <span className="text-rose" aria-hidden="true">*</span>}
        {/* petunjuk disembunyikan di balik ikon, supaya form tidak penuh teks */}
        {hint && <button type="button" onClick={(e) => { e.preventDefault(); setTip((v) => !v) }} aria-label="Info" aria-expanded={tip} title={typeof hint === 'string' ? hint : undefined}
          className={cx('-my-1 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full transition', tip ? 'text-rose-dark ' : 'opacity-45 hover:opacity-80')}><Info size={13} aria-hidden="true" /></button>}
      </span>
      {children}
      {hint && tip && <span className="mt-1 block text-[11px] leading-snug opacity-65">{hint}</span>}
    </label>
  )
}

/** Sakelar ya/tidak selebar kolom isian: sejajar dengan kolom lain */
export const Toggle = ({ checked, onChange, on = 'Sudah', off = 'Belum', label }) => (
  <div className="input flex !h-[50px] cursor-pointer items-center justify-between gap-3" onClick={(e) => { if (!e.target.closest('[role=switch]')) onChange(!checked) }}>
    <span className="truncate text-base md:text-sm">{checked ? on : off}</span>
    <Switch checked={checked} onChange={onChange} label={label} />
  </div>
)

export const WhoSelect = ({ value, onChange, allowBoth = true }) => (
  <div className="flex gap-1.5 sm:gap-2" role="radiogroup">
    {(allowBoth ? ['p1', 'p2', 'berdua'] : ['p1', 'p2']).map((w) => (
      <button
        type="button" key={w} role="radio" aria-checked={value === w} onClick={() => onChange(w)} title={USERS[w].name}
        className={cx('flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] transition cursor-pointer sm:gap-2 sm:px-3 sm:text-sm', value === w ? 'rose-grad' : 'bg-[var(--field)]')}
      >
        {/* berdua: dua foto saling menumpuk supaya nama tetap muat di ponsel */}
        {w === 'berdua'
          ? <span className="flex shrink-0 -space-x-1.5"><Avatar who="p1" size={18} /><Avatar who="p2" size={18} /></span>
          : <Avatar who={w} size={18} ring={false} />}
        <span className="truncate">{USERS[w].short}</span>
      </button>
    ))}
  </div>
)

export const Modal = ({ open, onClose, title, children, wide, subtitle }) => {
  const ref = useRef(null)
  const drag = useDragControls()
  const phone = usePhone()
  useBack(!!open, onClose)
  useEffect(() => {
    if (!open) return
    // lembar di atas lembar: Escape hanya menutup yang paling atas
    const h = (e) => e.key === 'Escape' && [...document.querySelectorAll('[role=dialog]')].at(-1) === ref.current && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      const dialog = ref.current
      const field = dialog?.querySelector('input:not([type="hidden"]):not([type="file"]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"]')
      // ponsel: papan ketik hanya muncul sendiri untuk isian yang masih kosong, bukan saat mengubah data yang sudah ada
      ;(field && !(phone && field.value) ? field : dialog)?.focus()
    }, 50)
    return () => clearTimeout(timer)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  // Dirender langsung di <body> supaya tidak terpotong / bertumpuk di dalam kartu yang punya transform atau blur
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/35" onClick={onClose} />
          <motion.div
            ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
            className={cx('modal-glass relative max-h-[92vh] w-full overflow-y-auto overscroll-contain scrollbar-thin px-4 pb-6 max-sm:rounded-b-none sm:px-6', wide ? 'sm:max-w-3xl' : 'sm:max-w-xl')}
            initial={phone ? { y: '100%' } : { y: 24, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={phone ? { y: '100%' } : { y: 24, opacity: 0 }} transition={phone ? { duration: 0.42, ease: [0.32, 0.72, 0, 1] } : { type: 'spring', damping: 28, stiffness: 320 }}
            drag={phone ? 'y' : false} dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 1 }}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}
          >
            {/* kepala sheet: pegangan untuk ditarik turun, tutup di kiri, judul di tengah */}
            <div onPointerDown={(e) => { if (phone && !e.target.closest('button')) drag.start(e) }} className="sticky top-0 z-10 -mx-4 mb-3 touch-none bg-[var(--sheet)] px-4 pb-2 pt-2 sm:-mx-6 sm:px-6 sm:pt-4">
              <span className="mx-auto mb-1 block h-[5px] w-9 rounded-full bg-[#78788066] sm:hidden" aria-hidden="true" />
              <div className="grid min-h-11 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
                <button type="button" onClick={onClose} aria-label="Tutup" title="Tutup" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--fill)] active:scale-95"><X size={18} strokeWidth={2.4} aria-hidden="true" /></button>
                <h3 className="t-bold truncate text-center text-[17px] leading-tight">{title}</h3>
              </div>
            </div>
            {subtitle && <p className="-mt-1 mb-4 text-center text-sm leading-snug text-[var(--label2)]">{subtitle}</p>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Dompet terakhir yang dipilih di perangkat ini (bila masih ada) */
export const defaultWallet = (data) => { const id = prefs.get('wed-wallet', ''); return (data?.fin_wallets ?? []).some((w) => w.id === id) ? id : '' }

/** Pilih dompet Keuangan: catatan Pra-nikah ikut tercatat di Arus Kas & saldo dompet (lib/links.js) */
export function WalletSelect({ value, onChange, label = 'Dibayar dari dompet', income, className }) {
  const { data } = useStore()
  const wallets = data?.fin_wallets ?? []
  const hint = !wallets.length ? 'Belum ada dompet. Tambahkan di Keuangan → Dompet & Kantong supaya bisa tercatat otomatis.'
    : value ? (income ? 'Otomatis tercatat sebagai pemasukan di Keuangan.' : 'Otomatis tercatat di Arus Kas Keuangan & saldo dompet berkurang.')
      : 'Pilih dompet supaya otomatis tercatat di Keuangan.'
  return (
    <Field label={label} hint={hint} className={className}>
      <select className="input" value={value ?? ''} disabled={!wallets.length} onChange={(e) => { prefs.set('wed-wallet', e.target.value); onChange(e.target.value) }}>
        <option value="">Tidak dicatat di Keuangan</option>
        {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
    </Field>
  )
}

/** Total otomatis untuk footer form: label kecil + angka besar */
export const TotalSummary = ({ label = 'Total anggaran', value, note, tone }) => (
  <div className="min-w-0" aria-live="polite">
    <span className="block text-[11px] opacity-65">{label}</span>
    <span className="t-bold block truncate text-lg leading-tight tabular-nums">{rupiah(value)}</span>
    {note && <span className={cx('block truncate text-[11px]', tone === 'alert' ? 't-med text-blush-dark' : 'opacity-65')}>{note}</span>}
  </div>
)

/** summary = ringkasan di kiri footer (mis. total otomatis), selalu terlihat karena footer menempel di bawah */
/** Filter orang: Semua · foto 1 · foto 2 · berdua. Satu baris, ikon saja (nama di tooltip & pembaca layar). */
export const WhoFilter = ({ value, onChange, options = ['semua', 'p1', 'p2', 'berdua'] }) => (
  <div className="glass-strong flex shrink-0 items-center gap-0.5 p-1" role="radiogroup" aria-label="Penanggung jawab">
    {options.map((w) => {
      const name = w === 'semua' ? 'Semua' : USERS[w].short
      return (
        <button key={w} type="button" role="radio" aria-checked={value === w} aria-label={name} title={name} onClick={() => onChange(w)}
          className={cx('flex h-8 min-w-9 cursor-pointer items-center justify-center rounded-[10px] px-1.5 transition', value === w ? 'rose-grad' : 'opacity-75 hover:opacity-100')}>
          {w === 'semua' ? <Users size={16} aria-hidden="true" />
            : w === 'berdua' ? <span className="flex -space-x-1.5"><Avatar who="p1" size={20} /><Avatar who="p2" size={20} /></span>
              : <Avatar who={w} size={22} ring={false} />}
        </button>
      )
    })}
  </div>
)

export const FormActions = ({ onCancel, onDelete, submitLabel = 'Simpan', summary }) => (
  // -bottom-6: modal punya padding bawah 24px; sticky dihitung dari tepi konten, jadi tanpa ini footer naik menutupi isi form
  <div className="sticky -bottom-6 z-10 -mx-4 -mb-6 mt-2 flex items-center gap-2 bg-[var(--sheet)] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:col-span-full sm:-mx-6 sm:px-6 sm:pb-5">
    {onDelete && <Button type="button" variant="ghost" icon={Trash2} onClick={onDelete} className="!h-[50px] text-blush-dark sm:!h-11">Hapus</Button>}
    {summary && !onDelete && <div className="min-w-0 max-w-[55%] flex-1">{summary}</div>}
    <Button type="button" variant="ghost" onClick={onCancel} className="ml-auto !h-11 max-sm:hidden">Batal</Button>
    {/* ponsel: satu tombol lebar di bawah, batal lewat tombol tutup / tarik turun */}
    <Button type="submit" className="!h-[50px] max-sm:flex-1 sm:!h-11">{submitLabel}</Button>
  </div>
)

/** Pemberitahuan singkat: kapsul hitam yang turun dari atas layar, seperti Dynamic Island */
export const Toasts = () => {
  const { toasts } = useStore()
  const icons = { success: CheckCircle2, info: Info, delete: Trash2, warn: AlertTriangle }
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+10px)] z-[95] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const I = icons[t.kind] ?? CheckCircle2
          return (
            <motion.div key={t.id} layout initial={{ y: -40, opacity: 0, scale: 0.6 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full bg-black py-3 pl-4 pr-5 text-white shadow-[0_12px_32px_-8px_rgba(0,0,0,.45)] dark:ring-1 dark:ring-white/15">
              <I size={20} aria-hidden="true" className={cx('shrink-0', t.kind === 'warn' || t.kind === 'delete' ? 'text-[#FF7A80]' : 'text-[#62CFA3]')} />
              <span className="text-[15px] leading-snug">{t.message}</span>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

/* Kelopak bunga & confetti jatuh */
export const Confetti = () => {
  const { confetti } = useStore()
  const colors = ['#00B548', '#FFC21A', '#8FE8AE', '#00883A']
  return (
    <AnimatePresence>
      {confetti > 0 && (
        <motion.div key={confetti} className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {Array.from({ length: 46 }).map((_, i) => {
            const left = Math.random() * 100
            const dur = 2.4 + Math.random() * 1.8
            const petal = i % 2 === 0
            return (
              <motion.span key={i} className="absolute top-0 block"
                style={{ left: `${left}%`, width: petal ? 14 : 8, height: petal ? 18 : 8, background: colors[i % colors.length], borderRadius: petal ? '80% 0 80% 0' : 2, opacity: 0.9 }}
                initial={{ y: -40, rotate: 0, x: 0 }}
                animate={{ y: '105vh', rotate: 360 + Math.random() * 360, x: (Math.random() - 0.5) * 160 }}
                transition={{ duration: dur, delay: Math.random() * 0.5, ease: 'easeIn' }}
              />
            )
          })}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export const ProgressBar = ({ value, color = 'var(--ac)', over }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--fill)]" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <motion.div className="h-full rounded-full" style={{ background: over ? '#C9303E' : color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, value)}%` }} transition={{ duration: 0.8 }} />
  </div>
)

export const Stars = ({ value, onChange, size = 16 }) => (
  <div className="flex gap-0.5" role={onChange ? 'radiogroup' : undefined} aria-label={`Rating ${value} dari 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} aria-label={`${n} bintang`}
        className={cx('leading-none', onChange && 'cursor-pointer')} style={{ fontSize: size, color: n <= value ? 'var(--ac)' : 'rgba(150,140,140,0.35)' }}>★</button>
    ))}
  </div>
)

export const ApprovalBadge = ({ item, onApprove }) => {
  const { user } = useStore()
  if (!item.needsApproval) return null
  const ap = item.approvals ?? {}
  const both = ap.p1 && ap.p2
  const count = (ap.p1 ? 1 : 0) + (ap.p2 ? 1 : 0)
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Pill color={both ? 'var(--ac)' : '#6B6B70'}>{both ? 'Disetujui berdua' : `Persetujuan ${count}/2`}</Pill>
      {onApprove && !ap[user] && (
        <button onClick={onApprove} className="t-med inline-flex h-5 items-center rounded-full bg-[var(--solid)] px-2.5 text-[11px] text-white transition cursor-pointer">Setujui</button>
      )}
    </span>
  )
}

/** Pengalih bahasa: ikon saja, pilih bahasa lewat menu kecil */
export function LangSwitch({ className, up }) {
  const [lang, setLang] = useLang()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const k = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h); window.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); window.removeEventListener('keydown', k) }
  }, [open])
  return (
    <div ref={ref} className={cx('relative shrink-0', className)}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Bahasa / Language" title="Bahasa / Language" aria-expanded={open} aria-haspopup="menu"
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition hover:bg-[var(--fill)]">
        <Globe size={17} strokeWidth={1.7} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className={cx('absolute z-50 w-56 rounded-2xl bg-[var(--card)] p-1.5 shadow-[0_18px_48px_-12px_rgba(0,0,0,.35)]', up ? 'bottom-11 left-0' : 'right-0 top-11')}>
            {LANGS.map((l) => (
              <button key={l.id} type="button" role="menuitemradio" aria-checked={lang === l.id} onClick={() => { setLang(l.id); setOpen(false) }}
                className={cx('flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition', lang === l.id ? 'bg-[var(--solid)]/12 text-rose-dark' : 'hover:bg-[var(--fill)]')}>
                <span translate="no" className="t-bold w-6 text-[11px]">{l.label}</span>
                <span translate="no" className="flex-1 whitespace-nowrap">{l.name}</span>
                {lang === l.id && <CheckCircle2 size={15} aria-hidden="true" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
