import * as THREE from 'three';
import { Bodies, type Look, stand } from '../actors/figure';
import { surface } from './developments';
import { frame, type Kit, type P2, type P3 } from './kit';
import { at, climb, F, HALF, PASSAGE, passageFloor, toUV, wayAt } from './lloydsWay';
import { loft } from './loft';
import { passage } from './passage';
import { plaza } from './plaza';
import type { Foliage } from './plants';
import type { Ground } from './terrain';

// The two squares by Lloyds: Tømmertorget between the gables and the street, and Pipeplassen behind, after Snøhetta's study "Lloyds marked", revision 2 (July 2019):
// plan 0 (page 8), sections (page 13) and the picture on page 21. The plan fits the model within half a metre when its
// gable wall is laid on ours. The hall and the tower round the square are the newer ones in developments.ts, so the
// stair, the green wall and the café are moved a few metres to meet them.

export { at, F };
/** The square lies at kote 76 in the plan; the hall floor, one storey up, is where the outdoor stair ends. */
export const LEVEL = 76.05, FLOOR = 81.2, TERRACE = 77;
export const CHIMNEY: P2 = [-102.7, 61.3];
/** Outline: the houses in the south, the hall, the river terrace, the river, Kulturhuset (standing today) and the penstock. */
export const SQUARE: P2[] = [at(3.9, 51.2), at(3.9, 44.9), at(26.9, 44.9), at(26.9, 23.9), at(61.2, 23.9), at(61.2, 50), [-106, 85.4], [-112, 84.6], [-124, 80.5], [-127, 64], [-127, 35.6], [-120.6, 33], [-117.4, 30], [-107, 27.4]];
/** Low brick mounds in rings round the chimney: radius, first and last angle in degrees from east, half width, height. The study has one more, in the west, where the tables in front of the brick building stand (loftplan.ts). */
export const MOUNDS: [number, number, number, number, number][] = [[11.1, 48, 86, 1.7, .75], [19.8, 3, 41, 1.6, .85], [11.6, 166, 236, 1.8, .95], [11.4, 238, 316, 1.7, .8], [11.4, 334, 373, 1.6, .7], [18.6, 322, 347, 1.4, .7]];
/** The outdoor stair: along the hall from the square to the landing by the tower. */
export const STAIR = { u0: 46, u1: 58, u2: 61.2, v0: 24, v1: 32.5, steps: 30 };
/** The broad steps from the square up to the river terrace. They start a little way from the tower, so that the way out of the passage stays free. */
export const BROAD = { u0: 59.4, u1: 61.25, v0: 37.8, v1: 49.9 };
/** Trees, with height and width. The five by the river blossom, like those in DARK's sketch (figure 17 in the change of 2024). */
export const TREES: [number, number, number, number][] = [[-82.5, 71.5, 9.5, 3.6], [-86.5, 77, 8.2, 3], [-91.5, 73.5, 8.8, 3.2], [-97, 79, 7.6, 2.7], [-101.5, 82, 6.8, 2.4], [-84, 52.5, 9.6, 3.8], [-118.8, 58.5, 7.4, 2.7], [-119, 45, 8.6, 3.2], [-108.5, 34, 8.2, 3.1], [-100, 33.5, 7.2, 2.6]];

export const mound = (x: number, n: number) => {
  const dx = x - CHIMNEY[0], dn = n - CHIMNEY[1], r = Math.hypot(dx, dn), a = (Math.atan2(dn, dx) * 180 / Math.PI + 360) % 360;
  let h = 4.2 * Math.exp(-Math.max(0, r - 1.75) / 1.25);          // the foot of the chimney flares out like a trumpet
  for (const [R, a0, a1, w, t] of MOUNDS) {
    const m = (a0 + a1) / 2, half = (a1 - a0) / 2; let d = Math.abs(a - m) % 360; if (d > 180) d = 360 - d;
    const along = d / half, across = Math.abs(r - R) / (w * Math.sqrt(Math.max(.02, 1 - along * along)));
    if (along < 1 && across < 1) h += t * Math.sqrt(1 - along * along) * Math.cos(across * Math.PI / 2) ** 2;
  }
  return n > 58 && h > 0 ? h * Math.max(0, Math.min(1, (wayAt(x, n).d - HALF - .2) / 1.4)) : h;      // the way past Lloyds stays level
};
/** Paving without mounds: level where the factory stood, and up with the ground towards Øya. */
export type Height = (x: number, n: number) => number;
const over = (g: number, level: number) => Math.max(g, level) + Math.max(0, .4 - Math.abs(g - level)) ** 2 / 1.6;
export const paving = (h: Height, x: number, n: number) => Math.max(over(h(x, n) + .18, LEVEL), climb(x, n));

