/* Kartu sorotan: satu kabar pada satu waktu, dengan gambar 3D yang sesuai isinya. Bisa digeser. */
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ART } from '../data/illus'
import { cx } from '../lib/utils'

const PIC = { wedding: ART.premarital, hello: ART.lamaran, letter: ART.inbox, done: ART.checklist, bell: ART.bell, bill: ART.bills, receipt: ART.bills, clock: ART.rundown, home: ART.home, orbit: ART.goals }

/** items: { id, shape, kicker, title, sub, cta, onClick, alert, tx } (tx = judul dari data pengguna, tidak diterjemahkan) */
export function DuetWidget({ items, className }) {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const hold = useRef(0)
  const n = items.length
  const cur = items[i % n]
  const go = (k, d) => { hold.current = Date.now() + 15000; setDir(d); setI((k + n) % n) }
  useEffect(() => {
    if (n < 2 || reduce) return
    const t = setInterval(() => { if (document.visibilityState === 'visible' && Date.now() > hold.current) { setDir(1); setI((x) => (x + 1) % n) } }, 6500)
    return () => clearInterval(t)
  }, [n, reduce])
  return (
    <section aria-label="Sorotan" className={cx('card relative overflow-hidden', className)} style={{ backgroundImage: 'radial-gradient(220px 130px at 0 0, var(--wash), transparent), radial-gradient(240px 150px at 100% 100%, var(--wash), transparent)' }} onFocus={() => { hold.current = Date.now() + 15000 }}>
      <motion.div className="touch-pan-y" drag={n > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.12}
        onDragEnd={(_, e) => { if (Math.abs(e.offset.x) > 40) go(i + (e.offset.x < 0 ? 1 : -1), e.offset.x < 0 ? 1 : -1) }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={cur.id} className="flex min-h-[148px] items-center gap-3 p-4" initial={{ opacity: 0, x: reduce ? 0 : 24 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : -16 * dir, transition: { duration: 0.14 } }} transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}>
            <div className="min-w-0 flex-1">
              <p className={cx('t-med text-[12px]', cur.alert ? 'text-sun-dark' : 'text-rose-dark')}>{cur.kicker}</p>
              <p translate={cur.tx ? 'no' : undefined} className="t-bold mt-0.5 line-clamp-2 text-[22px] leading-[1.2]">{cur.title}</p>
              {cur.sub && <p className="mt-1 text-[13px] leading-snug text-[var(--label2)]">{cur.sub}</p>}
              {cur.cta && <button type="button" onClick={cur.onClick} className="t-bold mt-3 h-9 cursor-pointer rounded-full bg-[var(--solid)] px-4 text-[13px] text-white transition active:scale-95">{cur.cta}</button>}
            </div>
            <img src={PIC[cur.shape] ?? ART.premarital} alt="" draggable="false" className="sway h-[92px] w-[92px] shrink-0 drop-shadow-[0_6px_6px_rgba(16,40,24,.16)]" />
          </motion.div>
        </AnimatePresence>
      </motion.div>
      {n > 1 && (
        <div className="absolute bottom-1.5 right-0 flex w-[124px] justify-center">
          {items.map((x, k) => (
            <button key={x.id} type="button" aria-label={`Sorotan ${k + 1} dari ${n}`} aria-current={k === i % n} onClick={() => go(k, k > i ? 1 : -1)} className="relative cursor-pointer px-[3px] py-1 after:absolute after:-inset-y-2 after:inset-x-0">
              <i className={cx('block h-1 w-1 rounded-full transition-colors', k === i % n ? 'bg-[var(--solid)]' : 'bg-[var(--dot)]')} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
