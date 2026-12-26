import * as THREE from 'three';
import { Kit, type P2, type P3, type Paint } from './kit';
import { Foliage, leafMaterial } from './plants';
import type { Ground, Patch } from './terrain';

/** Brutorget (Tronrud Eiendom, 2017-19), across the street from Alles kulturhus: Brutorget 8-10 along Arnemannsveien (OSM way 1041659013), whose eastern end
 *  hangs over the pavement on slanting columns, Brutorget 4 along Fossveien (690055729), and one storey of shops between them with a garden on its roof.
 *  Levels, bays and balconies are measured from section A-40-00-03 of plan 488, the outline of the podium from its illustration plan; brick, panels and
 *  dark steel from the developer's pictures. The fronts to Arnemannsveien and Fossveien are not drawn anywhere we have found, and follow the same system. */
export const BRUTORGET_BUILDINGS = [1041659013, 690055729];
const A: P2 = [-138.6, -80.2], B: P2 = [-136.4, -71.5], C: P2 = [-95.8, -65.9], D: P2 = [-80.7, -65.8], E: P2 = [-82.8, -76.7], F: P2 = [-131.1, -83.5];
const f1: P2 = [-140.3, -86.1], f2: P2 = [-142, -92.7], f3: P2 = [-110.4, -146.6], f4: P2 = [-98.5, -149], f5: P2 = [-97.1, -143.8], f6: P2 = [-127.2, -91.5];
const on = (a: P2, b: P2, t: number): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]; }, len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Where the tall part ends and the lower one that hangs out begins (8 m from the end), and where the ground floor stops. */
const Es = on(E, F, 8), Ds = on(D, C, 8.6), Eb = on(E, F, 14.8), Db = on(D, C, 13);
export const PODIUM: P2[] = [Eb, F, f6, [-109.4, -122.2], [-102.2, -117.7]];
export const BRUTORGET = { long: [A, F, E, D, C, B], fossveien: [f1, f2, f3, f4, f5, f6], podium: PODIUM };
const DECK = 82.5, FLOOR = [82, 85, 88, 91.1, 94.1], TOP = 97.8, LOW = 95.2, UNDER = 81.25, TOP4 = 94.5;
const BRICK = '#75635a', PANEL = '#dcdcd7', STEEL = '#2b3033', GLASS = '#3c4a50';
const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
export const brutorgetClear = (x: number, z: number) => Object.values(BRUTORGET).some(p => inside(x, -z, p));
/** The scan rounds off the edge of the podium towards the street: cut it back to the pavement. */
export const digPodium = (p: Patch) => p.dig([[-104, -78], [-92.5, -76.5], [-96, -119.5], [-107, -119.5]], (_, n) => n > -90 ? 75.6 : 75.6 + (-90 - n) * .03);
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
type Draw = (g: Paint, L: number, y: (h: number) => number) => void;

