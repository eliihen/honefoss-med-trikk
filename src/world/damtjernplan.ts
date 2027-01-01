import { frame, type P2, type P3 } from './kit'; import { inPoly } from './gable'; import type { Site } from '../sim/plug';
/** The dam at Damtjern in Krokskogen, the intake of Åsa kraftverk: outlines and heights, no drawing (tested in tests/damtjern.test.ts).
 *  Its own axes: u metres along the crest from the north-western end, v out over the lake (down the valley is negative). */
export const AXIS: P2 = [.94614, -.32375], END: P2 = [8256.6, -4537.6];
/** The house on the crest, the one at the foot of the wall, and the two boxes Microsoft's footprints put in the same places. */
export const DAM_BUILDINGS = [1283006825, 1283006824, -1482];
export const dam = (u: number, v: number): P2 => [END[0] + AXIS[0] * u - AXIS[1] * v, END[1] + AXIS[1] * u + AXIS[0] * v], dam3 = (u: number, v: number, h: number): P3 => [...dam(u, v), h], F = frame(END, AXIS);
export const damUV = (x: number, n: number): P2 => { const e = x - END[0], m = n - END[1]; return [e * AXIS[0] + m * AXIS[1], m * AXIS[0] - e * AXIS[1]]; };
/** Heights above sea level, from the laser scan: the water, the crest, and the higher stretch at the south-eastern end. */
export const WATER = 451.4, CREST = 453.65, HIGH = 454.25;
/** Crest from u to u, v from the fence to the lake. The cut stone ends at the wing wall; beyond it the bank lies against the concrete. */
export const WALL = { u0: .5, step: 95.5, u1: 104, v0: -.6, v1: 1.95 };
export const wallTop = (u: number) => u >= WALL.step ? HIGH : CREST;
/** The wall towards the valley leans more the further down it goes: v at height h. */
export const faceV = (h: number) => { const d = CREST - h; return WALL.v0 - .3 * d - .021 * d * d; };
/** The wing wall of cut stone that runs down the valley from the end of the wall: its place along the crest, and its top against metres out from the crest. */
export const WING = { u: 96.4, end: 13.5, top: [[0, 453.65], [2.4, 453.5], [4.5, 451.2], [6.5, 450], [8.5, 449], [11, 447.2], [13.5, 445.9]] as P2[] };
export const between = (L: P2[], x: number) => { if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x < L[i][0]) { const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return L[L.length - 1][1]; };
/** The bank of earth that carries on from the wall: middle line. */
export const BANK: P2[] = [[103, .9], [111.5, 0], [120.5, -2.9], [142.5, -17.8]];
/** The hut over the intake, on the lake side of the crest, with a balcony along the water. The map has it 2.4 m further out than the scan. */
export const HUT = { u0: 79, u1: 86, v0: .6, v1: 3.05, balcony: 4.6, low: 1.9, high: 2.72 };
/** The valve house below the wall: middle of its back wall, the way the pipe leaves it, its width, length, floor, and eaves and ridge above the floor. The outline in the map covers the deck too. */
export const VALVE = { o: [77.3, -5.2] as P2, d: [-.02, -.9998] as P2, w: 3.5, l: 3.6, floor: 445.15, eave: 2.05, ridge: 3.2, deck: 3.3 };
/** The pipe: height of its middle against metres from the back wall of the valve house (it goes under the road after 12 m), and the map's line from where it leaves the trench. */
export const PIPE = { r: .36, run: [[3.5, 445.2], [7.3, 445.1], [12, 443.7], [23, 443.1], [35, 442.3], [55, 441.8]] as P2[], line: [[64.4, -70.8], [53.3, -84.3], [40.3, -95.1]] as P2[] };
/** The mossy concrete wall between the pipe and the overflow channel: along, out and top. */
export const CHANNEL: P3[] = [[79.6, -5.6, 445.75], [79.75, -12, 445.5], [79, -17, 444.1], [78.5, -28, 443.5], [78.2, -40, 442.7]];
/** Concrete gate posts at both ends, and the signs about the water level. */
export const GATES = [6, 102.6], SIGNS: P2[] = [[3.6, -2], [121, -4.6]];
/** Where the angler stands, and his way of looking: out over the lake. */
export const SPOT: P2 = [68, .75];
/** A point of the valve house: s metres from its back wall along the pipe, t to the side; and the top of the pipe there. */
export const valveUV = (s: number, t: number): P2 => { const { o, d } = VALVE; return [o[0] + d[0] * s - d[1] * t, o[1] + d[1] * s + d[0] * t]; }, pipeTop = (s: number) => between(PIPE.run, s) + PIPE.r;
/** What the scene with the plug needs to know of the dam: x to the left of the angler, z out over the lake, y from the crest. */
const from = (s: number, h: number): P3 => { const [u, v] = valveUV(s, 0); return [SPOT[0] - u, h - CREST, v - SPOT[1]]; };
export const SITE: Site = { water: WATER - CREST, door: from(VALVE.l + .07, VALVE.floor), pipe: [from(VALVE.l + 3.7, pipeTop(VALVE.l + 3.7)), from(VALVE.l + 1.2, pipeTop(VALVE.l + 1.2))] };
const YARD: P2[] = [[-3, -3], [-3, 8], [104, 8], [125, 6], [125, -6], [104, -8], [88, -24], [72, -24], [40, -12]];
/** No automatic trees or cars on the dam, at the foot of the wall or along the top of the pipe. */
export const damClear = (x: number, z: number) => { if (x < 8230 || x > 8420 || z < 4500 || z > 4660) return false; const [u, v] = damUV(x, -z); return inPoly(u, v, YARD) || (v < -10 && v > -62 && Math.abs(u - 77.6) < 3.6); };
