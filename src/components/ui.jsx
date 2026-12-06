import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, Trash2, X, AlertTriangle, Globe, ChevronDown } from 'lucide-react'
import { illuOf } from '../data/illus'
import { LANGS, useLang } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/store'
import { USERS } from '../data/constants'
import { cx, rupiah } from '../lib/utils'
import { prefs } from '../store/adapter'

export const Glass = ({ as: Tag = 'div', className, hover, strong, children, ...p }) => (
  <Tag className={cx(strong ? 'glass-strong' : 'glass', hover && 'glass-hover', className)} {...p}>{children}</Tag>
)

export const IconBadge = ({ icon: Icon, size = 40, className, tone = 'pink', color }) => (
  <span
    className={cx('inline-flex shrink-0 items-center justify-center rounded-full', !color && `tone-${tone} tone-bg tone-fg`, className)}
    style={{ width: size, height: size, ...(color ? { background: color + '22', color } : {}) }}
    aria-hidden="true"
  >
    <Icon size={size * 0.5} strokeWidth={1.7} />
  </span>
)

export const Button = ({ variant = 'primary', className, children, icon: Icon, size = 'md', ...p }) => (
  <button
    className={cx(
      'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl t-med transition-all duration-300 disabled:opacity-50 cursor-pointer',
      size === 'sm' ? 'h-8 px-3 text-xs sm:h-9 sm:px-3.5' : 'h-9 px-3.5 text-[13px] sm:h-10 sm:px-4 sm:text-sm',
      variant === 'primary' && 'bg-[#22865F] text-white shadow-[0_10px_22px_-12px_rgba(34,134,95,0.9)] hover:brightness-110 active:brightness-95',
      variant === 'ghost' && 'glass-strong text-rose-dark hover:border-rose/40 hover:bg-rose/5',
      variant === 'danger' && 'bg-red-500/85 text-white hover:bg-red-500',
      className,
    )}
    {...p}
  >
    {Icon && <Icon size={16} strokeWidth={1.8} aria-hidden="true" />}
    {children}
  </button>
)

export const IconButton = ({ icon: Icon, label, className, ...p }) => (
  <button aria-label={label} title={label} className={cx('inline-flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white/40 dark:hover:bg-white/10 cursor-pointer', className)} {...p}>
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
  if (u.photo) return <img src={u.photo} alt="" title={u.name} className={cx('shrink-0 rounded-full object-cover', ring && 'ring-2 ring-white dark:ring-white/20')} style={{ width: size, height: size }} />
  return (
    <span
      title={u.name}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full text-white t-bold leading-none', ring && 'ring-2 ring-white dark:ring-white/20')}
      style={{ width: size, height: size, fontSize: size * 0.42, background: u.color }}
    >
      {u.initial}
    </span>
  )
}

export const Pill = ({ children, color = '#D95F6B', className }) => (
  <span className={cx('inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11px] leading-none t-med', className)} style={{ background: color + '1F', color }}>
    {children}
  </span>
)

/* ── Skala tipografi (dipakai di semua halaman) ──────────────────
 * Judul halaman  : t-bold 28/32px      · Judul kartu : t-bold 14px
 * Isi            : 14px (text-sm)      · Keterangan  : 12px (text-xs) redup
 * Label / badge  : 11px t-med          · Angka besar : t-bold 24px (text-2xl)
 */

/** Label info bulat 1 baris */
export const InfoLabel = ({ icon: Icon, tone = 'green', children, className }) => (
  <span className={cx('t-med inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs',
    tone === 'pink' ? 'bg-rose/12 text-rose-dark' : tone === 'peach' ? 'bg-[#FFD3B6]/45 text-[#B5653A] dark:bg-[#FFD3B6]/15 dark:text-[#FFD3B6]' : 'bg-[#62BE9A]/12 text-[#3E9C78]', className)}>
    {Icon && <Icon size={14} className="shrink-0" aria-hidden="true" />}
    <span className="truncate">{children}</span>
  </span>
)

