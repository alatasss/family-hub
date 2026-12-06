/* Game "Tangkap Kata": kata bahasa Inggris jatuh dari atas, tangkap yang sesuai petunjuk dengan keranjang.
 * Kontrol: klik/ketuk kata (atau jalurnya), geser jari, ← → / A D, angka 1–5, ↓ / Spasi untuk menjatuhkan cepat. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, VolumeX, Play, Pause, Heart, RotateCcw, Flag, Ear, Sparkles } from 'lucide-react'
import { useStore } from '../store/store'
import { Glass, PageHeader, Button, Avatar, Collapsible, IconButton } from '../components/ui'
import { WORD_CATS, catById, allWords } from '../data/words'
import { USERS } from '../data/constants'
import { COL_IMG } from '../data/illus'
import { cx } from '../lib/utils'

const ALL = allWords()
const keyOf = (w) => `${w.cat}:${w.en}`
const byKey = new Map(ALL.map((w) => [keyOf(w), w]))
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export const LEVELS = [
  { id: 'easy', name: 'Easy', who: 'Anak kecil', desc: 'Kata bergambar, jatuh pelan, 5 nyawa.', lanes: 3, fall: 6.5, min: 4.2, hearts: 5, pics: true, base: 10, mix: { cat: 1, mean: 1 } },
  { id: 'medium', name: 'Medium', who: 'Anak & remaja', desc: 'Tanpa gambar, 4 jalur, 3 nyawa.', lanes: 4, fall: 5, min: 3, hearts: 3, pics: false, base: 15, mix: { cat: 2, mean: 3 } },
  { id: 'hard', name: 'Hard', who: 'Dewasa', desc: 'Lebih cepat, 5 jalur, ada soal dengar.', lanes: 5, fall: 4, min: 2.3, hearts: 3, pics: false, base: 20, mix: { cat: 2, mean: 3, listen: 3 } },
]
const levelById = (id) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]

/* ── Suara: pengucapan (Web Speech API, en-US) + bunyi pendek ── */
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let voice = null
const pickVoice = () => {
  const vs = synth?.getVoices?.() ?? []
  const us = vs.filter((v) => /^en[-_]US/i.test(v.lang))
  voice = us.find((v) => /natural|google|samantha|aria|jenny/i.test(v.name)) || us[0] || vs.find((v) => /^en/i.test(v.lang)) || null
}
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice) }
const soundPref = { on: (() => { try { return localStorage.getItem('fh-word-sound') !== '0' } catch { return true } })() }
export function say(text, rate = 0.85) {
  if (!synth || !text || !soundPref.on) return
  try {
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = rate
    synth.speak(u)
  } catch { /* peramban tanpa suara */ }
}
let ac
function beep(kind) {
  if (!soundPref.on) return
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)()
    const notes = kind === 'ok' ? [660, 990] : kind === 'bad' ? [240, 170] : [523, 659, 784, 1046]
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09
      o.type = kind === 'bad' ? 'triangle' : 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.18)
    })
  } catch { /* tanpa audio */ }
}

/* ── Soal ── */
function nextChallenge(lv, catSel, recent, weak) {
  const bag = Object.entries(lv.mix).flatMap(([t, n]) => Array(n).fill(t))
  let type = pick(bag)
  const pool = catSel === 'weak' ? weak.map((k) => byKey.get(k)).filter(Boolean) : catSel === 'mix' ? ALL : ALL.filter((w) => w.cat === catSel)
  if (catSel === 'weak' && type === 'cat') type = 'mean'
  if (type === 'cat') return { type, cat: catSel === 'mix' ? pick(WORD_CATS).id : catSel, left: 3 }
  const fresh = pool.filter((w) => !recent.includes(keyOf(w)))
  return { type, target: pick(fresh.length ? fresh : pool), left: 1 }
}
function makeWave(ch, lanes, recent) {
  let correct, others
  if (ch.type === 'cat') {
    const own = ALL.filter((w) => w.cat === ch.cat)
    const ens = new Set(own.map((w) => w.en))
    const fresh = own.filter((w) => !recent.includes(keyOf(w)))
    correct = pick(fresh.length ? fresh : own)
    others = ALL.filter((w) => w.cat !== ch.cat && !ens.has(w.en))
  } else {
    correct = ch.target
    const same = ALL.filter((w) => w.cat === correct.cat && w.en !== correct.en)
    others = same.length >= lanes - 1 ? same : ALL.filter((w) => w.en !== correct.en)
  }
  const used = new Set([correct.en, correct.id]), rest = []
  for (const w of shuffle(others)) { if (rest.length >= lanes - 1) break; if (used.has(w.en) || used.has(w.id)) continue; used.add(w.en); used.add(w.id); rest.push(w) }
  const at = Math.floor(Math.random() * lanes)
  let k = 0
  return { correct, p: 0, boost: false, decided: 1, items: Array.from({ length: lanes }, (_, lane) => (lane === at ? { w: correct, ok: true, lane } : { w: rest[k++], ok: false, lane })) }
}

