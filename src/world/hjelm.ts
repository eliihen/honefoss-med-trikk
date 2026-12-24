import * as THREE from 'three'; import type { Ground } from './terrain'; import { frame, skyEnv, type P2 } from './kit'; import { baked } from './still'; import { inTheWay, OFF } from '../sim/horns'; import { Horns } from '../actors/horns';
/** Thomas Klevjer's proposal for a giant steel copy of the Gjermundbu helmet on Tanberghøgda (Ringerikes Blad, 11 July 2024): a proposal, so not in today's town.
 *  Site and heading after his photo montage: the knoll at the top of the bare slope, just below the crest, looking over the town. No size is published; in the montage it is as tall as the trees on the crest, which the laser scan puts at about 16 m.
 *  The shape follows the original, found at Gjermundbu in Haugsbygd in 1943: a round cap with a crest band from brow to neck and one from ear to ear, a brow band, a short spike and a spectacle guard. */
export const HELM: P2 = [655, -1634], FACING: P2 = [-.36, .93];
/** Half width, half length and height of the cap; how far the nose reaches below the rim. */
export const W = 7, L = 7.8, H = 9.3, NOSE = 5.4, /** where the horns go on, above the rim */ EAR = 2.7;
const SINK = .5, POW = .84;
/** East and north to metres on the gag's stage: left of the helmet, and ahead of it. */
export const onStage = (e: number, n: number): P2 => { const k = Math.hypot(...FACING), a = FACING[0] / k, b = FACING[1] / k, x = e - HELM[0], y = n - HELM[1]; return [-b * x + a * y, a * x + b * y]; };
/** Trees that stand where the helmet does. */
export const helmClear = (x: number, z: number) => Math.hypot(x - HELM[0], -z - HELM[1]) < 13;
/** Height of the rim: the nose guard rests on the slope in front, and the neck beds into the slope behind. */
export const rimHeight = (h: (p: P2) => number) => { const p = frame(HELM, FACING)(L, 0, 0); return h([p[0], p[1]]) + NOSE - SINK; };

/** Trees on the slope that would hide it from the streets: `top` is the height of the treetop. Looks from eye level all over the town to the tip of the nose. */
export function sightline(h: (p: P2) => number) {
  const k = Math.hypot(...FACING), face: P2 = [HELM[0] + FACING[0] / k * L, HELM[1] + FACING[1] / k * L], nose = rimHeight(h) - NOSE, eyes: [number, number, number][] = []; for (let x = -300; x <= 500; x += 50) for (let n = -1200; n <= 100; n += 50) { const y = h([x, n]); if (y > 70) eyes.push([x, n, y + 1.7]); } // lower is the river
  return (x: number, n: number, tall: number) => { const far = Math.hypot(x - HELM[0], n - HELM[1]); if (far > 200) return false; const top = h([x, n]) + tall, room = W + Math.min(6, tall * .45); return eyes.some(([a, b, y]) => { const dx = face[0] - a, dn = face[1] - b, l = Math.hypot(dx, dn), t = ((x - a) * dx + (n - b) * dn) / l / l; return t > 0 && t < 1 && Math.abs((x - a) * dn - (n - b) * dx) / l < room && top > y + (nose - y) * t; }); };
}

type V3 = [number, number, number]; interface Spot { p: V3; n: V3 }        // (ahead, left, up from the rim) and the way out
const unit = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/** The cap above (f, v), where it is inside the rim. */
const above = (f: number, v: number): Spot => { const r = Math.min(1, Math.hypot(f / L, v / W)), h = H * Math.sqrt(Math.max(0, 1 - r ** (2 / POW))), k = Math.max(1e-4, 1 - (h / H) ** 2); return { p: [f, v, h], n: unit(2 * f / L ** 2, 2 * v / W ** 2, 2 * POW * h / H ** 2 * k ** (POW - 1)) }; };
/** The cap at a bearing (0 ahead, positive left) and height; below the rim it goes straight down, as the spectacle guard does. */
const round = (a: number, h: number): Spot => { const k = h > 0 ? Math.max(0, 1 - (h / H) ** 2) ** (POW / 2) : 1, f = L * k * Math.cos(a), v = W * k * Math.sin(a); return { p: [f, v, h], n: h > 0 ? above(f, v).n : unit(f / L ** 2, v / W ** 2, 0) }; };
/** Metres along the brow to a bearing. */
const bearing = (s: number) => s / 7.4;

const noise = (x: number, y: number, z: number) => { const g = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), q = (t: number) => t * t * (3 - 2 * t), a = q(x - i), b = q(y - j), c = q(z - k); let o = 0; for (let e = 0; e < 8; e++) o += g(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2)) * (e & 1 ? a : 1 - a) * (e & 2 ? b : 1 - b) * (e & 4 ? c : 1 - c); return o; };
const BRASS = new THREE.Color('#94703f'), RUST = new THREE.Color('#50341f'), STEEL = new THREE.Color('#77736b');

