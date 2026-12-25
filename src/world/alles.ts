import * as THREE from 'three';
import { Kit, type P2, type P3, type Paint } from './kit';
import { Foliage, leafMaterial } from './plants';
import type { Patch } from './terrain';

/** Alles kulturhus, Hønefoss bru 3 (Samfunnshuset from 1962), OSM way 690055733.
 *  Today: the building as rebuilt in 2023, from photographs. With the tram: the adopted plan 488, with the golden Byscenen on a glass foyer,
 *  the curved screen wall and the deck of Sentrumspassasjen. Measures are read from the four elevations (HLF arkitektur, 20.06.2023, 1:100),
 *  the sections with their levels, and the illustration plan of 02.05.2024 (Norconsult). */
export const ALLES_BUILDINGS = [690055733];
const S: P2 = [-73.86, -111.8], N: P2 = [.2132, .977];
/** u metres north along Hønefoss bru from the south-western corner, v metres east from the wall towards the street. */
export const alles = (u: number, v: number): P2 => [S[0] + N[0] * u + N[1] * v, S[1] + N[1] * u - N[0] * v];
const P = (u: number, v: number, h: number): P3 => [...alles(u, v), h];
/** The bent end of the screen wall. The drawings take it 2.9 m further, to u = 43.9, but there it would hang over the tram in Kongens gate. */
const BEND = Array.from({ length: 11 }, (_, i): P2 => { const a = Math.PI / 2 * i / 10; return [36.6 + 4.4 * Math.sin(a), 37.9 + 5.1 * Math.cos(a)]; });
/** What stands on the ground or hangs over it, in (u, v): used by the drawing and checked against tracks and paths. */
export const ALLES = {
  main: [[0, 0], [46.8, 0], [46.8, 13.5], [0, 13.5]] as P2[], tower: [[15.1, -3.6], [20.2, -3.6], [20.2, 1.4], [15.1, 1.4]] as P2[],
  hall: [[18.5, 17.8], [43.8, 17.8], [43.8, 37.9], [18.5, 37.9]] as P2[],
  wing: [[20.2, -3.6], [51.9, -3.6], [54.8, -.74], [56.1, 10], [47.2, 30.3], [43.8, 30.3], [43.8, 17.8], [46.8, 13.5], [46.8, 0], [20.2, 0]] as P2[],
  gold: [[-1.94, 15.9], [15.8, 15.9], [15.8, 43.1], [-1.94, 43.1]] as P2[], screen: [[21.9, 37.9], [21.9, 43], ...BEND] as P2[],
  pier: [[18.4, 37.9], [21.9, 37.9], [21.9, 43.7], [18.4, 43.7]] as P2[], stair: [[-10.9, 28.6], [-4.4, 28.6], [-4.4, 38.4], [-10.9, 38.4]] as P2[],
};
const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const PASSAGE: P2[] = [[-11, -.5], [1, -.5], [1, 40], [-11, 40]].map(([u, v]) => alles(u, v));
export const allesClear = (x: number, z: number) => inside(x, -z, PASSAGE) || Object.values(ALLES).some(p => inside(x, -z, p.map(([u, v]) => alles(u, v))));
const DECK = 76.4, FLOOR = 76.1, WING = 86, EAVE = 91, TOP = 92.1, HALL = 88.95, HALL_TOP = 90.1;
/** The lane between the house and Sentrumskvartalet lies a storey under the street; stairs lead down to it. The scan only has a soft slope there. */
export const digPassage = (p: Patch) => p.dig([[-9.4, .4], [-.4, .4], [-.4, 13], [-9.4, 13]].map(([u, v]) => alles(u, v)), (e, n) => { const v = (e - S[0]) * N[1] - (n - S[1]) * N[0]; return Math.max(71.4, DECK - .45 - (v - .4) * .6); });

const RED = '#e02a1f', STEEL = '#22282c', GOLD = '#bd9a50', LIT = '#ffcf87';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
type Draw = (g: Paint, L: number, y: (h: number) => number) => void;