export function buildBrutorget(K: Kit, G: Ground) {
  seed = 5; const ground = (p: P2) => G.h(p[0], -p[1]);
  const wall = (a: P2, b: P2, h0: number, h1: number, draw: Draw, s = 18) => K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, h0], [len(a, b), h0], [len(a, b), h1], [0, h1]], g => draw(g, len(a, b), h => h - h0), s);
  /** t metres along a-b, o metres out from the wall (to the right of the direction). */
  const at = (a: P2, b: P2, t: number, o: number): P2 => { const L = len(a, b), x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L; return [a[0] + x * t + y * o, a[1] + y * t - x * o]; };
  const box = (a: P2, b: P2, t0: number, t1: number, o0: number, o1: number, h0: number, h1: number, c: string, roof = c) => K.block([at(a, b, t0, o0), at(a, b, t1, o0), at(a, b, t1, o1), at(a, b, t0, o1)], h0, h1, 'plain', c, 'plain', roof);
  const pane = (g: Paint, x: number, y: number, w: number, h: number, cols = 1, lit = .45) => g.win(x, y, w, h, { frame: STEEL, fw: .08, cols, rows: 1, glass: GLASS, bar: STEEL, lit });
  /** Slab with a front of thin uprights; boxes at the ends, as drawn. Some are glazed in. */
  const balcony = (a: P2, b: P2, t0: number, t1: number, h: number, depth = 1.9, glazed = false) => {
    box(a, b, t0, t1, 0, depth, h - .28, h, '#b9b9b4', '#8f8f8a'); const p = (t: number, o: number, y: number): P3 => [...at(a, b, t, o), y]; K.rail([p(t0 + .05, .05, h), p(t0 + .05, depth - .06, h), p(t1 - .05, depth - .06, h), p(t1 - .05, .05, h)], 1.1, 2.4, STEEL);
    if (glazed) { K.pane(p(t0, depth, h + 1.1), p(t1, depth, h + 1.1), p(t1, depth, h + 2.7), p(t0, depth, h + 2.7), '#b9ccd2'); for (let t = t0; t < t1 + .1; t += (t1 - t0) / 4) K.beam([p(Math.min(t, t1 - .04), depth, h + 1.1), p(Math.min(t, t1 - .04), depth, h + 2.72)], -.03, .03, -.03, .03, STEEL); }
  };
  const brick = (g: Paint, L: number, H: number, c = BRICK) => { g.brick(c, 0, 0, L, H); };

  // ---------------------------------------------------------------- Brutorget 8-10, courtyard side: bays 14 m apart, counted from the eastern end
  const yard = len(F, E), bays: [number, number][] = [[10, 20.2], [24, 34.2], [38, 47.4]], slim = [8.8, 21.4, 22.9, 35.4, 36.9];
  wall(F, Es, 81, TOP, (g, L, y) => {
    g.rect(0, 0, L, TOP - 81, PANEL); for (let x = 0; x < L; x += .32) g.rect(x, 0, .02, 17, 'rgba(90,92,90,.22)'); for (const h of FLOOR) g.rect(0, y(h) - .08, L, .08, '#b5b6b1'); g.rect(0, y(96.9), L, .9, '#4a4f52');
    const X = (t: number) => yard - t; for (const h of FLOOR) { for (const t of slim) pane(g, X(t + .75), y(h) + .45, .72, 1.95); for (const [a, b] of bays) { const w = (b - a - 1.4) / 2; pane(g, X(b) + .5, y(h) + .1, w, 2.25, 2, .6); pane(g, X(b) + .9 + w, y(h) + .1, w, 2.25, 2, .6); } }
  }, 20);
  for (const h of FLOOR) for (const [i, [a, b]] of bays.entries()) { const Q = (t: number) => yard - t; if (h === FLOOR[0]) continue; balcony(F, E, Q(b), Q(a), h, 1.9, (i * 3 + Math.round(h)) % 4 === 1); }
  // the part that hangs out: one window and a corner balcony on each floor
  wall(Es, E, UNDER, LOW, (g, L, y) => { g.rect(0, 0, L, 15, PANEL); g.stain(0, 0, L, 14, .025); g.rect(0, y(94.3), L, .9, '#c9cac5'); for (const h of FLOOR.slice(0, 4)) { pane(g, 1.1, y(h) + .5, 2.1, 1.85, 1); g.rect(2.65, y(h) + .5, .06, 1.85, STEEL); g.rect(4.25, y(h), L - 4.25, 2.6, '#2a2f31'); pane(g, 5, y(h) + .05, 2, 2.2, 2, .7); } }, 22);
  for (const h of FLOOR.slice(0, 4)) balcony(Es, E, 4.3, 8, h, .9);
  // the white slab towards the kulturhus, with tall strips of windows
  wall(E, D, UNDER, LOW, (g, L, y) => { const H = LOW - UNDER; g.rect(0, 0, L, H, '#e4e5e2'); g.stain(0, 0, L, H, .025); for (const [x, w, a] of [[4.9, .95, 1.4], [7.2, .9, 1.4], [9.1, .28, .6], [10, .28, .6]]) { g.rect(x, a, w, H - 1 - a, '#2c3233'); if (w > .5) for (let i = 0; i < 4; i++) { g.rect(x, y(FLOOR[i]) - .05, w, .32, '#5d6462'); if (rnd() < .6) { g.e.fillStyle = '#ffd08a'; g.e.fillRect(x, y(FLOOR[i]) + .4, w, 2.1); } } } for (const h of FLOOR.slice(0, 4)) { g.rect(.25, y(h) + .02, 3.3, 2.6, '#2a2f31'); g.rect(.25, y(h) + .02, 3.3, 1.05, '#878c8c'); } }, 24);
  K.flat('plain', [Es, E, D, Ds], LOW - .02, '#6d7466'); K.flat('plain', [Eb, E, D, Db], UNDER, '#b9bab6');
  // pairs of slanting columns under it
  for (const o of [-1.6, -9.1]) for (const [t0, t1] of [[9, 6.1], [8.4, 5.5], [2.9, 4.4], [2.3, 3.8]]) { const up = at(E, F, t0, -o), low = at(E, F, t1, -o); K.tube([...up, UNDER + .1], [...low, ground(low) - .3], .24, '#6b4a3a'); }
  // Arnemannsveien: brick over shop windows; open under the end by the street
  const north = (a: P2, b: P2, top: number, floors: number[], skin: string, lo = 75) => wall(a, b, lo, top, (g, L, y) => {
    brick(g, L, top - lo, skin); const n = Math.max(1, Math.round(L / 4.4)), w = L / n; for (const [k, h] of floors.entries()) for (let i = 0; i < n; i++) { const x = i * w; if (i % 4 === 2) { g.rect(x + .2, y(h) - .1, w - .4, 2.75, STEEL); pane(g, x + .5, y(h) + .05, w - 1, 2.35, 3, .6); } else { pane(g, x + .75, y(h) + .8, 1.1, 1.6); pane(g, x + 2.55, y(h) + .8, 1.1, 1.6); } if (k) g.rect(x, y(h) - .12, w, .1, 'rgba(40,32,28,.45)'); } g.rect(0, y(top - .45), L, .45, STEEL);
  }, 20);
  north(Ds, Db, TOP, FLOOR, BRICK, UNDER); north(Db, C, TOP, FLOOR, BRICK); north(C, B, TOP, FLOOR, BRICK); north(B, A, TOP, FLOOR, BRICK); wall(A, F, 80, TOP, (g, L, y) => { brick(g, L, TOP - 80); for (const h of FLOOR) pane(g, L / 2 - .6, y(h) + .8, 1.2, 1.6); g.rect(0, y(97.35), L, .45, STEEL); }, 18);
  wall(D, Ds, UNDER, LOW, (g, L, y) => { g.rect(0, 0, L, 15, PANEL); g.stain(0, 0, L, 14, .025); g.rect(0, y(94.3), L, .9, '#c9cac5'); for (const h of FLOOR.slice(0, 4)) { g.win(.6, y(h) + .35, 3.7, 2.1, { frame: '#8c908e', cols: 2, rows: 1, glass: GLASS, bar: '#8c908e' }); pane(g, 5.6, y(h) + .7, 1.2, 1.6); } }, 22);
  for (let i = 2; i < 10; i += 4) for (const h of FLOOR.slice(1)) balcony(C, B, i * len(C, B) / 9 + .3, (i + 1) * len(C, B) / 9 - .3, h, 1.1);
  const tall: P2[] = [Es, Ds, C, B, A, F]; K.flat('plain', tall, TOP - .02, '#83868a'); wall(Es, Ds, LOW - .1, TOP, (g, L, y) => { g.rect(0, 0, L, 3, PANEL); g.rect(1, y(95.3), 3.4, 1.9, STEEL); pane(g, 1.1, y(95.3), 3.2, 1.8, 2); pane(g, 6.4, y(95.3), 1.1, 1.8); g.rect(0, y(97.35), L, .45, STEEL); }, 18); K.rail([[...on(E, F, 7.8), LOW], [...on(E, D, .15), LOW], [...on(D, E, .15), LOW], [...on(D, C, 8.4), LOW]], 1, 2, STEEL);
  // ground floor on the street side
  const shop = (a: P2, b: P2, top: number, signs: [string, number, string][]) => { const lo = Math.min(ground(at(a, b, 0, .6)), ground(at(a, b, len(a, b), .6))) - .4; wall(a, b, lo, top, (g, L, y) => { g.rect(0, 0, L, top - lo, '#33393c'); const n = Math.max(1, Math.round(L / 3)), w = L / n, foot = y(lo + .55), up = Math.min(top - 1.35, lo + 4.6); for (let i = 0; i < n; i++) g.win(i * w + .12, foot, w - .24, y(up) - foot, { frame: '#15191b', fw: .06, cols: 2, rows: 1, glass: ['#3b4a4c', '#47473c', '#33424b'][i % 3], bar: '#15191b', lit: .85 }); g.rect(0, y(up), L, top - up, '#3f474a'); for (const [s, x, c] of signs) g.text(s, x, y(up) + .62, .62, c, 6); g.rect(0, y(top) - .22, L, .22, '#a9aba7'); }, 26); };
  shop(Eb, Db, UNDER, []); { const c = (p: P2): P2 => [p[0] - .01, p[1] + .06]; shop(c(Db), c(C), 81.8, []); }

  // ---------------------------------------------------------------- the podium and its garden
  const [p0, , , p3, p4] = PODIUM; shop(p4, p0, DECK, [['BRUTORGET', 20, '#e9e8e2'], ['SERVERING', 8, '#e2b45a']]); shop(p3, p4, DECK, []); K.flat('pavers', PODIUM, DECK, '#a39c92');
  // upright slats beside the passage under the flats
  { const L = len(p4, p0); for (let t = L - 3.4; t < L - .2; t += .28) K.beam([[...at(p4, p0, t, .16), ground(at(p4, p0, t, .5))], [...at(p4, p0, t, .16), 81.2]], -.05, .05, -.05, .05, '#1b1f21'); box(p4, p0, 0, L, 0, 1.3, 80.75, 80.95, '#3a4043'); }
  const glassRail = (p: P2[]) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]]; K.pane([...a, DECK + .08], [...b, DECK + .08], [...b, DECK + 1.1], [...a, DECK + 1.1], '#b9d0d2'); K.beam([[...a, DECK + 1.1], [...b, DECK + 1.1]], -.03, .03, -.03, .03, STEEL); const n = Math.ceil(len(a, b) / 1.8); for (let k = 0; k <= n; k++) K.tube([...on(a, b, len(a, b) * k / n), DECK], [...on(a, b, len(a, b) * k / n), DECK + 1.1], .025, STEEL); } }; glassRail([[-109.1, -121.7], at(p3, p4, len(p3, p4), -.25), at(p4, p0, len(p4, p0) - 1, -.25)]);
  const leaf = new Foliage(); let k = 0; for (const [x, n, l, w, t] of [[-104.5, -86.5, 7, 2.4, 1], [-114, -87.6, 7, 2.4, 1], [-122.5, -89, 5, 2.2, 1], [-105, -98, 2.4, 8, 1], [-114.5, -99.5, 6, 3.4, 1], [-106.4, -110.5, 2.2, 7, 1], [-112.4, -108.5, 3, 3, 0]] as number[][]) {
    const q: P2[] = [[x - l / 2, n - w / 2], [x + l / 2, n - w / 2], [x + l / 2, n + w / 2], [x - l / 2, n + w / 2]]; K.block(q, DECK, DECK + .48, 'plain', '#75706a', 'plain', '#5f6f41'); if (t) leaf.tree(x, DECK + .4, -n, 4.4 + rnd(), 1.5, 460, { leaf: ['#7f9a55', '#8aa35c', '#6e8d49'][k++ % 3], clusters: 14, card: .32, low: .3 });
    for (let i = 0; i < 4; i++) leaf.bush(x + (rnd() - .5) * (l - .9), DECK + .45, -(n + (rnd() - .5) * (w - .9)), .55, .75, ['#6d8a48', '#8c9f58', '#9b7f9d'][i % 3]); K.block([[x - .9, n - w / 2 - .75], [x + .9, n - w / 2 - .75], [x + .9, n - w / 2 - .3], [x - .9, n - w / 2 - .3]], DECK + .36, DECK + .46, 'wood', '#a8804f');
  }
  const m = new THREE.Mesh(leaf.geometry(), leafMaterial()); m.castShadow = true; K.group.add(m);

  // ---------------------------------------------------------------- Brutorget 4: brick, four floors of flats over the shops in Fossveien
  const flats = FLOOR.slice(0, 4), side = (a: P2, b: P2, lo: number, deep: number, every: number, first: number, shops: boolean) => {
    const L0 = len(a, b), n = Math.max(1, Math.round(L0 / 4.6)), w = L0 / n, open = (i: number) => (i + first) % every === 0; wall(a, b, lo, TOP4, (g, L, y) => { brick(g, L, TOP4 - lo, '#8d7465'); for (const h of flats) for (let i = 0; i < n; i++) { const x = i * w; if (open(i)) { g.rect(x + .3, y(h) - .1, w - .6, 2.7, STEEL); pane(g, x + .5, y(h) + .05, w - 1, 2.35, 3, .6); } else { pane(g, x + .7, y(h) + .7, 1.25, 1.7); pane(g, x + 2.7, y(h) + .7, 1.25, 1.7); } } if (shops) { g.rect(0, y(81.35), L, .5, '#3f474a'); for (let i = 0; i < n; i++) { const p = at(a, b, (i + .5) * w, .5), f = ground(p) + .35; if (81.2 - f > 1.2) g.win(i * w + .35, y(f), w - .7, 81.2 - f, { frame: '#15191b', cols: 3, rows: 1, glass: '#3b4a4c', bar: '#15191b', lit: .85 }); } } g.rect(0, y(TOP4 - .45), L, .45, STEEL); }, 18);
    if (deep) for (let i = 0; i < n; i++) if (open(i)) for (const [j, h] of flats.entries()) if (h > 82.5 || !inside(...at(a, b, (i + .5) * w, 1), PODIUM)) balcony(a, b, i * w + .2, (i + 1) * w - .2, h, deep, (i + j) % 3 === 0);
  };
  side(f1, f2, 78.5, 0, 9, 1, true); side(f2, f3, 77, 1.2, 4, 1, true); side(f3, f4, 75.5, 0, 9, 1, true); side(f4, f5, 75.5, 1.4, 1, 0, true); side(f5, f6, 75.5, 1.9, 2, 0, true); side(f6, f1, 78.5, 0, 9, 1, false);
  K.flat('plain', BRUTORGET.fossveien, TOP4 - .02, '#83868a'); const M = (t: number, o: number) => at(f5, f6, t, -o); for (const [t, l] of [[14, 5], [42, 5]]) K.block([M(t, 4.5), M(t + l, 4.5), M(t + l, 8), M(t, 8)], TOP4 - .1, TOP4 + 2.2, 'plain', '#cfc6b4', 'plain', '#6d7072'); K.block([on(F, E, 12), on(F, E, 17), at(F, E, 17, -4.4), at(F, E, 12, -4.4)], TOP - .1, TOP + 1.6, 'plain', '#9aa0a0', 'plain', '#6d7072');
}
