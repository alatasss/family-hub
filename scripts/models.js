/* Model 3D semua gambar (dibuka oleh scripts/art.mjs di Chrome). Warna dasarnya hijau; sebagian benda kuning (TONES). */
import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22, metalness: 0, ...o })
const G = mat('#00C650'), D = mat('#006B31'), L = mat('#7BDF9D'), W = mat('#F7FAF8', { roughness: 0.55 }), Y = mat('#FFC21A'), K = mat('#17362A')
const SKIN = mat('#F2B38A', { roughness: 0.62, clearcoat: 0.15 }), INK = mat('#22302A'), HAIR = mat('#3A2620', { roughness: 0.6 }), ROSE = mat('#F08C7C', { roughness: 0.8, clearcoat: 0 }), CAT = mat('#F29A3E', { roughness: 0.6, clearcoat: 0.2 }), WOOD = mat('#9A6A43', { roughness: 0.7, clearcoat: 0.1 }), LEAF = mat('#2BA255', { roughness: 0.6, clearcoat: 0.2 }), GLASS = mat('#BFE9FF'), LAMP = mat('#FFD34D', { emissive: '#FFB400', emissiveIntensity: 0.55 })

const at = (m, p = [0, 0, 0], r = [0, 0, 0], s) => { m.position.set(...p); m.rotation.set(...r); if (s) m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); return m }
const mesh = (g, m, p, r, s) => at(new THREE.Mesh(g, m), p, r, s)
const box = (w, h, d, r, m, p, rot) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m, p, rot)
const ball = (r, m, p, s) => mesh(new THREE.SphereGeometry(r, 48, 32), m, p, undefined, s)
const ring = (R, r, m, p, rot, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 24, 72, arc), m, p, rot)
const pill = (r, len, m, p, rot) => mesh(new THREE.CapsuleGeometry(r, len, 12, 32), m, p, rot)
/** putaran profil [[jari-jari, tinggi], …] dengan sudut tumpul */
const lathe = (pts, m, p, rot) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64), m, p, rot)
const disc = (r, h, m, p, rot = [Math.PI / 2, 0, 0], b = 0.06) => { const q = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; q.push([r - b + Math.sin(a) * b, -h / 2 + b - Math.cos(a) * b]) } for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; q.push([r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b]) } return lathe([[0, -h / 2], ...q, [0, h / 2]], m, p, rot) }
/** bentuk dari path SVG (y ke bawah), ditebalkan */
const ext = (d, depth, m, p, rot, s = 1, bevel = 0.08) => {
  const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap((x) => SVGLoader.createShapes(x))
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 28 })
  g.center(); g.scale(1, -1, 1); g.index ? g.index.array.reverse() : flip(g); g.computeVertexNormals()
  return mesh(g, m, p, rot, s)
}
const flip = (g) => { for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n]; if (!a) continue; const k = a.itemSize, v = a.array; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < k; c++) { const t = v[(i + 1) * k + c]; v[(i + 1) * k + c] = v[(i + 2) * k + c]; v[(i + 2) * k + c] = t } } }
const tube = (pts, r, m, p, rot) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2] ?? 0))), 60, r, 18), m, p, rot)
const grp = (...c) => { const g = new THREE.Group(); g.add(...c.flat()); return g }
const put = (o, p, r, s) => at(o, p, r, s)

const HEART = 'M0 .85 C-1.1 .1 -1.15 -.35 -1.05 -.6 C-.85 -1.1 -.25 -1.05 0 -.55 C.25 -1.05 .85 -1.1 1.05 -.6 C1.15 -.35 1.1 .1 0 .85 Z'
const STAR = 'M0 -1 L.3 -.4 L.96 -.31 L.48 .15 L.6 .81 L0 .5 L-.6 .81 L-.48 .15 L-.96 -.31 L-.3 -.4 Z'
const CHECK = 'M-.62 .02 L-.4 -.2 L-.12 .08 L.45 -.5 L.67 -.28 L-.12 .52 Z'
const BOLT = 'M.15 -.8 L-.5 .15 L-.05 .15 L-.2 .8 L.5 -.2 L.05 -.2 Z'
const heart = (m, p, s = 1, r, d = 0.35) => ext(HEART, d, m, p, r, s, 0.16)
const check = (m, p, s, r) => ext(CHECK, 0.12, m, p, r, s, 0.04)

