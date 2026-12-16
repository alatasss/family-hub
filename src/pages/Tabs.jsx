/* Tiga tab selain Beranda: Modul (semua modul), Agenda (semua tanggal), dan Akun (profil, anggota, tampilan, data, keluar). */
import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Search, BarChart3, Inbox, Moon, Globe, Music, Bell, Download, RotateCcw, Heart, LogOut, Users, House, ShieldCheck, Database, Share, SquarePlus, Check } from 'lucide-react'
import { useStore } from '../store/store'
import { PageHeader, Avatar, Modal } from '../components/ui'
import { Section, Group, Cell, Switch } from '../components/ios'
import { MiniMonth, byDate, monthStart, monthEnd } from '../components/Agenda'
import { useReviews, useInbox, openReviewCenter } from '../components/Review'
import { AgendaRow, whenLabel } from './World'
import { AccountSheets } from './Setup'
import { approvalCfg } from '../lib/approval'
import { MODULES } from '../data/modules'
import { APP_NAME } from '../data/constants'
import { getAgenda, getReminders } from '../lib/collections'
import { PREMARITAL_LISTS } from '../lib/premarital'
import { notifyState, enableNotify, disableNotify } from '../lib/notify'
import { MusicButton, useMusic } from '../lib/music'
import { LANGS, locale, useLang } from '../lib/i18n'
import { install, isIOS, usePwa } from '../lib/pwa'
import { isoDay, cx } from '../lib/utils'
import { IMG } from '../data/illus'

const useAllowed = () => { const { me } = useStore(); return me?.member ? MODULES.filter((m) => me.modules.includes(m.id)) : MODULES }