/** Tømmertorget in (u, v): along the gables, the river wall in the north and the street. */
export const TORG: P2[] = [[12.5, -.25], [12.5, -1.7], [40.9, -11.9], [70.4, -22.4], [71.2, -21.6], [74.6, -11.6], [77.9, -.25]];
/** Beds of meadow grass in the timber deck, in (u, v). */
export const BEDS: P2[][] = [[[20, -2.9], [31.5, -3.4], [34, -8], [26, -5.4]], [[36, -3.6], [45.5, -3.2], [49.5, -8.6], [44.5, -11], [38.5, -9.4]], [[53, -4.4], [59.5, -4], [60.5, -8.8], [55.2, -10.4]], [[47.5, -13], [53, -12], [60.4, -11.8], [62.3, -13.8], [62.3, -17.6], [58, -16.4]]];
/** The deck lies at kote 76 in the plan. By the colonnade it rises a metre, to the terrace under the hall. */
export const decking = (h: Height, u: number, v: number) => { const t = Math.max(0, Math.min(1, (u - 48) / 13)), f = Math.max(0, Math.min(1, (16 + v) / 9)); return over(h(...at(u, v)) + .14, 76.15 + .85 * t * t * (3 - 2 * t) * f); };

/** The part of a polygon inside a convex, counterclockwise cell. */
function clip(poly: P2[], cell: P2[]) {
  let p = poly;
  for (let i = 0; i < cell.length && p.length; i++) {
    const a = cell[i], b = cell[(i + 1) % cell.length], side = (q: P2) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), out: P2[] = [];
    p.forEach((q, k) => { const o = p[(k + p.length - 1) % p.length], s = side(q), t = side(o); if ((s >= 0) !== (t >= 0)) { const f = t / (t - s); out.push([o[0] + (q[0] - o[0]) * f, o[1] + (q[1] - o[1]) * f]); } if (s >= 0) out.push(q); });
    p = out;
  }
  return p;
}
const area = (p: P2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);
const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };

/** Café table with four chairs, and a parasol if wanted. */
function cafe(K: Kit, x: number, n: number, z: number, parasol = true) {
  const box = (dx: number, dn: number, r: number, h0: number, h1: number, c: string, top: string | null = 'plain') => K.bx(frame([x + dx, n + dn], [1, 0]), -r, r, -r, r, z + h0, z + h1, 'plain', c, top);
  K.tube([x, n, z], [x, n, z + .74], .04, '#d8d8d4'); box(0, 0, .4, .72, .76, '#f2f2ee');
  for (const [dx, dn] of [[.8, 0], [-.8, 0], [0, .8], [0, -.8]]) { box(dx, dn, .21, .4, .46, '#f4f4f0'); K.tube([x + dx, n + dn, z], [x + dx, n + dn, z + .4], .03, '#d8d8d4'); const o = 1.24; K.beam([[x + dx * o - dn * .27, n + dn * o - dx * .27, z + .44], [x + dx * o + dn * .27, n + dn * o + dx * .27, z + .44]], -.02, .02, 0, .36, '#f4f4f0'); }
  if (parasol) { K.tube([x, n, z], [x, n, z + 2.6], .035, '#e8e8e4'); K.tube([x, n, z + 2.15], [x, n, z + 2.65], 1.7, '#f6f4ee', .03); }
}