const Speak = ({ text, label = 'Dengarkan', className, rate }) => synth ? (
  <button type="button" onClick={(e) => { e.stopPropagation(); say(text, rate) }} aria-label={`${label}: ${text}`} title={label}
    className={cx('inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-rose-dark transition hover:bg-rose/10 active:scale-95', className)}>
    <Volume2 size={15} aria-hidden="true" />
  </button>
) : null

/** Kartu kata untuk belajar: gambar, kata Inggris + suara, arti, contoh kalimat */
function WordCard({ w, note }) {
  return (
    <li className="glass-strong flex gap-3 p-2.5" translate="no">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-charcoal/[0.04] text-2xl dark:bg-white/5" aria-hidden="true">{w.pic}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1"><span className="t-bold truncate text-sm" lang="en">{w.en}</span><Speak text={w.en} /><span className="ml-auto shrink-0 text-[11px] opacity-60">{note}</span></p>
        <p className="truncate text-xs opacity-70">{w.id}</p>
        <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug opacity-75"><span lang="en" className="min-w-0 flex-1 italic">{w.ex}</span><Speak text={w.ex} label="Dengarkan kalimat" rate={0.8} className="!h-6 !w-6 -mt-0.5" /></p>
      </div>
    </li>
  )
}

function Dictionary() {
  const [cat, setCat] = useState(WORD_CATS[0].id)
  const c = catById(cat)
  return (
    <>
      <div className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
        {WORD_CATS.map((x) => (
          <button key={x.id} type="button" onClick={() => setCat(x.id)} aria-pressed={cat === x.id}
            className={cx('t-med flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs transition', cat === x.id ? 'bg-rose text-white' : 'bg-charcoal/5 hover:bg-charcoal/10 dark:bg-white/8')}>
            <span aria-hidden="true">{x.pic}</span>{x.short ?? x.name}
          </button>
        ))}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{c.words.map((w) => <WordCard key={w.en} w={{ ...w, cat }} />)}</ul>
    </>
  )
}