/* ── benda ── */
const I = {
  wallet: () => grp(box(1.5, 0.95, 0.1, 0.05, L, [-0.05, 0.62, -0.02], [0, 0, 0.14]), disc(0.2, 0.14, W, [0, 0.78, 0.02]), box(2.3, 1.6, 0.75, 0.22, G), box(2.3, 0.34, 0.8, 0.16, D, [0, 0.68, 0]), box(0.85, 0.56, 0.9, 0.2, D, [0.82, -0.08, 0.06]), disc(0.14, 0.12, Y, [0.72, -0.08, 0.53])),
  ring: () => grp(ring(0.85, 0.2, G, [0, -0.3, 0]), box(0.5, 0.22, 0.4, 0.08, D, [0, 0.6, 0]), mesh(new THREE.ConeGeometry(0.62, 0.62, 8), W, [0, 0.88, 0], [Math.PI, 0.3, 0]), mesh(new THREE.CylinderGeometry(0.4, 0.62, 0.24, 8), L, [0, 1.3, 0], [0, 0.3, 0])),
  tiles: () => grp(...[-0.58, 0.58].flatMap((x) => [-0.58, 0.58].map((y) => box(0.96, 0.96, 0.5, 0.22, x > 0 && y > 0 ? L : G, [x, y, 0])))),
  target: () => grp(disc(1.2, 0.3, G), disc(0.88, 0.36, W), disc(0.58, 0.42, G), disc(0.26, 0.5, Y), tube([[0.05, 0.05, 0.3], [1, 0.95, 1.2]], 0.075, D), box(0.42, 0.42, 0.1, 0.05, D, [1.02, 0.98, 1.22], [0, 0, 0.78])),
  clipboard: (mark) => grp(box(1.75, 2.25, 0.28, 0.2, G), box(1.4, 1.8, 0.1, 0.08, W, [0, -0.1, 0.16]), box(0.85, 0.36, 0.34, 0.14, D, [0, 1.06, 0.1]), ...(mark === 'cross' ? [box(0.26, 0.9, 0.16, 0.06, G, [0, -0.1, 0.24]), box(0.9, 0.26, 0.16, 0.06, G, [0, -0.1, 0.24])] : [0.38, -0.12, -0.62].flatMap((y, i) => [i < 2 ? check(G, [-0.42, y, 0.26], 0.3) : box(0.26, 0.26, 0.1, 0.06, Y, [-0.42, y, 0.24]), box(0.68, 0.16, 0.1, 0.05, L, [0.2, y, 0.24])]))),
  pram: () => grp(ext('M-1.05 0 A1.05 1 0 0 0 1.05 0 Z', 0.95, G, [0, -0.1, 0], [0, 0, 0], 1, 0.08), ext('M-1.05 0 A1.05 1.05 0 0 1 0 -1.05 V0 Z', 0.95, D, [-0.5, 0.95, 0], [0, 0, 0], 1, 0.08), box(2.3, 0.18, 1.2, 0.08, W, [0, 0.38, 0]), tube([[1, 0.4], [1.35, 1], [1.7, 1.05]], 0.08, D), ...[-0.6, 0.6].flatMap((x) => [0.55, -0.55].flatMap((z) => [disc(0.32, 0.2, K, [x, -0.95, z]), disc(0.13, 0.26, Y, [x, -0.95, z])]))),
  safe: () => grp(box(2.2, 2.1, 1.5, 0.22, G), box(1.7, 1.6, 0.2, 0.14, L, [0, 0, 0.74]), disc(0.48, 0.24, D, [-0.12, 0, 0.9]), disc(0.18, 0.34, Y, [-0.12, 0, 0.94]), ...[0, 1, 2].map((k) => box(1.2, 0.12, 0.12, 0.05, W, [-0.12, 0, 1], [0, 0, k * 1.047])), disc(0.18, 0.34, Y, [-0.12, 0, 1.02]), box(0.14, 0.5, 0.2, 0.06, D, [0.64, 0, 0.9]), box(0.42, 0.26, 0.9, 0.08, D, [-0.65, -1.12, 0]), box(0.42, 0.26, 0.9, 0.08, D, [0.65, -1.12, 0])),
  hearts: () => grp(heart(L, [-0.5, 0.42, -0.35], 0.82, [0, 0, 0.22]), heart(G, [0.28, -0.2, 0.25], 1.15, [0, 0, -0.14], 0.5)),
  medkit: () => grp(tube([[-0.5, 0.7], [-0.46, 1.15], [0, 1.2], [0.46, 1.15], [0.5, 0.7]], 0.12, D), box(2.4, 1.75, 0.95, 0.3, G), box(0.36, 1.05, 0.22, 0.08, W, [0, -0.02, 0.45]), box(1.05, 0.36, 0.22, 0.08, W, [0, -0.02, 0.45])),
  house: (o = {}) => grp(box(0.34, 0.8, 0.34, 0.06, D, [0.7, 0.95, -0.25]), box(1.9, 1.35, 1.5, 0.1, W, [0, -0.42, 0]), ext('M0 -.95 L1.35 .2 A.12 .12 0 0 1 1.25 .4 H-1.25 A.12 .12 0 0 1 -1.35 .2 Z', 1.7, G, [0, 0.62, 0], [0, 0, 0], 1, 0.1), box(0.5, 0.8, 0.14, 0.12, D, [0, -0.7, 0.76]), ball(0.055, Y, [0.14, -0.7, 0.86]), ...[-0.62, 0.62].map((x) => box(0.36, 0.4, 0.12, 0.08, o.night ? LAMP : o.win ?? Y, [x, -0.4, 0.76])), box(0.12, 0.42, 0.42, 0.05, o.night ? LAMP : o.win ?? Y, [0.94, -0.4, 0.1]), heart(W, [0, 0.62, 0.96], 0.26, undefined, 0.2)),
  mosque: () => grp(box(1.7, 1, 1.3, 0.1, W, [0, -0.55, 0]), mesh(new THREE.SphereGeometry(0.78, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2), G, [0, -0.06, 0], undefined, [1, 1.15, 0.85]), lathe([[0, 0.5], [0.05, 0.42], [0.05, 0]], Y, [0, 0.8, 0]), ring(0.16, 0.055, Y, [0.02, 1.42, 0], [0, 0, 0.9], 4.4), box(0.46, 0.66, 0.14, 0.2, D, [0, -0.72, 0.66]), ...[-1.12, 1.12].flatMap((x) => [pill(0.17, 1.35, W, [x, -0.3, 0]), mesh(new THREE.ConeGeometry(0.25, 0.5, 32), G, [x, 0.85, 0]), disc(0.25, 0.12, D, [x, 0.58, 0], [0, 0, 0])])),
  people: () => grp(...[[-0.72, 0, -0.25, D, 1], [0.72, 0, -0.25, L, 1]].flatMap(([x, y, z, m, s]) => [ball(0.42 * s, m, [x, 0.72 + y, z]), ext('M-.62 .7 V0 A.62 .62 0 0 1 .62 0 V.7 Z', 0.5, m, [x, -0.38, z], undefined, 1, 0.12)]), ball(0.46, G, [0, 0.45, 0.45]), ext('M-.66 .7 V0 A.66 .66 0 0 1 .66 0 V.7 Z', 0.55, G, [0, -0.62, 0.45], undefined, 1, 0.14)),
  person: () => grp(ball(0.62, G, [0, 0.75, 0]), ext('M-.95 .8 V.1 A.95 .8 0 0 1 .95 .1 V.8 Z', 0.7, D, [0, -0.6, 0], undefined, 1, 0.16)),
  suitcase: () => grp(tube([[-0.36, 0.9], [-0.36, 1.5], [0.36, 1.5], [0.36, 0.9]], 0.09, D), box(1.8, 2.05, 0.95, 0.28, G), ...[-0.5, 0, 0.5].map((x) => box(0.16, 1.75, 1.06, 0.07, D, [x, 0, 0])), box(0.5, 0.36, 0.12, 0.08, Y, [0.52, 0.5, 0.56]), ...[-0.6, 0.6].map((x) => ball(0.17, K, [x, -1.12, 0.2]))),
  gamepad: () => grp(ext('M-.75 -.6 H.75 C1.45 -.6 1.6 .45 1.42 .78 C1.2 1.1 .85 .75 .58 .42 H-.58 C-.85 .75 -1.2 1.1 -1.42 .78 C-1.6 .45 -1.45 -.6 -.75 -.6 Z', 0.45, G, undefined, undefined, 1, 0.16), box(0.62, 0.2, 0.2, 0.06, W, [-0.72, 0.16, 0.42]), box(0.2, 0.62, 0.2, 0.06, W, [-0.72, 0.16, 0.42]), ball(0.14, Y, [0.72, 0.36, 0.4]), ball(0.14, W, [0.96, 0.12, 0.4]), ball(0.14, L, [0.5, 0.1, 0.4]), disc(0.17, 0.2, D, [0, -0.06, 0.42])),
  chats: () => grp(ext('M-1 -.7 H.7 A.35 .35 0 0 1 1.05 -.35 V.3 A.35 .35 0 0 1 .7 .65 H-.4 L-.85 1.05 V.65 H-1 A.35 .35 0 0 1 -1.35 .3 V-.35 A.35 .35 0 0 1 -1 -.7 Z', 0.3, G, [-0.3, 0.42, -0.2], undefined, 0.9, 0.1), ext('M-.7 -.6 H.7 A.3 .3 0 0 1 1 -.3 V.25 A.3 .3 0 0 1 .7 .55 H.6 V.95 L.15 .55 H-.7 A.3 .3 0 0 1 -1 .25 V-.3 A.3 .3 0 0 1 -.7 -.6 Z', 0.3, W, [0.45, -0.5, 0.35], undefined, 0.9, 0.1), ...[-0.36, 0, 0.36].map((x) => ball(0.12, D, [0.45 + x, -0.42, 0.64]))),
  bubble: () => grp(ext('M-.9 -.85 H.9 A.45 .45 0 0 1 1.35 -.4 V.35 A.45 .45 0 0 1 .9 .8 H-.2 L-.8 1.3 V.8 H-.9 A.45 .45 0 0 1 -1.35 .35 V-.4 A.45 .45 0 0 1 -.9 -.85 Z', 0.45, G, undefined, undefined, 1, 0.14), heart(W, [0, 0.2, 0.42], 0.6, undefined, 0.2)),
  book: () => grp(box(1.75, 2.2, 0.16, 0.08, G, [0, 0, 0.3]), box(1.6, 2.02, 0.5, 0.05, W, [0.04, 0, 0]), box(1.75, 2.2, 0.16, 0.08, G, [0, 0, -0.3]), box(0.22, 2.2, 0.76, 0.1, D, [-0.82, 0, 0]), heart(W, [0.1, 0.15, 0.42], 0.5, undefined, 0.1), box(0.22, 0.6, 0.1, 0.04, Y, [0.5, -1.1, 0])),
  openbook: () => grp(box(1.3, 1.75, 0.14, 0.06, G, [-0.66, 0, -0.1], [0, 0.32, 0]), box(1.3, 1.75, 0.14, 0.06, G, [0.66, 0, -0.1], [0, -0.32, 0]), box(1.2, 1.6, 0.2, 0.08, W, [-0.62, 0.03, 0.06], [0, 0.32, 0]), box(1.2, 1.6, 0.2, 0.08, W, [0.62, 0.03, 0.06], [0, -0.32, 0]), ...[0.35, 0, -0.35].flatMap((y) => [box(0.75, 0.1, 0.06, 0.03, L, [-0.62, y, 0.2], [0, 0.32, 0]), box(0.75, 0.1, 0.06, 0.03, L, [0.62, y, 0.2], [0, -0.32, 0])]), box(0.2, 0.8, 0.1, 0.04, Y, [0.08, -0.75, 0.14])),
  books: () => grp(box(2.1, 0.46, 1.4, 0.1, D, [0, -0.7, 0]), box(1.95, 0.34, 1.42, 0.04, W, [0.1, -0.7, 0.02]), box(2, 0.5, 1.3, 0.1, G, [-0.08, -0.2, 0], [0, 0.18, 0]), box(1.85, 0.36, 1.34, 0.04, W, [0.04, -0.2, 0.02], [0, 0.18, 0]), box(1.9, 0.46, 1.3, 0.1, L, [0.05, 0.3, 0], [0, -0.14, 0]), box(0.18, 0.5, 1.36, 0.05, Y, [-0.5, 0.3, 0], [0, -0.14, 0])),
  cash: () => grp(...[0, 1, 2].map((k) => box(2.2, 0.22, 1.2, 0.07, k === 2 ? G : k ? L : D, [0, -0.5 + k * 0.28, 0], [0, k * 0.1 - 0.1, 0])), disc(0.34, 0.12, W, [0, 0.16, 0], [0, 0, 0]), disc(0.42, 0.2, Y, [0.85, 0.35, 0.62], [1.2, 0.3, 0]), box(0.3, 0.98, 1.26, 0.05, W, [-0.72, -0.2, 0], [0, 0.02, 0])),
  coins: () => grp(...[0, 1, 2, 3].map((k) => disc(0.72, 0.26, k % 2 ? L : G, [-0.45 + (k % 2) * 0.05, -0.8 + k * 0.27, 0], [0, 0, 0])), ...[0, 1].map((k) => disc(0.72, 0.26, k ? G : D, [0.75, -0.8 + k * 0.27, 0.35], [0, 0, 0])), disc(0.6, 0.24, Y, [0.72, 0.25, 0.4], [1.25, 0.2, 0]), disc(0.38, 0.28, mat('#FFD95A'), [0.72, 0.25, 0.4], [1.25, 0.2, 0])),
  piggy: () => grp(ball(1, G, [0, 0, 0], [1.2, 0.98, 0.95]), disc(0.36, 0.3, L, [1.15, -0.02, 0], [0, 0, Math.PI / 2]), ...[0.12, -0.12].map((z) => ball(0.06, D, [1.31, -0.02, z])), ...[0.42, -0.42].map((z) => mesh(new THREE.ConeGeometry(0.24, 0.45, 24), D, [0.55, 0.92, z], [z, 0, -0.3])), ball(0.09, K, [0.88, 0.36, 0.5]), ...[[-0.55, 0.45], [0.55, 0.45], [-0.55, -0.45], [0.55, -0.45]].map(([x, z]) => pill(0.2, 0.3, D, [x, -0.95, z])), box(0.6, 0.08, 0.18, 0.04, D, [-0.1, 0.96, 0]), disc(0.36, 0.14, Y, [-0.1, 1.3, 0], [Math.PI / 2, 0, 0])),
  cards: () => grp(box(2.3, 1.45, 0.14, 0.07, L, [-0.12, 0.42, -0.35], [0, 0, 0.12]), box(2.4, 1.5, 0.16, 0.08, G, [0.08, -0.12, 0.15]), box(2.42, 0.28, 0.17, 0.02, K, [0.08, 0.26, 0.16]), box(0.46, 0.34, 0.1, 0.06, Y, [-0.68, -0.38, 0.24]), box(0.8, 0.12, 0.06, 0.03, W, [0.62, -0.45, 0.25])),
  charity: () => grp(box(1.9, 1.35, 1.35, 0.16, G, [0, -0.45, 0]), box(2.05, 0.3, 1.5, 0.12, D, [0, 0.24, 0]), box(0.8, 0.08, 0.2, 0.04, K, [0, 0.4, 0]), heart(W, [0, -0.5, 0.72], 0.5, undefined, 0.12), disc(0.42, 0.14, Y, [0, 0.82, 0], [Math.PI / 2, 0, 0])),
  shield: () => grp(ext('M0 -1.2 L1 -.82 V.1 C1 .75 .5 1.12 0 1.35 C-.5 1.12 -1 .75 -1 .1 V-.82 Z', 0.35, D, undefined, undefined, 1.08, 0.14), ext('M0 -1.2 L1 -.82 V.1 C1 .75 .5 1.12 0 1.35 C-.5 1.12 -1 .75 -1 .1 V-.82 Z', 0.35, G, [0, 0, 0.16], undefined, 0.88, 0.12), check(W, [0, 0, 0.5], 1)),
  bank: () => grp(box(2.4, 0.26, 1.3, 0.08, D, [0, -1, 0]), box(2.1, 0.22, 1.1, 0.06, G, [0, -0.78, 0]), ...[-0.78, -0.26, 0.26, 0.78].map((x) => disc(0.16, 1.05, W, [x, -0.16, 0.3], [0, 0, 0], 0.03)), box(1.9, 1, 0.5, 0.04, L, [0, -0.16, -0.25]), box(2.2, 0.22, 1.2, 0.06, D, [0, 0.46, 0]), ext('M0 -.5 L1.2 .25 H-1.2 Z', 1, G, [0, 0.95, 0], undefined, 1, 0.08), disc(0.17, 0.12, Y, [0, 0.86, 0.66])),
  broom: () => put(grp(pill(0.1, 1.7, D, [0, 0.95, 0]), box(0.62, 0.3, 0.5, 0.12, Y, [0, -0.02, 0]), mesh(new THREE.CylinderGeometry(0.34, 0.85, 1.1, 40), G, [0, -0.7, 0], undefined, [1, 1, 0.6]), ...[-0.42, 0, 0.42].map((x) => box(0.07, 0.7, 0.1, 0.03, D, [x, -0.85, 0.46], [0.12, 0, x * 0.35]))), [0, 0, 0], [0, 0, -0.42]),
  bowl: () => grp(ball(0.95, W, [0, 0.1, 0], [1, 0.62, 1]), lathe([[0, -0.9], [0.5, -0.9], [0.5, -0.78], [0.95, -0.45], [1.2, 0.15], [1.22, 0.25], [1.12, 0.25], [1.05, 0.12], [0, 0.1]], G), ring(1.17, 0.07, D, [0, 0.24, 0], [Math.PI / 2, 0, 0]), ball(0.3, Y, [0.3, 0.6, 0.35]), ball(0.22, L, [-0.4, 0.58, 0.4]), tube([[-0.2, 0.4, -0.2], [0.9, 1.5, -0.5]], 0.055, D), tube([[0, 0.4, -0.3], [1.15, 1.4, -0.55]], 0.055, D)),
  basket: () => grp(ball(0.42, Y, [-0.5, 0.35, 0.1]), ball(0.4, L, [0.12, 0.42, 0.2]), box(0.5, 0.95, 0.4, 0.1, W, [0.62, 0.5, -0.05], [0, 0, -0.1]), box(0.52, 0.26, 0.42, 0.08, D, [0.64, 0.74, -0.05], [0, 0, -0.1]), mesh(new THREE.CylinderGeometry(1.2, 0.92, 1.15, 4, 1).rotateY(Math.PI / 4), G, [0, -0.5, 0], undefined, [1.15, 1, 0.8]), box(2.2, 0.26, 1.6, 0.11, D, [0, 0.08, 0]), ...[-0.5, 0, 0.5].map((x) => box(0.14, 0.62, 0.1, 0.05, L, [x, -0.5, 0.62], [-0.14, 0, 0]))),
  bill: () => grp(ext('M-.85 -1.1 H.85 V1.1 L.57 .86 L.28 1.1 L0 .86 L-.28 1.1 L-.57 .86 L-.85 1.1 Z', 0.16, G, undefined, undefined, 1, 0.07), pill(0.2, 1.7, D, [0, 1.12, 0.05], [0, 0, Math.PI / 2]), ...[0.6, 0.22].map((y, i) => box(i ? 0.7 : 1.1, 0.15, 0.08, 0.04, W, [i ? -0.2 : 0, y, 0.17])), ext(BOLT, 0.14, Y, [0.2, -0.42, 0.24], undefined, 0.68, 0.06)),
  calendar: () => grp(box(2.1, 1.95, 0.5, 0.22, W, [0, -0.12, 0]), box(2.14, 0.66, 0.56, 0.2, G, [0, 0.66, 0]), ...[-0.55, 0.55].map((x) => pill(0.1, 0.36, D, [x, 1.04, 0.12])), ...[-0.6, 0, 0.6].flatMap((x, i) => [0.05, -0.5].map((y, k) => box(0.34, 0.34, 0.12, 0.08, i === 1 && k === 1 ? Y : L, [x, y, 0.24])))),
  bottle: () => put(grp(disc(0.62, 1.5, W, [0, -0.45, 0], [0, 0, 0], 0.18), disc(0.64, 0.7, L, [0, -0.78, 0], [0, 0, 0], 0.18), disc(0.6, 0.34, G, [0, 0.42, 0], [0, 0, 0], 0.1), lathe([[0, 1.15], [0.15, 1.12], [0.19, 0.98], [0.16, 0.82], [0.42, 0.62], [0.44, 0.5]], D), ...[-0.2, -0.5, -0.8].map((y) => box(0.3, 0.07, 0.06, 0.03, D, [0.1, y, 0.62]))), [0, 0, 0], [0, 0, -0.28]),
  ruler: () => put(grp(box(2.7, 0.85, 0.3, 0.12, G), ...Array.from({ length: 7 }, (_, i) => box(0.09, i % 2 ? 0.24 : 0.42, 0.08, 0.03, W, [-1.08 + i * 0.36, i % 2 ? 0.28 : 0.19, 0.16])), disc(0.1, 0.34, Y, [1.14, -0.2, 0])), [0, 0, 0], [0, 0, 0.5]),
  syringe: () => put(grp(disc(0.36, 1.35, W, [0, 0, 0], [0, 0, 0], 0.1), disc(0.38, 0.7, G, [0, -0.28, 0], [0, 0, 0], 0.08), box(1, 0.16, 0.5, 0.07, D, [0, 0.75, 0]), pill(0.1, 0.6, D, [0, 1.05, 0]), box(0.7, 0.16, 0.5, 0.07, D, [0, 1.45, 0]), disc(0.16, 0.25, Y, [0, -0.78, 0], [0, 0, 0]), pill(0.035, 0.6, K, [0, -1.15, 0])), [0, 0, 0], [0, 0, -0.75]),
  gradcap: () => grp(disc(0.75, 0.75, G, [0, -0.3, 0], [0, 0, 0], 0.1), box(2, 0.18, 2, 0.06, D, [0, 0.2, 0], [0, 0.78, 0]), ball(0.12, Y, [0, 0.34, 0]), tube([[0, 0.34, 0], [0.8, 0.36, 0.5], [1.05, -0.1, 0.62], [1.05, -0.45, 0.62]], 0.05, Y), pill(0.12, 0.2, Y, [1.05, -0.6, 0.62])),
  star: () => grp(ext(STAR, 0.4, G, undefined, undefined, 1.25, 0.2), ...[-0.22, 0.22].map((x) => ball(0.075, K, [x, 0.12, 0.42])), ring(0.2, 0.04, K, [0, -0.02, 0.42], [0, 0, Math.PI + 0.35], Math.PI - 0.7)),
  folder: () => grp(box(2.1, 1.6, 0.16, 0.1, D, [0, 0.05, -0.28]), box(0.95, 0.4, 0.16, 0.1, D, [-0.56, 0.86, -0.28]), box(1.7, 1.5, 0.1, 0.04, W, [0.04, 0.28, -0.08], [0, 0, 0.03]), box(2.2, 1.45, 0.22, 0.11, G, [0, -0.15, 0.16], [-0.12, 0, 0]), box(0.75, 0.16, 0.08, 0.04, W, [-0.5, -0.5, 0.32], [-0.12, 0, 0])),
  phone: () => grp(box(1.35, 2.4, 0.26, 0.13, D), box(1.14, 2.02, 0.1, 0.05, W, [0, 0, 0.12]), ball(0.26, G, [0, 0.4, 0.2], [1, 1, 0.5]), ext('M-.45 .3 V0 A.45 .4 0 0 1 .45 0 V.3 Z', 0.08, G, [0, -0.12, 0.2], undefined, 0.95, 0.05), box(0.7, 0.2, 0.1, 0.08, Y, [0, -0.66, 0.2])),
  scroll: () => grp(box(1.5, 1.9, 0.16, 0.06, W), pill(0.2, 1.6, G, [0, 0.98, 0.05], [0, 0, Math.PI / 2]), pill(0.2, 1.6, G, [0, -0.98, 0.05], [0, 0, Math.PI / 2]), ...[0.5, 0.2, -0.1].map((y, i) => box(i === 2 ? 0.6 : 1, 0.11, 0.06, 0.03, L, [i === 2 ? -0.2 : 0, y, 0.12])), disc(0.26, 0.14, Y, [0.4, -0.42, 0.16])),
  cake: () => grp(disc(1.15, 0.2, L, [0, -1, 0], [0, 0, 0]), disc(0.98, 0.75, G, [0, -0.55, 0], [0, 0, 0], 0.12), ring(0.92, 0.12, W, [0, -0.2, 0], [Math.PI / 2, 0, 0]), disc(0.66, 0.6, D, [0, 0.05, 0], [0, 0, 0], 0.1), ring(0.6, 0.11, W, [0, 0.34, 0], [Math.PI / 2, 0, 0]), pill(0.08, 0.42, W, [0, 0.68, 0]), ball(0.13, Y, [0, 1.08, 0], [0.8, 1.4, 0.8])),
  capsule: () => grp(put(grp(mesh(new THREE.CapsuleGeometry(0.5, 1.2, 12, 40), W), disc(0.51, 0.75, G, [0, -0.36, 0], [0, 0, 0], 0.001), mesh(new THREE.SphereGeometry(0.51, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), G, [0, -0.6, 0])), [-0.2, 0.15, 0], [0, 0, -0.8]), disc(0.42, 0.26, Y, [0.85, -0.75, 0.4], [1.1, 0.3, 0])),
  hammer: () => put(grp(pill(0.14, 1.7, D, [0, -0.35, 0]), box(0.36, 0.42, 0.46, 0.1, Y, [0, -0.9, 0]), box(1.15, 0.6, 0.6, 0.16, G, [0.1, 0.85, 0]), box(0.32, 0.72, 0.72, 0.1, L, [0.72, 0.85, 0]), mesh(new THREE.ConeGeometry(0.32, 0.8, 4), G, [-0.75, 0.85, 0], [0, Math.PI / 4, Math.PI / 2], [1, 1, 0.7])), [0, 0, 0], [0, 0, -0.5]),
  boxes: () => grp(...[[-0.6, -0.55, 0, G], [0.62, -0.55, 0.1, D], [0.02, 0.6, 0, L]].flatMap(([x, y, z, m]) => [box(1.12, 1.08, 1.12, 0.1, m, [x, y, z]), box(0.26, 1.1, 1.14, 0.04, m === L ? Y : W, [x, y, z])])),
  car: () => grp(box(2.7, 0.75, 1.35, 0.28, G, [0, -0.2, 0]), ext('M-.95 .4 L-.6 -.3 A.2 .2 0 0 1 -.42 -.42 H.4 A.22 .22 0 0 1 .58 -.32 L1.05 .4 Z', 1.0, G, [0.02, 0.45, 0], undefined, 1, 0.1), ext('M-.72 .28 L-.48 -.22 H-.04 V.28 Z M.08 .28 V-.22 H.42 L.8 .28 Z', 1.24, K, [0.04, 0.42, 0], undefined, 0.98, 0.01), box(0.1, 0.46, 0.95, 0.04, K, [0.82, 0.42, 0], [0, 0, 0.56]), ...[-0.8, 0.82].flatMap((x) => [0.62, -0.62].flatMap((z) => [disc(0.36, 0.26, K, [x, -0.52, z]), disc(0.17, 0.3, W, [x, -0.52, z])])), ...[0.42, -0.42].map((z) => ball(0.15, Y, [1.3, -0.12, z], [0.6, 1, 1]))),
  crescent: () => grp(ext('M.25 -1.15 A1.15 1.15 0 1 0 .95 .65 A.95 .95 0 0 1 .25 -1.15 Z', 0.36, G, [-0.1, 0, 0], undefined, 1, 0.14), ext(STAR, 0.2, Y, [0.6, 0.42, 0.1], undefined, 0.46, 0.08)),
  beads: () => grp(...Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * Math.PI * 2 + Math.PI / 2 + 0.2; return ball(0.21, i % 5 === 4 ? W : G, [Math.cos(a) * 0.95, Math.sin(a) * 0.95 + 0.25, 0]) }), ball(0.26, Y, [0, -0.82, 0]), mesh(new THREE.ConeGeometry(0.26, 0.6, 24), D, [0, -1.25, 0])),
  plane: () => put(grp(pill(0.36, 1.9, W, [0, 0, 0], [0, 0, Math.PI / 2]), ball(0.33, G, [1.04, 0.02, 0], [1, 0.95, 0.95]), ext('M.42 0 L-.3 -1.5 H-.68 L-.4 0 L-.68 1.5 H-.3 Z', 0.1, G, [0, -0.08, 0], [Math.PI / 2, 0, 0], 1, 0.06), ext('M.2 0 L-.15 -.62 H-.4 L-.25 0 L-.4 .62 H-.15 Z', 0.08, D, [-1.12, 0.1, 0], [Math.PI / 2, 0, 0], 1, 0.05), ext('M-.3 0 H.35 L-.15 -.8 H-.45 Z', 0.1, G, [-1.05, 0.55, 0], undefined, 1, 0.05), ...[-0.5, -0.15, 0.2, 0.55].map((x) => ball(0.075, D, [x, 0.14, 0.33]))), [0, 0, 0], [0.55, -0.35, 0.3]),
  trophy: () => grp(lathe([[0, -0.35], [0.16, -0.35], [0.2, -0.2], [0.62, 0.15], [0.8, 0.75], [0.84, 1.15], [0.72, 1.15], [0.66, 0.8], [0, 0.4]], G), ring(0.78, 0.06, D, [0, 1.13, 0], [Math.PI / 2, 0, 0]), ring(0.36, 0.09, D, [-0.92, 0.65, 0]), ring(0.36, 0.09, D, [0.92, 0.65, 0]), disc(0.14, 0.4, D, [0, -0.5, 0], [0, 0, 0]), box(1.2, 0.5, 0.95, 0.12, D, [0, -0.92, 0]), ext(STAR, 0.1, Y, [0, 0.6, 0.78], [-0.12, 0, 0], 0.38, 0.06)),
  blocks: () => grp(box(1.3, 1.3, 1.3, 0.2, G, [-0.65, -0.4, 0]), ext('M-.5 .6 L-.13 -.6 H.13 L.5 .6 H.26 L.17 .3 H-.17 L-.26 .6 Z M-.1 .08 H.1 L0 -.28 Z', 0.1, W, [-0.65, -0.4, 0.66], undefined, 0.72, 0.03), box(1.1, 1.1, 1.1, 0.18, L, [0.65, -0.5, 0.2], [0, -0.2, 0]), check(D, [0.55, -0.5, 0.82], 0.7, [0, -0.2, 0]), box(1, 1, 1, 0.16, D, [0.05, 0.72, 0], [0, 0.25, 0]), ext(STAR, 0.1, Y, [0.18, 0.72, 0.55], [0, 0.25, 0], 0.36, 0.04)),
  envelope: () => grp(box(1.8, 1.3, 0.1, 0.05, W, [0, 0.5, -0.05]), heart(Y, [0, 0.7, 0.06], 0.3, undefined, 0.08), ext('M-1.15 -.75 L0 .25 L1.15 -.75 V.85 H-1.15 Z', 0.3, G, [0, -0.3, 0.12], undefined, 1, 0.1), tube([[-1.1, -1.05, 0.35], [-0.3, -0.45, 0.4], [0, -0.28, 0.4], [0.3, -0.45, 0.4], [1.1, -1.05, 0.35]], 0.04, D), box(2.3, 1.6, 0.14, 0.1, D, [0, -0.25, -0.16])),
  shop: () => grp(box(2, 1.5, 1.2, 0.08, W, [0, -0.5, 0]), box(0.6, 0.95, 0.14, 0.06, D, [-0.5, -0.76, 0.6]), box(0.85, 0.65, 0.12, 0.06, L, [0.42, -0.52, 0.6]), ...[-2, -1, 0, 1, 2].map((k) => put(grp(box(0.5, 0.2, 1, 0.08, k % 2 ? W : G, [0, 0.06, 0], [0.42, 0, 0]), disc(0.25, 0.16, k % 2 ? W : G, [0, -0.2, 0.5])), [k * 0.49, 0.42, 0.35])), box(2.3, 0.3, 0.9, 0.12, D, [0, 0.72, -0.1]), box(1.1, 0.4, 0.2, 0.1, Y, [0, 1.02, 0])),
  photos: () => grp(box(1.6, 1.8, 0.14, 0.06, L, [-0.45, 0.2, -0.25], [0, 0, 0.18]), box(1.75, 1.95, 0.16, 0.07, W, [0.22, -0.1, 0.1], [0, 0, -0.08]), put(grp(box(1.42, 1.25, 0.06, 0.03, mat('#CFF6DD')), ball(0.2, Y, [0.36, 0.3, 0.04], [1, 1, 0.4]), ext('M-.71 .6 V.1 L-.3 -.25 L.1 .12 L.35 -.08 L.71 .25 V.6 Z', 0.06, G, [0, -0.24, 0.06], undefined, 0.98, 0.02)), [0.24, 0.08, 0.2], [0, 0, -0.08])),
  gift: () => grp(box(1.9, 1.35, 1.6, 0.12, G, [0, -0.5, 0]), box(2.1, 0.46, 1.8, 0.12, D, [0, 0.3, 0]), box(0.36, 1.9, 1.84, 0.06, W, [0, -0.22, 0]), box(2.14, 1.86, 0.36, 0.06, W, [0, -0.22, 0]), ring(0.32, 0.12, Y, [-0.34, 0.8, 0], [0, 0.3, 0.35], Math.PI * 2), ring(0.32, 0.12, Y, [0.34, 0.8, 0], [0, -0.3, -0.35], Math.PI * 2), ball(0.17, Y, [0, 0.64, 0])),
  note: () => grp(box(1.8, 1.8, 0.2, 0.08, L, [0.3, 0.3, -0.25], [0, 0, -0.1]), box(1.95, 1.95, 0.24, 0.1, G, [-0.15, -0.12, 0.1], [0, 0, 0.05]), ...[0.3, -0.05, -0.4].map((y, i) => box(i === 2 ? 0.75 : 1.25, 0.15, 0.08, 0.04, W, [i === 2 ? -0.4 : -0.15, y - 0.05, 0.24], [0, 0, 0.05])), ball(0.2, Y, [-0.18, 0.82, 0.36])),
  ringbox: () => grp(box(1.9, 0.85, 1.5, 0.16, G, [0, -0.65, 0]), box(1.6, 0.2, 1.2, 0.06, W, [0, -0.24, 0]), box(1.9, 1.2, 0.42, 0.16, D, [0, 0.35, -0.75], [-0.28, 0, 0]), ring(0.42, 0.1, Y, [0, 0.1, 0.1]), mesh(new THREE.OctahedronGeometry(0.28), W, [0, 0.68, 0.1], [0, 0.4, 0])),
  clock: () => grp(disc(1.15, 0.42, G, undefined, undefined, 0.14), disc(0.9, 0.48, W), box(0.14, 0.62, 0.1, 0.05, D, [0, 0.22, 0.28]), box(0.5, 0.14, 0.1, 0.05, D, [0.2, 0, 0.28]), disc(0.12, 0.6, Y), ...[[-0.75, 1], [0.75, 1]].map(([x, y]) => ball(0.32, D, [x, y, -0.05], [1, 0.8, 0.8])), ...[-0.6, 0.6].map((x) => pill(0.11, 0.2, D, [x, -1.12, 0], [0, 0, x * 0.6]))),
  pie: () => grp(mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.45, 64, 1, false, 0.1, Math.PI * 1.5), G, [0, 0, 0], [Math.PI / 2, 0, 0]), ...[]),
  gear: () => grp(...Array.from({ length: 8 }, (_, i) => box(0.46, 0.5, 0.5, 0.12, G, [Math.cos(i * Math.PI / 4) * 1.02, Math.sin(i * Math.PI / 4) * 1.02, 0], [0, 0, i * Math.PI / 4])), disc(0.98, 0.52, G, undefined, undefined, 0.1), disc(0.5, 0.6, W), disc(0.24, 0.66, D)),
  bell: () => grp(lathe([[0, 1], [0.3, 0.95], [0.62, 0.6], [0.72, 0], [0.8, -0.4], [1.08, -0.72], [1.05, -0.84], [0, -0.84]], G), ball(0.2, D, [0, 1.08, 0]), ball(0.3, D, [0, -0.92, 0]), ball(0.26, Y, [0.7, 0.72, 0.5])),
  bars: () => grp(box(2.4, 0.22, 1, 0.1, D, [0, -1, 0]), box(0.52, 0.8, 0.6, 0.12, L, [-0.72, -0.5, 0]), box(0.52, 1.3, 0.6, 0.12, G, [0, -0.25, 0]), box(0.52, 1.85, 0.6, 0.12, G, [0.72, 0.02, 0]), tube([[-1, 0.2, 0.3], [-0.2, 0.75, 0.3], [0.9, 1.35, 0.3]], 0.07, Y), ball(0.16, Y, [0.95, 1.36, 0.3])),
  bin: () => grp(mesh(new THREE.CylinderGeometry(0.85, 0.68, 1.6, 48), G, [0, -0.3, 0]), disc(0.98, 0.24, D, [0, 0.62, 0], [0, 0, 0]), tube([[-0.28, 0.7], [-0.25, 0.98], [0.25, 0.98], [0.28, 0.7]], 0.08, D), ...[-0.35, 0, 0.35].map((x) => box(0.12, 1.05, 0.1, 0.05, W, [x, -0.3, 0.74 - Math.abs(x) * 0.18], [0.1, x * 0.5, 0]))),
  pulse: () => grp(heart(G, [0, 0, 0], 1.3, undefined, 0.5), tube([[-0.95, 0.12, 0.62], [-0.4, 0.12, 0.66], [-0.2, 0.5, 0.66], [0.05, -0.4, 0.66], [0.25, 0.12, 0.66], [0.95, 0.12, 0.62]], 0.07, W)),
  shopbag: () => grp(tube([[-0.4, 0.7], [-0.36, 1.2], [0.36, 1.2], [0.4, 0.7]], 0.08, D), box(1.8, 1.8, 0.9, 0.18, G, [0, -0.15, 0]), heart(W, [0, -0.15, 0.48], 0.48, undefined, 0.1)),
}