function pipeplassen(K: Kit, G: Ground, greenery: Foliage): Spot[] {
  const h = (x: number, n: number) => G.h(x, -n), flat = (x: number, n: number) => paving(h, x, n), top = (x: number, n: number) => flat(x, n) + mound(x, n);
  let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const [cx, cn] = CHIMNEY, SEG = 180, dir = (s: number, r: number): P2 => [cx + Math.cos(s * 2 * Math.PI / SEG) * r, cn + Math.sin(s * 2 * Math.PI / SEG) * r];

  // ---- the ground: brick laid in rings round the chimney and over the mounds, breaking up into large concrete fields
  const rings = [1.6, 1.85, 2.15, 2.5, 2.95, 3.5, 4.2, 5, 6, 7]; while (rings.at(-1)! < 22.9) rings.push(rings.at(-1)! + .7); while (rings.at(-1)! < 52) rings.push(rings.at(-1)! + 1.5);
  const FIELD = ['#b9b2a8', '#a8a198', '#c6beb3', '#b0aaa1', '#9f9990'].map(c => new THREE.Color(c)), KLINKER = ['#c4a284', '#b99679', '#cbad90', '#b08d73'].map(c => new THREE.Color(c)), RED = new THREE.Color('#a87560');
  const normal = ([x, n]: P2): P3 => { const e = .12, a = (top(x + e, n) - top(x - e, n)) / (2 * e), b = (top(x, n + e) - top(x, n - e)) / (2 * e), L = Math.hypot(a, b, 1); return [-a / L, -b / L, 1 / L]; };
  const known = new Map<string, { v: P3; N: P3 }>(), corner = (q: P2) => { const k = q.join(); let c = known.get(k); if (!c) known.set(k, c = { v: [q[0], q[1], top(...q)], N: normal(q) }); return c; };      // cells share their corners
  for (let i = 0; i + 1 < rings.length; i++) {
    const r0 = rings[i], r1 = rings[i + 1], field = Math.floor((i - rings.findIndex(r => r > 22.9)) / 6);
    let strip = 0;
    for (let s = 0; s < SEG; s++) {
      if (!(s % 2)) strip = rnd();
      const cell: P2[] = [dir(s, r0), dir(s, r1), dir(s + 1, r1), dir(s + 1, r0)], near = cell.map(p => inside(...p, SQUARE)); let p = cell;
      if (near.some(b => !b)) { p = clip(SQUARE, cell); if (p.length < 3 || area(p) < .002) continue; }
      const brick = strip > (r0 - 15.5) / 7.4, c = brick ? pick(KLINKER).clone().lerp(RED, Math.max(0, Math.min(1, (8 - r0) / 5))) : FIELD[(field * 2 + 7 + Math.floor((s + field * 11) / 22) * 3) % FIELD.length];
      const P = p.map(corner), v = P.map(c => c.v), N = P.map(c => c.N), foot = p === cell && r1 <= 7, len = (r: number) => (r + 4.2 * (1 - Math.exp(-(r - 1.6) / 1.25))) / 2, uv: P2[] = foot ? [[s / 15, len(r0)], [s / 15, len(r1)], [(s + 1) / 15, len(r1)], [(s + 1) / 15, len(r0)]] : p.map(q => [q[0] / 2, q[1] / 2]);
      for (const [a, b, d] of p === cell ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), [])) K.tri(brick ? 'brick' : 'plain', v[a], v[b], v[d], c, [uv[a], uv[b], uv[d]], [N[a], N[b], N[d]]);
    }
  }
  // where the paving stands above the ground there is a wall under its edge
  SQUARE.forEach((a, i) => { const b = SQUARE[(i + 1) % SQUARE.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(L / 1.5), p = (j: number): P2 => [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k];
    for (let j = 0; j < k; j++) { const q = p(j), r = p(j + 1); K.quad('plain', [...q, Math.min(h(...q), flat(...q)) - .6], [...r, Math.min(h(...r), flat(...r)) - .6], [...r, flat(...r) + .02], [...q, flat(...q) + .02], '#8f8b84'); } });
  const railing = (a: P2, b: P2) => { const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2), p: P3[] = []; for (let i = 0; i <= k; i++) { const x = a[0] + (b[0] - a[0]) * i / k, n = a[1] + (b[1] - a[1]) * i / k; p.push([x, n, flat(x, n)]); } K.rail(p, 1.1, 2, '#34383a'); };
  railing([-93.3, 81.6], [-105.8, 85.1]); railing([-105.8, 85.1], [-111.8, 84.3]); railing([-116.9, 30.2], [-107, 27.8]); railing([-107, 27.8], at(4.2, 51.1));

  // ---- the river terrace beside the tower: three broad steps up from the square, brick down to the rocks, railings
  for (let i = 0; i < 6; i++) K.bx(F, BROAD.u0 + i * .3, BROAD.u1, BROAD.v0, BROAD.v1, LEVEL - .1, LEVEL + (TERRACE - LEVEL) * (i + 1) / 6, 'plain', '#cbbfac', 'plain', '#d5cab8');
  K.bx(F, 61.05, 61.3, 35.7, BROAD.v0, LEVEL - .2, TERRACE + .06, 'brick', '#7f4331', 'plain', '#cbbfac'); K.rail([F(61.17, 35.9, TERRACE + .06), F(61.17, BROAD.v0, TERRACE + .06)], 1.05, 1.6, '#34383a');
  { const a = at(78, 50), b = at(61.2, 50), L = 16.8; K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, 68.8], [L, 68.8], [L, TERRACE], [0, TERRACE]], g => { g.brick('#7f4331'); g.rect(0, TERRACE - .45 - 68.8, L, .45, '#6a382a'); }, 14); }
  K.rail([F(77.8, 35.9, TERRACE), F(77.8, 49.8, TERRACE), F(61.4, 49.8, TERRACE)], 1.1, 1.8, '#34383a');

  // ---- the ends of the houses that the factory hid: a brick wall in the south, a low link between the old range and the hall
  { const a = at(3.76, 51.4), b = at(3.76, 44.9), L = 6.5; K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, 74], [L, 74], [L, 81.35], [0, 81.85]], (g, h0) => { g.brick('#b46b5a'); g.win(1, 77.2 - h0, 1.5, 2.2, { arch: .25, cols: 3, rows: 4 }); g.win(3.8, 77.2 - h0, 1.5, 2.2, { arch: .25, cols: 3, rows: 4 }); }, 16); }
  K.bx(F, 3.76, 26.95, 19.6, 26.1, 74, 82.6, 'plain', '#51453f', 'plain', '#4a4b4e');

  // a plinth along the corner building, where its walls meet the paving
  K.bx(F, 1.9, 27.12, 44.9, 45.12, LEVEL - .3, 76.72, 'plain', '#8f8a82'); K.bx(F, 26.9, 27.12, 26, 45.12, LEVEL - .3, 76.72, 'plain', '#8f8a82');

  // ---- the green wall: planting that leans from the roof of the hall down over a glazed café, on a concrete edge that falls towards the stair
  const { u0, u1, u2, v0, v1, steps } = STAIR, GU = 27, B0: P3 = [GU, 27.7, 81.1], B1: P3 = [u0, 26.4, 76.4], T0: P3 = [GU, 24.55, 89.5], T1: P3 = [u1, 24.55, 89.5];
  const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], leaf = (s: number, t: number) => mix(mix(B0, B1, s), mix(T0, T1, s), t), W = (p: P3) => F(...p), CON = '#cfcac0';
  for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) K.quad('plain', W(leaf((i + 1) / 16, j / 8)), W(leaf(i / 16, j / 8)), W(leaf(i / 16, (j + 1) / 8)), W(leaf((i + 1) / 16, (j + 1) / 8)), ['#3d5630', '#48633a', '#35502c'][(i * 5 + j * 3) % 3]);
  for (let i = 0; i < 330; i++) { const p = W(leaf(rnd() * .98 + .01, rnd() * .95 + .02)), r = .45 + rnd() * .5; greenery.crown(p[0] - .12, p[2], -p[1], r, r * .85, r, 17, .24, rnd() < .1 ? pick(['#b5443c', '#c9694a', '#c98a9c']) : pick(['#4f7336', '#658a41', '#3f6533', '#86a04c', '#56803e', '#7a8f45']), .4); }
  K.beam([W(B0), W(B1)], -.3, .3, -.45, .12, CON); K.beam([W(B1), W(T1)], -.22, .22, -.3, .12, CON);
  K.quad('plain', W(B1), W([u0, v0, B1[2]]), W([u1, v0, T1[2]]), W(T1), CON); K.quad('plain', W(B0), W(B1), W([u0, v0, B1[2]]), W([GU, v0, B0[2]]), '#e4e0d8'); K.tri('plain', W(B0), W(T0), W([GU, v0, B0[2]]), new THREE.Color(CON));
  { const a = at(u0, v0 + .1), b = at(GU, v0 + .1), L = u0 - GU, H = FLOOR - LEVEL; K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, LEVEL], [L, LEVEL], [L, FLOOR], [0, FLOOR]], g => { g.rect(0, 0, L, H, '#39474e'); for (let k = 0; k < 8; k++) g.rect(0, H * k / 8, L, H / 8 + .02, `rgba(178,200,214,${k * .03})`); g.e.fillStyle = '#efcf98'; g.e.fillRect(0, .2, L, H - .4); g.e.fillStyle = '#000';
      for (let x = 0; x <= L; x += 1.9) { g.rect(x - .05, 0, .1, H, '#22272a'); g.e.fillRect(x - .05, 0, .1, H); } g.rect(0, 2.5, L, .08, '#22272a'); g.rect(0, 0, L, .12, '#22272a'); for (const x of [5.7, 13.3]) { g.rect(x + .1, .1, 1.7, 2.35, '#54666f'); g.rect(x + .92, .1, .06, 2.35, '#22272a'); } }, 16); }
  for (const [u, v] of [[29.6, 31], [32.8, 33.6], [35.6, 30.6], [38.8, 33.2], [41.6, 30.2], [43.6, 34.4]]) { const [x, n] = at(u, v); cafe(K, x, n, flat(x, n), true); }
  const eating = ([[29.6, 31], [32.8, 33.6], [35.6, 30.6], [38.8, 33.2], [41.6, 30.2], [43.6, 34.4]] as P2[]).flatMap(([u, v], i) => guests(...at(u, v), flat(...at(u, v)), i));

  // ---- the outdoor stair up to the first floor, with a landing between the hall and the tower and doors to both
  const rise = (FLOOR - LEVEL) / steps, mid = 1.2, tread = (u1 - u0 - mid) / steps, STONE = '#cfc0a8';
  for (let i = 0; i < steps; i++) { const u = u0 + i * tread + (i >= steps / 2 ? mid : 0); K.bx(F, u, u + tread + (i === steps / 2 - 1 ? mid : 0) + .01, v0, v1, LEVEL - .1, LEVEL + rise * (i + 1), 'plain', '#b9ab94', 'plain', STONE); }
  K.bx(F, u1, u2, v0, v1 + .4, FLOOR - .45, FLOOR, 'plain', '#c2bdb3', 'plain', STONE); K.flat('plain', [at(u1, v0), at(u2, v0), at(u2, v1 + .4), at(u1, v1 + .4)], FLOOR - .46, '#e9e8e2'); K.bx(F, u1 - .2, u1, v1, v1 + .41, LEVEL - .1, FLOOR - .05, 'plain', CON);   // the passage goes under the landing
  const half = u0 + steps / 2 * tread, slope = (v: number): P3[] => [F(u0, v, LEVEL + rise), F(half, v, (LEVEL + FLOOR) / 2), F(half + mid, v, (LEVEL + FLOOR) / 2), F(u1, v, FLOOR)], pair = slope(v1 + .2);
  for (const q of [pair.slice(0, 2), pair.slice(1, 3), pair.slice(2)]) K.beam(q, -.2, .2, -1.2, .35, CON);
  for (const [i, j] of [[0, half], [1, u1]]) K.bx(F, i ? half : u0, j, v1, v1 + .4, LEVEL - .1, i ? (LEVEL + FLOOR) / 2 - .9 : LEVEL + .2, 'plain', CON);
  { const a = at(u1, v1 + .41), b = at(u0, v1 + .41), L = u1 - u0; K.wall(a, [b[0] - a[0], b[1] - a[1]], [[0, LEVEL - .1], [L, LEVEL - .1], [L, LEVEL + rise], [L - (half - u0), (LEVEL + FLOOR) / 2], [L - (half + mid - u0), (LEVEL + FLOOR) / 2], [0, FLOOR]], g => { g.rect(0, 0, L, 6, CON); g.stain(0, 0, L, 6, .05); for (let x = 2.4; x < L; x += 2.4) g.rect(x, 0, .03, 6, '#a9a499'); }, 14); }
  K.rail(slope((v0 + v1) / 2 + 1), 1, 1.8, '#4a4d4e'); K.rail([F(u1, v1 + .25, FLOOR), F(u2 - .1, v1 + .25, FLOOR)], 1.1, 1.6, '#34383a');
  const portal = (a: P2, b: P2) => { const p = at(...a), q = at(...b), L = Math.hypot(q[0] - p[0], q[1] - p[1]); K.wall(p, [q[0] - p[0], q[1] - p[1]], [[0, FLOOR], [L, FLOOR], [L, FLOOR + 2.9], [0, FLOOR + 2.9]], g => { g.rect(0, 0, L, 2.9, '#2a2522'); for (const k of [0, 1]) g.win(.14 + k * (L - .14) / 2, .06, (L - .14) / 2 - .14, 2.6, { frame: 'none', cols: 1, rows: 1, glass: '#4b5a62', lit: 1 }); }, 24, .5, '#2a2522'); };
  portal([60.9, 24.6], [58.5, 24.6]); portal([60.7, 30.2], [60.7, 27]);

  // ---- trees in round openings
  TREES.forEach(([x, n, t, r], i) => { const y = top(x, n); const pit = (k: number): P3 => { const a = x + .85 * Math.cos(k * Math.PI / 6), b = n + .85 * Math.sin(k * Math.PI / 6); return [a, b, top(a, b) + .04]; }; for (let k = 0; k < 12; k++) K.tri('plain', [x, n, y + .05], pit(k), pit(k + 1), new THREE.Color('#4a4038')); greenery.tree(x, y, -n, t, r, 900, { leaf: i < 5 ? ['#e7a9bb', '#f0c3cf', '#dd94ab'][i % 3] : ['#7f9a52', '#8aa65a', '#728d4a'][i % 3], low: .3, clusters: 22, card: .42 }); });
  return eating.concat(([[-90, 55, 4], [-81, 60, 3], [-86, 67, 4], [-94, 66, 2], [-98.5, 46.5, 3], [-77.5, 56, 3], [-113, 53, 2], [-89.5, 79.8, 2]] as const).flatMap(([x, n, k]) => talk(x, n, k, top)));
}

