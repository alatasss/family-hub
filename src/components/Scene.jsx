/* Pemandangan hidup di Beranda: keluarga di depan rumah, langit mengikuti jam, sapaan ditulis langsung di langit.
 * Semua gambar sudah jadi (assets/art); yang bergerak hanya transform, dan berhenti saat tidak terlihat. */
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Search } from 'lucide-react'
import { ART } from '../data/illus'
import { greetings, REPLIES } from '../data/greetings'
import { Avatar } from './ui'
import { cx } from '../lib/utils'
import { holdSky } from '../lib/pwa'

/* letak lengan (geser dari tengah, %) dan garis mata tiap tokoh */
const RIG = { man: { dx: 21, dy: 16, eye: 29.4 }, woman: { dx: 22, dy: 18, eye: 28.2 }, boy: { dx: 22, dy: 23, eye: 33 }, girl: { dx: 18, dy: 24, eye: 33 } }
const layer = 'pointer-events-none absolute inset-0 h-full w-full select-none'

/** Satu tokoh. wave = melambai (sedang berbicara). Disentuh = melompat dan keluar hati. */
export function Person({ who, width, wave, onTap, waveSide = 1, delay = 0, label, style, className }) {
  const reduce = useReducedMotion()
  const jump = useAnimationControls()
  const [hearts, setHearts] = useState([])
  const r = RIG[who]
  const hop = (h = 22) => !reduce && jump.start({ y: [0, -h, 0, -h * 0.3, 0], scaleY: [0.94, 1.04, 0.95, 1.01, 1], transition: { duration: 0.62, times: [0, 0.34, 0.66, 0.82, 1] } })
  useEffect(() => { if (wave) hop(9) }, [wave]) // eslint-disable-line react-hooks/exhaustive-deps
  const tap = () => {
    hop()
    navigator.vibrate?.(8); onTap?.()
    const id = Date.now()
    setHearts((h) => [...h.slice(-5), ...[-14, 4, 18].map((x, i) => ({ id: id + i, x, d: i * 0.07 }))])
    setTimeout(() => setHearts((h) => h.filter((x) => x.id < id)), 1300)
  }
  const arm = (side) => (
    <span className={layer} style={{ transform: `translate(${side * r.dx}%, ${r.dy}%)` }}>
      <span className="pp-arm block h-full" style={{ transform: `rotate(${wave && side === waveSide ? side * -142 : side * -9}deg)` }}><img src={ART[`${who}-arm`]} alt="" draggable="false" className={cx('pp-arm h-full w-full', wave && side === waveSide && 'pp-wave')} /></span>
    </span>
  )
  return (
    <button type="button" onClick={tap} aria-label={label} className={cx('absolute cursor-pointer touch-manipulation', className)} style={{ width, aspectRatio: '120 / 170', ...style }}>
      <span aria-hidden="true" className="absolute bottom-[1%] left-1/2 h-[5%] w-[58%] -translate-x-1/2 rounded-full bg-black/20 blur-[3px]" />
      <motion.span className="absolute inset-0 block origin-bottom" animate={jump}>
        <span className="pp-sway absolute inset-0 block" style={{ animationDelay: `${delay}s` }}>
          {arm(-1)}{arm(1)}
          <img src={ART[`${who}-body`]} alt="" draggable="false" className={layer} />
          <span className="pp-nod absolute inset-0 block" style={{ animationDelay: `${delay * 1.4}s` }}>
            <img src={ART[`${who}-head`]} alt="" draggable="false" className={layer} />
            <img src={ART[`${who}-eyes`]} alt="" draggable="false" className={cx(layer, 'ob-blink')} style={{ transformOrigin: `50% ${r.eye}%`, animationDelay: `${delay * 2.3}s` }} />
          </span>
        </span>
      </motion.span>
      {hearts.map((h) => <motion.svg key={h.id} viewBox="-14 -16 28 26" width="16" className="pointer-events-none absolute left-1/2 top-[6%]" initial={{ x: h.x - 8, y: 0, scale: 0, opacity: 1 }} animate={{ y: -46, scale: 1, opacity: 0 }} transition={{ duration: 1, delay: h.d, ease: 'easeOut' }} aria-hidden="true"><path d="M0 9 C-7 4 -13 -1 -13 -7 C-13 -14 -4 -15 0 -9 C4 -15 13 -14 13 -7 C13 -1 7 4 0 9 Z" fill="#FFC21A" /></motion.svg>)}
    </button>
  )
}