/* nama berkas → benda [, sudut putar mendatar] */
export const ICONS = {
  premarital: ['ringbox', -0.4], finance: ['wallet'], goals: ['target', -0.55], operations: ['clipboard'], kids: ['pram'], vault: ['safe', -0.5], marriage: ['hearts', -0.3], health: ['medkit'], home: ['house', -0.5], faith: ['mosque', -0.3], circle: ['people', -0.2], travel: ['suitcase'], games: ['gamepad', -0.25], conflict: ['chats', -0.2], diary: ['book', 0.5],
  fin_tx: ['cash'], fin_wallets: ['wallet'], fin_accounts: ['piggy', -0.5], fin_debts: ['cards'], fin_zis: ['charity'], fin_insurance: ['shield'], fin_assets: ['bank'],
  chores: ['broom', -0.2], meals: ['bowl', 0], groceries: ['basket'], bills: ['bill'], family_events: ['calendar'],
  children: ['bottle', -0.3], pregnancy: ['pulse', -0.3], growth: ['ruler'], immunization: ['syringe', -0.2], school: ['gradcap', 0], milestones: ['star', -0.3],
  documents: ['folder'], contacts: ['phone'], legacy: ['scroll'], date_nights: ['hearts', -0.3], checkins: ['bubble'], anniversaries: ['cake', 0], health_records: [['clipboard', 'cross']], medications: ['capsule', 0],
  maintenance: ['hammer', -0.4], inventory: ['boxes'], vehicles: ['car', -0.55], worship_goals: ['crescent'], memorization: ['openbook', 0], study: ['books'], prayers: ['beads', -0.2], relatives: ['people', -0.2], arisan: ['coins', 0],
  trips: ['plane', 0], packing: ['suitcase'], game_nights: ['trophy', -0.2], word_catch: ['blocks', -0.3],
  checklist: ['clipboard'], budget: ['cash'], guests: ['envelope', -0.2], vendors: ['shop', -0.4], calendar: ['calendar'], moodboard: ['photos', -0.25], seserahan: ['gift'], notes: ['note', -0.25], lamaran: ['ring', 0.35], rundown: ['clock'], pie: ['bars'],
  more: ['tiles', -0.35], beranda: ['house', -0.5], aktivitas: ['bars'], pengaturan: ['gear', -0.35], user: ['person', -0.2], inbox: ['envelope', -0.2], bell: ['bell', 0], chart: ['bars'], trash: ['bin', 0], quote: ['bubble'],
}

