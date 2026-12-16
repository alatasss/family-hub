/* Panggung cerita untuk onboarding, penyiapan, dan layar masuk: keluarga, rumah, dan langit yang sama dengan Beranda.
 * Sepanjang cerita hari berjalan dari pagi ke malam; tokoh, rumah, dan matahari berpindah (bukan berganti gambar).
 * Dunianya digambar pada lebar 360, diukur dari tengah bawah, lalu diskalakan mengikuti layar. */
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ART } from '../data/illus'
import { moduleById } from '../data/modules'
import { Hills, Person, SKIES, Stars } from './Scene'
import { cx } from '../lib/utils'
import { holdSky } from '../lib/pwa'

const SPRING = { type: 'spring', stiffness: 80, damping: 16 }
const POP = { type: 'spring', stiffness: 230, damping: 15 }

/* t: jam langit · man/woman: letak tengah badan · house & sun: [x, y, lebar] · hero: benda utama · floats: [gambar, x, y, lebar] */
const SCENES = {
  // perkenalan (panggung tinggi)
  hello: { t: 'pagi', man: 74, woman: 286, house: [180, 96, 132], sun: [180, 262, 62], cat: 180 },
  stage: { t: 'siang', man: 134, woman: 226, house: [312, 112, 78], sun: [44, 268, 46], floats: [['premarital', 78, 216, 54], ['date_nights', 180, 250, 50], ['kids', 282, 216, 56]] },
  nikah: { t: 'siang', man: 60, woman: 300, house: [300, 206, 0], sun: [40, 282, 42], hero: 'premarital', floats: [['calendar', 104, 232, 48], ['checklist', 180, 258, 46], ['guests', 256, 232, 50]] },
  baru: { t: 'siang', man: 60, woman: 300, house: [300, 206, 0], sun: [40, 282, 42], hero: 'finance', coins: true, floats: [['fin_accounts', 112, 238, 52], ['chart', 250, 238, 50]] },
  anak: { t: 'siang', man: 62, woman: 298, house: [300, 206, 0], sun: [40, 282, 42], kids: true, floats: [['school', 100, 226, 54], ['milestones', 180, 252, 44], ['growth', 260, 226, 50]] },
  agree: { t: 'sore', man: 60, woman: 300, house: [180, 206, 0], sun: [180, 232, 58], card: true },
  start: { t: 'malam', man: 104, woman: 256, house: [180, 92, 172], sun: [62, 262, 40], party: true, cat: 322 },
  // penyiapan & layar masuk (panggung pendek)
  meet: { t: 'pagi', man: 84, woman: 276, house: [180, 88, 108], sun: [320, 178, 40], cat: 180 },
  home: { t: 'pagi', man: 58, woman: 302, house: [180, 78, 150], sun: [320, 186, 38], plate: true },
  focus: { t: 'siang', man: 50, woman: 310, house: [180, 170, 0], sun: [320, 186, 38], picks: true },
  wedding: { t: 'siang', man: 62, woman: 298, house: [180, 170, 0], sun: [40, 186, 38], hero: 'premarital', days: true },
  letter: { t: 'sore', man: 62, woman: 298, house: [180, 170, 0], sun: [320, 186, 38], hero: 'inbox', to: true },
  bell: { t: 'malam', man: 62, woman: 298, house: [180, 170, 0], sun: [320, 182, 34], hero: 'bell', ring: true },
  phone: { t: 'malam', man: 62, woman: 298, house: [180, 170, 0], sun: [320, 182, 34], phone: true },
  done: { t: 'pagi', man: 128, woman: 232, house: [306, 104, 84], sun: [44, 182, 42], party: true },
  lock: { t: 'sore', man: 62, woman: 298, house: [180, 170, 0], sun: [320, 186, 38], hero: 'vault' },
  offline: { t: 'sore', man: 62, woman: 298, house: [180, 170, 0], sun: [320, 186, 38], hero: 'cloud' },
}
export const inkOf = (scene) => SKIES[SCENES[scene].t].ink