function Scores({ data }) {
  const rows = Object.entries(data.word_game ?? {}).filter(([id]) => USERS[id])
    .map(([id, r]) => ({ id, best: Object.fromEntries(LEVELS.map((l) => [l.id, r?.[l.id]?.best ?? 0])), learned: Object.keys(r?.learned ?? {}).length }))
    .sort((a, b) => b.best.hard - a.best.hard || b.best.medium - a.best.medium || b.best.easy - a.best.easy)
  if (!rows.length) return <p className="text-sm opacity-60">Belum ada skor. Jadilah yang pertama bermain!</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-[11px] opacity-60"><th className="pb-2 font-normal">Pemain</th>{LEVELS.map((l) => <th key={l.id} className="pb-2 text-right font-normal">{l.name}</th>)}<th className="pb-2 text-right font-normal">Kata</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-charcoal/8 dark:border-white/8">
              <td className="py-2"><span className="flex min-w-0 items-center gap-2"><Avatar who={r.id} size={24} ring={false} /><span translate="no" className="truncate">{USERS[r.id].short}</span></span></td>
              {LEVELS.map((l) => <td key={l.id} className="t-med py-2 text-right tabular-nums">{r.best[l.id] || '–'}</td>)}
              <td className="py-2 text-right tabular-nums opacity-70">{r.learned}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function WordCatch() {
  const { data, user, setPath, celebrate } = useStore()
  const mine = data.word_game?.[user] ?? {}
  const weak = (mine.weak ?? []).filter((k) => byKey.has(k))
  const [phase, setPhase] = useState('menu') // menu | play | over
  const [levelId, setLevelId] = useState(() => { try { return localStorage.getItem('fh-word-level') || 'easy' } catch { return 'easy' } })
  const [catSel, setCatSel] = useState('mix')
  const [sound, setSound] = useState(soundPref.on)
  const [, setFrame] = useState(0)
  const [live, setLive] = useState('')
  const [result, setResult] = useState(null)
  const g = useRef(null)
  const field = useRef(null)
  const drag = useRef(false)
  const lv = levelById(levelId)

  const toggleSound = () => { soundPref.on = !soundPref.on; setSound(soundPref.on); try { localStorage.setItem('fh-word-sound', soundPref.on ? '1' : '0') } catch { /* abaikan */ } if (!soundPref.on) synth?.cancel() }
  const chooseLevel = (id) => { setLevelId(id); try { localStorage.setItem('fh-word-level', id) } catch { /* abaikan */ } }

  const promptOf = (s) => {
    const ch = s.ch
    if (ch.type === 'cat') { const c = catById(ch.cat); return { text: `Tangkap semua nama ${c.name.toLowerCase()}!`, sub: c.en, pic: c.pic } }
    if (ch.type === 'mean') return { text: `Tangkap arti kata “${ch.target.id}”!`, pic: s.lv.pics ? ch.target.pic : null }
    return { text: 'Dengarkan, lalu tangkap kata yang diucapkan!', listen: true }
  }

  const newWave = (s) => {
    if (!s.ch || s.ch.left <= 0) s.ch = nextChallenge(s.lv, s.catSel, s.recent, s.weak)
    s.wave = makeWave(s.ch, s.lanes, s.recent)
    s.recent = [keyOf(s.wave.correct), ...s.recent].slice(0, 8)
    s.stage = 'fall'
    if (s.ch.type === 'listen') setTimeout(() => say(s.wave.correct.en), 150)
    setLive(promptOf(s).text)
  }

  const start = () => {
    const narrow = typeof window !== 'undefined' && window.innerWidth < 420
    g.current = {
      lv, catSel, weak, lanes: narrow ? Math.min(lv.lanes, 4) : lv.lanes, fall: lv.fall, score: 0, hearts: lv.hearts, combo: 0, bestCombo: 0,
      right: 0, total: 0, caught: new Map(), missed: new Map(), recent: [], ch: null, wave: null, stage: 'fall', wait: 0, flash: null, paused: false, basket: 0,
    }
    g.current.basket = Math.floor(g.current.lanes / 2)
    newWave(g.current)
    setResult(null); setPhase('play')
    window.scrollTo({ top: 0 })
  }

  const finish = () => {
    const s = g.current
    if (!s) return
    synth?.cancel()
    const prev = mine[s.lv.id]?.best ?? 0
    const record = s.score > prev && s.score > 0
    const caughtKeys = [...s.caught.keys()], missedKeys = [...s.missed.keys()]
    if (s.total > 0) {
      setPath('word_game', (all = {}) => {
        const me = all[user] ?? {}
        const lr = me[s.lv.id] ?? { best: 0, plays: 0 }
        const learned = { ...(me.learned ?? {}) }
        caughtKeys.forEach((k) => { learned[k] = (learned[k] || 0) + 1 })
        const weakNext = [...missedKeys, ...(me.weak ?? []).filter((k) => !caughtKeys.includes(k) && !missedKeys.includes(k))].slice(0, 40)
        return { ...all, [user]: { ...me, [s.lv.id]: { best: Math.max(lr.best || 0, s.score), plays: (lr.plays || 0) + 1, last: new Date().toISOString() }, learned, weak: weakNext } }
      })
    }
    if (record) { celebrate(); beep('win') }
    setResult({ score: s.score, right: s.right, total: s.total, bestCombo: s.bestCombo, record, prev, lv: s.lv,
      caught: [...s.caught.values()], missed: [...s.missed.values()] })
    setPhase('over')
  }

  const resolve = (s) => {
    const got = s.wave.items.find((it) => it.lane === s.basket)
    got.caught = true
    const w = s.wave.correct
    s.total++; s.ch.left--
    if (got.ok) {
      s.combo++; s.right++; s.bestCombo = Math.max(s.bestCombo, s.combo)
      const pts = Math.round((s.lv.base + Math.round((1 - s.wave.decided) * 10)) * (1 + Math.min(s.combo - 1, 10) * 0.1))
      s.score += pts
      s.caught.set(keyOf(w), w); s.missed.delete(keyOf(w))
      const faster = s.right % 6 === 0 && s.fall > s.lv.min
      if (faster) s.fall = Math.max(s.lv.min, s.fall * 0.88)
      s.flash = { ok: true, text: `+${pts}`, faster }
      beep('ok'); say(w.en)
      setLive(`Benar! ${w.en} artinya ${w.id}. Tambah ${pts} poin.`)
      s.wait = 0.8
    } else {
      s.hearts--; s.combo = 0
      s.missed.set(keyOf(w), w)
      s.flash = { ok: false, text: `${got.w.en} ✗` }
      beep('bad'); setTimeout(() => say(w.en), 250)
      setLive(`Kurang tepat. Jawabannya ${w.en}, artinya ${w.id}.`)
      s.wait = 1.6
    }
    s.stage = 'result'
  }

  // Putaran permainan
  useEffect(() => {
    if (phase !== 'play') return
    let raf, last = performance.now()
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const s = g.current
      if (s && !s.paused) {
        if (s.stage === 'fall') {
          s.wave.p += (dt / s.fall) * (s.wave.boost ? 7 : 1)
          if (s.wave.p >= 1) { s.wave.p = 1; resolve(s) }
        } else if (s.stage === 'result') {
          s.wait -= dt
          if (s.wait <= 0) { s.flash = null; if (s.hearts <= 0) { finish(); return } newWave(s) }
        }
      }
      setFrame((f) => (f + 1) % 1e6)
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    const vis = () => { if (document.hidden && g.current) g.current.paused = true }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis) }
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => synth?.cancel(), [])

  // Kendali
  const move = (lane) => { const s = g.current; if (!s || s.paused || s.stage !== 'fall') return; s.basket = Math.max(0, Math.min(s.lanes - 1, lane)) }
  const drop = () => { const s = g.current; if (!s || s.paused || s.stage !== 'fall' || s.wave.boost) return; s.wave.boost = true; s.wave.decided = s.wave.p }
  const togglePause = () => { const s = g.current; if (!s) return; s.paused = !s.paused; setFrame((f) => f + 1) }
  useEffect(() => {
    if (phase !== 'play') return
    const h = (e) => {
      if (e.target.closest?.('input, textarea, select, [role=dialog]')) return
      const s = g.current, k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); move(s.basket - 1) }
      else if (k === 'arrowright' || k === 'd') { e.preventDefault(); move(s.basket + 1) }
      else if (k === 'arrowdown' || k === ' ' || k === 's' || (k === 'enter' && !e.target.closest?.('button'))) { e.preventDefault(); drop() }
      else if (/^[1-9]$/.test(k) && Number(k) <= s.lanes) move(Number(k) - 1)
      else if (k === 'p' || k === 'escape') { e.preventDefault(); togglePause() }
      else if (k === 'r' && s.ch?.type === 'listen') say(s.wave.correct.en)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [phase])

  const laneAt = (e) => { const r = field.current.getBoundingClientRect(); return Math.floor(((e.clientX - r.left) / r.width) * g.current.lanes) }
  const onDown = (e) => {
    if (e.target.closest('[data-ctl]')) return
    drag.current = true
    move(laneAt(e))
    if (e.target.closest('[data-word]')) drop()
  }
  const onMove = (e) => { if (drag.current && (e.pointerType !== 'mouse' || e.buttons)) move(laneAt(e)) }

  /* ── Tampilan ── */
  if (phase === 'play' && g.current) {
    const s = g.current, P = promptOf(s), W = 100 / s.lanes
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5 sm:gap-3">
        <Glass className="flex items-center gap-2 px-3 py-2">
          <span className="flex items-center gap-0.5" aria-label={`${s.hearts} nyawa`}>
            {Array.from({ length: s.lv.hearts }, (_, i) => <Heart key={i} size={16} aria-hidden="true" className={i < s.hearts ? 'fill-rose text-rose' : 'text-charcoal/20 dark:text-white/20'} />)}
          </span>
          <span className="t-bold ml-2 text-base tabular-nums" aria-label={`Skor ${s.score}`}>{s.score}</span>
          {s.combo > 1 && <span className="t-med rounded-full bg-[#F2C14E]/25 px-2 py-0.5 text-[11px] text-[#9A6B00] dark:text-[#F2C14E]">combo ×{s.combo}</span>}
          <span className="ml-auto text-[11px] opacity-60">{s.lv.name}</span>
          <IconButton icon={sound ? Volume2 : VolumeX} label={sound ? 'Matikan suara' : 'Nyalakan suara'} onClick={toggleSound} />
          <IconButton icon={s.paused ? Play : Pause} label={s.paused ? 'Lanjut (P)' : 'Jeda (P)'} onClick={togglePause} />
          <IconButton icon={Flag} label="Selesai" onClick={finish} />
        </Glass>

        <Glass className="flex min-h-[64px] items-center gap-3 px-4 py-3" translate="no">
          {P.pic && <span className="text-3xl" aria-hidden="true">{P.pic}</span>}
          {P.listen && (
            <button type="button" onClick={() => say(s.wave.correct.en)} aria-label="Dengar lagi (R)"
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-rose text-white shadow-[0_10px_22px_-12px_rgba(242,107,120,0.95)] active:scale-95"><Ear size={20} aria-hidden="true" /></button>
          )}
          <div className="min-w-0">
            <p className="t-bold text-[15px] leading-snug sm:text-lg">{P.text}</p>
            {P.sub && <p className="text-xs opacity-65">dalam bahasa Inggris: <span lang="en" className="t-med">{P.sub}</span></p>}
            {P.listen && <p className="text-xs opacity-65">Ketuk tombol telinga atau tekan R untuk mendengar lagi.</p>}
          </div>
        </Glass>

        <div ref={field} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = false }} onPointerCancel={() => { drag.current = false }}
          translate="no" role="application" aria-label="Arena Tangkap Kata"
          className="glass relative h-[clamp(320px,56vh,540px)] touch-none select-none overflow-hidden">
          {Array.from({ length: s.lanes }, (_, i) => (
            <div key={i} aria-hidden="true" className={cx('absolute inset-y-0 transition-colors', i === s.basket ? 'bg-rose/[0.06]' : i % 2 ? 'bg-charcoal/[0.015] dark:bg-white/[0.02]' : '')} style={{ left: `${i * W}%`, width: `${W}%` }} />
          ))}
          {s.wave.items.map((it) => {
            const done = s.stage === 'result'
            return (
              <div key={it.lane} className="absolute px-1" style={{ left: `${it.lane * W}%`, width: `${W}%`, top: `calc((100% - ${s.lv.pics ? 8.5 : 7.25}rem) * ${s.wave.p} + 0.5rem)` }}>
                <button type="button" data-word tabIndex={-1} aria-label={`Tangkap ${it.w.en}`} lang="en"
                  className={cx('flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl bg-white px-1 text-center shadow-[0_8px_20px_-12px_rgba(0,0,0,0.45)] ring-1 ring-charcoal/8 transition-[opacity,transform] duration-300 dark:bg-[#1c1c21] dark:ring-white/10',
                    s.lv.pics ? 'min-h-[4.25rem] py-1.5' : 'min-h-11 py-2',
                    done && it.ok && '!bg-[#62BE9A] text-white ring-0',
                    done && it.caught && !it.ok && '!bg-rose text-white ring-0',
                    done && !it.ok && !it.caught && 'opacity-30',
                    done && it.caught && it.ok && 'translate-y-4 scale-90')}>
                  {s.lv.pics && <span className="text-[26px] leading-none" aria-hidden="true">{it.w.pic}</span>}
                  <span className={cx('t-bold w-full break-words leading-tight', s.lanes >= 5 ? 'text-[12px] sm:text-[13px]' : 'text-[13px] sm:text-[15px]')}>{it.w.en}</span>
                </button>
              </div>
            )
          })}
          {/* keranjang */}
          <div aria-hidden="true" className="absolute bottom-2 flex justify-center px-2 transition-[left] duration-150 ease-out" style={{ left: `${s.basket * W}%`, width: `${W}%` }}>
            <div className={cx('relative flex h-14 w-full max-w-[7.5rem] items-end justify-center rounded-b-[1.6rem] rounded-t-md border-x-4 border-b-4 border-[#F2A774] bg-[#FFD3B6]/80 pb-1 text-2xl dark:bg-[#F2A774]/25',
              s.flash && (s.flash.ok ? 'ring-4 ring-[#62BE9A]/50' : 'ring-4 ring-rose/50'))}>
              <span className="absolute -top-2 left-1/2 h-2 w-[calc(100%+8px)] -translate-x-1/2 rounded-full bg-[#F2A774]" />
              🧺
              {s.flash && <span className={cx('t-bold absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs text-white', s.flash.ok ? 'bg-[#62BE9A]' : 'bg-rose')}>{s.flash.text}</span>}
            </div>
          </div>
          {s.flash?.faster && <p className="t-bold absolute inset-x-0 top-1/3 text-center text-lg text-rose-dark"><Sparkles size={18} className="mr-1 inline" aria-hidden="true" />Lebih cepat!</p>}
          {s.stage === 'result' && !s.flash?.ok && (
            <p className="t-med absolute inset-x-3 top-3 rounded-xl bg-white/95 px-3 py-2 text-center text-sm shadow dark:bg-[#1c1c21]/95">
              Jawabannya <span lang="en" className="t-bold text-[#3E9C78]">{s.wave.correct.pic} {s.wave.correct.en}</span> = {s.wave.correct.id}
            </p>
          )}
          {s.paused && (
            <div data-ctl className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/80 backdrop-blur-sm dark:bg-black/70">
              <p className="t-bold text-lg">Dijeda</p>
              <div className="flex gap-2"><Button icon={Play} onClick={togglePause}>Lanjut</Button><Button variant="ghost" icon={Flag} onClick={finish}>Selesai</Button></div>
            </div>
          )}
        </div>
        <p className="text-center text-[11px] opacity-60">
          <span className="md:hidden">Ketuk kata untuk menangkapnya, atau geser keranjang dengan jari.</span>
          <span className="max-md:hidden">Klik kata untuk menangkap · ← → atau A D geser keranjang · 1–{s.lanes} pilih jalur · ↓ / Spasi jatuhkan cepat · P jeda</span>
        </p>
        <p className="sr-only" aria-live="polite">{live}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <PageHeader img={COL_IMG.word_catch} title="Tangkap Kata" subtitle="Belajar bahasa Inggris sambil bermain: tangkap kata yang sesuai petunjuk." />

      {phase === 'over' && result && (
        <Glass className="p-4 md:p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs opacity-65">{result.record ? 'Rekor baru!' : 'Permainan selesai'} · {result.lv.name}</p>
              <p className="t-bold text-4xl tabular-nums text-rose-dark">{result.score}</p>
              <p className="mt-1 text-xs opacity-70">
                Benar {result.right} dari {result.total}{result.total ? ` (${Math.round((result.right / result.total) * 100)}%)` : ''} · combo terbaik ×{result.bestCombo}
                {!result.record && result.prev > 0 && ` · rekor kamu ${result.prev}`}
              </p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button icon={RotateCcw} onClick={start} className="flex-1 sm:flex-none">Main lagi</Button>
              <Button variant="ghost" onClick={() => setPhase('menu')} className="flex-1 sm:flex-none">Ganti level</Button>
            </div>
          </div>
          {result.missed.length > 0 && (<>
            <p className="t-bold mb-2 mt-4 text-sm">Perlu diulang</p>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{result.missed.map((w) => <WordCard key={keyOf(w)} w={w} />)}</ul>
          </>)}
          {result.caught.length > 0 && (<>
            <p className="t-bold mb-2 mt-4 text-sm">Berhasil ditangkap</p>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{result.caught.map((w) => <WordCard key={keyOf(w)} w={w} />)}</ul>
          </>)}
        </Glass>
      )}

      {phase === 'menu' && (
        <Glass className="p-4 md:p-5">
          <p className="t-bold mb-2 text-sm">Level</p>
          <div role="radiogroup" aria-label="Level" className="grid gap-2 sm:grid-cols-3">
            {LEVELS.map((l) => (
              <button key={l.id} type="button" role="radio" aria-checked={levelId === l.id} onClick={() => chooseLevel(l.id)}
                className={cx('glass-strong flex cursor-pointer items-center gap-3 p-3 text-left transition', levelId === l.id ? '!border-rose ring-2 ring-rose/30' : 'hover:border-rose/40')}>
                <span className="text-2xl" aria-hidden="true">{l.id === 'easy' ? '🐣' : l.id === 'medium' ? '🚲' : '🚀'}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><span className="t-bold text-sm">{l.name}</span><span className="text-[11px] opacity-60">{l.who}</span></span>
                  <span className="block text-xs opacity-70">{l.desc}</span>
                </span>
                {mine[l.id]?.best > 0 && <span className="t-med shrink-0 text-[11px] text-rose-dark" title="Rekor kamu">🏆 {mine[l.id].best}</span>}
              </button>
            ))}
          </div>

          <p className="t-bold mb-2 mt-4 text-sm">Kategori</p>
          <div className="flex flex-wrap gap-1.5">
            {[{ id: 'mix', name: 'Campur semua', pic: '🎲' }, ...WORD_CATS, ...(weak.length >= 2 ? [{ id: 'weak', name: `Kata sulit (${weak.length})`, pic: '🔁' }] : [])].map((c) => (
              <button key={c.id} type="button" onClick={() => setCatSel(c.id)} aria-pressed={catSel === c.id}
                className={cx('t-med flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition', catSel === c.id ? 'bg-rose text-white' : 'bg-charcoal/5 hover:bg-charcoal/10 dark:bg-white/8 dark:hover:bg-white/12')}>
                <span aria-hidden="true">{c.pic}</span>{c.short ?? c.name}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button icon={Play} onClick={start} className="max-sm:flex-1">Mulai main</Button>
            <Button variant="ghost" icon={sound ? Volume2 : VolumeX} onClick={toggleSound} className="max-sm:flex-1">{sound ? 'Suara nyala' : 'Suara mati'}</Button>
          </div>
          {!synth && <p className="mt-2 text-[11px] opacity-60">Peramban ini belum mendukung suara pengucapan.</p>}
        </Glass>
      )}

      <Collapsible id="word-howto" title="Cara main" img={COL_IMG.word_catch} phoneOpen={false} defaultOpen={false}>
        <ul className="list-disc space-y-1 pl-5 text-sm opacity-85">
          <li>Baca petunjuk di atas arena, misalnya <b>Tangkap semua nama buah!</b> atau <b>Tangkap arti kata “kucing”!</b></li>
          <li>Kata bahasa Inggris jatuh di setiap jalur. Kata yang jatuh di jalur keranjang akan tertangkap.</li>
          <li><b>HP:</b> ketuk kata yang benar, atau geser keranjang dengan jari.</li>
          <li><b>Mouse:</b> klik kata yang benar. <b>Keyboard:</b> ← → atau A D untuk geser, angka 1–5 pilih jalur, ↓ atau Spasi untuk menjatuhkan cepat, P untuk jeda.</li>
          <li>Makin cepat menangkap, makin besar poinnya. Jawaban benar berturut-turut memberi combo.</li>
          <li>Salah tangkap mengurangi satu nyawa. Kata yang salah masuk ke kategori <b>Kata sulit</b> untuk diulang.</li>
          <li>Setiap kata diucapkan dalam aksen Amerika supaya pengucapannya ikut terlatih.</li>
        </ul>
      </Collapsible>

      <Collapsible id="word-scores" title="Skor keluarga" img={COL_IMG.game_nights} phoneOpen={false}>
        <Scores data={data} />
      </Collapsible>

      <Collapsible id="word-dict" title="Kamus kata" img={COL_IMG.memorization} phoneOpen={false} defaultOpen={false}>
        <Dictionary />
      </Collapsible>
    </div>
  )
}
