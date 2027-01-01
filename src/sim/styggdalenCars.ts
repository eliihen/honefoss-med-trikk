/** Cars through the new E16 junction. Every car has its place in a round of `ROUND` seconds, so where it is follows from the time alone, and nobody ever meets on the roundabout or where lanes join. No rendering here. */
import { dense, N, RING, ringAt, road, ROADS, type Row, S } from './styggdalen';
type P3 = [number, number, number];
/** Seconds between two cars of the same kind. */
export const ROUND = 36;
const E16 = 25, RAMP = 15, RV7 = 21, COUNTRY = 17, ROUNDABOUT = 7.5, UP = 1.4, DOWN = 1.9;
/** A way through: points with the highest speed at each. */
type Way = [number, number, number, number][];
/** The middle of a lane, `off` metres to the right of the line as it is driven. */
const lane = (q: P3[], off: number | ((i: number) => number), v: number): Way => q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = typeof off === 'number' ? off : off(i); return [p[0] + (b[1] - a[1]) / L * d, p[1] - (b[0] - a[0]) / L * d, p[2], v]; });
const xyz = (q: Row[]) => q.map(p => [p[0], p[1], p[2]] as P3), back = <T>(q: T[]) => q.slice().reverse();
/** right: which lane of a carriageway, with S driven south and N driven north. Where there is only one they follow each other. */
const main = (q: Row[], north: boolean, right: boolean): Way => { const d = north ? back(dense(q, 8)) : dense(q, 8); return lane(xyz(d), i => d[i][3] * (right ? .5 : -.5) * Math.max(0, Math.min(1, (d[i][3] - 3.5) / .8)), E16); };
const arc = (from: number, to: number): Way => { const o: Way = []; for (let a = from; a <= to; a += 5) { const p = ringAt(a * Math.PI / 180, RING.lane); o.push([p[0], p[1], RING.z, ROUNDABOUT]); } return o; };
const south = (w: Way, n: number) => w.filter(p => p[1] < n), north = (w: Way, n: number) => w.filter(p => p[1] > n), off = (w: Way, r = 46) => w.filter(p => Math.hypot(p[0] - RING.c[0], p[1] - RING.c[1]) > r);
const W = road('W'), E = road('E'), [NW, NE, SW, SE] = (['NW', 'NE', 'SW', 'SE'] as const).map(k => dense(ROADS[k]) as P3[]), Sr = main(S, false, true), Nr = main(N, true, true);
const R7 = road('R7'), [RN, RS, L, RW] = (['RN', 'RS', 'L', 'RW'] as const).map(k => dense(ROADS[k]) as P3[]), R7w = lane(xyz(R7), 2.2, RV7), R7e = lane(xyz(back(R7)), 2.2, RV7);
const W1 = off(lane(xyz(W), 2, COUNTRY)), W2 = off(lane(xyz(back(W)), 2, COUNTRY), 43), E1 = off(lane(xyz(E), 2, COUNTRY), 43), E2 = off(lane(xyz(back(E)), 2, COUNTRY));
/** What drives where: E16 in both lanes each way, rv. 35 both ways, between E16 and rv. 35, and to and from rv. 7 at Ve. at: the second of the round it sets out. */
const WAYS: { id: string; way: Way; at: number[] }[] = [
  { id: 'south', way: Sr, at: [22, 35] }, { id: 'south, fast', way: main(S, false, false), at: [2] },
  { id: 'north', way: Nr, at: [12, 25] }, { id: 'north, fast', way: main(N, true, false), at: [15] },
  { id: 'rv35 east', way: [...W1, ...arc(192, 348), ...E1], at: [0] }, { id: 'rv35 west', way: [...E2, ...arc(10, 168), ...W2], at: [13] },
  { id: 'Oslo to Hønefoss', way: [...south(Nr, -2345), ...off(lane(SE, 0, RAMP), 30), ...arc(322, 348), ...E1], at: [27] },
  { id: 'Hønefoss to Oslo', way: [...E2, ...arc(10, 202), ...off(lane(back(SW), 0, RAMP), 36), ...south(Sr, -2335)], at: [3] },
  { id: 'north to rv35', way: [...north(Sr, -1810), ...off(lane(NW, 0, RAMP), 36), ...arc(158, 168), ...W2], at: [17] },
  { id: 'rv35 to north', way: [...W1, ...arc(192, 386), ...off(lane(back(NE), 0, RAMP), 30), ...north(Nr, -1805)], at: [29] },
  { id: 'Oslo to Hallingdal', way: [...south(Nr, -935), ...lane(RN, 0, RV7), ...north(R7w, -425)], at: [6] }, { id: 'Hallingdal to Oslo', way: [...north(R7e, -425), ...lane(back(RS), 0, RV7), ...south(Sr, -1095)], at: [19] },
  { id: 'Hallingdal to Hønefoss', way: [...R7e.filter(p => p[0] < -2217), ...lane(back(L), 0, RAMP), ...north(Nr, -55)], at: [32] }, { id: 'Hønefoss to Hallingdal', way: [...north(Sr, 266), ...lane(RW, 0, RAMP), ...R7w.filter(p => p[0] < -2498)], at: [9] },
];
/** The way in even steps, rounded off where its parts meet, and the time at every step. */
export interface Route { id: string; x: Float32Array; n: Float32Array; h: Float32Array; t: Float32Array; len: number; at: number[] }
const STEP = 2;
function route(id: string, w: Way, at: number[]): Route {
  const d = [0]; for (let i = 1; i < w.length; i++) d.push(d[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])); const len = d[d.length - 1], K = Math.floor(len / STEP) + 1; let q: number[][] = [];
  for (let i = 0, k = 1; i < K; i++) { const s = i * STEP; while (k < w.length - 1 && d[k] < s) k++; const f = (s - d[k - 1]) / (d[k] - d[k - 1] || 1); q.push(w[k].map((v, e) => w[k - 1][e] + (v - w[k - 1][e]) * f)); }
  for (let r = 0; r < 5; r++) q = q.map((p, i) => { const k = Math.min(3, i, K - 1 - i); let o = [0, 0, 0]; for (let j = -k; j <= k; j++) o = o.map((v, e) => v + q[i + j][e] / (2 * k + 1)); return [...o, p[3]]; });
  const v = q.map(p => p[3]); for (let i = 1; i < K; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * UP * STEP)); for (let i = K - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * DOWN * STEP));
  const t = new Float32Array(K); for (let i = 1; i < K; i++) t[i] = t[i - 1] + STEP / ((v[i] + v[i - 1]) / 2 || 1); return { id, x: Float32Array.from(q, p => p[0]), n: Float32Array.from(q, p => p[1]), h: Float32Array.from(q, p => p[2]), t, len: (K - 1) * STEP, at };
}
export const routes = (at: Record<string, number[]> = {}) => WAYS.map(w => route(w.id, w.way, at[w.id] ?? w.at));
export interface Spot { x: number; n: number; h: number; /** The way it faces. */ dx: number; dn: number; /** Climb. */ dh: number; /** 0 at the ends of the way, where it comes and goes, and 1 in between. */ size: number; id: number }
/** Everyone on the road at a time of day, in seconds. */
export function cars(R: Route[], time: number, each: (o: Spot) => void) {
  const o: Spot = { x: 0, n: 0, h: 0, dx: 1, dn: 0, dh: 0, size: 1, id: 0 }; R.forEach((r, k) => { const end = r.t[r.t.length - 1]; for (const a of r.at) for (let j = Math.ceil((time - a - end) / ROUND); a + j * ROUND <= time; j++) { const u = time - a - j * ROUND; let lo = 0, hi = r.t.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.t[m] <= u) lo = m; else hi = m; }
    const f = Math.min(1, (u - r.t[lo]) / (r.t[hi] - r.t[lo])), s = (lo + f) * STEP, b = Math.min(r.x.length - 1, hi + 1), c = Math.max(0, lo - 1), L = Math.hypot(r.x[b] - r.x[c], r.n[b] - r.n[c]); o.x = r.x[lo] + (r.x[hi] - r.x[lo]) * f; o.n = r.n[lo] + (r.n[hi] - r.n[lo]) * f; o.h = r.h[lo] + (r.h[hi] - r.h[lo]) * f; o.dx = (r.x[b] - r.x[c]) / L; o.dn = (r.n[b] - r.n[c]) / L; o.dh = (r.h[b] - r.h[c]) / L; o.size = Math.min(1, s / 6, (r.len - s) / 6); o.id = ((j % 5000 + 5000) * 97 + k * 31 + a * 7) >>> 0; each(o); } });
}
