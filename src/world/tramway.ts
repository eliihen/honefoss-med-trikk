import { lean } from '../load/lean'; import * as THREE from 'three';
import type { Bridge, Meta } from '../data'; import { Network, Path, Platform } from '../sim/network'; import { GARAGE_NORTH } from './north'; import { DECK } from '../sim/eikli'; import { within } from '../sim/roundabout'; import { besideRoad, HAUG_PHASE, overRoad, WALK, WALK_W } from '../sim/haug'; import type { Ground } from './terrain'; import type { Water } from './water'; import { cell, col, Mesher, RPoint } from './ribbon'; import { Decks, dense, flat, plain, Tiles } from './roads';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'; import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'; import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
export const RED = '#CB0000', BLUE = '#2E4DFD', GREEN_LINE = '#1E9E3E', NAVY = '#0B1464';
export const lineColour = (l: string) => l === 'blue' ? BLUE : l === 'green' ? GREEN_LINE : RED;
/** Which paths exist in which phase. Track drawn once where several paths use the same rails. */
export const PHASE_PATHS: Record<number, string[]> = { 1: ['BN', 'BS'], 2: ['RU', 'RD', 'RT'], 3: ['RL', 'JO', 'JI', 'GO', 'GI'], 4: ['EN', 'ES'] };
class Seen { private g = new Map<number, [number, number, number][]>(); has(x: number, y: number, z: number, r: number) { const i = Math.floor(x / 4), j = Math.floor(z / 4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = this.g.get(cell(i + a, j + b)); if (l) for (const p of l) if (Math.hypot(p[0] - x, p[2] - z) < r && Math.abs(p[1] - y) < 2.5) return true; } return false; } add(x: number, y: number, z: number) { const k = cell(Math.floor(x / 4), Math.floor(z / 4)); const l = this.g.get(k); l ? l.push([x, y, z]) : this.g.set(k, [[x, y, z]]); } }
/** Track of the lines that run on today's railway: today's rails are left out there, since the track is drawn from the smoothed centreline of the tram. */
export function tramRail(net: Network, meta: Meta, G: Ground) { const pts = new Seen(); for (const id of ['RL', 'JO', 'JI', 'EN', 'ES']) { const p = net.paths[id]; for (let i = 0; i < p.n; i++) if (onRail(meta, id, i, 'rail')) pts.add(p.xyz[i * 3], p.xyz[i * 3 + 1], p.xyz[i * 3 + 2]); } return (x: number, z: number) => pts.has(x, G.h(x, z), z, 1.5); }
const phaseOf = (net: Network, pf: Platform) => { for (const ph of [1, 2, 3, 4]) if (PHASE_PATHS[ph].some(k => net.paths[k].stops.some(s => s.pf === pf.id))) return ph; return 3; };
/** Under a platform that comes with phase 4, or right beside it: old sidings there have to go. */
export function newPlatform(net: Network) { const at = Object.values(net.platforms).filter(pf => phaseOf(net, pf) === 4).map(pf => pf.path.beside(pf.s, pf.side * 3, { x: 0, y: 0, z: 0 })); return (x: number, z: number) => at.some(o => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.hx + dz * o.hz) < 26 && Math.abs(dz * o.hx - dx * o.hz) < 4; }); }
/** There are some fifty of these signs, so on phones they have half the size. drawSigns in main.ts draws as if they were 512 x 256. */
export const SIGN = lean ? .5 : 1;
export interface StopView { pf: Platform; group: THREE.Group; canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; x: number; y: number; z: number; phase: number; last: string }
export const onRail = (m: Meta, p: string, i: number, k: 'rail' | 'bridge' | 'tunnel') => m.track[p]?.[k].some(([a, b]) => i >= a && i <= b) ?? false;
/** True on the brick viaduct of Begna bru (axis as in centre.ts): the track there is drawn on its deck instead of being left to roads.ts. */
const onViaduct = (q: { x: number; z: number }) => { const e = q.x + 262, n = -q.z - 226, u = [-.8558, -.5171], s = e * u[0] + n * u[1]; return s > -4 && s < 223 && Math.abs(e * -u[1] + n * u[0]) < 4; };
export class Tramway {
  /** phase groups: index = first phase in which the thing exists; 0 = always */
  groups = [0, 1, 2, 3, 4].map(() => new THREE.Group()); stops: StopView[] = []; private tiles: Tiles[] = []; lines: { obj: LineSegments2; mat: LineMaterial; phases: number[] }[] = []; toll!: THREE.Group;
  constructor(private net: Network, private meta: Meta, private G: Ground, private water: Water, private decks: Decks, bridges: Bridge[]) { const near = new Seen(); for (const b of bridges) for (let i = 0; i < b.p.length; i += 3) near.add(b.p[i], b.p[i + 2], -b.p[i + 1]); this.bridgePts = near; }
  /** Masts inside the new roundabout: only while it does not show. */
  swapped: THREE.Mesh[] = [];
  private bridgePts: Seen;
  private pt(p: Path, i: number): RPoint { return { x: p.xyz[i * 3], y: p.xyz[i * 3 + 1], z: p.xyz[i * 3 + 2] }; }
  /** Lays the track and puts up everything along it, a stretch at a time. */
  *build() {
    const seen = new Seen(), wireSeen = new Seen(), wire = col('#2b2d30'), pole = col('#6d7478'), slab = col('#6b6a6b'), grass = col('#6c7d4e'), groove = col('#47484b'), steel = col('#b9bcbe'), bal = col('#8b8178'), sl = col('#5c524a');
    for (const ph of [1, 2, 3, 4]) {
      const track = new Tiles(1700, flat), alwaysT = new Tiles(1700, flat), poles = new Tiles(1300, plain, false, true, false), wires = new Tiles(700, plain, false, false, false), solid = new Tiles(6000, plain, false, true), /** Masts where the new roundabout has its own. */ swapped = new Mesher();
      for (const id of PHASE_PATHS[ph]) {
        const p = this.net.paths[id]; let part: RPoint[] = [], mode = '';
        const flush = () => { if (part.length > 1) for (let k = 0; k < part.length - 1; k += 60) { const s = part.slice(k, k + 61), old = mode === 'old' || mode === 'deck', M = (old ? alwaysT : track).at(s[0].x, s[0].z); const g = mode === 'bridge' ? .02 : 0;
          // where the track stands clear of the ground: a retaining wall down to it
          if (mode !== 'bridge' && mode !== 'tunnel' && mode !== 'deck') { let w: RPoint[] = [], dp = 0; const put = () => { if (w.length > 1) solid.at(w[0].x, w[0].z).beam(w, -1.75, 1.75, -dp - .5, -.12, col('#a7a197')); w = []; dp = 0; }; for (const o of s) { const h = o.y - this.G.h(o.x, o.z); if (h > .55) { w.push(o); dp = Math.max(dp, h); } else put(); } put(); }
          if (old || mode === 'rail') { M.strip(s, -1.9, 1.9, bal, -.04); M.strip(s, -1.25, 1.25, sl, 0); for (const r of [-.7175, .7175]) M.beam(s, r - .035, r + .035, -.02, .16, steel, false); }
          else if (mode === 'tunnel') { for (const r of [-.7175, .7175]) M.beam(s, r - .035, r + .035, -.02, .16, steel, false); }
          else { const dy = -.025 + g; M.strip(s, -1.42, 1.42, mode === 'grass' ? grass : slab, dy); for (const r of [-.7175, .7175]) { M.strip(s, r - .13, r + .13, groove, dy + .012); M.strip(s, r - .04, r + .04, steel, dy + .024); } } } part = []; };
        for (let i = 0; i < p.n; i++) {
          if (i % 500 === 499) yield;
          const q = this.pt(p, i), rail = onRail(this.meta, id, i, 'rail'), tun = onRail(this.meta, id, i, 'tunnel'), br = onRail(this.meta, id, i, 'bridge') || this.decks.at(q.x, q.z) !== null && Math.abs(this.decks.at(q.x, q.z)! - q.y) < 1.2;
          const paved = Math.abs(q.x - 40) < 420 && q.z > -330 && q.z < 780, m = tun ? 'tunnel' : rail ? (br ? (onViaduct(q) ? 'deck' : 'skip') : this.railCentre(q) ? 'old' : 'rail') : br ? 'bridge' : paved ? 'street' : ph === 1 || Math.hypot(q.x, q.z) < 2900 || overRoad(q.x, q.z) ? 'street' : 'grass';
          const dup = seen.has(q.x, q.y, q.z, .5); if (dup || m !== mode) { if (part.length && !dup && m !== 'skip' && mode !== 'skip') part.push(q); flush(); } if (!dup) seen.add(q.x, q.y, q.z); mode = m; if (!dup && m !== 'skip') part.push(q);
          // overhead line: one mast to the right every 34 m, wire 5.6 m above the rail
          if (!tun && i % 17 === 4 && i < p.n - 1 && !wireSeen.has(q.x, q.y, q.z, 2.2) && m !== 'old' && m !== 'skip') { const c = p.beside(i * 2, 0, { x: 0, y: 0, z: 0 }), off = besideRoad(q.x, q.z) ? id === 'GO' ? -4.35 : 4.35 : 2.75, bx = c.x - c.hz * off, bz = c.z + c.hx * off, y0 = br ? q.y : Math.min(q.y, this.G.h(bx, bz)) - .2, M = within(bx, -bz) ? swapped : poles.at(q.x, q.z);
            M.tube({ x: bx, y: y0, z: bz }, { x: bx, y: q.y + 6.7, z: bz }, .11, pole, .075); M.tube({ x: bx, y: q.y + 6.35, z: bz }, { x: c.x + c.hz * .3 * Math.sign(off), y: q.y + 6.2, z: c.z - c.hx * .3 * Math.sign(off) }, .035, pole); M.tube({ x: bx, y: q.y + 5.75, z: bz }, { x: c.x, y: q.y + 5.72, z: c.z }, .025, pole); }
          if (!tun && i % 5 === 0 && i + 5 < p.n && !wireSeen.has(q.x, q.y, q.z, .5)) { const e = this.pt(p, i + 5), M = wires.at(q.x, q.z), sag = (k: number) => 6.18 - .42 * Math.sin(((k - 4 + 170) % 17) / 17 * Math.PI); M.beam([q, e], -.012, .012, 5.58, 5.605, wire, false); if (Math.abs(e.y - q.y) < 2) M.beam([{ ...q, y: q.y + sag(i) }, { ...e, y: e.y + sag(i + 5) }], -.01, .01, 0, .02, wire, false); }
          if (i % 2 === 0) wireSeen.add(q.x, q.y, q.z);
        }
        flush(); this.newBridges(id, solid); yield;
      }
      for (const t of [track, poles, wires, solid]) { t.finish(); this.groups[ph].add(t.group); this.tiles.push(t); yield; } if (swapped.n) { const o = new THREE.Mesh(swapped.geometry(), plain); o.castShadow = true; this.swapped.push(o); this.groups[ph].add(o); } alwaysT.finish(); this.groups[0].add(alwaysT.group); this.tiles.push(alwaysT);
    }
    this.haugWalk(); this.tunnel(); for (const pf of Object.values(this.net.platforms)) { this.platform(pf); yield; }
    this.garage(90, -2601, 150, 1); this.garage(757, 1608, 75, 1); this.garage(GARAGE_NORTH.x, GARAGE_NORTH.n, GARAGE_NORTH.deg, 4); yield; this.depot(635, 1000, 270); yield; this.tollRing(); yield; this.overlay();   // garages and depot on spots clear of roads, tracks and houses
  }
  private railCentre(q: RPoint) { return !this.loops.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 95) || true; }
  private loops: [number, number][] = [];
  /** Tram bridges where no bridge stands today: Eiklibrua, a white cable-stayed deck over Storelva shared with a path (its railings are in eikli.ts), plain white decks elsewhere. */
  private done = new Seen();
  private newBridges(id: string, solid: Tiles) {
    if (id !== 'RU' && id !== 'RL' && id !== 'GO' && id !== 'JO' && id !== 'EN') return; const p = this.net.paths[id], opp = this.net.paths[id === 'RU' ? 'RD' : id], white = col('#f1f1ec'), grey = col('#c3c7c8');
    for (const [a, b] of this.meta.track[id].bridge) {
      const q: RPoint[] = []; for (let i = Math.max(0, a - 1); i <= Math.min(p.n - 1, b + 1); i++) q.push(this.pt(p, i)); if (q.length < 6 || onRail(this.meta, id, a, 'rail')) continue; const mid = q[q.length >> 1]; if (this.bridgePts.has(mid.x, mid.y, mid.z, 7) || this.done.has(mid.x, mid.y, mid.z, 7) || this.bridgePts.has(q[6 % q.length].x, q[6 % q.length].y, q[6 % q.length].z, 7) && q.length < 40) continue;
      for (const o of q) this.done.add(o.x, o.y, o.z); const M = solid.at(mid.x, mid.z), L = q.length * 2, pair = id === 'RU'; void opp;
      const eikli = pair && L > 90, off = DECK.tracks[1], mid0 = (DECK.left + DECK.right) / 2 - off, half = (DECK.right - DECK.left) / 2, l = eikli ? DECK.left - off : pair ? -4.1 - 1.2 : -2.2, r = eikli ? DECK.right - off : pair ? 2.2 + 1.2 : 2.2; M.beam(q, l, r, -.95, -.04, white); if (!eikli) for (const s of [l + .1, r - .1]) { M.beam(q, s - .05, s + .05, 1.05, 1.13, grey); M.beam(q, s - .03, s + .03, .5, .55, grey); }
      if (eikli) { const at = Math.round(q.length * .36), c = p.beside((a + at) * 2, mid0, { x: 0, y: 0, z: 0 }), side = (u: number, y: number): RPoint => ({ x: c.x - c.hz * u, y, z: c.z + c.hx * u }), lev = Math.min(this.water.level(c.x, c.z) ?? c.y - 6, this.G.h(c.x, c.z)) - 2, topY = c.y + 34;
        for (const s of [-1, 1]) { M.tube(side(s * (half + 1.6), lev), side(s * (half + 1), c.y + 8), .75, white, .65); M.tube(side(s * (half + 1), c.y + 8), side(s * .45, topY), .65, white, .4); for (let k = 1; k <= 7; k++) for (const d of [-1, 1]) { const j = at + d * k * 7; if (j < 1 || j >= q.length - 1) continue; const e = p.beside((a + j) * 2, mid0 + s * (half - .05), { x: 0, y: 0, z: 0 }); M.tube(side(s * .45, topY - 1 - (7 - k) * 1.9), { x: e.x, y: e.y - .1, z: e.z }, .055, grey); } } M.tube(side(-half - 1.4, c.y - 1.4), side(half + 1.4, c.y - 1.4), .6, white); }
      else for (let i = 8; i < q.length - 6; i += 12) { const g = this.G.h(q[i].x, q[i].z) - 2; if (q[i].y - g > 4) M.box(q[i].x, g, q[i].z, 1, q[i].y - 1 - g, 2.4, 0, white); }
    }
  }
  /** The path behind the platform at Haugsbygd ungdomsskole, in the same grey as the map's paths. Two strips side by side, so that it follows the ground. */
  private haugWalk() { const M = new Mesher(), q = dense(WALK.map(([x, n]) => ({ x, y: 0, z: -n })), 1), h = WALK_W / 2, c = new THREE.Color(.26, .255, .25); for (const [l, r] of [[-h, 0], [0, h]]) M.strip(q, l, r, c, .09, 0, (x, z) => this.G.h(x, z)); const o = new THREE.Mesh(M.geometry(), flat); o.receiveShadow = true; this.groups[HAUG_PHASE].add(o); }
  private tunnel() { const M = new Mesher(), p = this.net.paths.JO, c = col('#4c4a47'), stone = col('#8d867b'); for (const [a, b] of this.meta.track.JO.tunnel) { const q: RPoint[] = []; for (let i = a; i <= b; i++) q.push(this.pt(p, i)); M.beam(q, -2.9, -2.6, -.3, 6.6, c); M.beam(q, 2.6, 2.9, -.3, 6.6, c); M.beam(q, -2.9, 2.9, 6.6, 7, c); M.strip(q, -2.6, 2.6, c, -.1); for (const k of [0, q.length - 1]) { const e = p.beside((a + k) * 2, 0, { x: 0, y: 0, z: 0 }), an = Math.atan2(-e.hz, e.hx); for (const s of [-1, 1]) M.box(e.x - e.hz * s * 4.6, e.y - 1, e.z + e.hx * s * 4.6, 1.2, 9.4, 3.6, an, stone); M.box(e.x, e.y + 6.9, e.z, 1.2, 1.6, 6.4, an, stone); } } const o = new THREE.Mesh(M.geometry(), plain); this.groups[0].add(o); }
  private platform(pf: Platform) {
    const g = new THREE.Group(), M = new Mesher(), q: RPoint[] = [], sd = pf.side, at = (u: number, l: number, y = 0): RPoint => { const o = pf.path.beside(pf.s + u, sd * l, { x: 0, y: 0, z: 0 }); return { x: o.x, y: o.y + y, z: o.z }; };
    const conc = col('#c9c6bf'), edge = col('#f3f1ea'), dark = col('#33383f'), glass = col('#b9d2da'), wood = col('#a57d52'), line = col(lineColour(pf.path.raw.line));
    for (let u = -17; u <= 17; u += 2) q.push(at(u, 0)); const a = sd > 0 ? 1.42 : -4.5, b = sd > 0 ? 4.5 : -1.42; M.beam(q, a, b, -1.2, .3, conc); M.strip(q, sd > 0 ? 1.42 : -1.8, sd > 0 ? 1.8 : -1.42, edge, .31); M.strip(q, sd > 0 ? 1.95 : -2.1, sd > 0 ? 2.1 : -1.95, col('#8b8f94'), .312);
    // always along the track, or the ramp ends up on the other side of it
    const ramp = (s: number) => { const r = [at(s * 17, 0), at(s * 20, 0, -.29)]; M.beam(s > 0 ? r : r.reverse(), a + .3, b - .3, -.8, .3, conc); }; ramp(1); ramp(-1);
    // shelter
    const P = (u: number, l: number, y: number) => at(u, l, y); for (const u of [-9.4, -6.2, -3]) { M.tube(P(u, 4.15, .3), P(u, 4.15, 2.75), .05, dark); } const roof = [P(-9.9, 0, 0), P(-2.5, 0, 0)]; M.beam(roof, sd > 0 ? 2.45 : -4.4, sd > 0 ? 4.4 : -2.45, 2.75, 2.87, dark); M.beam([P(-9, 0, 0), P(-6.8, 0, 0)], sd > 0 ? 3.55 : -3.95, sd > 0 ? 3.95 : -3.55, .72, .78, wood); M.beam([P(-8.9, 0, 0), P(-8.8, 0, 0)], sd > 0 ? 3.6 : -3.9, sd > 0 ? 3.9 : -3.6, .3, .72, dark); M.beam([P(-7, 0, 0), P(-6.9, 0, 0)], sd > 0 ? 3.6 : -3.9, sd > 0 ? 3.9 : -3.6, .3, .72, dark);
    M.tube(P(3, 4.1, .3), P(3, 4.1, 3.6), .06, dark); M.tube(P(12, 4.1, .3), P(12, 4.1, 5), .05, dark); M.tube(P(12, 4.1, 5), P(12, 2.8, 5), .04, dark); M.beam([P(2.94, 0, 0), P(3.06, 0, 0)], sd > 0 ? 4.02 : -4.18, sd > 0 ? 4.18 : -4.02, 3.6, 3.75, line);
    const mesh = new THREE.Mesh(M.geometry(), plain); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    const gm = new Mesher(); gm.beam([P(-9.4, 0, 0), P(-3, 0, 0)], sd > 0 ? 4.13 : -4.16, sd > 0 ? 4.16 : -4.13, .5, 2.6, glass); const gl = new THREE.Mesh(gm.geometry(), new THREE.MeshLambertMaterial({ color: '#cfe3ea', transparent: true, opacity: .28, depthWrite: false })); gl.renderOrder = 3; g.add(gl);
    const canvas = document.createElement('canvas'); canvas.width = 512 * SIGN; canvas.height = 256 * SIGN; const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const c = at(3, 3.05, 2.75), h = pf.path.beside(pf.s + 3, 0, { x: 0, y: 0, z: 0 }), sm = new THREE.MeshBasicMaterial({ map: tex }); for (const f of [1, -1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), sm); s.position.set(c.x + h.hx * f * .04, c.y, c.z + h.hz * f * .04); s.lookAt(c.x + h.hx * f, c.y, c.z + h.hz * f); g.add(s); }
    const ph = phaseOf(this.net, pf), o = at(0, 3); this.groups[ph].add(g); this.stops.push({ pf, group: g, canvas, tex, x: o.x, y: o.y, z: o.z, phase: ph, last: '' });
  }
  private slab(x: number, n: number, deg: number, w: number, d: number) { const a = deg * Math.PI / 180, z = -n; let lo = 1e9, hi = -1e9; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h = this.G.h(x + (u * w * Math.cos(a) - v * d * Math.sin(a)) / 2, z - (u * w * Math.sin(a) + v * d * Math.cos(a)) / 2); lo = Math.min(lo, h); hi = Math.max(hi, h); } return { a, z, lo, hi }; }
  private garage(x: number, n: number, deg: number, ph: number) {
    const W = 46, D = 32, { a, z, lo, hi } = this.slab(x, n, deg, W, D), M = new Mesher(), c = col('#d7d5ce'), s = col('#8e9496'), ca = Math.cos(a), sa = Math.sin(a), at = (u: number, v: number): [number, number] => [x + u * ca - v * sa, z - u * sa - v * ca]; M.box(x, lo - 1, z, W, hi - lo + 1.1, D, a, c);
    for (let f = 1; f <= 4; f++) { M.box(x, hi + f * 2.9 - .3, z, W, .35, D, a, c); for (const [u, v, w, d] of [[0, D / 2 - .1, W, .15], [0, -D / 2 + .1, W, .15], [W / 2 - .1, 0, .15, D], [-W / 2 + .1, 0, .15, D]]) { const [px, pz] = at(u, v); M.box(px, hi + f * 2.9 + .05, pz, w, .9, d, a, s); } }
    for (let u = -W / 2 + 1; u <= W / 2; u += 7.33) for (const v of [-D / 2 + 1, 0, D / 2 - 1]) { const [px, pz] = at(u, v); M.box(px, hi, pz, .45, 11.4, .45, a, c); }
    const [tx, tz] = at(-W / 2 + 3, D / 2 - 3); M.box(tx, hi, tz, 5, 15.5, 5, a, col('#eceae4')); const cars = ['#b9bcc0', '#3a4048', '#7a2d2a', '#e6e6e2', '#30507a'].map(col); for (let f = 0; f <= 4; f++) for (let k = 0; k < 14; k++) for (const v of [-D / 2 + 4, D / 2 - 4, -2.6, 2.6]) if ((k * 7 + f * 5 + Math.round(v) * 3) % 10 < 7) { const [px, pz] = at(-W / 2 + 8 + k * 2.6, v); M.box(px, hi + f * 2.9 + .3, pz, 1.8, .75, 4.3, a, cars[(k * 3 + f + 9) % 5]); M.box(px, hi + f * 2.9 + 1.05, pz, 1.6, .5, 2.2, a, col('#22282e')); }
    const o = new THREE.Mesh(M.geometry(), plain); o.castShadow = o.receiveShadow = true; this.groups[ph].add(o); this.sign('P+R', tx, hi + 13, tz, a, ph);
  }
  private sign(text: string, x: number, y: number, z: number, a: number, ph: number) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = BLUE; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = '700 84px "PT Sans", "Source Sans 3", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t }); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), m), b = a + k * Math.PI / 2; s.position.set(x + Math.cos(b) * 2.56, y, z - Math.sin(b) * 2.56); s.rotation.y = b + Math.PI / 2; this.groups[ph].add(s); } }
  /** The building itself is the HØKA factory in hoka.ts; here are the plinth it stands on and the tracks. */
  private depot(x: number, n: number, deg: number) { const W = 60, D = 30, { a, z, lo, hi } = this.slab(x, n, deg, W, D), M = new Mesher(), ca = Math.cos(a), sa = Math.sin(a), at = (u: number, v: number): [number, number] => [x + u * ca - v * sa, z - u * sa - v * ca]; M.box(x, lo - 1, z, W - .4, hi - lo + 1, D - .4, a, col('#a9a69f')); const o = new THREE.Mesh(M.geometry(), plain); o.castShadow = o.receiveShadow = true; this.groups[1].add(o); this.depotTracks(at, W, D, a); }
  /** Track out of the six doors: a fan on a paved apron onto one lead, then a curve onto each street track, in from the northbound one and out onto the southbound one. */
  private depotTracks(at: (u: number, v: number) => [number, number], W: number, D: number, a: number) {
    type Q = [number, number]; const T = new Mesher(), S = new Mesher(), G = this.G, ux = Math.cos(a), uz = -Math.sin(a), steel = col('#b9bec2'), groove = col('#3e4144'), pave = col('#7b7d7e'), slab = col('#8a8c8e'), pole = col('#7a8084'), wire = col('#2b2d30');
    const bez = (p0: Q, t0: Q, p3: Q, t3: Q): Q[] => { const k = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) * .42, p1: Q = [p0[0] + t0[0] * k, p0[1] + t0[1] * k], p2: Q = [p3[0] - t3[0] * k, p3[1] - t3[1] * k], o: Q[] = []; for (let i = 0; i <= 24; i++) { const s = i / 24, r = 1 - s; o.push([r * r * r * p0[0] + 3 * r * r * s * p1[0] + 3 * r * s * s * p2[0] + s * s * s * p3[0], r * r * r * p0[1] + 3 * r * r * s * p1[1] + 3 * r * s * s * p2[1] + s * s * s * p3[1]]); } return o; };
    const lift = (q: Q[]): RPoint[] => q.map(([x, z]) => ({ x, y: G.h(x, z), z })), rails = (q: RPoint[], open: boolean) => { const dy = open ? .02 : .045; if (open) T.strip(q, -1.42, 1.42, slab, dy - .01); for (const r of [-.7175, .7175]) { T.strip(q, r - .13, r + .13, groove, dy + .012); T.strip(q, r - .04, r + .04, steel, dy + .024); } };
    const apron: RPoint[] = []; for (let u = W / 2 - .5; u <= W / 2 + 30; u += 2) { const [x, z] = at(u, 0); apron.push({ x, y: 0, z }); } for (let v = -D / 2 - 1; v < D / 2 + 1; v += 2) T.strip(apron, v, v + 2, pave, .03, 0, (x, z) => G.h(x, z));   // narrow strips so the apron follows the ground the rails sit on
    const Qp = at(W / 2 + 28, 0), u: Q = [ux, uz];
    for (let k = 0; k < 6; k++) { const v = -D / 2 + 2.9 + k * 4.85, A = at(W / 2 - 4, v), B = at(W / 2 + 3, v); rails(lift([A, ...bez(B, u, Qp, u)]), false); }
    // where the lead meets the street: the point on each track that the lead reaches with the gentlest curve
    const hits: [string, number][] = []; for (const id of ['GO', 'GI']) { const p = this.net.paths[id], X = p.xyz, dir = (j: number): Q => { const dx = X[(j + 3) * 3] - X[(j - 3) * 3], dz = X[(j + 3) * 3 + 2] - X[(j - 3) * 3 + 2], l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
      let best = -1, score = 1e9; for (let j = 3; j < p.n - 3; j++) { const dx = X[j * 3] - Qp[0], dz = X[j * 3 + 2] - Qp[1], d = Math.hypot(dx, dz); if (d < 22 || d > 48) continue; let t = dir(j); if (t[0] * ux + t[1] * uz < 0) t = [-t[0], -t[1]]; const bis = Math.atan2(u[1] + t[1], u[0] + t[0]), ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - bis), Math.cos(Math.atan2(dz, dx) - bis))), turn = Math.acos(Math.max(-1, Math.min(1, t[0] * ux + t[1] * uz))); const sc = ang * 40 + turn * 30 + Math.abs(d - 34); if (sc < score) { score = sc; best = j; } }
      if (best < 0) continue; let t = dir(best); if (t[0] * ux + t[1] * uz < 0) t = [-t[0], -t[1]]; const J: Q = [X[best * 3], X[best * 3 + 2]], q = lift(bez(Qp, u, J, t)); for (let i = 0; i < q.length; i++) { const f = Math.min(1, (q.length - 1 - i) / 6); q[i].y = q[i].y * f + X[best * 3 + 1] * (1 - f); } rails(q, true); hits.push([id, best]);
      for (let i = 4; i < q.length - 2; i += 8) { const o = q[i], n = q[i + 1], l = Math.hypot(n.x - o.x, n.z - o.z) || 1, sx = (n.z - o.z) / l * 3.2, sz = -(n.x - o.x) / l * 3.2, b = { x: o.x + sx, y: o.y - .3, z: o.z + sz }; S.tube(b, { ...b, y: o.y + 6.4 }, .12, pole); S.tube({ ...b, y: o.y + 6.1 }, { x: o.x, y: o.y + 5.9, z: o.z }, .035, pole); }
      S.beam(q.map(o => ({ ...o, y: o.y + 5.6 })), -.012, .012, 0, .025, wire, false); }
    S.beam(lift([at(W / 2 + .2, 0), Qp]).map(o => ({ ...o, y: o.y + 5.6 })), -.012, .012, 0, .025, wire, false);
    const m = new THREE.Mesh(T.geometry(), flat); m.receiveShadow = true; const s = new THREE.Mesh(S.geometry(), plain); s.castShadow = true; this.groups[1].add(m, s); this.depotLinks = hits;
  }
  depotLinks: [string, number][] = [];
  private tollRing() {
    const pts = [[150, -1950], [700, -1250], [980, -300], [1120, 550], [830, 1230], [300, 1180], [-330, 640], [-950, 360], [-1050, -300], [-900, -1000], [-560, -1750]].map(([x, y]) => new THREE.Vector3(x, 0, -y)), c = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .5).getSpacedPoints(420), pos: number[] = [];
    for (let i = 0; i < c.length - 1; i += 2) for (const p of [c[i], c[i + 1]]) pos.push(p.x, Math.max(this.G.h(p.x, p.z), this.water.level(p.x, p.z) ?? 0) + 6, p.z);
    const g = new LineSegmentsGeometry().setPositions(pos), m = new LineMaterial({ color: '#0B1464', linewidth: 2, transparent: true, opacity: .55 }); const o = new LineSegments2(g, m); o.frustumCulled = false; this.toll = new THREE.Group(); this.toll.add(o); this.groups[1].add(this.toll); this.tollMat = m;
  }
  tollMat!: LineMaterial;
  /** Coloured line drawn over the town when seen from far above. */
  private overlay() {
    const mk = (ids: string[], colr: string, w: number, phases: number[], order: number) => { const pos: number[] = []; for (const id of ids) { const p = this.net.paths[id]; for (let i = 0; i + 6 < p.n; i += 6) { const a = this.pt(p, i), b = this.pt(p, i + 6); pos.push(a.x, a.y + 5, a.z, b.x, b.y + 5, b.z); } } const mat = new LineMaterial({ color: colr, linewidth: w, transparent: true, depthWrite: false }); const o = new LineSegments2(new LineSegmentsGeometry().setPositions(pos), mat); o.renderOrder = order; o.frustumCulled = false; o.userData.w = w; this.lines.push({ obj: o, mat, phases }); return o; };
    this.over.add(mk(['RL', 'JO', 'GO'], RED, 7, [3, 4], 6), mk(['RU'], RED, 7, [2], 6), mk(['EN'], GREEN_LINE, 7, [4], 5), mk(['BN'], BLUE, 4.5, [1, 2, 3, 4], 7));
  }
  over = new THREE.Group();
  setPhase(p: number) { this.groups.forEach((g, i) => (g.visible = i <= p)); for (const l of this.lines) l.obj.visible = l.phases.includes(p); this.phase = p; for (const s of this.stops) s.group.visible = s.phase <= p && !(s.pf.path.id === 'RT' && p !== 2); }
  phase = 0;
  update(cam: THREE.Vector3, dist: number, f: number) {
    for (const t of this.tiles) t.update(cam, f); const a = THREE.MathUtils.smoothstep(dist, 700, 1800); for (const l of this.lines) { l.mat.opacity = a * .95; if (l.phases.includes(this.phase)) l.obj.visible = a > .01; } this.tollMat.opacity = .5 * THREE.MathUtils.smoothstep(dist, 500, 1500); this.toll.visible = this.tollMat.opacity > .01;
    for (const s of this.stops) s.group.visible = s.phase <= this.phase && Math.hypot(s.x - cam.x, s.y - cam.y, s.z - cam.z) < 2200;
  }
}