type Spot = [x: number, y: number, n: number, face: number, how?: 'sit' | 'walk'];
/** Somebody at every other chair of a table with four. */
const guests = (x: number, n: number, y: number, k: number): Spot[] => [[.72, 0], [-.72, 0], [0, .72], [0, -.72]].filter((_, i) => (i + k) % 4 < 2 + k % 2).map(([a, b]) => [x + a, y, n + b, Math.atan2(-a, b), 'sit']);
/** k people standing in a ring, facing each other. */
const talk = (x: number, n: number, k: number, top: Height): Spot[] => Array.from({ length: k }, (_, i) => { const a = i / k * 6.283 + x, p: P2 = [x + Math.cos(a) * .75, n + Math.sin(a) * .75]; return [p[0], top(...p), p[1], Math.atan2(-Math.cos(a), Math.sin(a))]; });

/** The pavement where the way starts, by the end of Hønefoss bru. */
const STREET = 75.87;
/** Tømmertorget: a level timber deck from the gables to the street, with beds of meadow grass, birches, benches and a café by the colonnade. */
function tommertorget(K: Kit, G: Ground, greenery: Foliage): Spot[] {
  const h = (x: number, n: number) => G.h(x, -n), y = (u: number, v: number) => decking(h, u, v), P = (u: number, v: number, dy = 0): P3 => F(u, v, y(u, v) + dy);
  let seed = 53; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Covers a polygon in (u, v) in squares of a metre; the boards run at an angle to the gables. */
  const lay = (poly: P2[], kind: string, color: string, dy: number, turn = 0) => {
    const C = new THREE.Color(color), us = poly.map(p => p[0]), vs = poly.map(p => p[1]), c = Math.cos(turn) / 2, s = Math.sin(turn) / 2;
    for (let u = Math.floor(Math.min(...us)); u < Math.max(...us); u++) for (let v = Math.floor(Math.min(...vs)); v < Math.max(...vs); v++) {
      const p = clip(poly, [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]]); if (p.length < 3 || area(p) < .002) continue;
      for (const t of THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), [])) { const [a, b, d] = t.map(i => p[i]), uv = (q: P2): P2 => [q[0] * c + q[1] * s, q[1] * c - q[0] * s]; K.tri(kind, P(...a, dy), P(...b, dy), P(...d, dy), C, [uv(a), uv(b), uv(d)]); }
    }
  };
  // the boards change direction from field to field
  const torg = area(TORG) > 0 ? TORG : [...TORG].reverse(), cuts: [number, number][] = [[10, 10], [22, 36], [35, 47], [50, 56], [62, 60], [80, 80]], turns = [0, .75, Math.PI / 2, -.6, .15], WOOD = ['#b9a88e', '#b1a085', '#bfae94', '#ad9c82', '#b9a88e'];
  turns.forEach((t, i) => lay(clip(torg, [[cuts[i][0], 0], [cuts[i][1], -24], [cuts[i + 1][1], -24], [cuts[i + 1][0], 0]]), 'wood', WOOD[i], 0, t));
  // the edge: concrete down to the rocks on the river side, two timber steps where the street lies lower
  const edge = (i: number) => { const a = TORG[i], b = TORG[i + 1], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4); return Array.from({ length: k + 1 }, (_, j): P2 => [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); };
  for (let i = 0; i + 1 < TORG.length; i++) {
    const q = edge(i), street = i === 1 || i === 2;
    for (let j = 0; j + 1 < q.length; j++) { const lo = (p: P2) => Math.min(h(...at(...p)), y(...p)) - .7; K.quad('plain', F(...q[j], lo(q[j])), F(...q[j + 1], lo(q[j + 1])), P(...q[j + 1], .03), P(...q[j], .03), street ? '#a39682' : '#a19d95'); }
    if (street) for (const [o, d] of [[.38, .2], [.76, .4]]) K.beam(q.map(p => P(...p, -d)), o - .38, o, -.5, 0, '#a5967c');
    else if (i > 2) { K.beam(q.map(p => P(...p)), -.18, .18, -.3, .1, '#b9b5ac'); K.rail(q.map(p => P(...p, .1)), 1.05, 1.8, '#34383a'); }
  }
  // where the way past Lloyds comes up from the street there is a ramp instead of the steps
  { const a: P2 = [62.9, -19.73], b: P2 = [67.3, -21.3], out: P2 = [-.335, -.942], go = 3.3, p = (i: number, j: number): P3 => { const q: P2 = [a[0] + (b[0] - a[0]) * i + out[0] * j * go, a[1] + (b[1] - a[1]) * i + out[1] * j * go], e: P2 = [a[0] + (b[0] - a[0]) * i, a[1] + (b[1] - a[1]) * i], hi = y(...e) + .035; return F(q[0], q[1], hi + (STREET - hi) * j); };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K.quad('cobbles', p((i + 1) / 4, j / 4), p(i / 4, j / 4), p(i / 4, (j + 1) / 4), p((i + 1) / 4, (j + 1) / 4), '#e3dccd'); for (const i of [0, 1]) for (let j = 0; j < 4; j++) { const q = p(i, j / 4), r = p(i, (j + 1) / 4); K.quad('plain', q, r, [r[0], r[1], STREET - .5], [q[0], q[1], STREET - .5], '#a19d95'); } }
  // level ground in the gap between the deck and the new pavement on the bridge
  { const p = (s: number, v: number): P2 => [-30.6 + .399 * s + .917 * v, 45.3 + .917 * s - .399 * v]; K.block([p(30, -6.8), p(30, -5.4), p(41.4, -5.4), p(41.4, -6.5)], 74.6, STREET - .07, 'plain', '#a19d95', 'pavers', '#aaa398'); K.block([p(37.5, -6.7), p(37.5, -5.5), p(41.4, -5.5), p(41.4, -6.5)], 74.6, STREET + .16, 'plain', '#a19d95', 'pavers', '#aaa398'); }
  // paving between the deck and the bridge pavement, on the ground as it is
  surface(K, G, [at(12.5, -2.4), at(40.9, -12.6), at(69.5, -22.4), [-17.4, 82.1], [-40.4, 28.8]], '#aaa398', 'pavers', .08);
  for (const b of BEDS) {
    const bed = area(b) > 0 ? b : [...b].reverse(); lay(bed, 'plain', '#6f8148', .05); const us = b.map(p => p[0]), vs = b.map(p => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    bed.forEach((p, i) => { const q = bed[(i + 1) % bed.length]; K.beam([P(...p), P(...q)], -.05, .05, -.1, .09, '#6b6558'); });
    for (let i = 0; i < (u1 - u0) * (v1 - v0) * 3; i++) { const u = u0 + rnd() * (u1 - u0), v = v0 + rnd() * (v1 - v0); if (!inside(u, v, bed)) continue; const [x, n, z] = P(u, v); greenery.bush(x, z, -n, .16 + rnd() * .16, .35 + rnd() * .4, ['#a7ad6a', '#8ea05a', '#bcb07a', '#7f9450', '#9a8f7e'][i % 5], .4); }
  }
  for (const [u, v, t] of [[28, -5, 7.5], [40.5, -7.4, 8.8], [46, -5.8, 7.8], [56.5, -7.4, 8.4], [52.5, -13.6, 8], [60, -14.2, 9]]) { const [x, n, z] = P(u, v); greenery.tree(x, z, -n, t, 2.1, 600, { leaf: '#9bb36a', bark: '#e6e2d8', clusters: 12, card: .45 }); }
  for (const [u, v, a, l] of [[25, -2.4, 0, 2.6], [41, -2.8, 0, 2.6], [51.4, -7.4, 1.05, 2.4], [56, -3.6, 0, 2.8], [57, -11, 0, 2.8], [35.4, -6.6, 1.1, 2.2], [71.7, -15.6, 1.45, 2.6]]) { const [x, n, z] = P(u, v), D = frame([x, n], [.0784 * Math.cos(a) + .9969 * Math.sin(a), .9969 * Math.cos(a) - .0784 * Math.sin(a)]); K.bx(D, -l / 2, l / 2, -.35, .35, z - .05, z + .46, 'plain', '#d9d2c2', 'wood', '#c9b48f'); }
  const seats: P2[] = [[63.4, -3.2], [67.3, -3], [66.5, -6.7], [75.8, -3.4], [63, -7]]; seats.forEach(([u, v], i) => { const [x, n, z] = P(u, v); cafe(K, x, n, z, i !== 3); });
  const near = at(0, 0), top = (x: number, n: number) => { const a = x - near[0], b = n - near[1]; return y(.0784 * a + .9969 * b, -.9969 * a + .0784 * b); };
  return seats.flatMap(([u, v], i) => guests(...at(u, v), y(u, v), i + 1)).concat(([[20, -1.6, 2], [30.5, -1.8, 2], [35.2, -9, 2], [48.4, -4, 3], [51, -10.2, 2], [60.4, -2.4, 2], [64.5, -11.5, 2], [73.6, -9.4, 2], [70.9, -19.4, 2]] as const).flatMap(([u, v, k]) => talk(...at(u, v), k, top)));
}

