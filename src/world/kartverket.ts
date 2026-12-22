import * as THREE from 'three';
import { frame, Kit, type P2, type P3, type Paint } from './kit';
import { surface } from './developments';
import { Foliage, leafMaterial } from './plants';
import type { Ground } from './terrain';
import { LostMan } from '../actors/lost';
import { TREES } from '../sim/lost';

/** Kartverket's offices in Kartverksveien, OSM relation 11694524: two staggered office slabs of exposed-aggregate concrete with a round lookout between them, and low brown wings on both sides.
 *  u runs eastwards along the northern gable from its western corner, v northwards. Outline from OpenStreetMap, heights from Kartverket's own 1 m surface model, the look from two photos. */
export const KARTVERKET_BUILDINGS = [11694524];
const O: P2 = [-413.6, -2731.5], AX: P2 = [.9808, -.195], F = frame(O, AX);
const uv = (x: number, z: number): P2 => { const e = x - O[0], n = -z - O[1]; return [e * AX[0] + n * AX[1], -e * AX[1] + n * AX[0]]; };
/** The trees here are planted by hand, so that the lost man can get past them. */
export const kartverketClear = (x: number, z: number) => { const [u, v] = uv(x, z); return (u > -58 && u < 56 && v > -88 && v < 18) || (u > 50 && u < 110 && v > -86 && v < 3.4); };
const STONE = '#a39e95', BROWN = '#503a32', DARK = '#3a2723', METAL = '#4a3831', GRAVEL = '#8f8c85', GLASS = '#4a5a62', GOLD = '#c2b97f';
/** Both slabs share the same floor levels: sill of the lowest windows, height between floors, height of the glass. */
const SILL = 117.15, FLOOR = 2.95, PANE = 1.38;

