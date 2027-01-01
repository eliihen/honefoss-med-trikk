import * as THREE from 'three';
import { frame, type Kit, type P2, type P3 } from './kit';
import { at, toUV, WAY } from './lloydsWay';
import type { Foliage } from './plants';
/** What makes Pipeplassen a place to sit and eat: tables, a kiosk, a boules court, flowering trees in tubs, lamps and strings of light. The plan asks for serving outdoors, greenery and places to stay
 *  (§ 5.2.4), and one sketch by DARK (figure 17 in the change of 2024) shows tables, parasols, blossoming trees and lamps. What stands where is our own. Places in metres east and north. */
export interface Person { x: number; n: number; y: number; dx: number; dn: number; sit?: boolean; walk?: boolean }
/** Tables: place, direction, people on each side, and whether there is a parasol. */
export const TABLES: { at: P2; turn: number; seats: number; parasol?: boolean }[] = [
  ...[39.6, 42.8, 46, 49.2, 52.4].map((n, i) => ({ at: [-122.5 + (n - 37.6) * .076, n] as P2, turn: .08, seats: 1 })),
  ...[38.6, 41.4, 48.8, 51.8].map((n, i) => ({ at: [-118.7, n] as P2, turn: .08, seats: 2, parasol: i % 2 === 1 })),
  { at: [-117.6, 33.6], turn: 1.1, seats: 2, parasol: true }, { at: [-94.6, 33.4], turn: .3, seats: 1 }, { at: [-94.4, 42], turn: .9, seats: 1, parasol: true }, { at: [-99.8, 41.6], turn: .2, seats: 1, parasol: true },
];
export const KIOSK: P2 = [-98.2, 37.4];
/** Boules: middle, length and width; it lies east to west. */
export const COURT = { at: [-108.3, 41] as P2, l: 10, w: 3 };
/** Poles that carry the strings of light. */
export const POLES: P2[] = [[-114.7, 37.4], [-115.6, 46.4], [-102.4, 37.2]];
/** Flowering trees in square tubs that people sit on. */
export const TUBS: P2[] = [[-114.6, 42.6], [-104.5, 33.3], [-93.9, 38], [-89.5, 51.5], [-99.5, 80.3]];
/** Lamps along the way, on the side away from the houses. */
export const LAMPS: P2[] = [[-79.6, 74.4], [-88, 72.6], [-94.6, 78.9], [-101.4, 72.4], [-113.8, 61.9], [-121.8, 60.2]];
export const BENCHES: [number, number, number][] = [[-88.5, 57, 1.35], [-94.2, 47.5, .2], [-108, 44.4, 0], [-96, 72.2, .25]];

