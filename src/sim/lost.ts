/** The man who cannot find his way at Kartverket, of all places. No rendering here.
 *  Places are metres in the buildings' own frame: u eastwards along the northern gable from its western corner, v northwards. */
export type UV = [number, number];
/** Trees by the buildings, as [u, v, height], from the surface model. He has to walk round them. */
export const TREES: [number, number, number][] = [[-49, 16, 22], [20, 13, 24], [38, 13, 23], [-29, 8, 25], [-21, 8, 24], [11, 8, 23], [22, 8, 23], [27, 8, 24], [-44, 7, 22], [-51, 6, 25], [46, 6, 23], [-55, 4, 25], [20, 4, 23], [-45, 3, 24], [-22, 2, 25], [-51, -1, 25], [-26, -2, 26], [-18, -3, 24], [-33, -8, 23], [-51, -10, 25], [-45, -12, 27], [-40, -12, 23], [-21, -12, 24], [-49, -14, 26], [-16, -15, 22], [-54, -16, 24], [-37, -17, 25], [-47, -20, 24], [-24, -20, 23], [-56, -21, 23], [-31, -22, 23], [-20, -54, 13], [49, -55, 10], [-46, -59, 23], [-31, -60, 13], [-15, -61, 13], [-49, -67, 21], [-36, -68, 13], [-23, -68, 14], [-32, -69, 13], [-27, -76, 16], [-47, -78, 22], [-18, -80, 13]];
/** All the way round the buildings and back to the flagpoles. */
const ROUTE: UV[] = [[-9.6, 1], [-6, 4.4], [2, 5], [10, 4.4], [16, 2.6], [21, 1.4], [28, 1.4], [38, 1.8], [46, 2.6], [56, 3], [65, 1.9], [78, 1.8], [90, 1.8], [96.5, 0], [98.5, -10], [99, -34], [100, -46], [106, -52.5], [107.2, -58], [105, -63.5], [98, -71], [90, -75], [76, -78], [60, -80.5], [46, -83], [30, -83.8], [8, -84], [-5, -84], [-11, -80], [-11.6, -68], [-11.6, -61.5], [-14.5, -57.4], [-20, -57.6], [-25, -57], [-37, -48.6], [-48.6, -39], [-48.4, -31], [-42, -27.4], [-28, -26.4], [-20, -25], [-14.4, -20], [-13.6, -11], [-12.4, -4]];
const pts: UV[] = [], at: number[] = [0];
for (let i = 0; i < ROUTE.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => ROUTE[(i + k + ROUTE.length) % ROUTE.length]), T = (p: UV, q: UV) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])), x = T(a, b), y = T(b, c), z = T(c, d); // centripetal, so it does not swing out where the points lie unevenly
  for (let k = 0; k < 20; k++) { const t = k / 20 * y, f = (q: 0 | 1) => { const A = (a[q] * -t + b[q] * (t + x)) / x, B = (b[q] * (y - t) + c[q] * t) / y, C = (c[q] * (y + z - t) + d[q] * (t - y)) / z, D = (A * (y - t) + B * (t + x)) / (x + y), E = (B * (y + z - t) + C * t) / (y + z); return (D * (y - t) + E * t) / y; }; pts.push([f(0), f(1)]); } }
pts.push(pts[0]); for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
export const LAP = at[at.length - 1];
export function route(s: number): UV { s -= Math.floor(s / LAP) * LAP; let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; } const t = (s - at[lo]) / (at[hi] - at[lo]); return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t]; }
/** One bout of confusion: he walks, stops and studies the map, goes back a little, stops again. */
export const BOUT = 22, STOP = 11, BACK = 16.5, AGAIN = 19;
const SPEED: [t: number, v: number][] = [[0, 0], [.7, 1.25], [10.2, 1.25], [STOP, 0], [BACK, 0], [BACK + .5, -1.1], [AGAIN - .5, -1.1], [AGAIN, 0], [BOUT, 0]];
const far = (t: number) => { let s = 0; for (let i = 0; i + 1 < SPEED.length; i++) { const [a, v] = SPEED[i], [b, w] = SPEED[i + 1]; if (t <= a) break; const d = Math.min(t, b) - a; s += v * d + (w - v) * d * d / (2 * (b - a)); } return s; };
const STEP = far(BOUT);
export function lost(time: number) { const n = Math.floor(time / BOUT), t = time - n * BOUT; return { n, t, s: n * STEP + far(t) }; }
export const lostAt = (time: number) => route(lost(time).s);