/* Hanya hijau dan kuning. Yang tidak disebut di sini tetap hijau.
 * [utama, tua, muda, aksen, putih]; null = tidak diubah. */
const KY = '#FFC21A', KT = '#F2A100', KM = '#FFE38F', HJ = '#009A40', HT = '#007A32'
const KUNING = [KY, KT, KM, HJ], DUA = [KY, HT, KM, HJ] // serba kuning · kuning dengan bagian hijau
const TONES = {
  operations: [KY, HT, null, HJ], vault: [KY, HT, KM, HJ],
  lamaran: [KY, KT, null, null, '#E4FBEC'], marriage: [null, null, KY], circle: [null, KY], conflict: [null, null, null, null, KY], diary: DUA, travel: DUA,
  fin_wallets: [KY, HT, null, '#FFFFFF'], fin_accounts: KUNING, fin_debts: [null, null, KY],
  chores: DUA, growth: [KY, null, null, HJ, HT], milestones: KUNING, documents: KUNING, date_nights: [KY], anniversaries: [KY, HJ, '#CFF3DC'],
  maintenance: [null, KY, null, HT], inventory: [KY, HJ, KM, HT], vehicles: [KY, null, null, '#FFFFFF'], worship_goals: KUNING, study: [KY, HT], relatives: [null, KY], arisan: [KY, KT, KM],
  game_nights: KUNING, word_catch: [KY, null, null, null, HT], seserahan: [null, null, null, null, KY], moodboard: [null, null, KM], notes: KUNING, pie: [null, null, KY], chart: [null, null, KY], aktivitas: [null, null, KY], bell: KUNING,
}
const tone = (c) => (tone[c] ??= mat(c, [KY, KT, KM].includes(c) ? { emissive: c, emissiveIntensity: 0.14 } : {}))
const DASAR = [HJ, '#005C28', '#86DCA6'] // hijau ikon = hijau tombol (--solid); tokoh & pemandangan ikut lewat warnai()
const tint = (o, name) => { const t = TONES[name] ?? []; o.traverse((x) => { const k = x.isMesh ? [G, D, L, Y, W, K].indexOf(x.material) : -1, c = k < 0 ? null : t[k] ?? DASAR[k]; if (c) x.material = tone(c) }); return o }