export function plaza(K: Kit, top: (x: number, n: number) => number, greenery: Foliage, hooks: P3[]) {
  const people: Person[] = [], lamps: P3[] = [], bulbs: P3[] = []; let seed = 71; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parasol = (F: ReturnType<typeof frame>, z: number, c: string) => { K.tube(F(0, 0, z), F(0, 0, z + 2.7), .035, '#8a6a48'); K.tube(F(0, 0, z + 2.2), F(0, 0, z + 2.72), 1.65, c, .04); };
  TABLES.forEach((t, i) => {
    const F = frame(t.at, [Math.cos(t.turn), Math.sin(t.turn)]), z = top(...t.at), L = t.seats * .6 + .05, sides = [-1, 1];
    K.bx(F, -.38, .38, -L / 2 - .1, L / 2 + .1, z + .71, z + .75, 'wood', '#b98d5c'); for (const v of t.seats > 1 ? [-L / 2 + .1, L / 2 - .1] : [0]) { K.tube(F(0, v, z), F(0, v, z + .71), .035, '#2a2f2e'); K.bx(F, -.28, .28, v - .03, v + .03, z, z + .04, 'plain', '#2a2f2e'); }
    K.tube(F(0, 0, z + .75), F(0, 0, z + .87), .045, '#ffdf9a'); for (let k = 0; k < t.seats * 2; k++) K.tube(F(k % 2 ? .2 : -.2, (k >> 1) * .6 - L / 2 + .33, z + .75), F(k % 2 ? .2 : -.2, (k >> 1) * .6 - L / 2 + .33, z + .765), .11, '#f4f1ea'); bulbs.push(F(0, 0, z + .9));
    for (const s of sides) for (let k = 0; k < t.seats; k++) {
      const v = k * .6 - L / 2 + .33, u = s * .68, B = '#35413c'; K.bx(F, u - .2, u + .2, v - .2, v + .2, z + .42, z + .46, 'wood', '#a87d50'); for (const [a, b] of [[-.17, -.17], [.17, -.17], [.17, .17], [-.17, .17]]) K.tube(F(u + a, v + b, z), F(u + a, v + b, z + .42), .014, B); K.bx(F, u + s * .19 - .015, u + s * .19 + .015, v - .2, v + .2, z + .66, z + .88, 'wood', '#a87d50'); for (const b of [-.18, .18]) K.tube(F(u + s * .19, v + b, z + .42), F(u + s * .19, v + b, z + .88), .012, B);
      if (rnd() < .78) { const p = F(u, v, z), q = F(0, v, z); people.push({ x: p[0], n: p[1], y: z, dx: q[0] - p[0], dn: q[1] - p[1], sit: true }); }
    }
    if (t.parasol) parasol(F, z, ['#efe6d2', '#b5533f', '#3f5f4e'][i % 3]);
  });

  // the kiosk: eight sides, a counter all round and a roof like a hat
  { const [x, n] = KIOSK, z = top(x, n), ring = (r: number): P2[] => Array.from({ length: 8 }, (_, k) => [x + r * Math.cos((k + .5) * Math.PI / 4), n + r * Math.sin((k + .5) * Math.PI / 4)]), a = ring(1.5), b = ring(2.3), c = ring(1.72);
    K.block(a, z - .1, z + 1.05, 'wood', '#2f4a3d', null); K.block(c, z + 1.02, z + 1.1, 'wood', '#c49a66'); K.block(a, z + 2.35, z + 2.7, 'wood', '#2f4a3d', null);
    a.forEach((p, i) => { const q = a[(i + 1) % 8], B = b[i], C = b[(i + 1) % 8]; K.tube([...p, z + 1], [...p, z + 2.4], .05, '#2f4a3d'); K.quad('plain', [...B, z + 2.45], [...C, z + 2.45], [...q, z + 2.85], [...p, z + 2.85], i % 2 ? '#efe6d2' : '#b5533f'); K.tri('plain', [...p, z + 2.85], [...q, z + 2.85], [x, n, z + 3.9], new THREE.Color(i % 2 ? '#3a5a4a' : '#2f4a3d')); });
    K.block(ring(.5), z, z + 1.9, 'wood', '#8a6a48'); K.tube([x, n, z + 3.85], [x, n, z + 4.2], .09, '#d9b25a', .02); lamps.push([x, n, z + 2.3]); for (let k = 0; k < 8; k++) bulbs.push([...b[k], z + 2.4]);
    people.push({ x: x + .9, n: n + .3, y: z, dx: 1, dn: .4 }, { x: x + 2.5, n: n + 1, y: z, dx: -1, dn: -.4 }, { x: x + 3.1, n: n + .1, y: z, dx: -1, dn: 0 }, { x: x - 2.4, n: n - 1.1, y: z, dx: 1, dn: .4 }); }

  // boules: fine gravel in a timber frame, and a game going on
  { const { at: [x, n], l, w } = COURT, F = frame([x, n], [1, 0]), z = Math.max(...[-.5, 0, .5].flatMap(i => [-.5, .5].map(j => top(x + i * l, n + j * w)))) + .03; K.bx(F, -l / 2, l / 2, -w / 2, w / 2, z - .5, z, 'plain', '#cdb994', 'concrete', '#dcc9a4'); for (const s of [-1, 1]) { K.bx(F, -l / 2 - .12, l / 2 + .12, s * w / 2 - .06, s * w / 2 + .06, z - .5, z + .12, 'wood', '#8a6a48'); K.bx(F, s * l / 2 - .06, s * l / 2 + .06, -w / 2, w / 2, z - .5, z + .12, 'wood', '#8a6a48'); }
    for (const [u, v] of [[2.9, .1], [3.3, -.4], [3.5, .5], [2.4, -.2], [3.8, .1]]) K.tube(F(u, v, z), F(u, v, z + .09), .05, '#9aa0a2', .035); K.tube(F(3.2, .12, z), F(3.2, .12, z + .04), .02, '#d8453a');
    for (const [u, v, a, b] of [[-3.9, .1, 1, 0], [-2.9, 2, 1, -.4], [-1.8, -1.9, 1, .4], [4.4, 1.9, -1, -.6], [4.9, -1.9, -1, .7]]) { const p = F(u, v, z); people.push({ x: p[0], n: p[1], y: Math.abs(v) < w / 2 ? z : top(p[0], p[1]), dx: a, dn: b }); } }

  TUBS.forEach(([x, n], i) => { const F = frame([x, n], [1, .15 * (i % 3)]), z = top(x, n); K.bx(F, -1.1, 1.1, -1.1, 1.1, z - .2, z + .42, 'plain', '#6b4a3c', 'plain', '#4a4038'); for (const s of [-1, 1]) { K.bx(F, -1.15, 1.15, s * .95 - .2, s * .95 + .2, z + .42, z + .48, 'wood', '#b98d5c'); K.bx(F, s * .95 - .2, s * .95 + .2, -.75, .75, z + .42, z + .48, 'wood', '#b98d5c'); }
    greenery.tree(x, z + .4, -n, 5.2 + (i % 3) * .5, 2.1, 900, { leaf: ['#e7a9bb', '#f0c3cf', '#dd94ab'][i % 3], bark: '#5a4038', low: .34, clusters: 18, card: .36 }); for (let k = 0; k < 5; k++) greenery.crown(x + .5 * Math.cos(k * 1.26), z + .5, -n + .5 * Math.sin(k * 1.26), .24, .18, .24, 10, .13, ['#7f9a52', '#d9a23c', '#b5536a', '#e9e3d3'][k % 4]);
    const p = F(0, -.98, z); people.push({ x: p[0], n: p[1], y: z, dx: F(0, -2, 0)[0] - p[0], dn: F(0, -2, 0)[1] - p[1], sit: true }); });
  for (const [x, n, a] of BENCHES) { const F = frame([x, n], [Math.cos(a), Math.sin(a)]), z = top(x, n); K.bx(F, -1.5, 1.5, -.3, .3, z + .36, z + .46, 'wood', '#c9a06c'); for (const u of [-1.1, 1.1]) K.bx(F, u - .1, u + .1, -.25, .25, z - .05, z + .36, 'plain', '#b9b2a4'); if (rnd() < .8) { const p = F(-.5, -.05, z), q = F(-.5, -1, z); people.push({ x: p[0], n: p[1], y: z, dx: q[0] - p[0], dn: q[1] - p[1], sit: true }); } }

  // lamps along the way, and strings of light from the brick building over the tables to the corner building
  for (const [x, n] of LAMPS) { const z = top(x, n); K.tube([x, n, z], [x, n, z + .5], .09, '#232a28', .06); K.tube([x, n, z + .5], [x, n, z + 3.9], .045, '#232a28'); K.tube([x, n, z + 3.9], [x, n, z + 4.3], .11, '#ffeec6', .2); K.tube([x, n, z + 4.3], [x, n, z + 4.55], .26, '#232a28', .04); lamps.push([x, n, z + 4.1]); }
  const tops = POLES.map(([x, n]): P3 => { const z = top(x, n); K.tube([x, n, z], [x, n, z + 5], .06, '#232a28', .045); K.tube([x, n, z], [x, n, z + .35], .28, '#6b4a3c', .24); return [x, n, z + 4.95]; }), far: P3[] = [[...at(20, 45.05), 81.4], [...at(25, 45.05), 81.4]] as P3[];
  for (const [a, b] of [[hooks[0], tops[0]], [hooks[1], tops[0]], [hooks[1], tops[1]], [hooks[2], tops[1]], [hooks[3], tops[1]], [tops[0], tops[1]], [tops[0], tops[2]], [tops[1], tops[2]], [tops[2], far[0]], [tops[2], far[1]]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(L / .75), p = (i: number): P3 => { const t = i / k; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - .22 * L * t * (1 - t)]; };
    for (let i = 0; i < k; i++) { K.tube(p(i), p(i + 1), .011, '#2a2c2b'); if (i) { const q = p(i); K.tube([q[0], q[1], q[2] - .13], q, .05, '#ffe9b4', .02); bulbs.push([q[0], q[1], q[2] - .09]); } }
  }
  // people strolling along the way
  for (let i = 20; i < WAY.length - 12; i += 17) { const a = WAY[i], b = WAY[i + 2], s = i % 2 ? 1 : -1, L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = .55 * s, x = a[0] - (b[1] - a[1]) / L * o, n = a[1] + (b[0] - a[0]) / L * o; if (toUV(x, n)[1] > -19) people.push({ x, n, y: top(x, n), dx: (b[0] - a[0]) * s, dn: (b[1] - a[1]) * s, walk: true }); }
  const pools: [number, number, number][] = [...LAMPS.map(([x, n]): [number, number, number] => [x, n, 4.2]), ...TABLES.map((t): [number, number, number] => [...t.at, 1.9]), [...KIOSK, 4.4], [...COURT.at, 4.5], ...POLES.map(([x, n]): [number, number, number] => [x, n, 4])];
  return { people, lamps, bulbs, pools };
}