/** Kepala halaman: ikon pink diam, judul 1 baris, keterangan sebagai label info */
export const PageHeader = ({ icon: Icon, img, title, subtitle, actions, info }) => (
  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
    <div className="flex min-w-[min(100%,16rem)] flex-1 items-center gap-3 max-sm:basis-full">
      {(img || illuOf(Icon))
        ? <img src={img || illuOf(Icon)} alt="" aria-hidden="true" className="h-9 w-9 shrink-0 md:h-12 md:w-12" draggable="false" />
        : Icon && <Icon size={28} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-rose-dark" />}
      <div className="min-w-0">
        <h1 className="t-bold truncate text-xl leading-tight sm:text-[28px] md:text-[32px]">{title}</h1>
        {(subtitle || info) && (
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2 md:mt-1.5">
            {subtitle && <InfoLabel>{subtitle}</InfoLabel>}
            {info}
          </div>
        )}
      </div>
    </div>
    {/* ponsel: tombol selalu di bawah judul, lebar penuh dan sama besar */}
    {actions && <div className="flex shrink-0 flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:min-w-[calc(50%-0.25rem)] max-sm:[&>*]:flex-1 max-sm:[&>div>button]:w-full">{actions}</div>}
  </div>
)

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
      <div className="flex min-h-8 shrink-0 items-center gap-3">
        <button type="button" onClick={toggle} aria-expanded={open} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left">
          <TitleIcon icon={icon} img={img} tone={tone} />
          <span className="t-bold truncate text-sm">{title}</span>
          <ChevronDown size={16} aria-hidden="true" className={cx('ml-auto shrink-0 opacity-50 transition-transform', open && 'rotate-180')} />
        </button>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      {open && <div className={cx('mt-3', scroll && 'fit-scroll -mr-1 pr-1 md:flex-1')}>{children}</div>}
    </Glass>
  )
}

/** Judul kartu: ikon dalam kotak kecil berwarna + teks tebal 14px */
export const TitleIcon = ({ icon: Icon, img, tone = 'pink' }) => {
  const src = img || illuOf(Icon)
  if (src) return <img src={src} alt="" aria-hidden="true" className="h-6 w-6 shrink-0" draggable="false" />
  return Icon ? <span className={`tone-${tone} tone-fg flex shrink-0 items-center`}><Icon size={17} strokeWidth={2} aria-hidden="true" /></span> : null
}

export const CardTitle = ({ icon: Icon, img, children, right, tone = 'pink' }) => (
  <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
    <h2 className="t-bold flex min-w-0 items-center gap-2 text-sm">
      <TitleIcon icon={Icon} img={img} tone={tone} />
      <span className="truncate">{children}</span>
    </h2>
    {right && <div className="shrink-0">{right}</div>}
  </div>
)

export const Empty = ({ icon: Icon, img, title, text, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
    <div className="relative mb-3">
      {(img || illuOf(Icon)) ? <img src={img || illuOf(Icon)} alt="" aria-hidden="true" className="h-16 w-16" draggable="false" /> : <IconBadge icon={Icon} size={52} tone="pink" />}
    </div>
    <p className="t-bold text-sm">{title}</p>
    {text && <p className="mt-1 max-w-xs text-xs opacity-65">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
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

export const Field = ({ label, children, className, req, hint }) => (
  <label className={cx('block min-w-0', className)}>
    <span className="t-med mb-1.5 flex items-center gap-1 text-xs text-[#4F6159] dark:text-white/70">{label}{req && <span className="text-rose" aria-hidden="true">*</span>}</span>
    {children}
    {hint && <span className="mt-1 block text-[11px] opacity-55">{hint}</span>}
  </label>
)

/** Sakelar ya/tidak berbentuk kolom input — sejajar dengan kolom lain */
export const Toggle = ({ checked, onChange, on = 'Sudah', off = 'Belum', label }) => (
  <button type="button" role="switch" aria-checked={!!checked} aria-label={label} onClick={() => onChange(!checked)}
    className={cx('input flex !h-11 cursor-pointer items-center justify-between gap-3 text-left transition', checked && '!border-[#62BE9A]/60 !bg-[#62BE9A]/8')}>
    <span className={cx('t-med truncate text-sm', checked ? 'text-[#3E9C78]' : 'opacity-60')}>{checked ? on : off}</span>
    <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-[#62BE9A]' : 'bg-charcoal/15 dark:bg-white/20')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </span>
  </button>
)

export const WhoSelect = ({ value, onChange, allowBoth = true }) => (
  <div className="flex gap-2" role="radiogroup">
    {(allowBoth ? ['p1', 'p2', 'berdua'] : ['p1', 'p2']).map((w) => (
      <button
        type="button" key={w} role="radio" aria-checked={value === w} onClick={() => onChange(w)}
        className={cx('flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm transition cursor-pointer', value === w ? 'rose-grad' : 'glass-strong')}
      >
        <Avatar who={w} size={20} ring={false} /> <span className="truncate">{USERS[w].short}</span>
      </button>
    ))}
  </div>
)

export const Modal = ({ open, onClose, title, children, wide, img, icon, subtitle }) => {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      const dialog = ref.current
      const field = dialog?.querySelector('input:not([type="hidden"]):not([type="file"]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"]')
      ;(field ?? dialog)?.focus()
    }, 50)
    return () => clearTimeout(timer)
  }, [open])
  // Dirender langsung di <body> supaya tidak terpotong / bertumpuk di dalam kartu yang punya transform atau blur
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-charcoal/30 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
            className={cx('modal-glass relative max-h-[90vh] w-full overflow-y-auto scrollbar-thin px-6 pb-6 rounded-b-none sm:rounded-b-[20px]', wide ? 'sm:max-w-3xl' : 'sm:max-w-xl')}
            initial={{ y: 40, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 300 }}
          >
            <div className="sticky top-0 z-10 -mx-6 mb-5 flex items-center gap-3 border-b border-charcoal/[0.06] bg-white px-6 py-4 dark:border-white/10 dark:bg-[#141417]">
              {(img || illuOf(icon)) && <img src={img || illuOf(icon)} alt="" aria-hidden="true" className="h-10 w-10 shrink-0" draggable="false" />}
              <div className="min-w-0 flex-1">
                <h3 className="t-bold truncate text-lg leading-tight">{title}</h3>
                {subtitle && <p className="mt-0.5 truncate text-xs opacity-60">{subtitle}</p>}
              </div>
              <IconButton icon={X} label="Tutup" onClick={onClose} />
            </div>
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
    <span className="block text-[11px] opacity-60">{label}</span>
    <span className="t-bold block truncate text-lg leading-tight tabular-nums text-rose-dark">{rupiah(value)}</span>
    {note && <span className={cx('block truncate text-[11px]', tone === 'alert' ? 't-med text-blush-dark' : 'opacity-60')}>{note}</span>}
  </div>
)

