/** The pig that got out of the Leiv Vidar factory and the man who tries to catch it. No rendering here.
 *  Places are metres in the factory's own frame: u along the building from the logo wall, v to the left of it. */
export type UV = [number, number];
/** One attempt lasts this long: he gets up, catches up, dives and misses. */
export const CHASE = 14, DIVE = 9.7, DOWN = 11, UP = 12.9;
/** Closed route round the yard: along the parked cars, past the loading door and round the hut with the conifers. */
const ROUTE: UV[] = [[-7, -3], [-8, -13], [-5, -23], [-7.5, -33], [-1, -38.5], [4.1, -43], [4.1, -48], [4.3, -53], [8, -55.8], [13, -55.8], [16.6, -53.5], [17.2, -48], [16.4, -41], [12, -36], [8.5, -30], [9, -26], [4, -26], [-2.5, -28], [-3, -19], [-4, -8], [-3.2, -2.5]];
const pts: UV[] = [], at: number[] = [0];
for (let i = 0; i < ROUTE.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => ROUTE[(i + k + ROUTE.length) % ROUTE.length]); for (let k = 0; k < 24; k++) { const t = k / 24, f = (q: 0 | 1) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); pts.push([f(0), f(1)]); } }
pts.push(pts[0]); for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
export const LAP = at[at.length - 1];
/** Point s metres along the route, `side` metres to its left. */
export function route(s: number, side = 0): UV {
  s -= Math.floor(s / LAP) * LAP; let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], L = at[hi] - at[lo], t = (s - at[lo]) / L, x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L; return [a[0] + (b[0] - a[0]) * t - y * side, a[1] + (b[1] - a[1]) * t + x * side];
}
type Knots = [t: number, speed: number][];
const MAN: Knots = [[0, 0], [1, 0], [2, 4.6], [9.6, 5], [10.2, 4.2], [DOWN, 0], [CHASE, 0]], PIG: Knots = [[0, 0], [1.6, 0], [2.4, 4], [9.3, 4.3], [9.9, 6.6], [11, 6], [12.4, 0], [CHASE, 0]];
const far = (k: Knots, t: number) => { let s = 0; for (let i = 0; i + 1 < k.length; i++) { const [a, v] = k[i], [b, w] = k[i + 1]; if (t <= a) break; const d = Math.min(t, b) - a; s += v * d + (w - v) * d * d / (2 * (b - a)); } return s; };
const STEP = far(MAN, CHASE), SCALE = STEP / far(PIG, CHASE);
/** The lead at the start, chosen so that he comes within an arm's length and no closer. */
const LEAD = (() => { let low = 9; for (let t = 0; t <= CHASE; t += .02) low = Math.min(low, far(PIG, t) * SCALE - far(MAN, t)); return 1.75 - low; })();
/** Where both are at a given time, as metres run; t is the time into the current attempt. */
export function chase(time: number) { const n = Math.floor(time / CHASE), t = time - n * CHASE; return { t, man: n * STEP + far(MAN, t), pig: n * STEP + LEAD + far(PIG, t) * SCALE }; }
export const manAt = (time: number) => route(chase(time).man);
export const pigAt = (time: number) => { const s = chase(time).pig; return route(s, Math.sin(s * .8) * .4); };