/* langit & rumput menurut jam */
export const SKIES = {
  pagi: { ink: '#0B2B4A', sky: ['#6EC3FF', '#BFE6FF', '#FFF1D6'], hill: ['#9BE0B0', '#5CC07E'], grass: ['#4DBB73', '#129349'] },
  siang: { ink: '#0B2B4A', sky: ['#329DFF', '#86CFFF', '#DDF4FF'], hill: ['#9BE0B0', '#5CC07E'], grass: ['#4DBB73', '#129349'] },
  sore: { ink: '#402400', sky: ['#FFA02E', '#FFC861', '#FFF0C4'], hill: ['#E9CF7A', '#A9BE6B'], grass: ['#5FB56C', '#1B8F47'] },
  malam: { ink: '#FFFFFF', sky: ['#071F3D', '#0D4C5C', '#4DB48C'], hill: ['#1C7256', '#115340'], grass: ['#1E8C50', '#0E6B39'] },
}
const skyNow = (h = new Date().getHours()) => (h >= 5 && h < 10 ? 'pagi' : h >= 10 && h < 15 ? 'siang' : h >= 15 && h < 18 ? 'sore' : 'malam')

export const Stars = () => [[8, 9], [22, 20], [37, 8], [52, 17], [66, 7], [80, 22], [91, 11], [45, 30], [13, 33], [73, 34]].map(([x, y], i) => <i key={i} className="twinkle absolute rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, width: i % 3 ? 2.5 : 4, height: i % 3 ? 2.5 : 4, animationDelay: `${i * 0.43}s` }} />)

/** Asap cerobong, kunang-kunang & bintang jatuh (malam), kupu-kupu (siang) */
const Smoke = () => [0, 1, 2].map((k) => <i key={k} className="smoke absolute bottom-[196px] right-[27px] h-2.5 w-2.5 rounded-full bg-white md:bottom-[164px] md:right-[72px]" style={{ animationDelay: `${k * -1.3}s` }} />)
const Fireflies = () => [[46, 118], [58, 150], [70, 112], [38, 140], [88, 128], [52, 104]].map(([x, y], k) => <i key={k} className="firefly absolute h-[5px] w-[5px] rounded-full bg-[#FFE27A] shadow-[0_0_8px_3px_rgba(255,214,90,.55)]" style={{ left: `${x}%`, bottom: y, animationDelay: `${k * -1.1}s` }} />)
const Butterfly = ({ x, y, d, c }) => (
  <span className="flutter absolute" style={{ left: x, bottom: y, animationDelay: `${d}s` }}>
    <svg viewBox="-10 -8 20 16" width="17" aria-hidden="true">{[-1, 1].map((k) => <g key={k} transform={`scale(${k} 1)`}><g className="wing"><path d="M0 0 C2 -8 10 -8 9 -2 C8 1 4 1 0 1 Z M0 1 C4 1 7 3 5 6 C3 8 1 5 0 2 Z" fill={c} /></g></g>)}<path d="M0 -4 V5" stroke="#17362A" strokeWidth="1.4" strokeLinecap="round" /></svg>
  </span>
)

/** Sapaan yang berganti-ganti; disentuh = kalimat berikutnya */
function Talk({ text, id, first, name, color, onNext, reduce }) {
  return (
    <button type="button" onClick={onNext} aria-label="Sapaan berikutnya" className="absolute left-[160px] right-9 top-[calc(env(safe-area-inset-top)+68px)] h-[70px] max-[350px]:right-3 cursor-pointer text-left md:left-[210px] md:right-auto md:top-[48px] md:w-[300px]" style={{ color }}>
      <AnimatePresence mode="wait">
        <motion.span key={id} className="block" exit={{ opacity: 0, y: -8, transition: { duration: 0.22 } }}>
          {first && <motion.span className="t-med block text-[14px] leading-tight" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>{text}</motion.span>}
          {/* tersingkap dari kiri ke kanan seperti ditulis */}
          <motion.span translate={first ? 'no' : undefined} className={cx('t-bold block text-balance', first ? 'truncate text-[22px] leading-tight' : 'text-[17px] leading-[1.25] max-[350px]:text-[15px]')}
            initial={reduce ? { opacity: 0 } : { clipPath: 'inset(-10% 100% -10% 0)', opacity: 0.2, x: -6 }} animate={reduce ? { opacity: 1 } : { clipPath: 'inset(-10% -5% -10% 0)', opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: first ? 0.15 : 0, ease: [0.3, 0.8, 0.4, 1] }}>{first ? name : text}</motion.span>
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

export function Hills({ s, id: name = 'sc', className, style }) {
  return (
    <svg viewBox="0 0 390 153" preserveAspectRatio="none" className={cx('absolute inset-x-0 bottom-0 h-[194px] w-full md:-bottom-[35px] md:h-[163px]', className)} style={style} aria-hidden="true">
      <defs>{[['h', s.hill], ['g', s.grass]].map(([id, [a, b]]) => <linearGradient key={id} id={`${name}-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}</defs>
      <path d="M0 54 C60 14 130 22 190 46 C250 70 320 6 390 30 V153 H0 Z" fill={`url(#${name}-h)`} />
      <path d="M0 72 C90 46 170 58 240 64 C310 70 350 54 390 60 V153 H0 Z" fill={`url(#${name}-g)`} />
    </svg>
  )
}

/** name: yang disapa · partner: nama pasangan · kind: nada sapaan (nikah, pra, anak) · days: hari menuju akad · kids: ['girl' | 'boy', tinggi 0–1][] · flowers: banyak bunga di taman */
export function HomeScene({ name, partner, kind = 'nikah', days, kids = [], flowers = 3, inbox = 0, onSearch, onInbox, couple, className }) {
  const reduce = useReducedMotion()
  const box = useRef(null)
  const [i, setI] = useState(0)
  const [live, setLive] = useState(true)
  const [reply, setReply] = useState(null) // { who, text } setelah tokoh disentuh
  const speaker = reply?.who ?? ['woman', 'man'][i % 2] // bergantian melambai
  const time = skyNow()
  const says = greetings({ time, kind, partner, days })
  const turn = i % (says.length + 1) // 0 = salam + nama
  const hi = { pagi: 'Selamat pagi', siang: 'Selamat siang', sore: 'Selamat sore', malam: 'Selamat malam' }[time]
  const next = () => { setReply(null); setI((x) => x + 1) }
  const answer = (who) => setReply((r) => ({ who, text: REPLIES[((r?.n ?? -1) + 1) % REPLIES.length], n: (r?.n ?? -1) + 1 }))
  // digulir: langit tertinggal sedikit di belakang (paralaks)
  const { scrollY } = useScroll()
  const far = useTransform(scrollY, [0, 340], [0, reduce ? 0 : 90])
  const mid = useTransform(scrollY, [0, 340], [0, reduce ? 0 : 34])
  const rise = (delay) => (reduce ? {} : { initial: { y: 46, scale: 0.7, opacity: 0 }, animate: { y: 0, scale: 1, opacity: 1 }, transition: { type: 'spring', stiffness: 230, damping: 15, delay } })
  const s = SKIES[time]
  useEffect(() => {
    if (reduce || !live) return
    const t = setInterval(() => { if (document.visibilityState === 'visible') { setReply(null); setI((x) => x + 1) } }, 5600)
    return () => clearInterval(t)
  }, [reduce, live, i, reply])
  // berhenti bergerak saat tergulir keluar layar; jalur jam & baterai baru diberi latar setelah pemandangan lewat
  useEffect(() => {
    const root = document.documentElement
    let release
    const a = new IntersectionObserver(([e]) => setLive(e.isIntersecting))
    const b = new IntersectionObserver(([e]) => { release?.(); release = null; if (e.isIntersecting) { root.dataset.sky = time; release = holdSky(SKIES[time].sky[0]) } else delete root.dataset.sky }, { rootMargin: '-190px 0px 0px 0px' })
    a.observe(box.current); b.observe(box.current)
    return () => { a.disconnect(); b.disconnect(); release?.(); delete root.dataset.sky }
  }, [time])
  const spots = [[54, 0], [124, 1], [-6, 2]] // kiri (px) & jeda gerak anak ke-1, 2, 3
  return (
    <section ref={box} aria-label="Sapaan" data-idle={live ? undefined : ''}
      className={cx('scene relative isolate -mx-4 -mt-[calc(env(safe-area-inset-top)+12px)] h-[calc(env(safe-area-inset-top)+342px)] overflow-hidden md:mx-0 md:mt-0 md:h-[300px] md:rounded-[24px]', className)}>
      {/* latar memudar sampai habis sebelum tepi bawah (.scene-fade), jadi tidak ada garis batas */}
      <div aria-hidden="true" className="scene-fade absolute inset-0 -z-20" style={{ background: `linear-gradient(${s.sky.join(', ')} 78%)` }}><Hills s={s} /></div>
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <motion.div className="absolute inset-0" style={{ y: far }}>
        {time === 'malam' && <><Stars /><i className="comet absolute right-[8%] top-[6%] h-[2px] w-[64px] rounded-full bg-gradient-to-r from-white to-transparent" /></>}
        <img src={ART.cloud} alt="" className="drift absolute top-[34%] w-[104px]" style={{ animationDuration: '70s', animationDelay: '-12s', opacity: time === 'malam' ? 0.28 : 0.95 }} />
        <img src={ART.cloud} alt="" className="drift absolute top-[20%] w-[64px]" style={{ animationDuration: '52s', animationDelay: '-34s', opacity: time === 'malam' ? 0.2 : 0.85 }} />
        </motion.div>
        <Smoke />
        <img src={ART.tree} alt="" className="sway absolute bottom-[118px] right-[112px] w-[54px] md:bottom-[58px] md:right-[190px]" />
        <motion.img src={ART[time === 'malam' ? 'house-night' : 'house-day']} alt="" className="absolute bottom-[106px] right-[8px] w-[106px] origin-bottom md:bottom-[46px] md:right-[48px] md:w-[138px]" {...rise(0.05)} />
        {time !== 'malam' || <span className="absolute bottom-[100px] right-[36px] h-[26px] md:bottom-[40px] w-[52px] rounded-full bg-[#FFD66B]/45 blur-[10px] md:right-[90px]" />}
        {Array.from({ length: Math.min(9, flowers) }, (_, k) => <img key={k} src={ART[`flower-${'abc'[k % 3]}`]} alt="" className="sway absolute w-[15px]" style={{ bottom: `calc(var(--ground) + ${(k * 7) % 15}px)`, right: 14 + k * 24, animationDelay: `${k * -0.7}s` }} />)}
        {time === 'malam' ? <Fireflies /> : <><Butterfly x="46%" y={132} d={0} c="#FFC21A" /><Butterfly x="78%" y={108} d={-4} c="#FFFFFF" /></>}
      </div>
      <motion.img src={ART[time === 'malam' ? 'moon' : 'sun']} style={{ y: mid }} alt="" aria-hidden="true" className="absolute left-[16px] top-[calc(env(safe-area-inset-top)+64px)] w-[44px] md:left-auto md:right-[26px] md:top-[18px] md:w-[64px]" />

      {/* keluarga */}
      <motion.div {...rise(0.12)} className="absolute bottom-[94px] left-[4px] h-[124px] origin-bottom md:bottom-[34px] w-[160px] md:left-[40px]">
        <Person who="man" width={86} wave={speaker === 'man'} waveSide={-1} label="Sapa suami" onTap={() => answer('man')} style={{ left: 6, bottom: 6 }} />
        <Person who="woman" width={84} wave={speaker === 'woman'} delay={-1.3} label="Sapa istri" onTap={() => answer('woman')} style={{ left: 66, bottom: 4 }} />
        {kids.slice(0, 3).map(([who, size], k) => <Person key={k} who={who} width={40 + size * 26} delay={-0.7 - k} label="Sapa anak" style={{ left: spots[k][0] + (1 - size) * 10, bottom: -6 }} />)}
        {/* satu hati kecil naik di antara mereka tiap kalimat berganti */}
        {!reduce && i > 0 && kind !== 'anak' && <motion.svg key={i} viewBox="-14 -16 28 26" width="17" className="pointer-events-none absolute left-[72px] top-[6px]" initial={{ y: 12, scale: 0, opacity: 1 }} animate={{ y: -34, scale: [0, 1.2, 1], opacity: [1, 1, 0], x: [0, 5, -3] }} transition={{ duration: 1.9, ease: 'easeOut' }} aria-hidden="true"><path d="M0 9 C-7 4 -13 -1 -13 -7 C-13 -14 -4 -15 0 -9 C4 -15 13 -14 13 -7 C13 -1 7 4 0 9 Z" fill="#FFC21A" /></motion.svg>}
      </motion.div>
      <button type="button" aria-label="Elus kucing" onClick={(e) => { e.currentTarget.animate([{ transform: 'none' }, { transform: 'translateY(-12px) rotate(-8deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }) }} className="absolute bottom-[88px] right-[112px] w-[34px] md:bottom-[28px] cursor-pointer md:right-[200px]"><img src={ART.cat} alt="" draggable="false" className="sway w-full" /></button>

      {/* sapaan: tulisan langsung di langit, warnanya mengikuti jam supaya selalu terbaca */}
      <Talk first={!reply && turn === 0} id={reply ? `r${reply.n}` : i} text={reply?.text ?? (turn ? says[turn - 1] : hi)} name={name} color={s.ink} onNext={next} reduce={reduce} />

      {/* cari + kabar */}
      <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+10px)] flex items-center gap-2.5 md:hidden">
        <button type="button" onClick={onSearch} className="flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-full bg-[var(--card)] px-4 text-left text-[15px] text-[var(--label2)] shadow-[0_2px_10px_rgba(20,16,60,.1)] active:scale-[.98]"><Search size={20} strokeWidth={2.4} aria-hidden="true" className="shrink-0 text-[var(--label)]" />Cari</button>
        <button type="button" onClick={onInbox} aria-label={inbox ? `Kabar & persetujuan, ${inbox} baru` : 'Kabar & persetujuan'} className="relative flex h-11 shrink-0 cursor-pointer items-center rounded-full bg-[linear-gradient(100deg,#2BD46F,#FFC21A)] p-[2px] active:scale-95">
          <span className="flex h-full items-center rounded-full bg-[var(--card)] px-2">{couple.map((w, k) => <span key={w} className={cx('rounded-full ring-2 ring-[var(--card)]', k && '-ml-2')}><Avatar who={w} size={28} ring={false} /></span>)}</span>
          {inbox > 0 && <span aria-hidden="true" className="t-bold absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-sun px-1 text-[11px] leading-none text-[#2A1E00] ring-2 ring-white">{inbox > 9 ? '9+' : inbox}</span>}
        </button>
      </div>
    </section>
  )
}
