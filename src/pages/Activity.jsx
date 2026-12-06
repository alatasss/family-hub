import { useState } from 'react'
import { STILL } from '../assets/icons/still'
import { motion } from 'framer-motion'
import { Activity, Inbox, Check } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Avatar, Empty, CardTitle, ApprovalBadge } from '../components/ui'
import { USERS } from '../data/constants'
import { timeAgo, cx } from '../lib/utils'
import { useTaskActions } from '../lib/useTaskActions'

export default function ActivityPage() {
  const { data } = useStore()
  const { approve } = useTaskActions()
  const [who, setWho] = useState('semua')
  const list = data.activity.filter((a) => who === 'semua' || a.user === who)
  const pending = data.tasks.filter((t) => t.needsApproval)

  return (
    <div className="fit flex flex-col gap-4">
      <PageHeader img={STILL.aktivitas} icon={Activity} title="Aktivitas & Persetujuan" subtitle="Siapa melakukan apa, dan keputusan yang perlu disepakati berdua" />
      <div className="fit-fill grid gap-4 md:grid-cols-5">
        <Glass className="flex min-h-0 flex-col p-4 md:col-span-3 md:p-5">
          <CardTitle icon={Activity} right={
            <div className="flex gap-1">{['semua', 'p1', 'p2'].map((w) => <button key={w} onClick={() => setWho(w)} className={cx('t-med rounded-full px-3 py-1.5 text-xs cursor-pointer', who === w ? 'rose-grad' : 'glass-strong')}>{w === 'semua' ? 'Semua' : USERS[w].short}</button>)}</div>
          }>Feed Aktivitas</CardTitle>
          {list.length === 0 ? <Empty icon={Inbox} title="Belum ada aktivitas" /> : (
            <ol className="fit-scroll relative flex-1 space-y-2.5 pr-1 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-rose/25">
              {list.map((a, i) => (
                <motion.li key={a.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} className="relative flex gap-3">
                  <Avatar who={a.user} size={28} />
                  <div className="glass-strong min-w-0 flex-1 px-3 py-2">
                    <p className="text-sm"><span className="t-med">{USERS[a.user]?.short}</span> {a.text}</p>
                    <p className="text-[11px] opacity-55">{timeAgo(a.at)}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          )}
        </Glass>
        <Glass className="flex min-h-0 flex-col p-4 md:col-span-2 md:p-5">
          <CardTitle icon={Check}>Butuh Persetujuan Berdua</CardTitle>
          {pending.length === 0 ? <Empty icon={Check} title="Tidak ada keputusan tertunda" text="Tandai tugas penting dengan “Butuh persetujuan berdua” di Checklist." /> : (
            <ul className="fit-scroll flex-1 space-y-2 pr-1">
              {pending.map((t) => (
                <li key={t.id} className="glass-strong p-3">
                  <p className="t-med text-sm">{t.title}</p>
                  <div className="mt-2"><ApprovalBadge item={t} onApprove={() => approve('tasks', t)} /></div>
                </li>
              ))}
            </ul>
          )}
        </Glass>
      </div>
    </div>
  )
}