/** Benda di dunia: x = tengah, y = jarak dari bawah */
const At = ({ x, y, w, children, className }) => <div className={cx('pointer-events-none absolute', className)} style={{ left: x - w / 2, bottom: y, width: w }}>{children}</div>
const Pop = ({ children, delay = 0, bob = 4, phase = 0 }) => {
  const reduce = useReducedMotion()
  return (
    <motion.div initial={{ scale: 0, opacity: 0, y: 26 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0, opacity: 0, transition: { duration: 0.16 } }} transition={{ ...POP, delay }} className="origin-bottom">
      <motion.div animate={reduce || !bob ? {} : { y: [0, -bob, 0], rotate: [-2, 2, -2] }} transition={{ duration: 3.2 + phase * 0.4, repeat: Infinity, ease: 'easeInOut' }}>{children}</motion.div>
    </motion.div>
  )
}
const Img = ({ src, className }) => <img src={src} alt="" draggable="false" className={cx('block w-full select-none', className)} />
const Plate = ({ children }) => <p translate="no" className="t-bold mx-auto w-fit max-w-full truncate rounded-full bg-white px-3.5 py-1.5 text-[13px] leading-tight text-[#0B2B1A] shadow-[0_4px_14px_rgba(0,40,20,.18)]">{children}</p>

/** Titik-titik perayaan kecil yang menyebar berulang */
const BITS = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * (92 + (i % 3) * 26), Math.sin(a) * (52 + (i % 4) * 15), ['#FFC21A', '#FFFFFF', '#2BD46F'][i % 3]] })
const Party = () => {
  const reduce = useReducedMotion()
  if (reduce) return null
  return BITS.map(([x, y, c], i) => <motion.i key={i} className="pointer-events-none absolute bottom-[226px] left-[177px] h-1.5 w-1.5 rounded-full" style={{ background: c }} initial={{ opacity: 0 }} animate={{ x: [0, x, x * 1.08], y: [0, -y, -y + 30], scale: [0, 1.15, 0.5], opacity: [0, 1, 0] }} transition={{ duration: 2, delay: 0.5 + (i % 4) * 0.05, repeat: Infinity, repeatDelay: 1.1, ease: 'easeOut' }} />)
}