/** Warm light on the ground under the lamps, one soft round spot each (place and radius). Shown at night only: the caller sets the opacity. */
function pool(top: Height, spots: [number, number, number][]) {
  const pos: number[] = [], uv: number[] = [], N = 4; for (const [x, n, r] of spots) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const s = (i + a) / N, t = (j + b) / N, X = x + (s * 2 - 1) * r, M = n + (t * 2 - 1) * r; pos.push(X, top(X, M) + .09, -M); uv.push(s, t); }
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d')!, g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,196,120,.5)'); g.addColorStop(.5, 'rgba(255,180,100,.2)'); g.addColorStop(1, 'rgba(255,170,90,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#ffb070', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.renderOrder = 5; m.visible = false; return m;
}
/** Level of what one walks on along the way, from the deck through the passage to Pipeplassen. */
export const walk = (h: Height) => (x: number, n: number) => { const [u, v] = toUV(x, n); return v < 0 ? decking(h, u, v) : v < 8.5 ? TERRACE : u > 57.8 && v < 35.6 && inside(u, v, PASSAGE) ? passageFloor(v) : u > 61.2 && v < 50 ? TERRACE : inside(u, v, [[BROAD.u0, BROAD.v0], [BROAD.u1, BROAD.v0], [BROAD.u1, BROAD.v1], [BROAD.u0, BROAD.v1]]) ? LEVEL + (TERRACE - LEVEL) * Math.min(6, Math.floor((u - BROAD.u0) / .3) + 1) / 6 : paving(h, x, n) + mound(x, n); };
/** Level of the squares, the terrace and the passage, or null outside them: where the camera stands while the new Lloyds is shown. */
export const onLloyds = (G: Pick<Ground, 'h'>, x: number, n: number) => { if (x < -128 || x > -15 || n < 20 || n > 102) return null; const [u, v] = toUV(x, n); return inside(x, n, SQUARE) || inside(u, v, TORG) || (u > 61.2 && u < 78 && v >= 0 && v < 50) || inside(u, v, PASSAGE) ? walk((a, b) => G.h(a, -b))(x, n) : null; };
/** Both squares, the passage between them, the brick building, and the people there. Returns where lamps and small bulbs shine. */
export function lloydsSquares(K: Kit, G: Ground, greenery: Foliage) {
  const h: Height = (x, n) => G.h(x, -n), top = walk(h), way = passage(K, clip, top), house = loft(K, (x, n) => inside(x, n, SQUARE) ? paving(h, x, n) : h(x, n), greenery), life = plaza(K, top, greenery, house.hooks);
  const spots: Spot[] = [...pipeplassen(K, G, greenery), ...tommertorget(K, G, greenery), ...[...house.sit, ...life.people].map((p): Spot => [p.x, p.y, p.n, Math.atan2(p.dx, -p.dn), p.sit ? 'sit' : 'walk' in p && p.walk ? 'walk' : undefined])], crowd = new Bodies(new THREE.MeshLambertMaterial({ vertexColors: true }), spots.length);
  let seed = 17; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a: string[]) => a[Math.floor(rnd() * a.length)];
  spots.forEach(([x, y, n, face, how], i) => {
    const l: Look = { shirt: pick(['#b5483f', '#3d6a94', '#e0d7c4', '#4d7a57', '#d9a23c', '#34383f', '#8b6aa0', '#d8dfe3']), shorts: pick(['#2d3442', '#51565c', '#7a6a55', '#22262c']), socks: '', skin: pick(['#ecc3a5', '#e2b08c', '#b98058', '#8a5a3c']), hair: pick(['#6b4a2e', '#d3b06c', '#2a211c', '#8d8a85']), track: true };
    l.socks = l.shorts; l.hands = l.skin; crowd.dress(i, l); const o = stand(); if (how === 'sit') { o.y = -.38; o.leg = [1.5, 1.45]; o.knee = [1.45, 1.4]; o.arm = rnd() < .5 ? [.7, .5] : [1, .2]; o.elbow = [1.1, .9]; } else if (how === 'walk') { o.leg = [.38, -.32]; o.knee = [.1, .35]; o.arm = [-.3, .35]; o.y = -.03; } else if (rnd() < .4) { o.arm = [1, .3]; o.elbow = [1.6, .5]; } crowd.place(i, x, y, -n, face, o);
  });
  crowd.touch(); K.group.add(crowd.group);
  const shops = [2.2, 6.7, 11.1, 15.6].map((u): P2 => { const a = house.front(u, -1.6, 0); return [a[0], a[1]]; }), pools: [number, number, number][] = [...way.lamps.map((p): [number, number, number] => [p[0], p[1], 3]), ...life.pools, ...shops.map(([x, n]): [number, number, number] => [x, n, 3.2])];
  const light = pool(top, pools); K.group.add(light);
  return { lamps: [...house.lamps, ...life.lamps], bulbs: [...house.bulbs, ...life.bulbs], pools: light };
}
