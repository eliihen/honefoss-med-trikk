import * as THREE from 'three'; import { frame, Kit, type P2, type P3 } from './kit'; import { Foliage, leafMaterial } from './plants'; import { col, Mesher, type RPoint } from './ribbon'; import type { Ground } from './terrain'; import { TrainView } from './railway'; import { APRON, at, DAY, DIR, HALL, local, NIGHT, PLAT, PLATFORMS, ROAD, ROAD_HALF, SCREEN, type Stabling, TRACKS, YARD } from '../sim/stabling';
/** The train parking at Tolpinrud, shown together with Ringeriksbanen: a bank out over the field, eight tracks, service platforms, a wash hall and the trains that stand there (sim/stabling.ts).
 *  Layout after the project's own pictures. They only show the buildings as plain boxes, so facades, lamps, fences and the small things are ours. */
const GRASS = '#50623a', GRAVEL = '#8f887b', STRIP = '#a39a7c', ASPHALT = '#4d4e52', CONC = '#bab6ac', STEEL = '#7a8084', PALE = '#dcdad2', BLUE = '#3f6f94';
/** Gantries over the tracks (metres from the buffer stops), and masts along the lead. */
const GANTRY = [8, 54, 120, 186, 250], MASTS = [300, 345, 390, 435, 480, 525, 570, 665];
export class StablingYard {
  group = new THREE.Group(); readonly mid: THREE.Vector3; private K = new Kit(); private lamps: THREE.Mesh; private view: TrainView; private green = new Foliage(); private glow: number[] = []; private pools: number[] = []; private light: THREE.Mesh;
  constructor(private S: Stabling, private G: Ground) {
    const m = at(250, 0); this.mid = new THREE.Vector3(m[0], 108, -m[1]);
    this.bank(); this.tracks(); this.wires(); this.platforms(); this.roads(); this.hall(); this.sheds(); this.trees(); this.K.finish(); this.group.add(this.K.group);
    const leaves = new THREE.Mesh(this.green.geometry(), leafMaterial()); leaves.castShadow = leaves.receiveShadow = true; this.group.add(leaves);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.glow, 3)); g.computeVertexNormals(); this.lamps = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#fbf6ea', emissive: '#fff0d2', emissiveIntensity: 0, side: THREE.DoubleSide })); this.group.add(this.lamps);
    // light on the ground under the lamps, only at night
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, k = x.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.3, '#b4b4b4'); k.addColorStop(.6, '#5a5a5a'); k.addColorStop(.85, '#1c1c1c'); k.addColorStop(1, '#000'); x.fillStyle = k; x.fillRect(0, 0, 64, 64);
    const p: number[] = [], uv: number[] = []; for (let i = 0; i < this.pools.length; i += 4) { const [X, n, h, R] = this.pools.slice(i, i + 4); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { p.push(X + a * R, h, -n - b * R); uv.push((a + 1) / 2, (b + 1) / 2); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; this.light = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map, color: '#ffd9a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); this.light.renderOrder = 2; this.group.add(this.light);
    // the lights are off in trains that stand here
    this.view = new TrainView(S, { value: 0 }, DAY.length + NIGHT.length); this.group.add(this.view.group);
  }
  /** Height of the finished ground: the bank, or today's ground where that is higher. */
  private top(u: number, v: number) { const [x, n] = at(u, v); return Math.max(this.S.bank(u, v) ?? -1e9, this.G.h(x, -n)); }
  private P(u: number, v: number, h: number): P3 { return [...at(u, v), h]; }
  private lamp(a: P3, b: P3, c: P3, d: P3) { for (const q of [a, b, c, a, c, d]) this.glow.push(q[0], q[2], -q[1]); }
  private add(M: Mesher, cast = false) { const o = new THREE.Mesh(M.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.castShadow = cast; o.receiveShadow = true; this.group.add(o); }
  private bank() {
    const M = new Mesher(), S = this.S, grass = col(GRASS), gravel = col(GRAVEL), strip = col(STRIP), U: number[] = []; for (let u = -80; u <= 700; u += 4) U.push(u);
    // across: today's railway, the edge of the level ground on both sides, and the slope beyond it
    const cut = (u: number) => { const [r, l] = S.edges(u), o = S.railway(u)[0] + 2.3, a = Math.min(o, r - .1), t2 = Math.min(S.v(0, u) + 3.6, l - .4), v: number[] = []; for (let i = 0; i < 4; i++) v.push(a + (r - a) * i / 4); const side = [r, r + (t2 - r) / 3, r + (t2 - r) * 2 / 3, t2, Math.min(l - .2, t2 + 5), l]; v.push(...side); for (let i = 1; i <= 10; i++) v.push(l + 2.6 * i); return v; };
    const shade = (i: number, u: number) => u <= -40 || i < 4 || i >= 9 ? grass : i === 7 ? strip : i === 8 ? grass : gravel; let was: { v: P3; up: boolean }[] | null = null;
    for (const u of U) { const now = cut(u).map(v => { const [x, n] = at(u, v), g = this.G.h(x, -n), b = S.bank(u, v) ?? -1e9; return { v: [x, n, Math.max(b, g - .4)] as P3, up: b > g - .1 }; });
      if (was) for (let i = 0; i + 1 < now.length; i++) { const q = [was[i], was[i + 1], now[i + 1], now[i]]; if (!q.some(o => o.up)) continue; const c = shade(i, u), k = q.map(o => M.v(o.v[0], o.v[2], -o.v[1], c)); M.ix.push(k[0], k[2], k[1], k[0], k[3], k[2]); } was = now; }
    this.add(M);
  }
  private way(i: number, a: number, b: number, st = 4) { const o: RPoint[] = [], p = this.S.ways[i].p, at2 = (s: number) => { const k = Math.min(p.length / 3 - 1, Math.round(s / 2)) * 3; return { x: p[k], y: p[k + 1], z: p[k + 2] }; }; for (let s = a; s < b; s += st) o.push(at2(s)); o.push(at2(b)); return o; }
  /** How far along track i is new and not already drawn as part of the lead of another one: tracks 1 and 5 carry the leads. */
  private own(i: number) { const lead = i < 4 ? 0 : 4, { p, n } = this.S.ways[i]; if (i === lead) return n * 2 - 2; const q = this.S.ways[lead].p; for (let k = 130; k < n; k++) { let d = 1e9; for (let j = Math.max(0, k - 8) * 3; j < Math.min(q.length, (k + 9) * 3); j += 3) d = Math.min(d, Math.hypot(q[j] - p[k * 3], q[j + 2] - p[k * 3 + 2])); if (d < .12) return k * 2 + 4; } return n * 2 - 2; }
  private tracks() {
    const M = new Mesher(), R = new Mesher(), bal = col('#857c73'), sl = col('#8e8c86'), steel = col('#b9bcbe'); TRACKS.forEach((v, i) => {
      const end = this.own(i), q = this.way(i, 0, end); M.strip(q, -1.9, 1.9, bal, -.06 + i * .002); M.strip(q, -1.25, 1.25, sl, -.02 + i * .002); for (const r of [-.7175, .7175]) R.beam(q, r - .035, r + .035, -.02, .16, steel, false);
      // buffer stop
      const F = frame(at(0, v), DIR), h = this.S.level(0); this.K.bx(F, -.5, .1, -1.15, 1.15, h + .75, h + 1.2, 'plain', '#b5322b'); for (const s of [-.72, .72]) { this.K.beam([F(-.2, s, h), F(-.2, s, h + .01)], -.1, .1, 0, .8, '#33383b'); this.K.tube(F(1.7, s, h + .1), F(0, s, h + .85), .07, '#33383b'); } for (const s of [-.8, .4]) this.K.bx(F, .1, .13, s, s + .4, h + .8, h + 1.15, 'plain', '#f1efe8');
    }); this.add(M); this.add(R);
  }
  private wires() {
    const M = new Mesher(), wire = col('#2b2d30'), K = this.K; TRACKS.forEach((_, i) => { const q = this.way(i, 0, this.own(i), 8), line = (y: number, r: number) => M.beam(q, -r, r, y, y + .025, wire, false); line(5.55, .013); q.forEach((o, k) => { if (k + 1 < q.length) { const sag = (j: number) => 6.75 - .85 * Math.sin((j % 8) / 8 * Math.PI), e = q[k + 1]; M.beam([{ ...o, y: o.y + sag(k) }, { ...e, y: e.y + sag(k + 1) }], -.01, .01, 0, .02, wire, false); } }); });
    const y = this.S.level(0); for (const u of GANTRY) { const F = frame(at(u, 0), [-DIR[1], DIR[0]]);   // across: along v
      for (const v of [-26, 0, 25.8]) K.tube(F(v, 0, y - .5), F(v, 0, y + 8), .16, STEEL, .13); for (const h of [7.35, 7.95]) K.tube(F(-26, 0, y + h), F(25.8, 0, y + h), .07, STEEL); for (let v = -26; v < 25; v += 3.24) K.tube(F(v, 0, y + 7.35), F(v + 1.62, 0, y + 7.95), .035, STEEL), K.tube(F(v + 1.62, 0, y + 7.95), F(v + 3.24, 0, y + 7.35), .035, STEEL); for (const v of TRACKS) { K.tube(F(v, 0, y + 7.35), F(v, 0, y + 6.75), .05, '#6b4a40'); K.tube(F(v + 1.2, 0, y + 7.35), F(v, 0, y + 5.62), .03, STEEL); } }
    // the wires are tied down to a mast behind each buffer stop
    TRACKS.forEach(v => { const F = frame(at(-24.4, v), DIR); K.tube(F(0, 0, y - .3), F(0, 0, y + 7.4), .14, STEEL, .11); for (const h of [5.56, 6.76]) K.tube(F(0, 0, y + h), F(24.4, 0, y + h), .02, '#2b2d30'); K.tube(F(0, 0, y + 7.2), F(-3.2, 0, y - .1), .03, STEEL); });
    for (const u of MASTS) for (const s of [1, -1]) { const v = s > 0 ? this.S.v(0, u) + 3.1 : this.S.v(7, u) - 3.1, h = this.S.level(u), track = s > 0 ? this.S.v(0, u) : this.S.v(7, u); K.tube(this.P(u, v, h - .5), this.P(u, v, h + 7.4), .14, STEEL, .1); K.tube(this.P(u, v, h + 7.1), this.P(u, track, h + 6.75), .04, STEEL); K.tube(this.P(u, v, h + 5.8), this.P(u, track, h + 5.62), .03, STEEL); }
    this.add(M);
  }
  private platforms() {
    const K = this.K, y = this.S.level(0), F = frame(at(0, 0), DIR); for (const v of PLATFORMS) { K.bx(F, PLAT.from, PLAT.to, v - PLAT.half, v + PLAT.half, y - .5, y + PLAT.h, 'concrete', CONC, 'concrete', '#c6c2b8');
      for (let u = 6; u < PLAT.to; u += 27) { const b = y + PLAT.h; K.tube(F(u, v, b), F(u, v, b + 4.6), .06, STEEL, .045); K.bx(F, u - .45, u + .45, v - .14, v + .14, b + 4.55, b + 4.67, 'plain', STEEL); this.lamp(F(u - .42, v - .12, b + 4.54), F(u + .42, v - .12, b + 4.54), F(u + .42, v + .12, b + 4.54), F(u - .42, v + .12, b + 4.54)); this.pools.push(...F(u, v, b + .05), 12); K.bx(F, u + 9, u + 9.7, v - .25, v + .25, b, b + 1.25, 'plain', '#8d9598'); } }   // posts with water and power for the trains
    const fence = (p: P2[]) => K.rail(p.map(([u, v]) => this.P(u, v, this.top(u, v))), 1.9, 2.6, '#5c6366'); { const p: P3[] = []; for (let u = SCREEN.from; u <= SCREEN.to; u += 6) { const v = this.S.railway(u)[0] - SCREEN.off, [x, n] = at(u, v); p.push([x, n, this.G.h(x, -n)]); } K.beam(p, -.07, .07, -.6, SCREEN.h, '#8a7a62'); K.beam(p, -.11, .11, SCREEN.h, SCREEN.h + .08, '#5f6568'); for (const q of p) K.beam([[q[0] - .09, q[1], q[2]], [q[0] + .09, q[1], q[2]]], -.13, .13, -.6, SCREEN.h, '#5f6568'); }
    fence([[-10, 25.9], [262, 25.9]]); fence([[-10, -26.4], [360, -26.4]]);
  }
  /** A paved strip or area that follows the ground. */
  private roads() {
    const M = new Mesher(), S = this.S, asph = col(ASPHALT), line = col('#e4dfd3'), F = frame(at(0, 0), DIR), y = S.level(0) - .22;
    const road = ROAD.flatMap((p, i): P2[] => { const q = ROAD[i + 1]; if (!q) return [p]; const n = Math.ceil((q[0] - p[0]) / (p[0] < 600 ? 4 : 1.5)); return Array.from({ length: n }, (_, k) => { const t = k / n, a = ROAD[i - 1] ?? p, b = ROAD[i + 2] ?? q, c = (j: 0 | 1) => .5 * (2 * p[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * q[j] - b[j]) * t * t + (3 * p[j] - a[j] - 3 * q[j] + b[j]) * t ** 3); return i && q !== ROAD[2] ? [p[0] + (q[0] - p[0]) * t, c(1)] : [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }); });
    const pts = road.map(([u, v]): RPoint => { const [x, n] = at(u, v); return { x, y: 0, z: -n }; }), H = (x: number, z: number) => { const [u, v] = local(x, -z), g = this.top(u, v); return u < 676 ? g : Math.max(g, ...[-1, 1].flatMap(a => [-1, 1].map(b => this.top(u + a, v + b)))) + .08; };
    for (let k = 0; k < 4; k++) M.strip(pts, -ROAD_HALF + k * ROAD_HALF / 2, -ROAD_HALF + (k + 1) * ROAD_HALF / 2, asph, .1, 0, H); for (const s of [-1, 1]) M.strip(pts, s * (ROAD_HALF - .25) - .06, s * (ROAD_HALF - .25) + .06, line, .125, 0, H);
    this.add(M); for (const p of [YARD, APRON]) this.K.flat('plain', p.map(q => at(...q)), y + .08, ASPHALT);
    for (let u = 140; u < 246; u += 2.7) this.K.bx(F, u, u + .1, 45.2, 50.2, y + .08, y + .1, 'plain', '#e4dfd3');    // parking for the staff
    for (const [u, v] of [[-34, 26], [-33, -18], [30, 39], [75, 39], [120, 39], [165, 39], [210, 39], [255, 39], ...ROAD.slice(4, 11).map(([a, b]): P2 => [a, b + 4])] as P2[]) { const h = this.top(u, v), q = F(u, v, h); this.pools.push(...F(u, v - 1.5, h + .4), 11); this.K.tube(q, [q[0], q[1], h + 7], .08, STEEL, .05); this.K.bx(F, u - .15, u + .15, v - 1.1, v + .1, h + 6.95, h + 7.08, 'plain', STEEL); this.lamp(F(u - .13, v - 1.05, h + 6.94), F(u + .13, v - 1.05, h + 6.94), F(u + .13, v - .3, h + 6.94), F(u - .13, v - .3, h + 6.94)); }
  }
  /** The wash hall: trains to tracks 1 to 4 drive through it, so its ends are open. */
  private hall() {
    const K = this.K, a = at(HALL.from, this.S.v(0, HALL.from)), b = at(HALL.to, this.S.v(0, HALL.to)), d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), F = frame(a, d), y = this.S.level(620), w = HALL.half, H = HALL.high, q = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }, back: P2 = [-d[0], -d[1]], left: P2 = [-d[1], d[0]], right: P2 = [d[1], -d[0]];
    const side = (o: P2, dir: P2) => K.wall(o, dir, [[0, y - 1.5], [L, y - 1.5], [L, y + H], [0, y + H]], (g, h0) => { const Y = y - h0; g.rect(0, 0, L, H + 2, PALE); for (let x = 0; x < L; x += 1.1) g.rect(x, Y + .9, .05, H, '#c4c3bc'); g.rect(0, 0, L, Y + .9, '#a9a69d'); g.rect(0, Y + H - 1.1, L, 1.1, BLUE); for (let x = 2.5; x < L - 5; x += 6) { g.rect(x, Y + 4.3, 4.6, 1.5, '#232b30'); for (let k = 0; k <= 4; k++) g.rect(x + k * 1.15 - .04, Y + 4.3, .08, 1.5, '#e9e8e2'); g.e.fillStyle = '#ffe7b8'; g.e.fillRect(x + .06, Y + 4.36, 4.48, 1.38); } g.text('VASKEHALL', L / 2, Y + H - .56, .8, '#f3f2ec'); }, 20);
    side(q(0, -w), d); side(q(L, w), back);
    const D = HALL.door, C = HALL.clear, end = (o: P2, dir: P2) => K.wall(o, dir, [[0, y - 1.5], [w - D, y - 1.5], [w - D, y + C], [w + D, y + C], [w + D, y - 1.5], [2 * w, y - 1.5], [2 * w, y + H], [0, y + H]], (g, h0) => { const Y = y - h0; g.rect(0, 0, 2 * w, H + 2, PALE); g.rect(0, Y + H - 1.1, 2 * w, 1.1, BLUE); g.rect(w - D - .2, 0, .2, Y + C + .2, '#e0b93a'); g.rect(w + D, 0, .2, Y + C + .2, '#e0b93a'); g.rect(w - D - .2, Y + C, 2 * D + .4, .2, '#e0b93a'); }, 30); end(q(L, -w), left); end(q(0, w), right);
    K.bx(F, -.25, L + .25, -w - .25, w + .25, y + H, y + H + .3, 'plain', '#6d7377'); for (let u = 6; u < L - 3; u += 12) K.bx(F, u, u + 2.4, -1.2, 1.2, y + H + .3, y + H + 1, 'plain', '#9aa0a2');
    // inside: floor, brushes on both sides of the train, and strips of light
    for (const s of [-1, 1]) { K.bx(F, .2, L - .2, s > 0 ? 1.75 : -w + .1, s > 0 ? w - .1 : -1.75, y - .6, y + .02, 'concrete', '#8f8d86'); K.quad('plain', F(.2, s * (w - .08), y), F(L - .2, s * (w - .08), y), F(L - .2, s * (w - .08), y + H), F(.2, s * (w - .08), y + H), '#c7cbca'); for (const u of [14, 22, 40, 48]) K.tube(F(u, s * 2.35, y + .3), F(u, s * 2.35, y + 4), .42, u % 4 ? '#2f7fae' : '#c0473c'); this.lamp(F(1, s * 3 - .15, y + 6.9), F(L - 1, s * 3 - .15, y + 6.9), F(L - 1, s * 3 + .15, y + 6.9), F(1, s * 3 + .15, y + 6.9)); }
  }
  /** Staff building, a long low shed along the slanting edge of the yard, a technical building by the throat, and two cabins on the strip beside the tracks. */
  private sheds() {
    const K = this.K, y = this.S.level(0) - .2, box = (o: P2, d: P2, L: number, W: number, H: number, c: string, door: boolean, base = y) => { const w = (a: P2, e: P2, l: number, front: boolean) => K.wall(a, e, [[0, base - .6], [l, base - .6], [l, base + H], [0, base + H]], (g, h0) => { const Y = base - h0; g.rect(0, 0, l, H + 1, c); for (let x = 0; x < l; x += .22) g.rect(x, Y + .3, .025, H, 'rgba(0,0,0,.13)'); g.rect(0, 0, l, Y + .3, '#8f8d86'); if (front && door) { for (let x = 1.2; x < l - 3; x += 3.4) g.win(x, Y + 1, 1.7, 1.3, { frame: '#f1efe8', cols: 2, lit: .6 }); g.rect(l - 1.7, Y, 1, 2.15, '#3c4a52'); } else if (front) g.rect(l / 2 - .5, Y, 1, 2.1, '#59646a'); }, 26), F = frame(o, d), p = (u: number, v: number): P2 => { const q = F(u, v, 0); return [q[0], q[1]]; }, D = [d[0], d[1]] as P2, N: P2 = [-d[1], d[0]]; w(p(0, 0), D, L, true); w(p(L, 0), N, W, false); w(p(L, W), [-D[0], -D[1]], L, true); w(p(0, W), [-N[0], -N[1]], W, false); K.bx(F, -.3, L + .3, -.3, W + .3, base + H, base + H + .22, 'plain', '#5f6568'); };
    box(at(100, 50.9), DIR, 26, 5.4, 3.7, '#a3573f', true);
    { const a = at(28.5, 50.6), b = at(56, 63.4), d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), F = frame(a, d); for (let u = 0; u <= L + .01; u += L / 8) for (const v of [.1, 3.9]) K.tube(F(u, v, y), F(u, v, y + 2.9), .07, '#4a5256'); K.quad('plain', F(0, 4, y - .3), F(L, 4, y - .3), F(L, 4, y + 2.9), F(0, 4, y + 2.9), '#8b9a86'); K.bx(F, -.3, L + .3, -.4, 4.3, y + 2.9, y + 3.12, 'plain', '#b9bbb6'); for (let k = 0; k < 8; k++) if (k % 3) K.bx(F, k * L / 8 + .5, k * L / 8 + 3, .8, 3.4, y, y + 1.3 + k % 2 * .5, 'plain', ['#6d7f8a', '#b08a3c', '#7f8a6d'][k % 3]); }
    { const u = 424, n = this.S.level(u) - .2, F = frame(at(u, this.S.v(0, u) + 5), DIR); K.bx(F, 0, 4, 0, 2.4, n - .5, n + 2.7, 'plain', '#c9c6bc', 'plain', '#5f6568'); }
    const F = frame(at(0, 0), DIR); for (const u of [76, -6]) { K.bx(F, u, u + 3.2, 27.2, 29.4, y - .3, y + 2.6, 'plain', '#c9c6bc', 'plain', '#5f6568'); }
  }
  /** A belt of young trees down the slope towards the field and behind the buffer stops, as in the pictures. */
  private trees() {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, leaf = ['#6f8450', '#7f9658', '#5f7546', '#8a9a55'], put = (u: number, v: number) => { const [x, n] = at(u, v), y = this.top(u, v); this.green.tree(x, y - .1, -n, 4 + r() * 3.4, 1.3 + r() * .7, 190, { leaf: leaf[Math.floor(r() * 4)], low: .25, card: .62, clusters: 8 }); };
    for (let u = -20; u < 575; u += 6.4) { const l = this.S.edges(u)[1]; put(u + r() * 4, l + 3 + r() * 4); if (r() < .6) put(u + r() * 5, l + 9 + r() * 4); } for (let i = 0; i < 16; i++) put(-46 - r() * 16, -18 + i * 2.3 + r() * 2);
  }
  update(night: number, amb: number, time: number, cam: THREE.Vector3) {
    const d = cam.distanceTo(this.mid); this.group.visible = d < 5200; if (!this.group.visible) return; this.K.light(night, amb); (this.lamps.material as THREE.MeshLambertMaterial).emissiveIntensity = night; this.light.visible = night > .02; (this.light.material as THREE.MeshBasicMaterial).opacity = night * .3; this.view.group.visible = d < 3500; if (this.view.group.visible) this.view.update(this.S.trains(time));
  }
}