/** tokoh & pemandangan: hijau yang sama dengan ikon; istri kuning, anak perempuan hijau muda */
const warnai = (o, name) => { const g = name.startsWith('woman') ? KY : name.startsWith('girl') ? '#8FE0AE' : HJ; o.traverse((x) => { if (x.isMesh && x.material === G) x.material = tone(g); if (x.isMesh && x.material === D) x.material = tone('#005C28') }); return o }

/* ── panggung ── */
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
R.toneMapping = THREE.NoToneMapping
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture
function stage() {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.5
  const key = new THREE.DirectionalLight('#FFFFFF', 1.7); key.position.set(-4, 6, 4)
  const rim = new THREE.DirectionalLight('#EFFFF4', 0.35); rim.position.set(5, 1.5, 2)
  s.add(key, rim, new THREE.AmbientLight('#FFFFFF', 0.42))
  return s
}
/** gambar w × h px; ortho = tinggi bidang pandang */
function shoot(scene, cam, w, h) {
  const k = 3 // gambar besar lalu diperkecil: tepinya halus
  R.setPixelRatio(1); R.setSize(w * k, h * k, false); R.render(scene, cam)
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')
  x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, 0, 0, w, h)
  return c.toDataURL('image/webp', 0.88)
}
/** ikon: diputar sedikit, lalu dipaskan ke bingkai */
window.icon = (name, size) => {
  const [m, yaw = -0.42] = ICONS[name]
  const obj = Array.isArray(m) ? I[m[0]](m[1]) : I[m]()
  return fit(put(grp(tint(obj, name)), [0, 0, 0], [0.3, yaw, 0]), size, size)
}
function fit(obj, w, h, pad = 1.03) {
  const s = stage(); s.add(obj); obj.updateMatrixWorld(true)
  const cam = new THREE.PerspectiveCamera(18, w / h, 0.1, 100); cam.position.z = 14
  // ukur bayangan titik-titiknya di layar supaya benar-benar penuh dan di tengah
  for (let k = 0; k < 3; k++) {
    cam.updateMatrixWorld(true); cam.updateProjectionMatrix()
    let a = [9, 9], b = [-9, -9]; const v = new THREE.Vector3()
    obj.traverse((o) => { const q = o.geometry?.attributes.position; if (!q) return; for (let i = 0; i < q.count; i += 3) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).project(cam); a = [Math.min(a[0], v.x), Math.min(a[1], v.y)]; b = [Math.max(b[0], v.x), Math.max(b[1], v.y)] } })
    const f = Math.max(b[0] - a[0], b[1] - a[1]) / 2 * pad
    const hh = Math.tan(cam.fov * Math.PI / 360) * cam.position.z
    obj.position.x -= (a[0] + b[0]) / 2 * hh * cam.aspect; obj.position.y -= (a[1] + b[1]) / 2 * hh
    obj.scale.multiplyScalar(1 / f); obj.position.multiplyScalar(1 / f); obj.updateMatrixWorld(true)
  }
  return shoot(s, cam, w, h)
}