/* ── Modul ────────────────────────────────────────────────────── */
export function ModulesPage({ onEnter, onSearch }) {
  const { data } = useStore()
  const reduce = useReducedMotion()
  const allowed = useAllowed()
  const upcoming = useMemo(() => getReminders(data, { days: 30, modules: allowed.map((m) => m.id) }), [data]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Modul" />
      <button type="button" onClick={onSearch} className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-full bg-[var(--fill)] px-4 text-left text-base text-[var(--label2)] md:hidden"><Search size={18} aria-hidden="true" />Cari di semua modul</button>
      <div className="mt-3 grid grid-cols-2 gap-3 pb-4 sm:grid-cols-3 lg:grid-cols-4">
        {allowed.map((m, i) => {
          const count = (m.id === 'premarital' ? PREMARITAL_LISTS : m.cols ?? []).reduce((n, c) => n + (data[c]?.length ?? 0), 0)
          const next = upcoming.find((r) => r.module === m.id)
          return (
            <motion.button key={m.id} type="button" onClick={() => onEnter(m.id)} whileTap={reduce ? undefined : { scale: 0.96 }}
              initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.025, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="group flex min-h-[148px] min-w-0 cursor-pointer flex-col rounded-[24px] bg-[var(--card)] p-4 text-left">
              <img src={m.icon} alt="" className="h-14 w-14 group-hover:hidden" draggable="false" /><img src={m.icon} alt="" loading="lazy" className="hidden h-14 w-14 group-hover:block" draggable="false" />
              <span className="t-bold mt-auto block truncate pt-3 text-[17px]">{m.name}</span>
              {next ? <span className={cx('block truncate text-[13px]', next.overdue ? 't-med text-blush-dark' : 'text-rose-dark')}>{whenLabel(next.when)}</span>
                : <span className="block truncate text-[13px] text-[var(--label2)]">{count ? `${count} catatan` : 'Belum ada isi'}</span>}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

/* ── Agenda ───────────────────────────────────────────────────── */
export function AgendaPage({ onEnter }) {
  const { data } = useStore()
  const ids = useAllowed().map((m) => m.id)
  const [month, setMonth] = useState(() => monthStart(new Date()))
  const [day, setDay] = useState(null)
  const items = useMemo(() => getAgenda(data, { from: isoDay(monthStart(month)), to: isoDay(monthEnd(month)), modules: ids }), [data, month, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const days = useMemo(() => byDate(items), [items])
  const late = useMemo(() => getReminders(data, { days: 0, modules: ids }).filter((r) => r.overdue), [data, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const today = isoDay(new Date())
  const current = today.slice(0, 7) === isoDay(month).slice(0, 7)
  const groups = Object.entries(day ? { [day]: days[day] ?? [] } : days).filter(([d]) => day || !current || d >= today)
  const heading = (d) => (d === today ? 'Hari ini' : new Date(`${d}T00:00`).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }))
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Agenda" />
      <div className="grid items-start gap-6 pb-4 md:grid-cols-[340px_minmax(0,1fr)]">
        <div className="rounded-[24px] bg-[var(--card)] p-4 md:sticky md:top-0">
          <MiniMonth size="lg" month={month} days={days} selected={day} onSelect={(d) => setDay(day === d ? null : d)} onNav={(n) => { setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1)); setDay(null) }} />
        </div>
        <div className="grid gap-6">
          {late.length > 0 && !day && current && <Section title={`Terlewat · ${late.length}`}><Group>{late.map((r) => <AgendaRow key={r.col + r.id + r.when} r={r} onOpen={() => onEnter(r.module, r.page ?? r.col)} />)}</Group></Section>}
          {groups.map(([d, list]) => (
            <Section key={d} title={heading(d)}>
              <Group>{list.length ? list.map((r) => <AgendaRow key={r.col + r.id + r.when} r={r} onOpen={() => onEnter(r.module, r.page ?? r.col)} />) : <Cell title="Tidak ada agenda di tanggal ini." />}</Group>
            </Section>
          ))}
          {!groups.length && <div className="rounded-[24px] bg-[var(--card)] px-6 py-10 text-center"><img src={IMG.calendar} alt="" className="mx-auto h-20 w-20" /><p className="t-bold mt-3 text-[17px]">Bulan ini masih lowong</p><p className="mt-1 text-sm text-[var(--label2)]">Tanggal dari semua modul otomatis muncul di sini.</p></div>}
        </div>
      </div>
    </div>
  )
}

/* ── Akun ─────────────────────────────────────────────────────── */
/** Cara memasang di iPhone: Safari tidak punya tombol pasang, jadi ditunjukkan langkahnya */
const InstallSteps = () => (
  <ol className="ios-group mb-2">
    {[[Share, 'Ketuk tombol Bagikan di bawah layar Safari'], [SquarePlus, 'Pilih “Tambah ke Layar Utama”'], [Check, 'Ketuk “Tambah”']].map(([icon, text]) => <li key={text}><Cell icon={icon} title={<span className="whitespace-normal">{text}</span>} /></li>)}
  </ol>
)

export function AccountPage({ onReports, onReplay, onLetter }) {
  const { me, data, session, roster, signOut, theme, toggleTheme } = useStore()
  const parent = !me?.member
  const { toReview } = useReviews()
  const news = useInbox()
  const [lang, setLang] = useLang()
  const music = useMusic()
  const { canInstall, installed } = usePwa()
  const [notif, setNotif] = useState(() => notifyState())
  const [sheet, setSheet] = useState(null)
  const family = data.settings.familyName?.trim() || APP_NAME
  const partnerIn = (list) => list.some((x) => x.profile === 'p2')
  const approval = approvalCfg(data.settings)
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Akun" />
      <div className="grid gap-6 pb-4">
        <button type="button" onClick={() => setSheet('profile')} aria-label="Profil saya" className="flex w-full cursor-pointer flex-col items-center rounded-[26px] bg-[var(--card)] px-4 pb-5 pt-6 text-center transition active:scale-[.98]">
          <Avatar who={me.id} size={88} ring={false} />
          <span translate="no" className="t-bold mt-3 block max-w-full truncate text-[26px] leading-tight">{me.name}</span>
          <span className="mt-0.5 block max-w-full truncate text-[15px] text-[var(--label2)]"><span>{me.role}</span> · <span translate="no">{family}</span></span>
          <span translate="no" className="block max-w-full truncate text-[13px] text-[var(--label2)]">{session?.email}</span>
        </button>

        <Group>
          <Cell icon={Users} title="Anggota keluarga" sub={parent && !partnerIn(roster.members) && (partnerIn(roster.invites) ? 'Menunggu pasangan bergabung' : 'Pasangan belum diundang')} value={data.members.length + (partnerIn(roster.members) ? 2 : 1)} onClick={() => setSheet('members')} />
          {parent && <Cell icon={House} title="Keluarga" value={<span translate="no">{family}</span>} onClick={() => setSheet('family')} />}
          {parent && <Cell icon={ShieldCheck} title="Aturan persetujuan" value={approval.enabled ? 'Aktif' : 'Mati'} onClick={() => setSheet('approval')} />}
        </Group>

        <Group>
          <Cell icon={Inbox} title="Kabar & persetujuan" onClick={() => openReviewCenter(toReview.length ? 'review' : 'news')}
            right={news > 0 && <span className="t-bold flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-sun px-1.5 text-[13px] text-[#2A1E00]">{news}</span>} />
          <Cell icon={BarChart3} title="Laporan & ulasan" onClick={() => onReports()} />
        </Group>

        <Group>
          <Cell icon={Moon} title="Mode gelap" right={<Switch checked={theme === 'dark'} onChange={toggleTheme} label="Mode gelap" />} />
          {notif !== 'unsupported' && <Cell icon={Bell} title="Notifikasi" sub={notif === 'denied' ? 'Diblokir di pengaturan browser' : 'Tagihan, tenggat & acara'}
            right={notif !== 'denied' && <Switch checked={notif === 'on'} onChange={async (on) => setNotif(on ? await enableNotify() : disableNotify())} label="Notifikasi" />} />}
          <Cell icon={Globe} title="Bahasa" right={(
            <span role="tablist" aria-label="Bahasa / Language" className="flex">{LANGS.map((l) => <button key={l.id} type="button" role="tab" aria-selected={lang === l.id} aria-label={l.name} translate="no" onClick={() => setLang(l.id)} className="t-med h-7 cursor-pointer px-3 text-[13px]">{l.label}</button>)}</span>
          )} />
          {music && <Cell icon={Music} title="Lagu" sub={<span translate="no">{music.song.title}</span>} right={<MusicButton className="bg-[var(--fill)]" />} />}
        </Group>

        <Group>
          {!installed && (canInstall || isIOS()) && <Cell icon={Download} title="Pasang di layar utama" onClick={canInstall ? install : () => setSheet('install')} />}
          <Cell icon={Heart} title="Surat untuk pasangan" onClick={onLetter} />
          <Cell icon={RotateCcw} title="Putar ulang perkenalan" onClick={onReplay} />
          {parent && <Cell icon={Database} title="Cadangan & data" onClick={() => setSheet('data')} />}
        </Group>

        <Group><Cell icon={LogOut} danger title="Keluar" onClick={signOut} /></Group>
      </div>
      <AccountSheets sheet={sheet} onClose={() => setSheet(null)} />
      <Modal open={sheet === 'install'} onClose={() => setSheet(null)} title="Pasang di layar utama"><InstallSteps /></Modal>
    </div>
  )
}