/** summary = ringkasan di kiri footer (mis. total otomatis), selalu terlihat karena footer menempel di bawah */
export const FormActions = ({ onCancel, onDelete, submitLabel = 'Simpan', summary }) => (
  // -bottom-6: modal punya padding bawah 24px; sticky dihitung dari tepi konten, jadi tanpa ini footer naik menutupi isi form
  <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 mt-2 flex items-center justify-between gap-2 border-t border-charcoal/[0.06] bg-white px-6 py-4 dark:border-white/10 dark:bg-[#141417] sm:col-span-full">
    {onDelete ? <Button type="button" variant="ghost" icon={Trash2} onClick={onDelete} className="text-red-600 dark:text-red-300">Hapus</Button> : summary ? <div className="min-w-0">{summary}</div> : <span />}
    <div className="flex shrink-0 gap-2">
      <Button type="button" variant="ghost" onClick={onCancel}>Batal</Button>
      <Button type="submit">{submitLabel}</Button>
    </div>
  </div>
)

export const Toasts = () => {
  const { toasts } = useStore()
  const icons = { success: CheckCircle2, info: Info, delete: Trash2, warn: AlertTriangle }
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const I = icons[t.kind] ?? CheckCircle2
          return (
            <motion.div key={t.id} layout initial={{ y: 16, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 16, opacity: 0 }}
              className="modal-glass pointer-events-auto flex items-center gap-3 px-4 py-3 shadow-xl">
              <IconBadge icon={I} size={28} tone={t.kind === 'delete' ? 'pink' : t.kind === 'warn' ? 'butter' : 'mint'} />
              <span className="text-sm">{t.message}</span>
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
  const colors = ['#FFAAA5', '#FFAAA5', '#FFAAA5', '#FFAAA5', '#FFAAA5', '#FFAAA5']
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

export const ProgressBar = ({ value, color = '#2FA37A', over }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-rose/12 dark:bg-white/10" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <motion.div className="h-full rounded-full" style={{ background: over ? '#B0243F' : color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, value)}%` }} transition={{ duration: 0.8 }} />
  </div>
)

export const Stars = ({ value, onChange, size = 16 }) => (
  <div className="flex gap-0.5" role={onChange ? 'radiogroup' : undefined} aria-label={`Rating ${value} dari 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} aria-label={`${n} bintang`}
        className={cx('leading-none', onChange && 'cursor-pointer')} style={{ fontSize: size, color: n <= value ? '#FF8B94' : 'rgba(150,140,140,0.35)' }}>★</button>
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
      <Pill color={both ? '#3E9C78' : '#D95F6B'}>{both ? 'Disetujui berdua' : `Persetujuan ${count}/2`}</Pill>
      {onApprove && !ap[user] && (
        <button onClick={onApprove} className="t-med inline-flex h-5 items-center rounded-full border border-rose/40 px-2 text-[11px] text-rose-dark transition hover:bg-rose hover:text-white cursor-pointer">Setujui</button>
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
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition hover:bg-charcoal/5 dark:hover:bg-white/10">
        <Globe size={17} strokeWidth={1.7} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className={cx('absolute z-50 w-56 rounded-2xl border border-charcoal/[0.06] bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(60,30,40,0.35)] dark:border-white/10 dark:bg-[#141417]', up ? 'bottom-11 left-0' : 'right-0 top-11')}>
            {LANGS.map((l) => (
              <button key={l.id} type="button" role="menuitemradio" aria-checked={lang === l.id} onClick={() => { setLang(l.id); setOpen(false) }}
                className={cx('flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition', lang === l.id ? 'bg-[#62BE9A]/12 text-[#3E9C78]' : 'hover:bg-charcoal/5 dark:hover:bg-white/10')}>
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