/* ── keluarga: 1 satuan = 1/100 kanvas 120 × 170, kaki di bawah. Tiap bagian satu gambar supaya bisa digerakkan sendiri ── */
const P = (x, y, z = 0) => [(x - 60) / 100, (85 - y) / 100, z]
const u = (n) => n / 100
const smile = (y, z, w = 5) => ring(u(w), 0.012, INK, P(60, y, z), [0, 0, Math.PI + 0.3], Math.PI - 0.6)
const cheeks = (y, g, z) => [-g, g].map((d) => ball(u(4.4), ROSE, P(60 + d, y, z), [1, 0.7, 0.3]))
const shoes = (m, y = 160) => [-12, 12].map((d) => ball(u(9.5), m, P(60 + d, y, 0.06), [1.1, 0.72, 1.5]))
const legs = (m, top, d = 11) => [-d, d].map((x) => pill(u(7.4), u(152 - top), m, P(60 + x, (top + 152) / 2)))
const torso = (w, top, bot, m, flare = 1) => { const q = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const y = top + (bot - top) * t; const r = t < 0.34 ? Math.sin((t / 0.34) * Math.PI / 2) * w : w + (flare - 1) * w * ((t - 0.34) / 0.66); q.push([u(Math.max(0.1, r)), u(85 - y)]) } q.push([u(w * flare - 3), u(85 - bot - 2)], [0, u(85 - bot - 2)]); return mesh(new THREE.LatheGeometry(q.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 56), m, [0, 0, 0], undefined, [1, 1, 0.78]) }
const arm = (m, len) => grp(pill(u(7), u(len - 12), m, P(60, 66 + (len - 12) / 2)), ball(u(7.4), SKIN, P(60, 62 + len)))
const eyes = (y, g, z) => [-g, g].flatMap((d) => [ball(u(3.5), INK, P(60 + d, y, z), [1, 1.25, 0.5]), ball(u(1.1), W, P(60 + d - 1, y - 1.6, z + 0.03))])
const PEOPLE = {
  // baju koko putih + sarung hijau bergaris kuning
  'man-body': () => { const cyl = (r, h, m, y) => mesh(new THREE.CylinderGeometry(u(r), u(r), u(h), 56), m, P(60, y), undefined, [1, 1, 0.8]); return grp(shoes(K), torso(25.5, 100, 157, G, 1.08), cyl(27.6, 2.2, Y, 137), cyl(28, 1.2, Y, 141.5), cyl(28.2, 2.2, Y, 150), box(0.016, 0.28, 0.02, 0.007, D, P(67, 142, 0.222)), torso(27, 74, 128, W, 1.06), pill(0.02, 0.26, G, P(60, 94, 0.215), [-0.04, 0, 0]), ...[86, 95, 104].map((y) => ball(0.02, Y, P(60, y, 0.245)))) },
  'man-arm': () => arm(W, 36),
  'man-head': () => grp(ball(u(28), SKIN, P(60, 52)), ...[-28, 28].map((d) => ball(u(6), SKIN, P(60 + d, 55))), mesh(new THREE.CylinderGeometry(u(25.5), u(28.5), u(22), 56), K, P(60, 26), [0.06, 0, 0]), disc(u(25.5), 0.04, K, P(60, 15), [0.06, 0, 0], 0.018), ...cheeks(61, 16, 0.23), smile(60, 0.265)),
  'man-eyes': () => grp(eyes(52, 10, 0.262)),
  'woman-body': () => grp(shoes(D), torso(24, 78, 156, W, 1.42)),
  'woman-arm': () => arm(W, 34),
  'woman-head': () => grp(mesh(new THREE.SphereGeometry(u(34), 56, 40), G, P(60, 48, -0.05), undefined, [0.98, 1.04, 0.95]), torso(30, 66, 106, G, 1.26), ball(u(24.5), SKIN, P(60, 50, 0.13), [0.95, 1.02, 0.86]), ring(u(24), 0.03, G, P(60, 50, 0.19), [0, 0, 0]), ...cheeks(57.5, 13.5, 0.31), smile(57, 0.345, 4.6)),
  'woman-eyes': () => grp(eyes(49, 8.6, 0.342)),
  'boy-body': () => grp(legs(SKIN, 132, 11), shoes(G), torso(25, 84, 128, Y), mesh(new THREE.CylinderGeometry(u(25), u(25.5), u(20), 48), D, P(60, 136), undefined, [1, 1, 0.8])),
  'boy-arm': () => arm(Y, 30),
  'boy-head': () => grp(ball(u(31), SKIN, P(60, 57)), ...[-31, 31].map((d) => ball(u(6.5), SKIN, P(60 + d, 61))), mesh(new THREE.SphereGeometry(u(33), 56, 32, 0, Math.PI * 2, 0, 1.35), HAIR, P(60, 54, -0.02), [-0.5, 0, 0.1]), ball(u(12), HAIR, P(50, 30, 0.18), [1.6, 0.7, 0.8]), ball(u(9), HAIR, P(72, 31, 0.2), [1.4, 0.7, 0.8]), ...cheeks(67, 18, 0.24), smile(66, 0.295, 5.6)),
  'boy-eyes': () => grp(eyes(58, 11.5, 0.29)),
  'girl-body': () => grp(legs(SKIN, 136, 10), shoes(W), torso(22, 86, 142, G, 1.5), ring(u(32), 0.03, W, P(60, 142), [Math.PI / 2, 0, 0])),
  'girl-arm': () => arm(G, 29),
  'girl-head': () => grp(...[-34, 34].flatMap((d) => [ball(u(13), HAIR, P(60 + d, 48, -0.06)), ball(u(6), Y, P(60 + d * 0.76, 47, 0.02))]), ball(u(31), SKIN, P(60, 57)), mesh(new THREE.SphereGeometry(u(33), 56, 32, 0, Math.PI * 2, 0, 1.4), HAIR, P(60, 55, -0.02), [-0.46, 0, 0]), ball(u(13), HAIR, P(45, 32, 0.17), [1.3, 0.75, 0.8]), ball(u(13), HAIR, P(75, 32, 0.17), [1.3, 0.75, 0.8]), ...cheeks(67, 18, 0.24), smile(66, 0.295, 5.6)),
  'girl-eyes': () => grp(eyes(58, 11.5, 0.29)),
}
window.person = (name, w) => {
  const s = stage(); const o = warnai(PEOPLE[name](), name); o.rotation.x = 0.05; s.add(o)
  const cam = new THREE.OrthographicCamera(-0.6, 0.6, 0.85, -0.85, 0.1, 20); cam.position.z = 6
  return shoot(s, cam, w, Math.round((w * 170) / 120))
}

