import * as THREE from 'three'; import { Foliage, leafMaterial } from './plants'; import type { Ground } from './terrain'; import { col } from './ribbon'; import { frame, type P2, type P3, type Paint } from './kit'; import { face, hyp } from './gable'; import { Place } from './place'; import { AXIS, BALCONY, BIRCH, BOX, LANTERN, LEVEL, POLE, radhus, ROOF, STATION, WALLS } from './radhusplan';
/** Jevnaker rådhus (Jevnaker samfunnshus) with the fire station: pale concrete bands along the roof and the balcony, brown panels and windows between them, exposed aggregate at the foot.
 *  The front is after a photo in Ringerikes Blad (31 March 2023). No photo shows the other sides, so there the same bands and windows go on round the house: a guess throughout. Outlines and levels are in radhusplan.ts. */
const BAND = '#c6c2b7', STREAK = 'rgba(74,70,62,', JOINT = '#8a867c', CAP = '#3b3430', BROWN = '#786a5b', DARKER = '#564a3f', SOFFIT = '#54473b', PEBBLE = '#a29c92', FELT = '#6f7170', PANE = '#74787a', BAY = 2.4;
const F = frame(radhus(0, 0), AXIS), { upper: UP, roof: TOP, station: LOW } = LEVEL, at = (p: P2, h: number): P3 => F(p[0], p[1], h);
type Fit = 'pairs' | 'wide' | 'none';
export class Radhus extends Place {
  constructor(G: Ground) {
    super(G, radhus(5, 15)); this.roofs(); this.balcony(); this.walls(); this.fireStation(); this.front();
    const [u, v, h] = POLE, p = at([u, v], 0), g = this.h(p); this.K.tube([p[0], p[1], g - .3], [p[0], p[1], g + 2.3], .14, '#8d959a'); this.K.tube([p[0], p[1], g + 2.3], [p[0], p[1], h], .08, '#e4e6e6', .04); this.quiet(); this.birch();
  }
  private birch() { const t = new Foliage(), [u, v, top] = BIRCH, p = at([u, v], 0), g = this.h(p); t.tree(p[0], g, -p[1], top - g, 3.1, 900, { leaf: '#8fae4a', bark: '#dcdad2' }); const m = new THREE.Mesh(t.geometry(), leafMaterial()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
  private soil(p: P2) { return this.h(at(p, 0)); }
  /** The concrete band along an outline: cast in lengths, with rain marks from the top. `skip` leaves out sides that stand against something. */
  private band(p: P2[], h0: number, h1: number, cap: boolean, skip: (i: number) => boolean = () => false) {
    p.forEach((a, i) => { if (skip(i)) return; const b = p[(i + 1) % p.length], A = radhus(...a), B = radhus(...b); face(this.K, A, B, h0, h1, (g, L) => {
      g.rect(0, 0, L, g.h, BAND); g.stain(0, 0, L, g.h, .06); const n = Math.max(1, Math.round(L / BAY)); for (let k = 1; k < n; k++) g.rect(k * L / n - .02, 0, .04, g.h, JOINT);
      for (let x = .1, k = i; x < L; x += .17 + (k * 7 % 5) * .06, k++) g.rect(x, g.h * (.35 + (k * 13 % 7) * .08), .06 + (k % 3) * .04, g.h, `${STREAK}${.07 + (k * 11 % 6) * .025})`); g.rect(0, g.h - (cap ? .09 : .05), L, .1, cap ? CAP : '#7d786d');
    }, 16, .02); });
  }
  private roofs() {
    const K = this.K, w = (p: P2[]) => p.map(q => radhus(...q));
    K.flat('plain', w(ROOF), TOP - .04, FELT); K.flat('plain', w(ROOF), TOP - .75, SOFFIT); this.band(ROOF, TOP - .75, TOP, true);
    const [u0, u1, v0, v1] = BOX; K.bx(F, u0, u1, v0, v1, TOP - .1, LEVEL.box - .1, 'concrete', PEBBLE, null); K.bx(F, u0 - .05, u1 + .05, v0 - .05, v1 + .05, LEVEL.box - .1, LEVEL.box, 'plain', CAP, 'plain', FELT);
    // the roof light: a steep hipped skirt of dark metal with a box on top
    const { u, v, foot, top } = LANTERN, z = LEVEL.lantern - .7, ring = (r: number, h: number) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => F(u + a, v + b, h)), a = ring(foot, TOP - .05), b = ring(top, z); for (let i = 0; i < 4; i++) K.quad('seam', a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i], '#3f4345'); K.bx(F, u - top + .1, u + top - .1, v - top + .1, v + top - .1, z - .1, LEVEL.lantern, 'plain', '#4a3a32', 'plain', '#2f2c2a');
    K.bx(F, 9, 11.2, 14.1, 15.6, TOP - .1, 150.2, 'seam', '#85898b', 'plain', '#6b6f71');
  }
  /** Triangular ribs under an overhang, from the wall w out to the edge e. */
  private rib(w: P2, e: P2, h: number, drop: number) { const K = this.K, L = hyp(w, e), x = -(e[1] - w[1]) / L * .09, y = (e[0] - w[0]) / L * .09, C = col('#7d7468'), q = (p: P2, s: number, z: number) => at([p[0] + x * s, p[1] + y * s], z); for (const s of [-1, 1]) K.tri('plain', q(w, s, h - drop), q(e, s, h - .02), q(w, s, h), C); K.quad('plain', q(w, -1, h - drop), q(w, 1, h - drop), q(e, 1, h - .02), q(e, -1, h - .02), '#6f6b62'); }
  private balcony() {
    const K = this.K, foot = UP - .4, n = BALCONY.length, outer = BALCONY.slice(0, n - 1), world = [...BALCONY, ...([[40.8, -6.2], [25.2, -6.2], [25.2, .4]] as P2[])].map(q => radhus(...q));
    K.flat('plain', world, UP - .02, '#8f8b82'); K.flat('plain', world, foot, SOFFIT); this.band(BALCONY, foot, LOW, false, i => i >= n - 1);
    // the inside of the edge, and its top
    for (let i = 0; i + 2 < n; i++) { const a = BALCONY[i], b = BALCONY[i + 1], L = hyp(a, b), x = -(b[1] - a[1]) / L * .16, y = (b[0] - a[0]) / L * .16, c: P2 = [a[0] + x, a[1] + y], d: P2 = [b[0] + x, b[1] + y]; K.quad('plain', at(d, UP - .02), at(c, UP - .02), at(c, LOW), at(d, LOW), BAND); K.quad('plain', at(a, LOW), at(b, LOW), at(d, LOW), at(c, LOW), '#a5a197'); }
    for (let u = 1.6; u < 22; u += BAY) this.rib([u, .4], [u, -1.8], foot, .55); for (let u = 25.6; u < 41; u += BAY) { this.rib([u, -6.2], [u, -8.6], foot, .6); this.rib([u, -6.2], [u, -7.7], TOP - .75, .35); } for (let v = -4; v < 14; v += BAY) this.rib([40.8, v], [43.6, v], foot, .6);
    // a rail of steel only where one can walk, in front of the council wing
    const r = outer.slice(3).map(q => at(q, LOW)), out: P3[] = r.map(q => [q[0], q[1], q[2] + .5]); K.beam(out, -.16, -.08, -.04, .06, DARKER); for (let i = 0; i + 1 < r.length; i++) { const m = Math.max(1, Math.round(Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]) / 1.2)); for (let k = 0; k <= m; k++) { const t = k / m, x = r[i][0] + (r[i + 1][0] - r[i][0]) * t, y = r[i][1] + (r[i + 1][1] - r[i][1]) * t; K.tube([x, y, LOW - .1], [x, y, LOW + .5], .025, DARKER); } }
  }
  /** Windows two and two in brown panels, one storey from floor f. */
  private storey(g: Paint, L: number, h0: number, f: number, sill: number, head: number, fit: Fit, free: (x: number) => boolean) {
    const n = Math.max(1, Math.round(L / BAY)), w = L / n, y = f - h0; g.rect(0, y - .4, L, 3.4, BROWN); g.rect(0, y + head + .08, L, .05, DARKER); g.rect(0, y + sill - .1, L, .05, DARKER); for (let k = 0; k <= n; k++) g.rect(k * w - .025, y - .4, .05, 3.4, DARKER);
    if (fit === 'none') return; const one = (x: number, l: number) => g.win(x, y + sill, l, head - sill, { frame: DARKER, fw: .05, cols: 1, rows: 1, glass: PANE, bar: DARKER, lit: .55 });
    for (let k = 0; k < n; k++) { const x = k * w; if (!free(x + w / 2)) continue; if (fit === 'wide') one(x + .13, w - .26); else { const l = (w - .62) / 2; one(x + .2, l); one(x + w - .2 - l, l); } }
  }
  private walls() {
    const K = this.K, n = WALLS.length;
    WALLS.forEach((a, i) => {
      const b = WALLS[(i + 1) % n], A = radhus(...a), B = radhus(...b), L = hyp(a, b), pt = (x: number): P2 => [a[0] + (b[0] - a[0]) * x / L, a[1] + (b[1] - a[1]) * x / L], soil = Array.from({ length: Math.ceil(L) + 1 }, (_, k) => this.soil(pt(Math.min(k, L)))), g0 = (x: number) => soil[Math.max(0, Math.min(soil.length - 1, Math.round(x)))], h0 = Math.min(...soil) - .8, party = i === n - 3, council = i === 2, front = i === 0;
      face(K, A, B, h0, TOP - .7, (g, W) => {
        if (party) { g.rect(0, 0, W, g.h, BROWN); return; }
        // the lower storey, where the ground leaves room for it; the balcony hides the join
        this.storey(g, W, h0, LEVEL.front, 1.2, 2.3, front || council || g0(W / 2) < 142.6 ? 'pairs' : 'none', x => Math.max(g0(x - 1.2), g0(x + 1.2)) < 142.7 && !(front && x > 15.6)); g.rect(0, UP - .55 - h0, W, .55, BAND);
        this.storey(g, W, h0, UP, council ? .55 : 1.02, 2.2, W > 2 ? 'pairs' : 'none', x => !council || x > 9.6); if (council) for (let k = 0; k < 4; k++) g.win(.15 + k * BAY, UP + .55 - h0, 2.17, 1.65, { frame: DARKER, fw: .06, cols: 1, rows: 1, glass: PANE, lit: .8 });
        if (council) { const y = LEVEL.front + .78 - h0; for (let k = 2; k < 6; k++) { g.rect(.3 + k * BAY, y, 2.3, 1.55, BROWN); if (.3 + k * BAY + 2.3 < W) g.win(.36 + k * BAY, y + .04, 2.14, 1.42, { frame: DARKER, fw: .05, cols: 2, rows: 1, glass: PANE, bar: DARKER, lit: .7 }); } }
        // exposed aggregate up to the sills, and against the ground where it climbs
        const foot = LEVEL.front + 1.05; for (let x = 0; x < W; x += .5) { const s = Math.max(g0(x), g0(x + .5)), t = s < 142.7 ? foot - (council && x >= 5 ? .3 : 0) : s < 144.4 ? Math.max(foot, s + .35) : s + .12; this.pebbles(g, x, Math.min(.5, W - x), Math.min(t, s < 144.4 ? UP - .55 : t) - h0); }
        // behind, where the ground is level with the upper floor, ways in: a guess
        if (g0(W / 2) > 144.4 && W > 11) this.door(g, Math.round(W / 2 / BAY) * BAY - .9, UP - h0);
      }, 18, 0);
    });
  }
  private pebbles(g: Paint, x: number, w: number, h: number) { g.rect(x, 0, w + .01, h, PEBBLE); for (let k = 0; k < w * h * 90; k++) { const a = Math.sin(k * 12.99 + x * 78.2) * 43758.5, b = Math.sin(k * 39.35 + x * 11.1) * 24634.6, s = k % 3; g.rect(x + (a - Math.floor(a)) * w, (b - Math.floor(b)) * h, .05, .04, s ? s > 1 ? '#c3bdb2' : '#7d776e' : '#8f7f70'); } }
  private door(g: Paint, x: number, y: number) { g.rect(x - .12, y, 2.04, 2.4, DARKER); for (const e of [0, .93]) g.win(x + e, y + .08, .87, 2.15, { frame: '#3a2c21', fw: .04, cols: 1, rows: 1, glass: PANE, lit: 1 }); }
  /** What only the front has: the way in under the balcony, racks for bicycles, the name and the flag lines. */
  private front() {
    const K = this.K, { front } = LEVEL, sign: [P2, P2] = [radhus(6.3, -1.13), radhus(16.4, -1.26)];
    face(K, sign[0], sign[1], TOP - .7, TOP + .06, (g, W) => { g.rect(0, 0, W, g.h, '#eff0ee'); g.text('JEVNAKER  SAMFUNNSHUS', W / 2, g.h / 2 - .01, .74, '#15171c', W - .8, 'italic 900'); }, 40, 0); K.bx(F, 6.3, 16.4, -1.08, -.95, TOP - .7, TOP + .06, 'plain', '#d8d9d6');
    // the entrance stands in the shade beside the council wing
    face(K, radhus(19.9, .4), radhus(25.2, .4), front - .3, UP - .55, (g, W) => { g.rect(0, 0, W, g.h, '#33271e'); for (const x of [.5, 2.7]) this.door(g, x, .3); }, 24, .06); K.bx(F, 19.9, 25.1, -1.4, .35, front - .4, front + .12, 'concrete', '#a9a59b');
    for (let k = 0; k < 6; k++) { const u = 16.1 + k * .55, g = this.soil([u, -.6]), p = (v: number, h: number) => F(u, v, g + h); K.tube(p(-.9, -.1), p(-.8, .75), .025, '#2e3133'); K.tube(p(-.8, .75), p(-.3, .75), .025, '#2e3133'); K.tube(p(-.3, .75), p(-.2, -.1), .025, '#2e3133'); }
    for (const u of [25.2, 28.1, 30.6]) K.tube(F(u, -8.95, LOW - .5), F(u, -8.95, 151), .04, '#e6e8e8', .025);
  }
  /** One storey. The front has windows like the rest; doors for the engines are put on the south-west side, where the yard is, and that is a guess. */
  private fireStation() {
    const K = this.K, n = STATION.length, w = STATION.map(q => radhus(...q)); K.flat('plain', w, LOW - .04, FELT); K.flat('plain', w, LOW - .8, SOFFIT); this.band(STATION, LOW - .8, LOW, true, i => i === 5);
    const wall: P2[] = [[-22.3, .3], [-9.6, .2], [-9.6, 2.6], [.3, 2.5], [.3, 12.9], [-11.7, 13], [-11.7, 20.7], [-17.7, 20.7], [-17.7, 13.2], [-22.3, 13.2]];
    wall.forEach((a, i) => { if (i === 3) return; const b = wall[(i + 1) % wall.length], L = hyp(a, b), pt = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], s = [0, .5, 1].map(t => this.soil(pt(t))), h0 = Math.min(...s) - .6, gates = i === wall.length - 1;
      face(K, radhus(...a), radhus(...b), h0, LOW - .75, (g, W) => { const f = Math.max(...s); this.storey(g, W, h0, f, 1.2, 2.3, gates || W < 3 ? 'none' : 'pairs', () => true); this.pebbles(g, 0, W, f + (gates ? .1 : 1.05) - h0); if (gates) for (let k = 0; k < 3; k++) { const x = .7 + k * 4.1, y = f - h0; g.rect(x - .12, y, 3.64, 2.85, DARKER); g.rect(x, y, 3.4, 2.75, '#a3281f'); for (let q = 1; q < 5; q++) g.rect(x, y + q * .55, 3.4, .03, '#6d1812'); for (let q = 0; q < 4; q++) g.win(x + .15 + q * .8, y + 1.7, .7, .45, { frame: 'none', cols: 1, rows: 1, lit: .5 }); } }, 18, 0); });
  }
}