/** Satu rencana berjalan dari suami ke istri, lalu disetujui */
function Approval() {
  const reduce = useReducedMotion()
  const loop = { duration: 4.2, repeat: Infinity, repeatDelay: 0.4, ease: 'easeInOut' }
  return (
    <motion.div className="pointer-events-none absolute bottom-[74px] left-[139px] w-[82px]" initial={{ opacity: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
      animate={reduce ? { opacity: 1 } : { x: [-34, -34, 34, 34, 34], y: [8, 0, -14, 0, 0], rotate: [-8, -6, 4, 0, 0], opacity: [0, 1, 1, 1, 0] }} transition={reduce ? {} : { ...loop, times: [0, 0.12, 0.34, 0.46, 1] }}>
      <div className="rounded-[16px] bg-white p-3 shadow-[0_8px_22px_rgba(60,40,0,.2)]"><Img src={ART.trips} /></div>
      <motion.span className="absolute -right-2.5 -top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#00883A]" animate={reduce ? {} : { scale: [0, 0, 1.3, 1, 1] }} transition={{ ...loop, times: [0, 0.5, 0.6, 0.66, 1] }}>
        <svg viewBox="0 0 24 24" width="17" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" /></svg>
      </motion.span>
    </motion.div>
  )
}

const APPS = ['finance', 'calendar', 'kids', 'health', 'home', 'goals']
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/** h = tinggi panggung (px, tanpa area takik) · tall = panggung perkenalan */
export function Story({ scene, h, tall, family, name, partner, date, modules = [], children, className }) {
  const reduce = useReducedMotion()
  const s = SCENES[scene]
  useEffect(() => holdSky(SKIES[s.t].sky[0]), [s.t])
  const [vw, setVw] = useState(() => window.innerWidth)
  const [beat, setBeat] = useState(0)
  useEffect(() => { const f = () => setVw(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  useEffect(() => { if (reduce) return; const t = setInterval(() => document.visibilityState === 'visible' && setBeat((b) => b + 1), 2800); return () => clearInterval(t) }, [reduce])
  const k = Math.min(vw / 360, (h - 52) / (tall ? 316 : 222), 1.3)
  const left = date ? Math.ceil((new Date(`${date}T00:00`) - new Date().setHours(0, 0, 0, 0)) / 864e5) : null
  const night = s.t === 'malam'
  const kid = s.kids || (scene === 'start' && family === 'anak')
  const [hx, hy, hw] = s.house
  const picks = modules.slice(0, 3)
  const body = (who, x, side, n) => (
    <motion.div className="absolute bottom-[46px] left-0 h-[142px] w-[100px]" initial={reduce ? false : { x: who === 'man' ? -120 : 380 }} animate={{ x: x - 50 }} transition={{ ...SPRING, delay: 0.05 * n }}>
      <Person who={who} width={100} wave={beat % 2 === n || scene === 'hello' && !beat} waveSide={side} delay={n * -1.3} label={who === 'man' ? 'Sapa suami' : 'Sapa istri'} style={{ left: 0, bottom: 0 }} />
    </motion.div>
  )
  return (
    <section className={cx('story relative isolate w-full shrink-0 overflow-x-clip', className)} style={{ height: `calc(env(safe-area-inset-top) + ${h}px)` }}>
      <div aria-hidden="true" className="story-fade absolute inset-x-0 -bottom-[52px] top-0 -z-10 overflow-hidden">
        {Object.entries(SKIES).map(([t, v]) => (
          <div key={t} className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: Number(t === s.t), background: `linear-gradient(${v.sky.join(', ')} 78%)` }}>
            <Hills s={v} id={t} className="!bottom-[52px] !h-[var(--hills)]" style={{ '--hills': `${k * 168}px` }} />
            <i className="absolute inset-x-0 bottom-0 h-[53px]" style={{ background: v.grass[1] }} />
            {t === 'malam' && <Stars />}
          </div>
        ))}
        <img src={ART.cloud} alt="" className="drift absolute" style={{ top: tall ? '21%' : '13%', width: tall ? 92 : 62, animationDuration: '64s', animationDelay: '-14s', opacity: night ? 0.22 : 0.95 }} />
        <img src={ART.cloud} alt="" className="drift absolute" style={{ top: tall ? '12%' : '24%', width: tall ? 58 : 40, animationDuration: '48s', animationDelay: '-36s', opacity: night ? 0.16 : 0.85 }} />
      </div>
      <div className="absolute bottom-0 left-1/2 h-px w-[360px] origin-bottom" style={{ transform: `translateX(-50%) scale(${k})` }}>
        {/* matahari turun, bulan naik */}
        {['sun', 'moon'].map((o) => { const on = (o === 'moon') === night; return (
          <motion.img key={o} src={ART[o]} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-[60px]" initial={false} animate={{ x: s.sun[0] - 30, y: on ? -s.sun[1] : -70, scale: on ? s.sun[2] / 60 : 0.5, opacity: on ? 1 : 0 }} transition={{ ...SPRING, stiffness: 50 }} />
        ) })}
        <div aria-hidden="true">
          <At x={30} y={102} w={50}><Img src={ART.tree} className="sway" /></At>
          <At x={334} y={106} w={44}><Img src={ART.tree} className="sway" /></At>
          <motion.div className="pointer-events-none absolute bottom-0 left-0 w-[150px] origin-bottom" initial={false} animate={{ x: hx - 75, y: -hy, scale: hw / 150, opacity: hw ? 1 : 0 }} transition={SPRING}>
            <Img src={ART[night ? 'house-night' : 'house-day']} />
            {/* gundukan rumput menutup kaki rumah: berdiri di tanah, tidak melayang */}
            <svg viewBox="0 0 150 30" className="absolute -bottom-[17px] left-0 w-full overflow-visible"><defs><linearGradient id="tuft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={SKIES[s.t].grass[0]} /><stop offset="1" stopColor={SKIES[s.t].grass[0]} stopOpacity="0" /></linearGradient></defs><path d="M-22 22 C14 12 34 5 76 5 C116 5 140 10 172 22 V30 H-22 Z" fill="url(#tuft)" /></svg>
            {night && <span className="absolute bottom-0 left-1/4 -z-10 h-10 w-1/2 rounded-full bg-[#FFD66B]/60 blur-[14px]" />}
          </motion.div>
          {[18, 92, 150, 214, 268, 342].map((x, i) => <At key={x} x={x} y={62 + ((i * 11) % 26)} w={13}><Img src={ART[`flower-${'abc'[i % 3]}`]} className="sway" /></At>)}
        </div>

        {body('man', s.man, -1, 0)}
        {body('woman', s.woman, 1, 1)}
        {kid && [['girl', 152, 62], ['boy', 214, 56]].map(([who, x, w], i) => <motion.div key={who} className="absolute bottom-[38px]" style={{ left: x - w / 2, width: w, height: w * 1.42 }} initial={{ scale: 0, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ ...POP, delay: 0.5 + i * 0.16 }}><Person who={who} width={w} wave={beat % 2 === i} waveSide={i ? 1 : -1} delay={-0.7 - i} label="Sapa anak" style={{ left: 0, bottom: 0 }} /></motion.div>)}

        <div aria-hidden="true">
          {s.cat && <At x={s.cat} y={46} w={40}><Img src={ART.cat} className="sway" /></At>}
          <AnimatePresence>
            {s.hero && <At key={s.hero} x={180} y={52} w={116}><Pop delay={0.25} bob={s.ring ? 0 : 4}><Img src={ART[s.hero]} className={s.ring && 'ob-ring'} /></Pop></At>}
          </AnimatePresence>
          <AnimatePresence>
            {(s.floats ?? []).map(([id, x, y, w], i) => <At key={`${scene}-${id}`} x={x} y={y} w={w}><Pop delay={0.4 + i * 0.12} bob={7} phase={i}><Img src={ART[id]} /></Pop></At>)}
          </AnimatePresence>
          <AnimatePresence>
            {s.picks && (picks.length ? picks : ['']).map((id, i) => { const n = Math.max(1, picks.length); return (
              <motion.div key={id || 'none'} layout className="pointer-events-none absolute" style={{ left: 180 + (i - (n - 1) / 2) * 68 - 31, bottom: 62, width: 62 }} transition={POP}><Pop bob={5} phase={i}><Img src={id ? moduleById(id).icon : ART.more} /></Pop></motion.div>
            ) })}
          </AnimatePresence>
          {s.coins && [0, 1, 2].map((i) => <span key={i} className="pointer-events-none absolute bottom-[176px]" style={{ left: 158 + i * 18 }}><i className="ob-coin block h-4 w-4 rounded-full border-[3px] border-[#F2A100] bg-[#FFD04A]" style={{ animationDelay: `${0.8 + i * 0.75}s` }} /></span>)}
          <AnimatePresence>{s.card && <Approval key="card" />}</AnimatePresence>
          {s.phone && <At x={180} y={50} w={84}><Pop delay={0.25}><div className="grid h-[138px] grid-cols-2 content-center gap-2.5 rounded-[20px] border-[5px] border-[#005C28] bg-white px-2.5">{APPS.map((id, i) => <motion.img key={id} src={ART[id]} alt="" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 0.5 + i * 0.08 }} />)}</div></Pop></At>}
          {s.party && <Party key={scene} />}
          {s.plate && name && <At x={180} y={50} w={190}><Plate>{cut(name, 20)}</Plate></At>}
          {s.days && left > 0 && <At x={180} y={176} w={160}><Pop bob={3}><p className="t-bold mx-auto w-fit rounded-full bg-sun px-3.5 py-1.5 text-[14px] leading-tight text-[#2A1E00]">{`${left} hari lagi`}</p></Pop></At>}
          {s.to && partner && <At x={180} y={172} w={180}><Pop bob={3}><Plate>{cut(partner, 16)}</Plate></Pop></At>}
        </div>
      </div>
      {children}
    </section>
  )
}

const BIRDS = [[0, 0, 22], [-30, 15, 18], [-34, -17, 17], [-62, 30, 15], [-68, -32, 14]] // barisan: [x, y, lebar]
/** Layar pembuka: fajar. Langit terang perlahan, matahari naik dari balik bukit, awan & burung lewat, rumah tumbuh dari tanah.
 * Warna awalnya sama dengan layar sebelum JavaScript siap (vite.config.js), warna akhirnya sama dengan slide pertama. */
export function Splash() {
  const reduce = useReducedMotion()
  const [k] = useState(() => Math.min(window.innerWidth / 360, 1.35))
  useEffect(() => holdSky(SKIES.pagi.sky[0]), [])
  const SOFT = [0.22, 0.9, 0.3, 1]
  const on = (initial, animate, transition) => ({ initial: reduce ? false : initial, animate, transition })
  const grow = (delay) => on({ scaleY: 0, scaleX: 0.7 }, { scaleY: 1, scaleX: 1 }, { type: 'spring', stiffness: 170, damping: 13, delay })
  const ground = { bottom: '20%', height: 190 * k } // di bawahnya rumput polos
  return (
    <motion.div role="status" aria-label="Memuat…" className="fixed inset-0 z-[95] overflow-hidden" style={{ background: 'linear-gradient(#6EC3FF, #F6E3B4 48%, #FFC861 75%)' }} exit={{ opacity: 0, scale: reduce ? 1 : 1.05 }} transition={{ duration: 0.5, ease: 'easeInOut' }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <motion.div className="absolute inset-0" style={{ background: `linear-gradient(${SKIES.pagi.sky.join(', ')} 72%)` }} {...on({ opacity: 0 }, { opacity: 1 }, { duration: 1.5, delay: 0.15, ease: 'easeInOut' })} />
        {/* matahari + cahayanya */}
        <motion.div className="absolute left-[68%] top-[17%] -ml-9 h-[72px] w-[72px]" {...on({ y: '46vh', x: -60, scale: 0.8 }, { y: 0, x: 0, scale: 1 }, { duration: 1.9, ease: SOFT })}>
          <i className="absolute -inset-16 rounded-full bg-[radial-gradient(circle,rgba(255,232,150,.85),rgba(255,232,150,0)_68%)]" />
          <i className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_36%_30%,#FFF0A8,#FFD040_48%,#FFB31A)]" />
        </motion.div>
        {[[10, 15, 108, -190, 0.35], [56, 29, 84, 190, 0.5], [-9, 37, 72, -150, 0.65]].map(([x, y, w, from, d]) => (
          <motion.div key={x} className="absolute" style={{ left: `${x}%`, top: `${y}%`, width: w * k }} {...on({ x: from, opacity: 0 }, { x: 0, opacity: 1 }, { duration: 1.7, delay: d, ease: SOFT })}><img src={ART.cloud} alt="" className="floaty w-full" style={{ animationDelay: `${-d * 5}s` }} /></motion.div>
        ))}
        {!reduce && <motion.div className="absolute left-0 top-[27%]" initial={{ x: -40, y: 70 }} animate={{ x: window.innerWidth + 110, y: [70, 18, -8, -46] }} transition={{ duration: 3, delay: 0.35, ease: 'linear' }}>
          {BIRDS.map(([x, y, w], i) => <svg key={i} viewBox="-11 -9 22 16" width={w} className="absolute" style={{ left: x, top: y }}>{[-1, 1].map((m) => <g key={m} transform={`scale(${m} 1)`}><motion.path fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" animate={{ d: ['M0 2 Q5 -8 10 -4', 'M0 0 Q5 0 10 5', 'M0 2 Q5 -8 10 -4'] }} transition={{ duration: 0.46, repeat: Infinity, ease: 'easeInOut', delay: i * 0.07 }} /></g>)}</svg>)}
        </motion.div>}

        {/* bukit belakang → rumah & pohon → bukit depan (menutup kaki rumah, jadi berdiri di tanah) → keluarga */}
        <motion.svg viewBox="0 0 390 190" preserveAspectRatio="none" className="absolute inset-x-0 w-full" style={ground} {...on({ y: 70 }, { y: 0 }, { duration: 1.1, ease: SOFT })}><path d="M0 34 C70 -6 130 22 200 44 C262 62 330 4 390 26 V190 H0 Z" fill="#7FD09B" /></motion.svg>
        <div className="absolute left-1/2 h-px w-[360px] origin-bottom" style={{ bottom: '20%', transform: `translateX(-50%) scale(${k})` }}>
          {/* [x, y, lebar]: kecil = jauh di bukit, besar = di samping rumah; pangkalnya tertutup rumput depan */}
          {[[84, 138, 30], [252, 140, 28], [-14, 140, 34], [342, 136, 34], [12, 112, 88], [262, 112, 80]].map(([x, y, w], i) => <motion.div key={x} className="absolute origin-bottom" style={{ left: x, bottom: y, width: w }} {...grow(0.3 + i * 0.07)}><Img src={ART.tree} className="sway" /></motion.div>)}
          <motion.div className="absolute bottom-[121px] left-[105px] w-[150px] origin-bottom" {...grow(0.35)}><Img src={ART['house-day']} /></motion.div>
        </div>
        <svg viewBox="0 0 390 190" preserveAspectRatio="none" className="absolute inset-x-0 w-full" style={ground}><defs><linearGradient id="sp-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4DBB73" /><stop offset="1" stopColor="#129349" /></linearGradient></defs><path d="M0 84 C90 46 300 46 390 84 V190 H0 Z" fill="url(#sp-g)" /></svg>
        <i className="absolute inset-x-0 bottom-0 h-[calc(20%+1px)] bg-[linear-gradient(#129349,#0B7A3C)]" />
        <div className="absolute left-1/2 h-px w-[360px] origin-bottom" style={{ bottom: '20%', transform: `translateX(-50%) scale(${k})` }}>
          {[[30, 96], [84, 60], [150, 108], [212, 106], [276, 62], [332, 94], [180, 40], [120, 8], [244, 14]].map(([x, y], i) => <motion.img key={x} src={ART[`flower-${'abc'[i % 3]}`]} alt="" className="absolute w-[14px] origin-bottom" style={{ left: x, bottom: y }} {...grow(0.8 + i * 0.05)} />)}
          {[['man', 22, -190, 0.45], ['woman', 226, 190, 0.6]].map(([who, x, from, d]) => (
            <motion.div key={who} className="absolute bottom-[34px] h-[159px] w-[112px]" style={{ left: x }} {...on({ x: from }, { x: 0 }, { duration: 1.1, delay: d, ease: [0.3, 0.6, 0.4, 1] })}>
              {/* berjalan masuk sambil melompat kecil */}
              <motion.div className="h-full w-full" {...on({ y: 0 }, { y: [0, -13, 0, -11, 0, -7, 0] }, { duration: 1.1, delay: d, ease: 'easeInOut' })}><Person who={who} width={112} wave waveSide={who === 'man' ? -1 : 1} style={{ left: 0, bottom: 0 }} /></motion.div>
            </motion.div>
          ))}
          {[[-22, -66, 92], [300, -84, 100]].map(([x, y, w], i) => <motion.div key={x} className="absolute origin-bottom" style={{ left: x, bottom: y, width: w }} {...grow(0.75 + i * 0.12)}><span className="absolute bottom-0 left-[22%] h-2 w-[56%] rounded-full bg-[#00391C]/35 blur-[4px]" /><Img src={ART.tree} className="sway relative" /></motion.div>)}
          <motion.div className="absolute bottom-[30px] left-[160px] w-[40px] origin-bottom" {...grow(1.15)}><Img src={ART.cat} className="sway" /></motion.div>
        </div>
      </div>
    </motion.div>
  )
}
