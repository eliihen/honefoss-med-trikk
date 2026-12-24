import { keyed } from './gags'; import { cruise } from './pranks';
/** The horns on the Gjermundbu helmet. Two enthusiasts with a crane lorry that is far too small put horns on it, nearly tip over, and flee into the woods when the archaeologist comes: Vikings had no horns on their helmets.
 *  Timing only, no rendering here. The stage is the helmet's: metres, x to its left, z ahead of it (towards the town), y up from the ground under its middle. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export type XZ = [x: number, z: number]; export type XYZ = [x: number, y: number, z: number];
export interface Way { L: number; at(s: number): { x: number; z: number; dx: number; dz: number } }
/** A smooth line through points, measured in metres. */
export function way(p: XZ[], closed = false): Way {
  const n = p.length, q: XZ[] = [], s = [0], P = (i: number) => closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]; for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as XZ); } q.push(closed ? p[0] : p[n - 1]);
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const L = s[s.length - 1];
  const spot = (d: number): XZ => { d = closed ? d - Math.floor(d / L) * L : Math.min(L, Math.max(0, d)); let a = 0, b = s.length - 1; while (b - a > 1) { const m = a + b >> 1; if (s[m] <= d) a = m; else b = m; } const k = (d - s[a]) / (s[b] - s[a] || 1); return [q[a][0] + (q[b][0] - q[a][0]) * k, q[a][1] + (q[b][1] - q[a][1]) * k]; };
  return { L, at(d) { const [x, z] = spot(d), a = spot(d - .8), b = spot(d + .8), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l }; } };
}
/** Round through the woods behind the helmet and back to where they park. */
export const PARK: XZ = [0, -18.5], ROUTE = way([PARK, [11, -18.8], [20, -25.5], [25.2, -37], [25.5, -48], [23.5, -58.5], [13.5, -65], [0, -63], [-12.5, -61.6], [-25, -57], [-33, -46], [-29.5, -33], [-23, -23.5], [-11, -18.3]], true);
/** Trees in the way of the lorry and its crane. */
const LINE = Array.from({ length: Math.floor(ROUTE.L) }, (_, i) => ROUTE.at(i)); export const inTheWay = (x: number, z: number) => Math.abs(x) < 15 && z < 4 && z > -17 || LINE.some(p => Math.hypot(p.x - x, p.z - z) < 2.9);

export const HORNS = 74, PARKED = 8, KLONK1 = 17, KLONK2 = 33.5, TILTING = 24.6, THUMP = 31.6, SEEN = 39.2, AWAY = 40.8, HIDDEN = 52, SNEAK = 61, KICK = 52, LOOSE = 52.15, GONE = 60;
/** How far the lorry has come round, metres. */
export const lorry = (t: number) => { const half = ROUTE.L * .5, back = (t < AWAY ? t + HORNS : t) - SNEAK; return t >= PARKED && t < AWAY ? 0 : back >= 0 ? half + (ROUTE.L - half) * cruise(back / (HORNS + PARKED - SNEAK), .2) : half * cruise((t - AWAY) / (HIDDEN - AWAY), .12); };
/** Leaning towards the load, radians: over, a long moment on two wheels, and back with a thump. */
export const tipping = (t: number) => { const k = keyed([[TILTING, 0], [27.2, .4], [29.9, .4], [THUMP, 0]], t), b = t - THUMP; return k + (t > 27 && t < 30.2 ? .045 * Math.sin((t - 27) * 7.5) * ss(t, 27, 27.6) * (1 - ss(t, 29.6, 30.2)) : 0) + (b > 0 && b < 1.2 ? .07 * Math.abs(Math.sin(b * 7)) * (1 - b / 1.2) ** 2 : 0); };
/** Where the root of a horn is while the crane has it: from the deck, wide round the dome and onto the ear. i: 0 left, 1 right. */
export function hoist(t: number, i: number, deck: XYZ, ear: XYZ): XYZ {
  const s = i ? -1 : 1; return i ? [keyed([[22, deck[0]], [25.6, ear[0] + s * 4.4], [32, ear[0] + s * 4.4], [KLONK2, ear[0]]], t), keyed([[21, deck[1]], [23, deck[1] + 3.6], [25.2, ear[1] + 2.4], [27.2, ear[1] - 1.6], [29.9, ear[1] - 1.6], [THUMP + .4, ear[1] + .5], [KLONK2, ear[1]]], t), keyed([[22.4, deck[2]], [26.2, ear[2]]], t)]
    : [keyed([[11.2, deck[0]], [14.8, ear[0] + s * 4.4], [15.2, ear[0] + s * 4.4], [KLONK1, ear[0]]], t), keyed([[10, deck[1]], [12, deck[1] + 3.6], [15, ear[1] + .8], [KLONK1, ear[1]]], t), keyed([[11.6, deck[2]], [15.4, ear[2]]], t)];
}
export type Where = 'deck' | 'crane' | 'on' | 'loose' | 'gone';
export const horn = (t: number, i: number): Where => t < (i ? 21 : 10) ? 'deck' : t < (i ? KLONK2 : KLONK1) ? 'crane' : t < LOOSE + i * .25 ? 'on' : t < GONE ? 'loose' : 'deck';
/** A loose horn: seconds of fall, then metres down the hill. */
export const tumble = (t: number, i: number) => { const u = t - LOOSE - i * .25, r = Math.max(0, u - .55); return { fall: clamp(u / .75) ** 2, down: Math.min(66, 1.4 * r * r + 1.5 * r), size: 1 - ss(t, GONE - .5, GONE - .02) }; };