/* ── pemandangan & wajah ── */
const S = {
  'house-day': () => put(grp(I.house({ win: GLASS })), [0, 0, 0], [0.16, -0.45, 0]), 'house-night': () => put(grp(I.house({ night: true })), [0, 0, 0], [0.16, -0.45, 0]),
  tree: () => grp(pill(0.16, 0.9, WOOD, [0, -0.95, 0]), ball(0.75, LEAF, [-0.45, -0.1, 0]), ball(0.72, LEAF, [0.5, -0.06, 0.05]), ball(0.9, LEAF, [0, 0.65, 0]), ...[[-0.5, 0.1, 0.72], [0.3, 0.75, 0.82], [0.65, -0.15, 0.74]].map((p) => ball(0.12, Y, p))),
  cloud: () => grp(...[[-1, -0.12, 0.55], [-0.35, 0.22, 0.8], [0.5, 0.1, 0.72], [1.15, -0.16, 0.5]].map(([x, y, r]) => ball(r, W, [x, y, 0])), pill(0.42, 2, W, [0.06, -0.26, 0.1], [0, 0, Math.PI / 2])),
  sun: () => grp(ball(1, mat('#FFC928', { emissive: '#FFA800', emissiveIntensity: 0.3 })), ...[-0.3, 0.3].map((x) => ball(0.1, INK, [x, 0.12, 0.96], [1, 1.35, 0.5])), ring(0.26, 0.05, INK, [0, -0.06, 0.95], [0, 0, Math.PI + 0.3], Math.PI - 0.6), ...[-0.52, 0.52].map((x) => ball(0.13, ROSE, [x, -0.14, 0.84], [1, 0.7, 0.3]))),
  moon: () => put(ext('M.3 -1.1 A1.12 1.12 0 1 0 1.02 .62 A.95 .95 0 0 1 .3 -1.1 Z', 0.4, mat('#FFE08A', { emissive: '#FFC94A', emissiveIntensity: 0.25 }), undefined, undefined, 1, 0.18), [0, 0, 0], [0.1, -0.3, 0]),
  cat: () => grp(tube([[0.62, -1, -0.1], [1.15, -0.8, -0.1], [1.1, -0.2, -0.1], [1.35, 0.1, -0.1]], 0.14, CAT), ball(0.75, CAT, [0, -0.62, 0], [1, 0.95, 0.9]), ball(0.42, W, [0, -0.62, 0.42], [1, 1.1, 0.7]), ball(0.68, CAT, [0, 0.42, 0.12], [1.1, 0.95, 0.95]), ...[-0.42, 0.42].map((x) => mesh(new THREE.ConeGeometry(0.24, 0.5, 24), CAT, [x, 1.02, 0.05], [0, 0, -x * 0.5])), ...[-0.25, 0.25].map((x) => ball(0.085, INK, [x, 0.5, 0.75], [1, 1.25, 0.5])), ball(0.07, ROSE, [0, 0.34, 0.8]), ...[-0.1, 0.1].map((x) => ring(0.09, 0.022, INK, [x, 0.26, 0.77], [0, 0, Math.PI], Math.PI)), ...[-0.3, 0.3].map((x) => ball(0.22, CAT, [x, -1.16, 0.45], [1, 0.7, 1.2]))),
  'flower-a': () => flower(W), 'flower-b': () => flower(Y), 'flower-c': () => flower(L),
}
const flower = (m) => grp(pill(0.07, 1.2, D, [0, -0.8, 0]), ball(0.28, G, [0.3, -0.85, 0], [1.2, 0.45, 0.5]), ...Array.from({ length: 5 }, (_, i) => { const a = i * 1.2566 + Math.PI / 2; return ball(0.34, m, [Math.cos(a) * 0.42, Math.sin(a) * 0.42 + 0.3, 0], [1, 1, 0.5]) }), ball(0.25, m === Y ? W : Y, [0, 0.3, 0.14], [1, 1, 0.6]))
const FACE = mat('#FFC928', { roughness: 0.42 })
const on = (pts, w = 0.052) => tube(pts.map(([x, y]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 0.005]), w, INK)
const curve = (cx, cy, rx, ry) => on(Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return [cx + t * rx, cy + ry * (1 - t * t)] }))
const dot = (x, y = 0.2) => ball(0.115, INK, [x, y, 0.95], [1, 1.35, 0.5])
const blush = () => [-0.58, 0.58].map((x) => ball(0.14, ROSE, [x, -0.1, 0.8], [1, 0.65, 0.3]))
Object.assign(S, {
  'mood-senang': () => grp(ball(1, FACE), dot(-0.34), dot(0.34), ext('M-.45 0 H.45 A.45 .45 0 0 1 -.45 0 Z', 0.06, INK, [0, -0.3, 0.92], [0.22, 0, 0], 1, 0.03), ball(0.2, ROSE, [0, -0.46, 0.94], [1.1, 0.5, 0.3]), blush()),
  'mood-bersyukur': () => grp(ball(1, FACE), curve(-0.36, 0.14, 0.17, 0.15), curve(0.36, 0.14, 0.17, 0.15), curve(0, -0.2, 0.3, -0.2), blush()),
  'mood-biasa': () => grp(ball(1, FACE), dot(-0.34), dot(0.34), curve(0, -0.32, 0.27, 0)),
  'mood-lelah': () => grp(ball(1, FACE), curve(-0.36, 0.2, 0.16, -0.05), curve(0.36, 0.2, 0.16, -0.05), on([[-0.32, -0.38], [-0.16, -0.28], [0, -0.38], [0.16, -0.28], [0.32, -0.38]])),
  'mood-sedih': () => grp(ball(1, FACE), dot(-0.34), dot(0.34), curve(0, -0.5, 0.28, 0.17), ball(0.13, mat('#8FD8FF'), [0.5, -0.12, 0.86], [0.8, 1.3, 0.6])),
})
window.scenery = (name, w, h) => fit(warnai(grp(S[name]()), name), w, h)
window.ready = true