export class Kartverket {
  group = new THREE.Group(); man: LostMan; private K = new Kit(); private centre: THREE.Vector3;
  constructor(private G: Ground) {
    const c = F(10, -30, 0); this.centre = new THREE.Vector3(c[0], 117, -c[1]);
    this.slabs(); this.tower(); this.wings(); this.entrance(); this.outside(); this.K.finish(); this.group.add(this.K.group);
    this.man = new LostMan((u, v, out) => { const p = F(u, v, 0); return out.set(p[0], G.h(p[0], -p[1]) + .13, -p[1]); }); this.group.add(this.man.group);
  }
  private at(u: number, v: number): P2 { const p = F(u, v, 0); return [p[0], p[1]]; }
  private h(u: number, v: number) { const p = this.at(u, v); return this.G.h(p[0], -p[1]); }
  /** Painted wall with the outside on the right of a to b. */
  private wall(a: P2, b: P2, h0: number, h1: number, draw: (g: Paint, L: number, y: (h: number) => number) => void, s = 18, out = .03) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / L * out, y = -(b[0] - a[0]) / L * out, p = this.at(a[0] + x, a[1] + y), q = this.at(b[0] + x, b[1] + y); this.K.wall(p, [q[0] - p[0], q[1] - p[1]], [[0, h0], [L, h0], [L, h1], [0, h1]], g => draw(g, L, h => h - h0), s);
  }
  private solid(p: P2[], h0: number, h1: number, kind: string, c: string, roof: string | null = kind, rc = c) { this.K.block(p.map(q => this.at(...q)), h0, h1, kind, c, roof, rc); }
  private box(u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, kind: string, c: string, roof: string | null = kind, rc = c) { this.K.bx(F, u0, u1, v0, v1, h0, h1, kind, c, roof, rc); }
  private under(p: P2[], h: number, c: string) { const q = p.map(([u, v]) => F(u, v, h)), C = new THREE.Color(c); for (let i = 1; i + 1 < q.length; i++) this.K.tri('plain', q[0], q[i + 1], q[i], C); }
  private pebbles(g: Paint, x: number, y: number, w: number, h: number) { g.rect(x, y, w, h, '#928d85'); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < w * h * 48; i++) { const v = rnd() < .2 ? 60 + rnd() * 50 : 125 + rnd() * 85, s = .025 + rnd() * rnd() * .065; g.rect(x + rnd() * (w - s), y + rnd() * (h - s), s, s * .8, `rgb(${v | 0},${v - 4 | 0},${v - 10 | 0})`); } }
  /** A continuous row of windows in dark brown frames. */
  private ribbon(g: Paint, x: number, y: number, w: number, h: number, lit = .45, step = 1.9) { g.rect(x, y - .08, w, h + .16, DARK); const n = Math.max(1, Math.round(w / step)), m = w / n; for (let k = 0; k < n; k++) { g.win(x + k * m + .12, y + .06, m * .66, h - .12, { frame: BROWN, fw: .07, cols: 1, rows: 1, glass: GLASS, lit }); g.win(x + k * m + m * .66 + .26, y + .06, m * .34 - .4, h - .12, { frame: BROWN, fw: .05, cols: 1, rows: 1, glass: '#39454b', lit: lit * .6 }); if ((k * 7 + Math.round(y * 3)) % 9 === 0) for (let j = 0; j < 9; j++) g.rect(x + k * m + .12, y + h * .35 + j * .09, m * .66, .045, '#6e4a3f'); } }
  /** One slab: bevelled gables, windows set back a metre behind heavy concrete bands along the sides. levels: number of floors. */
  private slab(u0: number, u1: number, v0: number, v1: number, levels: number) {
    const top = SILL + levels * FLOOR - .15, a = 1.05, b = 2.4, base = 113; // v0 south, v1 north
    this.solid([[u0 + a, v0 + b], [u0 + b, v0], [u1 - b, v0], [u1 - a, v0 + b], [u1 - a, v1 - b], [u1 - b, v1], [u0 + b, v1], [u0 + a, v1 - b]], base, top - .3, 'concrete', STONE, 'plain', GRAVEL);
    for (const s of [0, 1]) {
      const from: P2 = s ? [u1 - a, v0 + b] : [u0 + a, v1 - b], to: P2 = s ? [u1 - a, v1 - b] : [u0 + a, v0 + b]; for (let k = 0; k < levels; k++) this.wall(from, to, SILL + k * FLOOR - .1, SILL + k * FLOOR + PANE + .1, (g, L) => this.ribbon(g, .1, .1, L - .2, PANE), 22);
      for (let k = 0; k <= levels; k++) { const lo = k ? SILL + (k - 1) * FLOOR + PANE : base, hi = k === levels ? top : SILL + k * FLOOR, x = s ? u1 : u0, i = s ? -1 : 1, p: P2[] = [[x + i * (a + .3), v0 + b - .5], [x + i * a, v0 + b - .5], [x, v0 + b + .7], [x, v1 - b - .7], [x + i * a, v1 - b + .5], [x + i * (a + .3), v1 - b + .5]]; this.solid(p, lo, hi, 'concrete', STONE, 'concrete', '#8d8981'); if (k) this.under(s ? p : [...p].reverse(), lo, '#6d6962'); }
    }
    // parapet round the gables
    for (const [v, i] of [[v0, 1], [v1, -1]]) this.solid([[u0 + b, v], [u1 - b, v], [u1 - a, v + i * b], [u1 - a - .3, v + i * b], [u1 - b - .15, v + i * .3], [u0 + b + .15, v + i * .3], [u0 + a + .3, v + i * b], [u0 + a, v + i * b]], top - .4, top, 'concrete', STONE);
  }
  private joints(g: Paint, L: number, y: (h: number) => number, levels: number) { for (let k = 0; k < levels; k++) g.rect(0, y(SILL + k * FLOOR + PANE + .75), L, .035, '#55514b'); }
  private slabs() {
    this.slab(0, 17.4, -39.5, 0, 5); this.slab(-7.8, 10.7, -80.8, -37.5, 4);
    // northern gable: a bay of windows between two blank piers
    this.wall([15, 0], [2.4, 0], 113.4, 131.75, (g, L, y) => { this.pebbles(g, 0, 0, L, y(131.75)); this.joints(g, L, y, 5); for (const x of [3.6, 9.6]) g.rect(x, 0, .04, y(131.75), '#5a564f'); for (let k = 0; k < 5; k++) this.ribbon(g, 3.75, y(SILL + k * FLOOR), 5.75, PANE, .6, 1.45); }, 34);
    // the gable by the entrance, with the national arms
    this.wall([0, -37.5], [-5.4, -37.5], 115.5, 128.7, (g, L, y) => { this.pebbles(g, 0, 0, L, y(128.7)); this.joints(g, L, y, 4); this.arms(g, 2.1, y(126.4)); }, 44); this.wall([-5.4, -80.8], [8.3, -80.8], 115.5, 128.7, (g, L, y) => { this.pebbles(g, 0, 0, L, y(128.7)); this.joints(g, L, y, 4); for (let k = 0; k < 4; k++) this.ribbon(g, 4, y(SILL + k * FLOOR), 5.75, PANE, .4, 1.45); }, 22);
    // set-back top floor, plant rooms and the long roof light
    this.box(-2, 5.6, -68, -38, 128.4, 131.5, 'seam', METAL, 'plain', GRAVEL); this.wall([-2, -47], [-2, -68], 129, 131.2, (g, L) => this.ribbon(g, .5, .5, L - 1, 1.2), 14); this.box(-1.2, 5.2, -57.4, -51.6, 131.4, 134.6, 'seam', METAL, 'plain', '#6b625c');
    this.box(5.8, 7.7, -37, -4, 131.3, 133.4, 'seam', METAL, 'plain', '#5d4d46'); this.box(7.7, 13.2, -34.5, -22, 131.3, 135.4, 'seam', METAL, 'plain', '#6b625c'); this.box(5.8, 7.6, -79.5, -68, 128.4, 132.2, 'seam', METAL, 'plain', '#5d4d46'); this.box(5.6, 7.4, -68, -47, 128.4, 133.3, 'seam', METAL, 'plain', '#5d4d46');
  }
  /** Red shield with the golden lion and a crown. */
  private arms(g: Paint, x: number, y: number) {
    const S = (k: number): P2[] => { const p: P2[] = [[-.62, .72], [.62, .72], [.62, -.05]]; for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; p.push([.62 * Math.cos(a), -.05 - .85 * Math.sin(a)]); } p.push([-.62, -.05]); return p.map(([a, b]) => [x + a * k, y + b * k]); }, Y = '#e3bd4c', L = (p: P2[], w: number) => g.stroke(p.map(([a, b]) => [x + a, y + b]), w, Y); g.poly(S(1.07), Y); g.poly(S(1), '#c5261f');
    L([[-.08, -.3], [.02, .1], [-.02, .3]], .2); g.circle(x - .06, y + .43, .13, Y); L([[-.02, .25], [-.32, .3], [-.36, .42]], .07); L([[0, .1], [-.3, .08], [-.4, .16]], .07); L([[-.06, -.28], [-.24, -.42], [-.36, -.38]], .08); L([[.02, -.28], [.12, -.5], [.02, -.62]], .08); L([[.06, -.2], [.34, -.2], [.36, .08], [.22, .2], [.34, .4]], .06); L([[-.42, -.02], [-.44, .56]], .035); g.poly([[x - .56, y + .5], [x - .4, y + .62], [x - .4, y + .42]], '#e9ecec');
    g.rect(x - .5, y + .82, 1, .14, Y); for (const k of [-.42, -.21, 0, .21, .42]) { L([[k * .9, .96], [k * 1.1, 1.18]], .06); g.circle(x + k * 1.1, y + 1.22, .06, Y); } L([[-.42, 1.2], [0, 1.4], [.42, 1.2]], .05); L([[0, 1.36], [0, 1.62]], .05); L([[-.08, 1.53], [.08, 1.53]], .05);
  }
  /** The round lookout on its concrete neck. */
  private tower() {
    const c: P2 = [2.6, -43.6], N = 14, ring = (r: number): P2[] => Array.from({ length: N }, (_, i) => { const a = (i + .5) / N * 2 * Math.PI; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; }), K = this.K, cone = (r0: number, h0: number, r1: number, h1: number, kind: string, col: string) => { const a = ring(r0), b = ring(r1); a.forEach((p, i) => { const j = (i + 1) % N; K.quad(kind, F(...p, h0), F(...a[j], h0), F(...b[j], h1), F(...b[i], h1), col); }); };
    cone(3.1, 128.4, 2.7, 136, 'concrete', '#b8b3a8'); cone(2.7, 136, 3.9, 136.9, 'concrete', '#b8b3a8'); this.solid(ring(3.95), 136.9, 137.35, 'plain', DARK);
    // sloping shoulder down to the northern slab, with a roof light
    { const [a, b, y0, y1] = [.4, 4.8, -38, -41.4]; K.quad('concrete', F(b, y0 + 4, 131.4), F(a, y0 + 4, 131.4), F(a, y1, 135.4), F(b, y1, 135.4), '#a8a398'); const C = new THREE.Color('#a39e95'); K.tri('concrete', F(a, y0 + 4, 131.4), F(a, y1, 131.4), F(a, y1, 135.4), C); K.tri('concrete', F(b, y1, 131.4), F(b, y0 + 4, 131.4), F(b, y1, 135.4), C); const g = (t: number, u: number) => F(u, y0 + 4 + (y1 - y0 - 4) * t, 131.48 + 4 * t); K.quad('plain', g(.45, 3.6), g(.45, 1.6), g(.8, 1.6), g(.8, 3.6), '#39464d'); K.pane(g(.46, 3.6), g(.46, 1.6), g(.81, 1.6), g(.81, 3.6)); }
    const g = ring(3.75); this.solid(ring(3.7), 137.3, 139.8, 'plain', '#2f3d45', null); g.forEach((p, i) => { const q = g[(i + 1) % N]; this.wall(p, q, 137.3, 139.8, (w, L) => { w.rect(0, 0, L, 2.5, '#353b40'); w.win(.07, .1, L - .14, .85, { frame: '#353b40', fw: .03, cols: 1, rows: 1, glass: '#7f95a3', lit: 1 }); w.win(.07, 1.05, L - .14, 1.35, { frame: '#353b40', fw: .03, cols: 1, rows: 1, glass: '#8ba3b2', lit: 1 }); }, 30, .02); K.tube(F(...p, 137.3), F(...p, 139.8), .05, '#2b3034'); });
    this.solid(ring(4), 139.75, 140.15, 'plain', '#33302f', 'plain', '#5b5956'); for (const [i, h] of [[1, 1], [4, 1.5], [8, 1.1], [11, 1.4]]) { const p = ring(3.2)[i]; K.tube(F(...p, 140.1), F(...p, 140.1 + h), .035, '#4c5054'); K.tube(F(...p, 140.1 + h), F(...p, 140.3 + h), .1, '#4c5054'); }
  }
  /** Brown wing: brick below, a row of windows, corrugated metal above. */
  private wing(p: P2[], top: number, skip: number[] = [], roof = '#7f7b75') {
    this.solid(p, 112.6, top, 'seam', METAL, 'plain', roof); p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.K.beam([F(...a, top), F(...b, top)], -.08, .1, -.12, .1, '#2f211d'); if (skip.includes(i) || L < 1.2) return; const lo = Math.min(this.h(...a), this.h(...b)) - .4, floors = Math.max(1, Math.floor((top - 1.2 - lo) / 3)); this.wall(a, b, lo, top - .12, (g, W, y) => { const H = y(top - .12); g.rect(0, 0, W, H, '#5f463c'); for (let x = 0; x < W; x += .28) g.rect(x, 0, .05, H, 'rgba(0,0,0,.2)'); g.rect(0, 0, W, .75, '#8c877e'); for (let f = 0; f < floors; f++) { const s = H - 1.35 - PANE - f * 3; if (s > .8) this.ribbon(g, .5, s, W - 1, PANE, .5, 2.1); } }, 14); });
  }
  private wings() {
    // canteen in the west, and the link to the entrance
    this.wing([[-23.9, -53.8], [-16.4, -44], [-16.4, -31.6], [-43.5, -31.4], [-45.5, -37]], 121.25); this.box(-20.5, -17.2, -42.5, -32.4, 121.2, 122.1, 'seam', METAL, 'plain', '#66605a'); this.wing([[-16.4, -44], [-7, -44], [-7, -36.6], [-16.4, -36.6]], 120.25, [1, 2, 3]);
    // links east of the slabs, round a small courtyard
    this.wing([[10, -46.2], [40.6, -46.2], [40.6, -37.7], [16, -37.7]], 120.25, [1, 3]); this.wing([[10, -65.9], [20.5, -65.9], [20.5, -63.8], [10, -63.8]], 124.8, [1, 3]);
    // map stores and printing halls
    this.wing([[40.6, -50.5], [64.2, -50.5], [64.2, -7.5], [40.6, -7.2]], 122.15, [1]); this.box(59.2, 64.6, -20.8, -10.6, 122, 124.4, 'seam', METAL, 'plain', '#66605a'); this.wing([[64.2, -69], [89, -69], [89, -.6], [64.2, -.5]], 123.05); this.wing([[89, -58.4], [93.2, -54], [93.2, -38.5], [89, -38.5]], 121.6, [0, 3]); this.wing([[91, -59.5], [104.2, -59.5], [104.2, -54], [91, -54]], 119.2, [3]); this.box(61.1, 63.5, -7.6, .7, 113, 119.2, 'seam', METAL);
    for (const [u, v] of [[70, -10], [82, -22], [72, -38], [80, -58], [50, -22], [48, -40]]) this.box(u, u + 2.2, v, v + 1.6, v > -30 && u < 60 ? 122 : u < 60 ? 122 : 123, (u < 60 ? 122 : 123) + 1.1, 'plain', '#8d9090');
    // the southern office, three storeys of the same concrete, with a round stair
    this.solid([[20.1, -80.5], [38.7, -80.5], [38.7, -46.2], [20.1, -46.2]], 113, 127.6, 'concrete', STONE, 'plain', GRAVEL); const E: [P2, P2][] = [[[20.1, -80.5], [38.7, -80.5]], [[38.7, -80.5], [38.7, -46.2]], [[20.1, -46.2], [20.1, -80.5]], [[38.7, -46.2], [20.1, -46.2]]]; for (const [a, b] of E) { this.wall(a, b, 115.6, 127.3, (g, L, y) => { this.pebbles(g, 0, 0, L, y(127.3)); for (let k = 0; k < 3; k++) this.ribbon(g, 1.4, y(118 + k * 3.1), L - 2.8, 1.5, .4); }, 14); this.K.beam([F(...a, 127.6), F(...b, 127.6)], -.05, .25, -.9, .25, '#8f8a82'); }
    const s: P2 = [41, -75.1], p = Array.from({ length: 12 }, (_, i): P2 => [s[0] + Math.cos(i * Math.PI / 6) * 2.1, s[1] + Math.sin(i * Math.PI / 6) * 2.1]); this.solid(p, 114, 128.9, 'concrete', '#b0aba1', 'plain', '#6d6962');
  }
  private entrance() {
    const K = this.K, [u0, u1, v0, v1] = [-11.3, -7.7, -36.6, -14.9], top = 119.85, low = 119.1; this.box(u0, u1, v0, v1, low, top, 'plain', METAL, 'plain', '#5a4a43'); this.under([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], low, '#2d1f1b'); this.box(u0 - .12, u1 + .12, v0, v1 + .12, top, top + .1, 'plain', '#2f211d'); this.box(u0 - .05, u1 + .05, v0, v1 + .05, low - .12, low, 'plain', '#2f211d', null);
    for (let v = v1 - .1; v > v0 + 2; v -= 3.3) for (const u of [u0 - .06, u1 + .06]) this.box(u - .1, u + .1, v - .13, v + .13, this.h(u, v) - .4, low + .05, 'plain', BROWN); for (let v = v1 - 1.2; v > v0; v -= 1.65) K.beam([F(u0, v, low - .12), F(u1, v, low - .12)], -.06, .06, -.14, .02, '#33231f');
    this.wall([u1 + .02, v1], [u0 - .02, v1], low, top, (g, L) => { g.rect(0, 0, L, .75, '#3d2a25'); g.rect(0, .02, L, .05, '#5b423a'); g.text('Kartverket', L / 2, .4, .47, GOLD, 2.4, '600'); }, 90, .14);
    this.wall([-7.7, -36.45], [-11.3, -36.45], 116.4, low, (g, L, y) => { g.rect(0, 0, L, 3, DARK); for (const x of [.95, 1.85]) g.win(x, y(116.75), .8, 2.1, { frame: '#1d1716', fw: .07, cols: 1, rows: 2, glass: '#5e726c', bar: '#1d1716', lit: 1 }); for (const x of [.1, 2.85]) g.win(x, y(116.75), .62, 2.1, { frame: BROWN, cols: 1, rows: 1, glass: '#56685f', lit: 1 }); g.rect(.8, y(117.6), .1, .4, '#c9ccca'); }, 50, .1);
  }
  private outside() {
    const K = this.K, S = (p: P2[], c: string, k = 'cobbles', lift = .1) => surface(K, this.G, p.map(q => this.at(...q)), c, k, lift);
    S([[-11, 9], [-11, -36.4], [-8, -36.4], [-8, 1.4], [-2, 3.4], [7, 3.6], [16, 2], [24, .5], [24, 2.4], [16, 4.2], [7, 6], [-2, 6], [-6, 9]], '#a19d95'); 
    // way in: a board on two posts, benches, a bust and two small figures on plinths, five flags
    const y = this.h(-5.5, 13.6); for (const u of [-6.75, -4.45]) this.box(u - .1, u + .1, 13.5, 13.7, y - .3, y + 2.35, 'plain', DARK); this.box(-6.75, -4.45, 13.54, 13.66, y + 2.1, y + 2.35, 'plain', DARK); this.box(-6.5, -4.7, 13.56, 13.64, y + 1.2, y + 2, 'plain', '#e9ece9'); this.wall([-4.7, 13.64], [-6.5, 13.64], y + 1.2, y + 2, g => { g.rect(0, 0, 1.8, .8, '#eef0ec'); g.rect(0, 0, 1.8, .1, '#5a8f55'); g.text('INNGANG', .66, .5, .26, '#3b4140', 1.05); g.text('RESEPSJON', .5, .24, .11, '#6b706e', .8, '400'); g.poly([[1.42, .28], [1.42, .66], [1.66, .47]], '#3f7f45'); }, 120);
    for (const [u, v] of [[-2.6, 7.6], [-13.8, 7]]) { const h = this.h(u, v) + .02; for (const x of [-.95, .95]) { this.box(u + x - .04, u + x + .04, v - .25, v + .3, h, h + .42, 'wood', '#6b5a4a'); this.box(u + x - .04, u + x + .04, v - .3, v - .22, h, h + .88, 'wood', '#6b5a4a'); } for (let k = 0; k < 4; k++) this.box(u - 1, u + 1, v - .18 + k * .13, v - .08 + k * .13, h + .42, h + .46, 'wood', '#7a6857'); for (let k = 0; k < 3; k++) this.box(u - 1, u + 1, v - .3, v - .26, h + .55 + k * .13, h + .64 + k * .13, 'wood', '#7a6857'); }
    { const h = this.h(-3.4, -2); this.box(-3.8, -3, -2.4, -1.6, h - .2, h + 1.25, 'plain', '#8b8a85'); K.tube(F(-3.4, -2, h + 1.25), F(-3.4, -2, h + 1.6), .3, '#4a4a45', .14); K.tube(F(-3.4, -2, h + 1.58), F(-3.4, -2, h + 1.9), .15, '#4a4a45', .1); for (const u of [10.4, 11.1]) { const q = this.h(u, 1.5); this.box(u - .28, u + .28, 1.2, 1.8, q - .2, q + .95, 'concrete', '#b5b0a6'); K.tube(F(u, 1.5, q + .95), F(u, 1.5, q + 1.65), .1, '#3c3d39', .06); K.tube(F(u, 1.5, q + 1.68), F(u, 1.5, q + 1.85), .07, '#3c3d39'); } }
    for (let k = 0; k < 5; k++) { const u = -5.6 - k * .1, v = -7.5 - k * 2.1, h = this.h(u, v), t = h + 10.6; K.tube(F(u, v, h - .2), F(u, v, t), .065, '#8d8a84', .035); K.tube(F(u, v, t), F(u, v, t + .14), .09, '#b0683c'); const w = .62 + (k % 2) * .16; K.quad('plain', F(u, v, t - 4), F(u - w * .7, v + .2, t - 4.4), F(u - w, v + .15, t - .7), F(u, v, t - .25), '#f1f2f0'); K.quad('plain', F(u - .06, v + .06, t - 2.9), F(u - w * .5, v + .24, t - 3), F(u - w * .55, v + .22, t - 2.3), F(u - .06, v + .05, t - 2.2), k % 2 ? '#4a7fa8' : '#5b9a62'); }
    for (const [u, v] of [[-2.2, -11], [-12.6, -9], [-13.4, 3.4], [22.6, -2.6]]) { const h = this.h(u, v); K.tube(F(u, v, h - .2), F(u, v, h + 3.6), .05, DARK); K.tube(F(u, v, h + 3.55), F(u, v, h + 3.95), .1, '#d6d3c8', .34); K.tube(F(u, v, h + 3.95), F(u, v, h + 4.05), .36, DARK, .1); }
    const f = new Foliage(), bush = (u: number, v: number, r: number, H: number, c: string) => { const [x, n] = this.at(u, v); f.bush(x, this.h(u, v), -n, r, H, c, 1.3); };
    for (let k = 0; k < 13; k++) { const v = -16 - k * 1.5; bush(-6.3, v, 1, 1.35, k % 3 ? '#4f7a3a' : '#6b9148'); if (v < -17 && v > -34) bush(-12.6, v, .85, 1.2, k % 2 ? '#557f3d' : '#47702f'); } for (let k = 0; k < 7; k++) bush(-1.1, -13 - k * 3.3, .8, .9, '#5d7f42');
    let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (const [u, v, H] of TREES) { const [x, n] = this.at(u, v), y0 = this.h(u, v), z = -n; if (H < 17) { f.tree(x, y0, z, H, H * .24, 420, { leaf: '#7d9a4e', bark: '#d3cfc6', low: .28, clusters: 14, card: .55 }); continue; }
      // Scots pine: a long bare trunk, grey below and orange above, and a loose crown of flat tufts
      const lean = (rnd() - .5) * .9, mid = [x + lean * .4, y0 + H * .5, z], tip = [x + lean, y0 + H * .96, z + lean * .4]; f.limb([x, y0 - .4, z], mid, .3, .22, '#6d5747'); f.limb(mid, tip, .22, .05, '#b0693f'); for (let k = 0; k < 13; k++) { const t = .5 + .5 * (k + .5) / 13, a = k * 2.4 + rnd(), R = (3.3 - 2.6 * Math.abs(t - .68) / .32) * (.45 + .4 * rnd()), cx = x + lean * t + Math.cos(a) * R, cy = y0 + H * t, cz = z + Math.sin(a) * R; f.limb([x + lean * t * .9, cy - .7, z + lean * .4 * t], [cx, cy, cz], .07, .03, '#a06341'); f.crown(cx, cy + .2, cz, 1.5, .85, 1.5, 34, .55, k % 3 ? '#5f7d43' : '#73904c', .55); } }
    const leaf = new THREE.Mesh(f.geometry(), leafMaterial()); leaf.castShadow = leaf.receiveShadow = true; this.group.add(leaf);
  }
  update(night: number, amb: number, hour: number, cam: THREE.Vector3, dt: number, range: number) { const d = cam.distanceTo(this.centre); this.group.visible = d < 5000; if (!this.group.visible) return; this.K.light(night, amb); this.man.update(dt, d < range && hour >= 6 && hour < 23); }
}