/** Plates of steel, laid over the shape. */
class Smith {
  p: number[] = []; n: number[] = []; c: number[] = []; ix: number[] = []; private F = frame(HELM, FACING); private k = 0; private q = new THREE.Color();
  constructor(private rim: number) {}
  private vert(p: V3, n: V3, tone: number) {
    const [x, y, z] = this.F(p[0], p[1], this.rim + p[2]), [a, b] = this.F(n[0], n[1], 0), big = noise(p[0] * .32 + 9, p[1] * .32 + 5, p[2] * .32 + 3), fine = noise(p[0] * 1.1, p[1] * 1.1, p[2] * 1.1 + 40);
    this.p.push(x, z, -y); this.n.push(a - HELM[0], n[2], -(b - HELM[1])); this.q.copy(BRASS).lerp(STEEL, THREE.MathUtils.smoothstep(big, .5, .8) * .75).lerp(RUST, THREE.MathUtils.smoothstep(fine * .6 + (1 - big) * .4, .45, .8) * .7).multiplyScalar(tone * (.88 + fine * .2)); this.c.push(this.q.r, this.q.g, this.q.b); return this.k++;
  }
  /** One plate between two distances from the shape: at(i / nu, j / nv) gives the spot. Outside, inside and the edges that are not joined. */
  plate(nu: number, nv: number, at: (u: number, v: number) => Spot, out: number, back: number, tone = 1, ring = false) {
    const lift = (s: Spot, d: number): V3 => [s.p[0] + s.n[0] * d, s.p[1] + s.n[1] * d, s.p[2] + s.n[2] * d], S: Spot[][] = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => at(i / nu, j / nv)));
    for (const [d, s, t] of [[out, 1, tone], [back, -1, tone * .4]] as V3[]) { const k = this.k; for (const r of S) for (const o of r) this.vert(lift(o, d), [o.n[0] * s, o.n[1] * s, o.n[2] * s], t); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = k + i * (nv + 1) + j, b = a + nv + 1; this.ix.push(a, b, a + 1, a + 1, b, b + 1); } }
    const edge = (l: Spot[], inner: Spot[]) => { const k = this.k; l.forEach((o, i) => { const m = inner[i], n = unit(o.p[0] - m.p[0], o.p[1] - m.p[1], o.p[2] - m.p[2]); this.vert(lift(o, out), n, tone * .9); this.vert(lift(o, back), n, tone * .9); if (i) { const a = k + i * 2; this.ix.push(a - 2, a, a - 1, a - 1, a, a + 1); } }); };
    edge(S.map(r => r[0]), S.map(r => r[1])); edge(S.map(r => r[nv]), S.map(r => r[nv - 1])); if (!ring) { edge(S[0], S[1]); edge(S[nu], S[nu - 1]); }
  }
  /** A domed rivet. */
  rivet(s: Spot, d: number, r = .17) { const a = unit(...new THREE.Vector3(...s.n).cross(new THREE.Vector3(.31, .2, .93)).toArray()), b = new THREE.Vector3(...s.n).cross(new THREE.Vector3(...a)).toArray(); this.plate(8, 2, (u, v) => { const t = u * Math.PI * 2, w = v * Math.PI / 2, n = [0, 1, 2].map(i => (a[i] * Math.cos(t) + b[i] * Math.sin(t)) * Math.cos(w) + s.n[i] * Math.sin(w)) as V3; return { p: [0, 1, 2].map(i => s.p[i] + s.n[i] * d + n[i] * r) as V3, n }; }, 0, 0, 1.12, true); }
  /** Turns every triangle to face the way its corners point, since mirrored plates come out the other way round. */
  private wind() { const { p, n, ix } = this; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], e = [0, 1, 2].map(k => p[b + k] - p[a + k]), f = [0, 1, 2].map(k => p[c + k] - p[a + k]), m = [0, 1, 2].map(k => n[a + k] + n[b + k] + n[c + k]); if ((e[1] * f[2] - e[2] * f[1]) * m[0] + (e[2] * f[0] - e[0] * f[2]) * m[1] + (e[0] * f[1] - e[1] * f[0]) * m[2] < 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; } }
  geometry() { this.wind(); const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(this.ix); g.computeBoundingSphere(); return g; }
}
/** The whole helmet in scene coordinates, with its rim at a given height. */
export function forge(rim: number) {
  const K = new Smith(rim), T = Math.PI * 2, BAND = .62;
  // the cap, and the brow band around it
  K.plate(168, 56, (u, v) => round((u - .5) * T, H * Math.sin(v * Math.PI / 2 * .9999)), 0, -.18, 1, true);
  K.plate(112, 3, (u, v) => round((u - .5) * T, v * 1.35), .2, 0, .92, true); for (let i = 0; i < 40; i++) K.rivet(round((i + .5) / 40 * T, .68), .2);
  // crest bands over the seams between the four plates
  for (const [A, B, side] of [[L, W, false], [W, L, true]] as const) {
    const over = (u: number, v: number) => { const t = (u - .5) * Math.PI * .9999, x = Math.sin(t), l = (v - .5) * 2 * BAND, a = Math.sign(x) * (1 - Math.cos(t) ** 2) ** (POW / 2) * A * Math.sqrt(1 - (l / B) ** 2); return side ? above(l, a) : above(a, l); };
    K.plate(64, 4, over, side ? .24 : .34, 0, .86); for (let i = 3; i < 30; i++) if (Math.abs(i - 16) > 1) for (const v of [.14, .86]) K.rivet(over(i / 32, v), side ? .24 : .34, .13);
  }
  // the spike, on a round plate
  { const top = H + .3, turn = (R: (v: number) => P2) => (u: number, v: number): Spot => { const a = u * T, [r, h] = R(v), [r1, h1] = R(Math.min(1, v + .01)), [r0, h0] = R(Math.max(0, v - .01)); return { p: [Math.cos(a) * r, Math.sin(a) * r, top + h], n: unit(Math.cos(a) * (h1 - h0), Math.sin(a) * (h1 - h0), r0 - r1) }; }; K.plate(24, 3, turn(v => [1.25 - v * .8, -.32 + v * .5]), 0, 0, .9, true); K.plate(16, 5, turn(v => [.5 * (1 - v) ** .8 + .03, .1 + v * 1.1]), 0, 0, 1, true); }
  // spectacle guard: a ring around each eye, the nose between them, and heavy brows that meet above it
  for (const s of [-1, 1]) {
    const eye = (t: number, v: number): Spot => { const x = Math.cos(t), y = Math.sin(t), rx = 2.25 + v * 1.2, ry = 1.5 + v * (y > 0 ? 1.05 : .95), X = x * rx, Y = y * ry, c = Math.cos(.3), q = Math.sin(.3); return round(bearing(s * (3.35 + X * c - Y * q)), -1.75 + X * q + Y * c); };
    K.plate(56, 4, (u, v) => eye(u * T, v), .16, -.14, 1, true);
    K.plate(30, 3, (u, v) => eye(.12 + u * (Math.PI - .12), .42 + v * (.25 + .47 * Math.min(1, u * 3))), .46, .1, .84); for (let i = 1; i < 9; i++) K.rivet(eye(.12 + i / 9 * (Math.PI - .12), .78), .46, .12);
  }
  { const half = (h: number) => h > -4.1 ? .95 + THREE.MathUtils.smoothstep(-h, 1.8, 4.3) * 1.45 : .45 + 1.9 * (1 - ((-4.1 - h) / (NOSE - 4.1)) ** 1.5); K.plate(32, 8, (u, v) => { const h = .9 - u * (.9 + NOSE); return round(bearing((v - .5) * 2 * half(h)), h); }, .2, -.16, .97); }
  return K.geometry();
}
/** A tree the helmet or the lorry replaces, or one that hides the helmet from the town. */
export function hjelmClear(G: Ground) { const hides = sightline(p => G.h(p[0], -p[1])); return (x: number, z: number, tall: number) => { if (helmClear(x, z) || hides(x, -z, tall)) return true; const a = onStage(x, -z); return inTheWay(a[0], a[1]); }; }
export class Hjelm {
  /** Two enthusiasts, a crane lorry and a pair of horns. */ act: Horns; group = new THREE.Group(); private mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .72, roughness: .46, envMap: skyEnv(), side: THREE.DoubleSide }); private mid: THREE.Vector3; private near = false;
  constructor(G: Ground) {
    const h = (p: P2) => G.h(p[0], -p[1]), rim = rimHeight(h), m = new THREE.Mesh(forge(rim), this.mat), still = baked(new THREE.Group()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; still.add(m); this.mid = new THREE.Vector3(HELM[0], rim, -HELM[1]);
    this.act = new Horns(G, HELM, FACING, { x: round(Math.PI / 2, EAR).p[1] - .1, h: rim + EAR }); this.group.add(still, this.act.group);
  }
  setPhase(p: number) { this.group.visible = p > 0; }
  /** The scene plays only for those who come within `range`, and goes on until they are well away again. It starts with the lorry still in the woods, so that no horns pop up out of nothing. */
  update(amb: number, cam: THREE.Vector3, dt: number, range: number) { if (!this.group.visible) return; this.mat.envMapIntensity = .7 * amb ** 1.6; const near = cam.distanceTo(this.mid) < range * (this.near ? 1.1 : 1); if (near && !this.near) this.act.at(OFF); this.near = near; this.act.update(dt, near); }
}