const COME = way([[-51, -41], [-44, -36.5], [-34, -28], [-20, -17], [-12, -13.6]]), CHASE = way([[-12, -13.6], [-6, -17], [4, -19.4], [13, -19.6]]), TURN = way([[13, -19.6], [8, -14], [2, -10.4], [0, -9.3]]), HOME = way([[0, -9.3], [-12, -13.6], [-20, -17], [-34, -28], [-44, -36.5], [-51, -41]]);
export const RUNS = 34.5, NEAR = 41.4, FIST = 45.6, HOP = 52.3, LEAVES = 56.5, OFF = 70;
/** The archaeologist: out of the trees, after the lorry, a kick at the helmet, home again. */
export function digger(t: number) {
  const go = (w: Way, a: number, b: number, e = .12) => ({ ...w.at(w.L * cruise((t - a) / (b - a), e)), v: t > a && t < b ? w.L / (b - a) : 0 });
  return { here: t > RUNS && t < OFF, ...(t < NEAR ? go(COME, RUNS, NEAR, .05) : t < FIST ? go(CHASE, NEAR, FIST, .1) : t < KICK - .5 ? go(TURN, FIST + 2.6, KICK - .5) : go(HOME, LEAVES, OFF)) };
}
/** The man on the ground: down from the deck, waving the crane on, round to the high side when it tips, a proud moment, and back up. */
const DOWN = way([[-5.2, -18.5], [-6.4, -16], [-6.2, -14.2]]), ROUND = way([[-6.2, -14.2], [-7, -17.5], [-4.6, -20.9], [-1.5, -20.7]]), PROUD = way([[-1.5, -20.7], [-5, -20.9], [-7, -17.5], [-6.2, -14.2]]), BACK = way([[-6.2, -14.2], [-6.6, -16.6], [-5.2, -18.5]]);
export const HANGS = 27.1;
export function rigger(t: number) {
  const go = (w: Way, a: number, b: number) => ({ ...w.at(w.L * cruise((t - a) / (b - a))), v: t > a && t < b ? w.L / (b - a) : 0 });
  return { deck: t < PARKED + .6 || t >= AWAY - .35, hang: t >= HANGS && t < THUMP, ...(t < 25 ? go(DOWN, PARKED + .9, 10.6) : t < THUMP ? go(ROUND, 25, HANGS) : t < SEEN + .3 ? go(PROUD, THUMP + .4, 34.6) : go(BACK, SEEN + .3, AWAY - .4)) };
}
