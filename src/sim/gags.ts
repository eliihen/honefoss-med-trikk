/** What goes wrong at The Twist, Hadeland Glassverk, Fengselet and the HØKA depot. Timing and places only, no rendering here.
 *  Every scene is a loop: its last moment joins its first. Places are model metres, [east, north]. */
export type EN = [number, number];
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = (t: number, T: number) => t - Math.floor(t / T) * T;
export type Keys = [t: number, v: number][];
/** Smooth steps between fixed values. */
export const keyed = (k: Keys, t: number) => { let v = k[0][1]; for (let i = 0; i + 1 < k.length; i++) if (t >= k[i][0]) v = k[i][1] + (k[i + 1][1] - k[i][1]) * ss(t, k[i][0], k[i + 1][0]); return v; };

// ---------------------------------------------------------------- The Twist: a visitor leans to follow the building, two others copy him
export const TILT = 20, TOPPLE = 10.4, RISE = 15;
/** Where they stand, west to east, on the southern bank with the whole turn of the building in view. */
export const WATCHERS: EN[] = [[5794, 6003], [5795.45, 6002.75], [5796.9, 6002.5]];
/** Lean to the side for person i, radians: an impossible angle held for a moment, then over, and the others go down like dominoes. */
export function tilt(time: number, i: number) {
  const t = wrap(time, TILT), late = i * .7, top = [1.02, .7, .5][i], hit = TOPPLE + (i ? .42 + .3 * (i - 1) : 0), down = clamp((t - hit) / .62), end = 1.5 - .04 * (2 - i), up = ss(t, RISE + i * .35, RISE + 1.6 + i * .35);
  const lean = top * ss(t, 2 + late, 9 + late * .5) + .035 * Math.sin(t * 9 + i) * ss(t, 7, 9.4) * (1 - down);
  return { t, lean: (lean + (end - lean) * down * down) * (1 - up), down: down * (1 - up), up };
}

// ---------------------------------------------------------------- Hadeland Glassverk: the bubble that would not stop growing
export const BLOW = 23, LIFT = 6.6, POP = 13.4, DROP = 14.3, OUT = 18.8;
export const BLOWER: EN = [7551, 7930], STACK: EN = [7555.6, 7932.4], HAY = 1.5, HIGH = 6.4;
export const LAND = DROP + Math.sqrt(2 * (HIGH - HAY + .35) / 9.81);
/** Radius of the bubble, how far he is on the way to the haystack (0 to 1), and the height of his feet above the ground. */
export function blow(time: number) {
  const t = wrap(time, BLOW), puffs = clamp((t - 1.6) / 9), r = t < POP ? .07 + 1.33 * puffs ** 1.5 + .035 * Math.sin(t * 5) * puffs * (1 - puffs) : 0, air = ss(t, LIFT, POP - .4);
  const y = t < DROP ? HIGH * air : t < LAND ? HIGH - 4.905 * (t - DROP) ** 2 : t < OUT ? HAY - .35 : (HAY - .35) * (1 - ss(t, OUT, OUT + 1));
  return { t, r, y, along: t < OUT ? air : 1 - ss(t, OUT + 1, BLOW - .5) };
}

// ---------------------------------------------------------------- Fengselet: the prisoner and the guard creep backwards round the same corner
export const GETAWAY = 36, BUMP = 10, RUN = 11.7;
/** Round the prison, the cell wing and through the yard behind; counterclockwise from the south-east corner. */
const ROUTE: EN[] = [[-72.9, -443.2], [-75.4, -433.5], [-78, -423.8], [-80.4, -415.2], [-84.5, -413.4], [-90, -414.8], [-95.6, -417], [-98.8, -421], [-102, -426.4], [-107.6, -428.4], [-109.4, -432.6], [-107.6, -440], [-105, -445.6], [-99, -446], [-93, -446.2], [-89.6, -449.6], [-82, -448.4], [-75.6, -447.2]];
const pts: EN[] = [], at: number[] = [0];
for (let i = 0; i < ROUTE.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => ROUTE[(i + k + ROUTE.length) % ROUTE.length]); for (let k = 0; k < 16; k++) { const t = k / 16, f = (q: 0 | 1) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); pts.push([f(0), f(1)]); } }
pts.push(pts[0]); for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
export const ROUND = at[at.length - 1];
export function round(s: number): EN { s -= Math.floor(s / ROUND) * ROUND; let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; } const t = (s - at[lo]) / (at[hi] - at[lo]); return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t]; }
/** They meet on the pavement in front of the main door. */
export const MEET = 14, CREEP = 11, GAP = .24;
/** Metres along the route. The prisoner backs in from the south and the guard from the north; then once round the block, the prisoner a little faster, until both are back where they began. */
export function getaway(time: number) {
  const t = wrap(time, GETAWAY), step = (x: number) => { const n = Math.floor(x); return n + ss(x - n, .15, .8); }, back = CREEP * (1 - step(Math.min(t, BUMP) / BUMP * 9) / 9), f = t < RUN ? 0 : clamp((t - RUN) / (GETAWAY - 1.6 - RUN)), run = f < .06 ? f * f / .12 : f > .94 ? .94 + .0 + (f - .94) - (f - .94) ** 2 / .12 : f - .03, d = run / .94;
  return { t, prisoner: MEET - GAP - back - (t < RUN ? 0 : d * (ROUND + CREEP)), guard: MEET + GAP + back - (t < RUN ? 0 : d * (ROUND - CREEP)) };
}

// ---------------------------------------------------------------- HØKA: the man with the ladder and the man with the paint
export const LADDER = 24, REACH = 2.25, FIRST = 6.3, DUCK = 10.7, SECOND = 12.6;
export const CARRIER_X = 638.3, PAINTER: EN = [640.65, 945.6], FAR_N = 960;
/** The carrier walks south along the tram with the ladder on his shoulder. He turns when called, and again, and again. Turn is radians from facing south, positive towards the tram. */
export function ladder(time: number) {
  const t = wrap(time, LADDER), n = t < 5 ? FAR_N + (PAINTER[1] - FAR_N) * ss(t, 0, 5) : t < 16.5 ? PAINTER[1] : PAINTER[1] + (FAR_N - PAINTER[1]) * ss(t, 16.5, 22);
  // the painter's sorrows: hit from behind, ducks the next one, straightens up and gets the far end
  const turn = keyed([[0, 0], [5.6, 0], [FIRST + .3, -Math.PI / 2], [8.6, -Math.PI / 2], [9.6, 0], [10.3, 0], [DUCK + .7, Math.PI / 2], [12.1, Math.PI / 2], [SECOND + .9, -Math.PI / 2], [15, -Math.PI / 2], [16.3, -Math.PI], [22, -Math.PI], [23.6, -2 * Math.PI], [LADDER, -2 * Math.PI]], t);
  return { t, n, turn };
}