export class Alles {
  constructor(private always: Kit, private today: Kit, private plan: Kit) {}
  /** Puts it up in the three kits: what is always there, what is there today, and what the plan brings. */
  *build() {
    seed = 11; this.wing(this.always); this.terrace(this.always); yield;
    this.house(this.today, { wall: '#8f9195', trim: '#d5d6d4', roof: '#b4b9b8', tower: '#c9c6bd', glass: '#3a566c' }); this.hall(this.today, '#8f9195', '#a9aeac'); this.today2023(this.today); yield;
    this.house(this.plan, { wall: '#efeee9', trim: '#a4a5a3', roof: '#5d5f61', tower: '#f1f0ec', glass: '#39444a' }); this.hall(this.plan, '#efeee9', '#85888a'); this.screen(this.plan); yield;
    this.byscenen(this.plan); this.passage(this.plan); yield;
  }
  /** Painted wall from a to b in (u, v), with the outside on the right; y takes a height above the sea. */
  private wall(K: Kit, a: P2, b: P2, h0: number, h1: number, draw: Draw, s = 20, h2 = h1) { const p = alles(...a), q = alles(...b), L = Math.hypot(q[0] - p[0], q[1] - p[1]); K.wall(p, [q[0] - p[0], q[1] - p[1]], [[0, h0], [L, h0], [L, h2], [0, h1]], g => draw(g, L, h => h - h0), s); return L; }
  private box(K: Kit, u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: string, roof: string | null = c, k = 'plain') { K.block([alles(u0, v0), alles(u1, v0), alles(u1, v1), alles(u0, v1)], h0, h1, k, c, roof === null ? null : 'plain', roof ?? c); }
  /** The word «alles» in one stroke of a brush, x-height s, with its left end at x. */
  private script(g: Paint, x: number, y: number, s: number, c = RED) {
    const l = (o: number): P2[] => [[o, .12], [o + .28, .75], [o + .5, 1.6], [o + .42, 2], [o + .24, 1.8], [o + .16, 1], [o + .22, .2], [o + .42, 0], [o + .62, .14]];
    const line: P2[] = [[1, .9], [.7, 1.04], [.32, .86], [.12, .45], [.3, .04], [.62, .1], [.92, .5], [1.05, .95], [.98, .4], [1.06, .06], [1.26, .1], ...l(1.36), ...l(2.02), [2.86, .42], [3.14, .8], [3, 1.04], [2.76, .84], [2.68, .4], [2.86, .02], [3.2, .08], [3.5, .5], [3.78, 1.12], [3.72, .84], [4, .44], [3.9, .08], [3.6, .02], [3.44, .16]];
    // rounded by cutting the corners twice
    let q = line; for (let k = 0; k < 2; k++) q = q.flatMap((a, i): P2[] => i + 1 < q.length ? [[a[0] * .75 + q[i + 1][0] * .25, a[1] * .75 + q[i + 1][1] * .25], [a[0] * .25 + q[i + 1][0] * .75, a[1] * .25 + q[i + 1][1] * .75]] : [a]);
    const p = q.map(([a, b]): P2 => [x + (a + b * .16) * s, y + b * s]); g.stroke(p, .27 * s, c); const e = g.e; e.save(); e.beginPath(); p.forEach((a, i) => i ? e.lineTo(...a) : e.moveTo(...a)); e.lineWidth = .24 * s; e.lineCap = e.lineJoin = 'round'; e.strokeStyle = c; e.stroke(); e.restore();
  }
  /** Curtain wall: glass in dark steel, with bluish bands at the floors. */
  private curtain(K: Kit, a: P2, b: P2, h0: number, h1: number, o: { bands: [number, number][]; step?: number; foot?: number; more?: Draw; s?: number; /** From and to: no mirrors here. */ skip?: [number, number] }) {
    const L = this.wall(K, a, b, h0, h1, (g, L, y) => {
      g.rect(0, 0, L, h1 - h0, '#29434a'); const step = o.step ?? 2.2, n = Math.max(1, Math.round(L / step)), w = L / n, hs = [...o.bands].sort((p, q) => p[0] - q[0]); let low = o.foot ?? h0;
      for (const [lo, hi] of [...hs, [h1, h1]] as [number, number][]) { if (lo - low > .5) for (let i = 0; i < n; i++) { g.win(i * w, y(low), w, lo - low, { frame: 'none', cols: 1, rows: 1, glass: ['#2c4a50', '#33555a', '#284248', '#3a5a58'][Math.floor(rnd() * 4)], lit: .7 }); if (rnd() < .3) g.rect(i * w + .3, y(low) + .1, w * .5, (lo - low) * .5, 'rgba(214,190,140,.16)'); } low = Math.max(low, hi); }
      for (const [lo, hi] of hs) g.rect(0, y(lo), L, hi - lo, '#4d6078'); if (o.foot) g.rect(0, 0, L, o.foot - h0, '#b9b2a6');
      const f = y(o.foot ?? h0); for (let i = 0; i <= n; i++) { g.rect(Math.min(L - .1, Math.max(0, i * w - .05)), f, .1, 40, STEEL); if (i < n && i % 2 === 0) g.rect(i * w + w * .74, f, .07, 40, STEEL); } for (const [lo, hi] of hs) for (const h of [lo, hi]) g.rect(0, y(h) - .05, L, .1, STEEL); o.more?.(g, L, y);
    }, o.s ?? 18); const p = alles(...a), q = alles(...b), dx = (q[0] - p[0]) / L, dy = (q[1] - p[1]) / L, t = (e: P2, h: number): P3 => [e[0] + dy * .05, e[1] - dx * .05, h], f = o.foot ?? h0; // a mirror in each pane, so that the steel between them stays visible
    const n = Math.max(1, Math.round(L / (o.step ?? 2.2))), on = (i: number): P2 => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]; let low = f; for (const [lo, hi] of [...o.bands].sort((x, y) => x[0] - y[0])) { if (lo - low > .5) for (let i = 0; i < n; i++) if (!o.skip || i * L / n < o.skip[0] || i * L / n > o.skip[1]) K.pane(t(on(i + .03), low + .06), t(on(i + .97), low + .06), t(on(i + .97), lo - .06), t(on(i + .03), lo - .06), '#55727a'); low = Math.max(low, hi); }
  }
  /** Sloping metal eaves around a rectangle in (u, v): flush with the wall below, r metres outside it at the top. */
  private eaves(K: Kit, u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, r: number, c: string) {
    const a: P2[] = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]], o: P2[] = [[u0 - r, v0 - r], [u0 - r, v1 + r], [u1 + r, v1 + r], [u1 + r, v0 - r]];
    a.forEach((p, i) => { const j = (i + 1) % 4; K.quad('seam', P(...p, h0), P(...a[j], h0), P(...o[j], h1), P(...o[i], h1), c); }); K.flat('plain', o.map(p => alles(...p)), h1 - .02, '#7d8082');
    for (let i = 0; i < 4; i++) K.beam([P(...o[i], h1), P(...o[(i + 1) % 4], h1)], -.1, .1, -.08, .06, '#6b6f70');
  }

  // ---------------------------------------------------------------- the four-storey house along the street, with the lift tower
  private house(K: Kit, c: { wall: string; trim: string; roof: string; tower: string; glass: string }) {
    const base = (g: Paint, L: number, h: number) => { g.rect(0, 0, L, h, c.wall); g.stain(0, 0, L, h, .035); };
    const win = (g: Paint, x: number, y: number, w: number, h: number, cols = 2) => g.win(x, y, w, h, { frame: c.trim, fw: .1, cols, rows: 1, glass: c.glass, bar: c.trim, lit: .5 });
    // top floor, fourth, third and second floor on the street side; x from the northern corner
    const top = [1.5, 4.85, 6.9, 9.1, 11.3, 13.5, 15.75, 17.9, 20.2, 22.5, 24.7], south = [33.7, 35.9, 38.2, 40.4, 42.65];
    this.wall(K, [46.8, 0], [0, 0], 75, EAVE, (g, L, y) => {
      base(g, L, EAVE - 75); for (const x of [...top, ...south]) win(g, x, y(89.2), 1.6, 1.3); for (const x of [...top, ...south]) win(g, x, y(85.75), 1.6, 1.75); for (const x of south) win(g, x, y(83.25), 1.6, 1.5);
      for (const x of [32.2]) { win(g, x, y(89.2), .85, 1.3, 1); win(g, x, y(85.75), .85, 1.75, 1); win(g, x, y(83.25), .85, 1.5, 1); }
      for (const [x, w] of [[32.2, 3.2], [36, 3.9], [40.4, 3.95]]) win(g, x, y(79.8), w, 2.2, 4); g.rect(0, y(75), L, 1.3, '#8b8881');
    }, 22);
    this.wall(K, [0, 0], [0, 13.5], 71, EAVE, (g, L, y) => {
      base(g, L, EAVE - 71); for (const x of [3.3, 8.6]) win(g, x, y(89.15), 1.65, 1.5); g.win(5.95, y(88.3), 1.75, 2.35, { frame: c.trim, cols: 2, rows: 1, glass: c.glass, bar: c.trim }); for (const x of [.9, 3.4, 5.95, 8.6, 11]) win(g, x, y(85.95), 1.6, 1.8); for (const x of [.75, 3.25, 5.95, 8.6]) win(g, x, y(83.35), 1.65, 1.45); win(g, .95, y(80), 11.7, 2.1, 10);
      for (const x of [7.8, 10.6]) win(g, x, y(74), 2.2, 1.7, 3); g.win(8.4, y(71.2), 2.1, 2.1, { frame: '#5b5f60', cols: 2, rows: 1, glass: '#272d30', lit: 1 });
    }, 22);
    this.wall(K, [46.8, 13.5], [46.8, 0], 85, EAVE, (g, L, y) => { base(g, L, 6); for (const x of [.9, 3.45, 5.95, 8.5, 11]) win(g, x, y(86), 1.55, 1.75); g.win(5.8, y(88.2), 1.95, 2.4, { frame: c.trim, cols: 2, rows: 1, glass: c.glass, bar: c.trim }); }, 22);
    this.wall(K, [0, 13.5], [46.8, 13.5], 75, EAVE, (g, L, y) => { base(g, L, EAVE - 75); for (const x of [2.5, 5.1, 7.25, 9.3, 11.7, 13.7, 15.9, 18.3, 20.55, 22.9, 25.1, 29.4, 31.6, 33.8, 36, 38.2, 40.4, 44.6]) win(g, x, y(89.15), 1.4, 1.4); }, 16);
    this.eaves(K, 0, 46.8, 0, 13.5, EAVE, TOP, 1.25, c.roof); this.box(K, 5, 7, 5, 8, TOP - .1, TOP + .8, '#9aa0a0'); this.box(K, 9, 10.5, 6, 7.5, TOP - .1, TOP + .7, '#8d9393');
    // small balconies on the gables
    for (const [u, s] of [[0, -1], [46.8, 1]]) { const a = Math.min(u, u + s * 1.1), b = Math.max(u, u + s * 1.1), v = u ? 5.5 : 5.4; this.box(K, a, b, v, v + 2.6, 87.95, 88.15, '#c9cac8'); K.rail([P(u, v, 88.15), P(u + s * 1.05, v, 88.15), P(u + s * 1.05, v + 2.6, 88.15), P(u, v + 2.6, 88.15)], 1, .9); }
    // the oriel on the fourth floor
    { const o: P2[] = [[10.95, 0], [10.3, -.95], [7.6, -.95], [6.95, 0]]; for (let i = 0; i < 3; i++) this.wall(K, o[i], o[i + 1], 84.9, 88.3, (g, L) => { g.rect(0, 0, L, 3.4, c.tower); if (i === 1) { win(g, .1, .85, 1.15, 1.8); win(g, 1.45, .85, 1.15, 1.8); } else win(g, .2, .85, L - .4, 1.8, 1); }, 24); for (const h of [84.9, 88.3]) K.flat('plain', o.map(p => alles(...p)), h, c.trim); }
    // glazed ground floor around the corner under a black fascia with the sign
    const front = (a: P2, b: P2, more: Draw) => this.wall(K, a, b, 75, 79.75, (g, L, y) => {
      g.rect(0, 0, L, 5, '#1d2326'); g.rect(0, 0, L, y(76.2), '#85827b'); const n = Math.round(L / 1.9), w = L / n; for (let i = 0; i < n; i++) g.win(i * w + .06, y(76.3), w - .12, 2.65, { frame: 'none', cols: 1, rows: 1, glass: ['#3c4a45', '#4a4a3c', '#2f4147'][i % 3], lit: .95 }); g.rect(0, y(79.02), L, .73, '#171b1e'); more(g, L, y);
    }, 40);
    front([15.1, -1.2], [-.5, -1.2], (g, L, y) => { g.text('KULTURHUS', 11, y(79.38), .52, '#f3f3f0', 3.1); g.e.save(); g.e.fillStyle = '#d9d9d2'; g.e.translate(11, y(79.38)); g.e.scale(.01, -.01); g.e.font = '700 52px "PT Sans", sans-serif'; g.e.textAlign = 'center'; g.e.textBaseline = 'middle'; g.e.fillText('KULTURHUS', 0, 0, 310); g.e.restore(); g.rect(9.2, y(76.3), .08, 2.6, '#c4c9c9'); g.rect(11, y(76.3), .08, 2.6, '#c4c9c9'); });
    front([-.5, -1.2], [-.5, 13.5], () => {}); K.flat('plain', [[15.1, -1.2], [-.5, -1.2], [-.5, 13.5], [0, 13.5], [0, 0], [15.1, 0]].map(p => alles(p[0], p[1])), 79.75, '#3a3f42');
    this.letters(K);
    // the lift tower: glass in the corner, portholes to the north, a poster on its southern side
    const [u0, u1, v0, v1] = [15.1, 20.2, -3.6, 1.4], T = 96.35, H = T - 75, joints = (g: Paint, L: number) => { g.rect(0, 0, L, H, c.tower); g.stain(0, 0, L, H, .03); for (let h = 4.2; h < H; h += 4.2) g.rect(0, h, L, .04, 'rgba(70,72,70,.35)'); };
    const shaft = (g: Paint, x: number, w: number, y: (h: number) => number) => { g.rect(x, y(76.7), w, T - 76.9, '#15191c'); for (const h of [76.9, 79.7, 82.5, 85.3, 88.1, 91.1]) { g.win(x + .12, y(h), w - .24, h > 91 ? 4.6 : 2.3, { frame: 'none', cols: 1, rows: 1, glass: c.glass, lit: .9 }); } };
    this.wall(K, [u1, v0], [u0, v0], 75, T, (g, L, y) => { joints(g, L); shaft(g, 3.1, 1.75, y); g.rect(1.45, y(77.5), .3, 18.4, '#3b4043'); for (let h = 77.6; h < 95.8; h += .35) g.rect(1.45, y(h), .3, .12, '#c5c8c7'); }, 24);
    this.wall(K, [u0, v0], [u0, v1], 75, T, (g, L, y) => { joints(g, L); shaft(g, .3, .7, y); g.rect(1.1, y(79.6), 2.4, 5.7, '#12333f'); g.rect(1.2, y(79.7), 2.2, 5.5, '#1f7391'); this.script(g, 1.35, y(83.9), .42, '#f3efe4'); g.text('SCENE', 2.3, y(82.6), .62, '#f0c65a', 1.9); g.text('KONSERT', 2.3, y(81.8), .52, '#f3efe4', 1.9); g.text('TEATER', 2.3, y(81.1), .52, '#f3efe4', 1.9); g.text('DANS', 2.3, y(80.4), .52, '#f3efe4', 1.9); g.e.fillStyle = 'rgba(70,130,150,.8)'; g.e.fillRect(1.2, y(79.7), 2.2, 5.5); }, 34);
    this.wall(K, [u1, v1], [u1, v0], 75, T, (g, L, y) => { joints(g, L); for (const h of [87.8, 90.75]) { g.circle(3.55, y(h), .62, '#7d807d'); g.circle(3.55, y(h), .5, '#3a4347'); for (let i = -2; i < 3; i++) g.rect(3.1, y(h) + i * .17, .9, .03, '#7d807d'); } }, 18);
    this.wall(K, [u0, v1], [u1, v1], 88, T, (g, L, y) => { joints(g, L); g.rect(2, y(92.1), 1, 1.3, '#4a4f52'); }, 12); K.flat('plain', [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => alles(p[0], p[1])), T - .02, '#85888a');
  }
  /** The red letters stand on the fascia in front of the windows, so they are cut out of a thin plate of their own. */
  private letters(K: Kit) {
    const s = .92, l = (o: number): P2[] => [[o, .12], [o + .3, .8], [o + .5, 1.6], [o + .4, 2], [o + .22, 1.7], [o + .16, .9], [o + .24, .16], [o + .44, 0], [o + .64, .16]], line: P2[] = [[.98, .86], [.66, 1.02], [.3, .82], [.14, .42], [.32, .04], [.64, .12], [.94, .55], [1.05, .96], [.98, .4], [1.08, .06], [1.28, .12], ...l(1.36), ...l(2.02), [2.88, .42], [3.14, .78], [2.98, 1.03], [2.76, .8], [2.7, .38], [2.88, .02], [3.2, .1], [3.52, .52], [3.8, 1.1], [3.74, .82], [4, .42], [3.88, .08], [3.6, .02], [3.44, .16]];
    let q = line; for (let k = 0; k < 2; k++) q = q.flatMap((a, i): P2[] => i + 1 < q.length ? [[a[0] * .75 + q[i + 1][0] * .25, a[1] * .75 + q[i + 1][1] * .25], [a[0] * .25 + q[i + 1][0] * .75, a[1] * .25 + q[i + 1][1] * .75]] : [a]);
    const at = ([x, y]: P2): P3 => P(6.1 - (x + y * .16) * s, -1.32, 79.95 + y * s); for (let i = 0; i + 1 < q.length; i++) K.tube(at(q[i]), at(q[i + 1]), .125, RED);
  }

  // ---------------------------------------------------------------- the glass wing towards the bridge, the same today and in the plan
  private wing(K: Kit) {
    const bands: [number, number][] = [[78.7, 79.4], [81.6, 82.4], [84.8, WING]], base = 73;
    this.curtain(K, [51.9, -3.6], [20.2, -3.6], 74.4, WING, { bands, foot: FLOOR, more: (g, L, y) => { for (const x of [13.7, 18.6, 27.5]) { g.rect(x, y(75.4), 1.7, .75, '#8f8b83'); g.rect(x + .15, y(FLOOR), 1.4, 2.3, '#c3a45c'); g.rect(x + .22, y(FLOOR) + .05, 1.26, 2.15, '#25353a'); g.rect(x + .82, y(FLOOR), .06, 2.3, STEEL); } } });
    this.curtain(K, [56.1, 10], [54.8, -.74], base, WING, { bands, foot: FLOOR, step: 3.6, more: (g, L, y) => { this.script(g, 5.6, y(76.55), .55, '#f0f1ef'); g.rect(.5, y(76.4), 1.1, 2, '#dfe7e8'); g.rect(.72, y(76.8), .3, 1.2, '#2c3338'); g.rect(1.12, y(76.7), .3, 1.2, '#2c3338'); } });
    // the slanting front: sun louvres over the café, and a black gate into the hall
    const lower: [number, number][] = [[76.2, 76.75], [78.7, 79.6], [84.6, WING]], from: P2 = [47.2, 30.3], to: P2 = [56.1, 10], L = Math.hypot(8.9, 20.3), at = (t: number, off = 0): P2 => [from[0] + 8.9 * t / L + off * .916, from[1] - 20.3 * t / L + off * .401];
    this.curtain(K, from, to, 71, WING, { bands: lower, skip: [11.5, 18], more: (g, W, y) => { g.rect(12.3, 0, 5.9, y(84.6), '#101316'); for (const h of [77.4, 80.2]) g.win(13.9, y(h), 3, 1.1, { frame: 'none', cols: 2, rows: 1, glass: '#8c9aa0', lit: 1 }); g.win(14, y(73.9), 2.7, 2.4, { frame: '#5a6266', cols: 2, rows: 1, glass: '#9fb4bb', lit: 1 }); g.rect(18.2, 0, 4, y(FLOOR), '#b9b2a6'); } });
    for (let h = 79.9; h < 84.5; h += .4) K.beam([P(...at(.1, .28), h), P(...at(12.1, .28), h)], -.09, .09, 0, .06, '#b9bfc0'); for (let t = .1; t < 12.3; t += 2.4) K.beam([P(...at(t, .2), 79.7), P(...at(t, .2), 84.7)], -.05, .05, -.05, .05, STEEL);
    this.curtain(K, [43.8, 30.3], from, 71, WING, { bands: lower }); K.flat('plain', ALLES.wing.map(p => alles(...p)), WING - .03, '#a3a6a5');
    // the bay of mirrored steel on the corner
    const c: P2 = [51.75, -.55], r = 3.05, bay = (i: number): P2 => { const a = Math.PI * (-.5 - .03 + .56 * i / 10); return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; };
    for (let i = 0; i < 10; i++) { const a = bay(i), b = bay(i + 1), out = (p: P2, d: number): P2 => [c[0] + (p[0] - c[0]) * (1 + d), c[1] + (p[1] - c[1]) * (1 + d)]; K.quad('plain', P(...b, 74), P(...a, 74), P(...a, FLOOR), P(...b, FLOOR), '#b9b2a6'); K.quad('glass', P(...b, FLOOR), P(...a, FLOOR), P(...a, WING), P(...b, WING), '#4b4640'); K.pane(P(...out(b, .015), FLOOR), P(...out(a, .015), FLOOR), P(...out(a, .015), WING), P(...out(b, .015), WING), '#d8cbb8'); for (const h of [FLOOR, 79.05, 82, 84.8, WING]) K.beam([P(...out(a, .02), h), P(...out(b, .02), h)], -.06, .06, -.05, .05, STEEL); }
    K.tube(P(...bay(5), FLOOR), P(...bay(5), WING), .05, STEEL); K.flat('plain', [...Array.from({ length: 11 }, (_, i) => bay(i)), c].map(p => alles(...p)), WING - .02, '#8f9293');
    for (const [a, b] of [[[20.2, -3.6], [51.9, -3.6]], [[54.8, -.74], to], [to, from], [from, [43.8, 30.3]]] as [P2, P2][]) K.beam([P(...a, WING), P(...b, WING)], -.12, .12, -.06, .12, STEEL);
  }

  // ---------------------------------------------------------------- the block with the great hall, towards Kongens gate
  private hall(K: Kit, wall: string, roof: string) {
    const win = (g: Paint, x: number, y: number, w: number, h: number) => g.win(x, y, w, h, { frame: '#9b9d9b', cols: 2, rows: 2, glass: '#333d41', bar: '#9b9d9b', lit: .5 }), base = (g: Paint, L: number, h: number) => { g.rect(0, 0, L, h, wall); g.stain(0, 0, L, h, .04); };
    this.wall(K, [18.5, 37.9], [43.8, 37.9], 70, HALL, (g, L, y) => { base(g, L, HALL - 70); for (const x of [1.4, 6.7, 9.35, 12, 14.65, 17.3, 22.6]) win(g, x, y(86.55), 1.55, 1.55); for (const x of [4.2, 6.8, 9.5, 12.1, 14.7, 17.2, 19.85, 22.4]) win(g, x, y(75.1), 1.4, 1.35); for (const [x, w] of [[3.9, 2.1], [6.65, 1.9], [11.9, 1.7], [16.95, 2.1], [19.6, 2.1], [22.4, 2.1]]) win(g, x, y(72.6), w, 1.6); for (const x of [9.7, 15]) g.rect(x, y(71.1), .95, 2.1, '#6b7072'); g.rect(0, 0, L, y(71.3), '#7f7e79'); }, 20);
    this.wall(K, [43.8, 37.9], [43.8, 17.8], 70, HALL, (g, L, y) => { base(g, L, HALL - 70); for (const x of [2.7, 6.9, 9.8, 12.7, 15.5, 18.2]) win(g, x, y(86.85), 1.55, 1.55); win(g, 2.7, y(83), 1.5, 1.5); }, 20); this.box(K, 43.8, 44.8, 33.4, 35.3, 81.95, 82.15, '#c9cac8'); K.rail([P(43.8, 33.4, 82.15), P(44.75, 33.4, 82.15), P(44.75, 35.3, 82.15), P(43.8, 35.3, 82.15)], 1, .9);
    this.wall(K, [18.5, 17.8], [18.5, 37.9], 76, HALL, (g, L) => base(g, L, HALL - 76), 10); this.wall(K, [43.8, 17.8], [18.5, 17.8], 85, HALL, (g, L) => base(g, L, HALL - 85), 10); this.eaves(K, 18.5, 43.8, 17.8, 37.9, HALL, HALL_TOP, .6, roof);
    // the lower link to the house, glazed at the top
    this.wall(K, [43.8, 17.8], [43.8, 13.5], 85, 88.3, (g, L, y) => { base(g, L, 4); g.win(.3, y(86.5), 3.6, 1.5, { frame: '#5a6063', cols: 5, rows: 2, glass: '#4b5a60', bar: '#5a6063' }); }, 20); this.wall(K, [18.5, 13.5], [18.5, 17.8], 76, 88.3, (g, L, y) => { base(g, L, 13); g.win(1, y(85.6), 1.6, 1.3, { frame: '#9b9d9b' }); }, 14); this.box(K, 18.6, 43.7, 13.5, 17.8, 86, 88.3, wall, '#8b8e8f');
  }
  /** The residents' quarter circle of timber on the hall roof. */
  private terrace(K: Kit) {
    const o: P2 = [26.2, 18], R = 13.8, H = HALL_TOP + .12, arc = Array.from({ length: 15 }, (_, i): P2 => { const a = Math.PI / 2 * i / 14; return [o[0] + R * Math.cos(a), o[1] + R * Math.sin(a)]; }); K.flat('wood', [o, ...arc].map(p => alles(...p)), H, '#b98f64'); const f = new Foliage(); arc.forEach((p, i) => { if (i % 2) { const q = alles(o[0] + (p[0] - o[0]) * .93, o[1] + (p[1] - o[1]) * .93); f.bush(q[0], H, -q[1], .55, .9, i % 4 === 1 ? '#6f8c4a' : '#5b7a40'); } });
    K.rail(arc.map(p => P(...p, H)), 1.05, 1.6); for (const [u, v] of [[30, 22], [34, 24], [29, 27]]) { K.tube(P(u, v, H), P(u, v, H + .72), .04, '#4b4f52'); K.tube(P(u, v, H + .7), P(u, v, H + .75), .5, '#e3d9c6'); for (const s of [-.95, .95]) this.box(K, u + s - .25, u + s + .25, v - .25, v + .25, H, H + .45, '#8a9a3c'); }
    const m = new THREE.Mesh(f.geometry(), leafMaterial()); m.castShadow = true; K.group.add(m);
  }

  // ---------------------------------------------------------------- only today
  private today2023(K: Kit) {
    const W = '#8f9195', dim = '#7f8184';
    // the red box towards Kongens gate with its banner and lamps
    const [u0, u1, v, h0, h1] = [21.9, 43.8, 39.1, 76.9, WING]; this.wall(K, [u0, v], [u1, v], h0, h1, (g, L, y) => { g.rect(0, 0, L, 9.2, '#bb5a45'); g.stain(0, 0, L, 9.2, .06); g.rect(3.2, y(78.3), 15.4, 6, '#d9dee2'); const q = g.g.createLinearGradient(3.3, 0, 18.5, 0); q.addColorStop(0, '#2b5fae'); q.addColorStop(.6, '#4f8fd0'); q.addColorStop(1, '#8fbde2'); g.g.fillStyle = q; g.g.fillRect(3.35, y(78.45), 15.1, 5.7); this.script(g, 4.6, y(80), 1.55, '#f4d443'); g.text('KULTURHUS', 14.4, y(81.2), 1.15, '#ffffff', 6.6); g.text('SCENE · KONSERT · DANS', 14.4, y(80), .6, '#ffffff', 6.6); }, 24);
    this.box(K, u0, u1, 37.9, v - .02, h0, h1 - .02, '#a94f3c', '#6b6f70'); for (const u of [26, 31, 36, 41]) { K.tube(P(u, v, 85.3), P(u, v + 1.1, 85.7), .04, '#25282a'); K.tube(P(u, v + 1.1, 85.7), P(u, v + 1.2, 85.5), .16, '#25282a', .08); } for (const u of [23, 28, 33, 38, 43]) this.box(K, u - .2, u + .2, 37.9, 39, 76.4, 76.9, dim);
    // the low wing by the lane: a storage floor, a gallery and a row of windows under metal eaves
    const win = (g: Paint, x: number, y: number, w: number, h: number) => g.win(x, y, w, h, { frame: '#c4c6c4', cols: 2, rows: 1, glass: '#30383c', bar: '#c4c6c4', lit: .4 });
    this.wall(K, [2.3, 13.5], [2.3, 38], 70, DECK, (g, L, y) => { g.rect(0, 0, L, 7, dim); g.stain(0, 0, L, 7, .08); for (let x = .6, i = 0; x < L - 2.4; x += 2.6, i++) i % 4 === 1 ? g.rect(x, y(71.3), 1.1, 2.2, '#d6d7d3') : win(g, x, y(73.1), 1.9, 1.25); }, 18); this.wall(K, [2.3, 38], [18.5, 38], 70, DECK, (g, L, y) => { g.rect(0, 0, L, 7, dim); g.stain(0, 0, L, 7, .08); g.rect(2, y(70.8), 3.2, 3, '#565b5e'); g.rect(8.5, y(70.8), 1, 2.1, '#c9cbc8'); win(g, 11, y(72.6), 2, 1.2); }, 16);
    this.box(K, .1, 18.5, 13.5, 38.6, DECK - .35, DECK, '#9b9c9b'); const back = (g: Paint, L: number, y: (h: number) => number) => { g.rect(0, 0, L, 5, '#bcbdbb'); for (let x = .5; x < L - 1.8; x += 2.05) win(g, x, y(77.5), 1.8, 1.7); }; this.wall(K, [4.6, 13.5], [4.6, 36.6], DECK, 80.3, back); this.wall(K, [4.6, 36.6], [18.5, 36.6], DECK, 80.3, back); this.box(K, 4.7, 18.5, 13.6, 36.5, DECK, 80.2, W, null);
    K.quad('seam', P(3, 13.5, 80.1), P(3, 38, 80.1), P(4.4, 36.6, 81.3), P(4.4, 13.5, 81.3), '#8f9496'); K.quad('seam', P(3, 38, 80.1), P(18.5, 38, 80.1), P(18.5, 36.6, 81.3), P(4.4, 36.6, 81.3), '#8f9496'); K.flat('plain', [[4.4, 13.5], [4.4, 36.6], [18.5, 36.6], [18.5, 13.5]].map(p => alles(p[0], p[1])), 81.3, '#7d8082'); K.flat('plain', [[3, 13.5], [3, 38], [18.5, 38], [18.5, 13.5]].map(p => alles(p[0], p[1])), 80.1, '#a5a7a6'); this.box(K, 10, 13, 20, 24, 81.3, 82.6, '#a6abab'); this.box(K, 12, 14, 29, 31, 81.3, 82.3, '#9aa0a0');
    K.rail([P(.3, 13.6, DECK), P(.3, 38.4, DECK), P(18.4, 38.4, DECK)], 1.15, 2.1, '#a9adae'); this.box(K, 17, 18.5, 38, 39.6, 70, 82.5, '#a3a8aa', '#8d9293', 'seam');
    // the slab continues along the house, and concrete stairs go down from the street
    this.box(K, -.6, 0, 0, 13.5, 75.6, DECK - .1, '#9b9c9b'); this.steps(K, -4, -1.2, .4, 8.4, '#a29e95'); K.rail([P(-1.2, .5, DECK), P(-1.2, 8.4, 71.9)], 1, 1.6, '#b04a45'); K.rail([P(-9.3, -.2, DECK - .1), P(-4.1, -.2, DECK - .1), P(-4, .5, DECK), P(-4, 8.4, 71.9)], 1, 1.6, '#a9adae');
    // the slanting red panel with a spiral at the corner of the glass wing
    { const a = alles(44.4, 36.9), b = alles(46.6, 30.5), d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d); K.wall(a, d, [[0, 70.5], [L, 70.5], [L, 80], [0, 79.3]], (g, h) => { g.rect(0, 0, 9, 10, '#b7354a'); g.stain(0, 0, 9, 10, .08); const s: P2[] = []; for (let i = 0; i < 44; i++) { const t = i * .36, r = .12 + i * .021; s.push([2 + Math.cos(t) * r, 76.6 - h + Math.sin(t) * r]); } g.stroke(s, .13, '#f4ecec'); g.circle(2.5, 78.2 - h, .16, '#f4ecec'); g.rect(3.3, 76.8 - h, 2.4, .13, 'rgba(255,255,255,.55)'); g.rect(3.3, 76.4 - h, 1.9, .13, 'rgba(255,255,255,.45)'); g.rect(0, 0, .25, 10, '#d9d5d2'); }, 30, .2); }
  }
  /** A flight from the street at v0 down to the lane at v1, u0 to u1 wide. */
  private steps(K: Kit, u0: number, u1: number, v0: number, v1: number, c: string, low = 71.9, k = 'concrete') { const n = Math.round((DECK - low) / .17); for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, b = v0 + (v1 - v0) * (i + 1) / n, h = DECK - (DECK - low) * (i + 1) / n; this.box(K, u0, u1, a, b, h - .75, h, c, c, k); } }

  // ---------------------------------------------------------------- the plan
  /** The wall of the hall towards Kongens gate: metal shingles with a screen, bent round at the northern end. */
  private screen(K: Kit) {
    const [u0, v0, v1, h0, h1] = [21.9, 37.9, 43, 76.9, WING], bend = BEND, flat = bend[0][0], metal = (g: Paint, L: number, x0: number) => { g.rect(0, 0, L, h1 - h0, '#c9ced1'); for (let x = -10 - (x0 % .9); x < L; x += .9) { g.stroke([[x, 0], [x + 9.1, 9.1]], .025, 'rgba(90,98,104,.5)'); g.stroke([[x + 9.1, 0], [x, 9.1]], .025, 'rgba(90,98,104,.5)'); } };
    this.wall(K, [u0, v1], [flat, v1], h0, h1, (g, L, y) => { metal(g, L, 0); const w = 13.2, q = g.g.createLinearGradient(1.2, 0, 1.2 + w, 8); q.addColorStop(0, '#125a78'); q.addColorStop(.55, '#2397b0'); q.addColorStop(1, '#5cc0c4'); g.rect(1, y(77.6), w + .4, 7.7, '#1b2226'); g.g.fillStyle = q; g.g.fillRect(1.2, y(77.8), w, 7.3);
      // stage light and an audience, in place of a poster
      for (let i = 0; i < 5; i++) g.poly([[3 + i * 2.3, y(85.1)], [1.7 + i * 2.5, y(79.4)], [3.2 + i * 2.5, y(79.4)]], ['rgba(255,226,150,.28)', 'rgba(255,150,120,.24)', 'rgba(190,240,255,.25)'][i % 3]); for (let i = 0; i < 26; i++) { const x = 1.5 + i * .5, k = .25 + rnd() * .5; g.circle(x, y(78.6) + k, .24, '#0b2a38'); g.rect(x - .28, y(77.8), .56, .8 + k, '#0b2a38'); } this.script(g, 8.4, y(82.6), 1.15); g.e.globalCompositeOperation = 'lighter'; g.e.fillStyle = '#0c4250'; g.e.fillRect(1.2, y(79.2), w, 5.9); g.e.fillStyle = '#3b3320'; for (let i = 0; i < 5; i++) { g.e.beginPath(); g.e.moveTo(3 + i * 2.3, y(85.1)); g.e.lineTo(1.7 + i * 2.5, y(79.4)); g.e.lineTo(3.2 + i * 2.5, y(79.4)); g.e.fill(); } g.e.globalCompositeOperation = 'source-over'; }, 24);
    for (let i = 0; i < 10; i++) { this.wall(K, bend[i], bend[i + 1], h0, h1, (g, L) => metal(g, L, 14.7 + i * .75), 18); K.pane(P(...bend[i], h0), P(...bend[i + 1], h0), P(...bend[i + 1], h1), P(...bend[i], h1), '#aeb8be'); }
    const ring = ALLES.screen.map(p => alles(...p)); K.flat('plain', ring, h0, '#d8dad9'); K.flat('plain', ring, h1, '#8d9293'); K.tube(P(37.6, 38.9, 70.5), P(37.6, 38.9, h0), .26, '#eceae5');
    // the pier that carries it at the southern end
    this.box(K, 18.4, 21.9, 37.9, 43.7, 70, 86.6, '#e9e8e4', '#a8aaa8');
    // planting towards the street and cycle stands under the box
    const f = new Foliage(); for (let i = 0; i < 7; i++) { const [x, n] = alles(24 + i * 1.8, 42.6); f.bush(x, this.low(24 + i * 1.8), -n, .7, 1, i % 2 ? '#5f8044' : '#6f9150'); } const m = new THREE.Mesh(f.geometry(), leafMaterial()); m.castShadow = true; K.group.add(m); for (let i = 0; i < 14; i++) { const u = 23.5 + i * .95, h = this.low(u); K.tube(P(u, 38.9, h), P(u, 38.9, h + .8), .025, '#7d8385'); K.tube(P(u, 39.7, h), P(u, 39.7, h + .8), .025, '#7d8385'); K.tube(P(u, 38.9, h + .8), P(u, 39.7, h + .8), .025, '#7d8385'); }
  }
  private low(u: number) { const [x, n] = alles(u, 41); return this.ground(x, n); }
  /** Height of the ground; set before the parts are built. */
  ground: (x: number, n: number) => number = () => 71;
  /** The new Byscenen: a golden box of perforated metal floating over a glass foyer. */
  private byscenen(K: Kit) {
    const V0 = 13.5, V1 = 37.9, U = 18.5, G0 = 81.95;
    // concrete below the level of the street, with the youth club's doors under the deck
    this.wall(K, [0, V0], [0, V1], 70, DECK, (g, L, y) => { g.rect(0, 0, L, 7, '#e9e8e3'); g.stain(0, 0, L, 7, .04); for (const x of [.4, 2.6, 5, 7.5]) g.win(x, y(74), 1.9, 1.6, { frame: '#a4a5a3', cols: 3, rows: 2, glass: '#333d41', bar: '#a4a5a3', lit: .8 }); for (const x of [1.2, 4.9]) g.win(x, y(71.3), 1.8, 2.1, { frame: '#5b5f60', cols: 2, rows: 1, glass: '#272d30', lit: 1 }); g.rect(9.8, y(74), 1.9, 1.6, '#8b8f90'); for (let i = 0; i < 8; i++) g.rect(9.8, y(74) + i * .2, 1.9, .05, '#5c6062'); g.text('BASSGARASJEN', 11.6, y(73.6), .42, '#2b2f31', 3.4); g.win(10.3, y(71.3), 2, 2.1, { frame: '#5b5f60', cols: 2, rows: 1, glass: '#272d30', lit: 1 }); }, 24);
    this.wall(K, [0, V1], [U, V1], 70, DECK, (g, L, y) => { g.rect(0, 0, L, 7, '#efeee9'); g.stain(0, 0, L, 7, .05); g.rect(13.4, y(70.9), 2, 2.4, '#c5c6c2'); g.rect(13.5, y(70.9), 1.8, 2.3, '#e2e2dd'); }, 16); this.box(K, -.1, U, V0, V1 + .1, DECK - .3, DECK, '#d9d8d2');
    // foyer: gold panels and stairs behind the glass
    const foyer: Draw = (g, L, y) => { g.rect(0, 0, L, G0 - DECK, '#2a3033'); for (let x = 1.6; x < L - 1; x += 4.7) { g.rect(x, 0, 3.6, y(81.8), '#a9833f'); g.rect(x + .9, 0, 1.7, 2.4, '#2c2f2f'); g.e.fillStyle = '#8f6a33'; g.e.fillRect(x, 0, 3.6, y(81.8)); } g.e.fillStyle = LIT; for (let x = .5; x < L; x += 1.4) { g.e.fillRect(x, y(81.5), .5, .16); g.rect(x, y(81.5), .5, .12, '#f3dfb4'); }
      g.poly([[L * .5, y(81.9)], [L * .5 + .9, y(81.9)], [L * .5 + 6.4, 0], [L * .5 + 5.5, 0]], '#4b5154'); for (let i = 0; i < L * .8; i++) { const x = .4 + rnd() * (L - .8); g.rect(x - .18, 0, .36, 1.2, ['#24282b', '#4c3a34', '#2f4250', '#6b3a35'][i % 4]); g.circle(x, 1.38, .13, '#caa489'); } };
    this.wall(K, [.4, V0], [.4, V1 - .4], DECK, G0, foyer, 22); this.wall(K, [.4, V1 - .4], [U, V1 - .4], DECK, G0, foyer, 22);
    for (const v of [V0 + .2, 19.3, 24.3, 29.3, 34.3, V1 - .5]) K.beam([P(.15, v, DECK), P(.15, v, G0)], -.14, .14, -.14, .14, '#14181a'); for (const u of [5, 10, 15]) K.beam([P(u, V1 - .15, DECK), P(u, V1 - .15, G0)], -.14, .14, -.14, .14, '#14181a'); K.flat('plain', [[0, V0], [U, V0], [U, V1], [0, V1]].map(p => alles(p[0], p[1])), G0, '#3a3f42');
    // the box itself
    const [g0, g1, w0, w1] = [ALLES.gold[0][0], ALLES.gold[1][0], ALLES.gold[0][1], ALLES.gold[2][1]], s = 87.85, n = 88.87;
    this.wall(K, [g0, w0], [g0, w1], G0, s, (g, L) => this.roses(g, L, s - G0), 26); this.wall(K, [g0, w1], [g1, w1], G0, s, (g, L) => this.roses(g, L, s - G0), 26, n); this.wall(K, [g1, w1], [g1, w0], G0, n, (g, L) => { g.rect(0, 0, L, 8, GOLD); this.sheets(g, L); }, 12); this.wall(K, [g1, w0], [g0, w0], G0, n, (g, L) => { g.rect(0, 0, L, 8, GOLD); this.sheets(g, L); }, 12, s);
    const c = [[g0, w0, s], [g0, w1, s], [g1, w1, n], [g1, w0, n]].map(p => P(p[0], p[1], p[2])); K.quad('plain', c[0], c[1], c[2], c[3], '#6d6f6d'); K.flat('plain', ALLES.gold.map(p => alles(...p)), G0, '#8a6b33'); for (let i = 0; i < 4; i++) K.beam([c[i], c[(i + 1) % 4]], -.1, .1, -.06, .1, '#8f7034');
    // glazed gap between the box and the house, and the dark joint towards the hall
    this.wall(K, [0, V0], [0, w0], G0, 88, (g, L, y) => { g.rect(0, 0, L, 6.1, '#2a3337'); g.win(.15, y(82.2), L - .3, 2.5, { frame: 'none', cols: 2, rows: 1, glass: '#46565c', lit: 1 }); g.win(.15, y(85), L - .3, 2.6, { frame: '#8f9290', cols: 3, rows: 2, glass: '#46565c', lit: 1 }); }, 20); this.box(K, .1, U, V0, w0 - .02, G0, 88, '#d9d8d2', '#8d9091'); this.box(K, g1, U, w0, V1, G0, 86.2, '#3a4043', '#5d6264');
  }
  private sheets(g: Paint, L: number) { for (let x = 0; x < L; x += 1.2) g.rect(x, 0, .025, 9, 'rgba(70,48,14,.35)'); for (const h of [2.2, 4.4]) g.rect(0, h, L, .025, 'rgba(70,48,14,.3)'); g.stain(0, 0, L, 7, .07); }
  /** Perforation after the eight-petalled rose of Selbu mittens, as on the elevations: whole and broken roses of rhombs. */
  private roses(g: Paint, L: number, H: number) {
    g.rect(0, 0, L, H + 1.2, GOLD); this.sheets(g, L); const a = .74, dark = '#23261f', w = a * Math.sqrt(3);
    const petal = (x: number, y: number, k: number) => { const t = Math.PI / 3 * k + Math.PI / 6, p = (r: number, d: number): P2 => [x + r * Math.cos(t + d), y + r * Math.sin(t + d)], q: P2[] = [p(.13, 0), p(a * .97, -Math.PI / 6), p(a * 1.62, 0), p(a * .97, Math.PI / 6)]; g.poly(q, rnd() < .75 ? dark : '#7a5f2e'); g.e.fillStyle = '#e8a94e'; g.e.beginPath(); q.forEach((o, i) => i ? g.e.lineTo(...o) : g.e.moveTo(...o)); g.e.fill(); };
    // three rows, thinning out upwards
    for (let r = 0; r < 3; r++) for (let x = 1.6 + (r % 2) * w; x < L - 1.3; x += 2 * w) { const y = 1.75 + r * a * 1.5, hole = Math.sin(x * 1.9 + r * 2.3); for (let k = 0; k < 6; k++) { if (r === 0 ? hole < -.97 : r === 1 ? k > 2 || hole < -.75 : k > 2 || hole < -.2) continue; petal(x, y, k); } }
  }
  /** Sentrumspassasjen: a deck level with the street over the lane, open where the stairs go down and where light should reach the doors. */
  private passage(K: Kit) {
    const STONE = '#b7aa9f', slab = (u0: number, u1: number, v0: number, v1: number, c = STONE, k = 'pavers') => { this.box(K, u0, u1, v0, v1, DECK - .45, DECK - .02, '#dedcd5', null); K.flat(k, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => alles(p[0], p[1])), DECK, c); K.flat('plain', [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => alles(p[0], p[1])), DECK - .45, '#c9d0a8'); };
    slab(-2.9, -.05, -.3, 38); slab(-9.6, -8.4, -.3, 15.6); slab(-11, -8.4, 15.6, 28.6); slab(-8.4, -2.9, 8.1, 14.2, '#c08f62', 'wood'); slab(-8.4, -2.9, 23.1, 28.6); slab(-4.4, -2.9, 28.6, 38);
    this.steps(K, -8.4, -2.9, 0, 8.1, '#d8d5cd', 71.9, 'plain'); this.steps(K, -10.9, -4.4, 28.6, 38.4, '#d8d5cd', this.ground(...alles(-7.6, 38.4)) + .05, 'plain');
    const R = '#1d2224'; K.rail([P(-8.4, 0, DECK), P(-8.4, 8.1, 71.9)], 1.05, 1.4, R); K.rail([P(-2.9, 0, DECK), P(-2.9, 8.1, 71.9)], 1.05, 1.4, R); K.rail([P(-8.4, .1, DECK), P(-8.4, 8.1, DECK), P(-2.9, 8.1, DECK), P(-2.9, .1, DECK)], 1.1, 1.8, R); K.rail([P(-8.4, 14.2, DECK), P(-8.4, 23.1, DECK), P(-2.9, 23.1, DECK), P(-2.9, 14.2, DECK), P(-8.4, 14.2, DECK)], 1.1, 1.8, R); K.rail([P(-4.4, 28.7, DECK), P(-4.4, 38, DECK), P(-.1, 38, DECK)], 1.1, 1.8, R); K.rail([P(-4.45, 28.7, DECK), P(-4.45, 38.4, this.ground(...alles(-5, 38.4)))], 1.05, 1.6, R); K.rail([P(-.1, 38, DECK), P(13, 38, DECK), P(18.4, 38, DECK)], 1.1, 2, R);
    for (const v of [8.4, 13.6, 18, 22.8, 28]) for (const u of [-8.7, -2.6]) K.tube(P(u, v, 70.8), P(u, v, DECK - .4), .2, R);
    // trees and benches along Sentrumskvartalet, lamps along the house
    const f = new Foliage(); for (const [i, v] of [1.6, 7.2, 12.8, 18.4, 24].entries()) { const u = v > 15.6 ? -10 : -9, [x, n] = alles(u, v); this.box(K, u - .55, u + .55, v - .7, v + .7, DECK, DECK + .5, '#4b5148', '#5c4a3a'); f.tree(x, DECK + .45, -n, 4.3, 1.25, 420, { leaf: i % 2 ? '#7c9a52' : '#6d8d48', clusters: 14, card: .3, low: .35 }); if (i < 4) { const b = v + 2.8; this.box(K, u - .25, u + .25, b - .9, b + .9, DECK + .38, DECK + .47, '#b98a58', '#b98a58', 'wood'); for (const o of [-.7, .7]) this.box(K, u - .2, u + .2, b + o - .05, b + o + .05, DECK, DECK + .38, '#3b4042'); } }
    const m = new THREE.Mesh(f.geometry(), leafMaterial()); m.castShadow = true; K.group.add(m);
    for (const v of [3, 11, 21, 31]) { K.tube(P(-2.4, v, DECK), P(-2.4, v, DECK + 3.3), .05, R); K.tube(P(-2.4, v, DECK + 3.3), P(-2.4, v, DECK + 3.42), .42, R, .16); } for (const v of [10, 12.4]) { K.tube(P(-5.6, v, DECK), P(-5.6, v, DECK + .72), .04, R); K.tube(P(-5.6, v, DECK + .7), P(-5.6, v, DECK + .75), .45, '#d9b98f'); for (const s of [-.8, .8]) this.box(K, -5.6 + s - .2, -5.6 + s + .2, v - .2, v + .2, DECK, DECK + .45, '#97a63f'); }
    // the sculpture at the corner of the street
    for (let i = 0; i < 9; i++) { const a = i * .5, b = a + .5, p = (t: number): P3 => P(-1.7 + .45 * Math.cos(t * 1.4), -.9 + .45 * Math.sin(t * 1.4), DECK + .1 + t * .55); K.tube(p(a), p(b), .13, GOLD); } this.box(K, -2.4, -1, -1.6, -.2, DECK - .3, DECK + .12, '#8d8a84');
  }
}
