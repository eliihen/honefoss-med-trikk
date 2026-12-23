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
export const BLOWER: EN = [7551, 7930], STACK: EN = [7555.6, 7932.4], HAY = 1.07, HIGH = 6.4;
export const LAND = DROP + Math.sqrt(2 * (HIGH - HAY + .35) / 9.81);
/** Radius of the bubble, how far he is on the way to the haystack (0 to 1), and the height of his feet above the ground. */
export function blow(time: number) {
  const t = wrap(time, BLOW), puffs = clamp((t - 1.6) / 9), r = t < POP ? .07 + 1.33 * puffs ** 1.5 + .035 * Math.sin(t * 5) * puffs * (1 - puffs) : 0, air = ss(t, LIFT, POP - .4);
  const y = t < DROP ? HIGH * air : t < LAND ? HIGH - 4.905 * (t - DROP) ** 2 : t < OUT ? HAY - .35 : (HAY - .35) * (1 - ss(t, OUT, OUT + 1));
  return { t, r, y, along: t < OUT ? air : 1 - ss(t, OUT + 1, BLOW - .5) };
}

// ---------------------------------------------------------------- Fengselet: the prisoner and the guard creep backwards round the same corner
export const GETAWAY = 46, BUMP = 10, RUN = 11.7;
/** Pavement in front, the paved path past the stable, down through the park behind the yard wall and out of the south-eastern gate. */
const ROUTE: EN[] = [[-69.6, -442.6], [-74.7, -433.3], [-77.3, -423.6], [-79.6, -415], [-83, -412.4], [-90, -414], [-100, -416.6], [-110, -419.2], [-116.2, -423], [-117.2, -431], [-115, -440], [-110.2, -447.5], [-105.4, -453.6], [-98, -455.2], [-88, -454.4], [-79, -455.7], [-71.5, -456.7], [-67.8, -455.2], [-67.4, -450.5]];
/** White fences round the park, open at the gates, and the tall wall of the prison yard with the shed that carries it on northwards. From OpenStreetMap and a photo. */
export const FENCES: EN[][] = [[[-80.9, -409], [-83.4, -399.4], [-86.2, -397.4], [-125.4, -408.4]], [[-131.4, -417.8], [-116.2, -470], [-113.1, -474.3], [-98.6, -470.3]], [[-94.8, -469.3], [-67.3, -461.7], [-68, -458.8]], [[-68.8, -453.2], [-71.2, -444.4], [-77.4, -445.6]]];
export const YARD_WALL: EN[] = [[-86, -446.5], [-85.8, -447.8], [-102, -452.5], [-107.3, -431.7]], SHED_END: EN = [-109.9, -421.6], HUT: EN = [-131.6, -414.6];
const pts: EN[] = [], at: number[] = [0];
for (let i = 0; i < ROUTE.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => ROUTE[(i + k + ROUTE.length) % ROUTE.length]); for (let k = 0; k < 16; k++) { const t = k / 16, f = (q: 0 | 1) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); pts.push([f(0), f(1)]); } }
pts.push(pts[0]); for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
export const ROUND = at[at.length - 1];
export function round(s: number): EN { s -= Math.floor(s / ROUND) * ROUND; let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; } const t = (s - at[lo]) / (at[hi] - at[lo]); return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t]; }
/** They meet on the pavement in front of the main door. */
export const MEET = 14, CREEP = 11, GAP = .24;
/** Metres along the route. The prisoner backs in from the south and the guard from the north; then once round the block, the prisoner a little faster, until both are back where they began. */
export function getaway(time: number) {
  const t = wrap(time, GETAWAY), step = (x: number) => { const n = Math.floor(x); return n + ss(x - n, .15, .8); }, back = CREEP * (1 - step(Math.min(t, BUMP) / BUMP * 9) / 9), f = t < RUN ? 0 : clamp((t - RUN) / (GETAWAY - 1.6 - RUN)), run = f < .06 ? f * f / .12 : f > .94 ? .91 + (f - .94) - (f - .94) ** 2 / .12 : f - .03, d = run / .94;
  return { t, prisoner: MEET - GAP - back - (t < RUN ? 0 : d * (ROUND + CREEP)), guard: MEET + GAP + back - (t < RUN ? 0 : d * (ROUND - CREEP)) };
}

// ---------------------------------------------------------------- HØKA: the man with the ladder and the man with the paint
export const LADDER = 24, REACH = 2.25, FIRST = 6.3, DUCK = 10.7, SECOND = 12.6;
export const CARRIER_X = 640, PAINTER: EN = [642.35, 942.4], FAR_N = 958;
/** When the painter is hit, and hit again. */
export const KNOCKS = [FIRST + .16, SECOND + .72];
/** The carrier walks south along the tram with the ladder on his shoulder. He turns when called, and again, and again. Turn is radians from facing south, positive towards the tram. */
export function ladder(time: number) {
  const t = wrap(time, LADDER), n = t < 5 ? FAR_N + (PAINTER[1] - FAR_N) * ss(t, 0, 5) : t < 16.5 ? PAINTER[1] : PAINTER[1] + (FAR_N - PAINTER[1]) * ss(t, 16.5, 22);
  // the painter's sorrows: hit from behind, ducks the next one, straightens up and gets the far end
  const turn = keyed([[0, 0], [5.6, 0], [FIRST + .3, -Math.PI / 2], [8.6, -Math.PI / 2], [9.6, 0], [10.3, 0], [DUCK + .7, Math.PI / 2], [12.1, Math.PI / 2], [SECOND + .9, -Math.PI / 2], [15, -Math.PI / 2], [16.3, -Math.PI], [22, -Math.PI], [23.6, -2 * Math.PI], [LADDER, -2 * Math.PI]], t);
  return { t, n, turn };
}

/** Kistefos, by the old pulp mill upstream from The Twist: Sveaas runs laps of the yard throwing money in the air, and slips on it once a lap. */
export const SPREE = 28, SLIP = 14, SEAT = 14.9, STAND = 17.6, OFF = 18.8;
const YARD: EN[] = [[6063, 6104], [6066, 6088], [6071, 6074], [6077, 6067.5], [6088, 6070], [6098, 6078.5], [6096.5, 6088], [6087, 6093], [6077, 6101], [6070, 6108]];
const LAP: { p: EN[]; d: number[] } = (() => {   // smooth curve through the points, measured along the way
  const p: EN[] = [], d = [0], n = YARD.length, f = (a: number, b: number, c: number, e: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) { const [a, b, c, e] = [-1, 0, 1, 2].map(j => YARD[(i + j + n) % n]); p.push([f(a[0], b[0], c[0], e[0], k / 12), f(a[1], b[1], c[1], e[1], k / 12)]); } p.push(p[0]);
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, d };
})();
export const LAP_LENGTH = LAP.d[LAP.d.length - 1];
/** Point s metres into the lap. */
export const lap = (s: number): EN => { s = ((s % LAP_LENGTH) + LAP_LENGTH) % LAP_LENGTH; let i = 1; while (LAP.d[i] < s) i++; const f = (s - LAP.d[i - 1]) / (LAP.d[i] - LAP.d[i - 1]), a = LAP.p[i - 1], b = LAP.p[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
/** s: metres run; slip: feet in the air; sit: on his backside; run: 1 at full speed. He slides a last metre and a half on the notes. */
export function spree(time: number) {
  const t = ((time % SPREE) + SPREE) % SPREE, sm = (a: number, b: number) => { const f = Math.min(1, Math.max(0, (t - a) / (b - a))); return f * f * (3 - 2 * f); };
  // full speed up to the slip; a second to get going again
  const v = (LAP_LENGTH - 1.6) / (SLIP + SPREE - OFF - .5), s = t < SLIP ? v * t : t < OFF ? v * SLIP + 1.6 * (1 - (1 - Math.min(1, (t - SLIP) / 1.1)) ** 2) : v * SLIP + 1.6 + v * (t < OFF + 1 ? (t - OFF) ** 2 / 2 : t - OFF - .5);
  return { t, s, sit: sm(SLIP, SEAT) * (1 - sm(STAND, OFF)), run: t < SLIP ? 1 : sm(OFF, OFF + 1), air: t > SLIP && t < SEAT ? Math.sin((t - SLIP) / (SEAT - SLIP) * Math.PI) : 0 };
}

/** Verkevika brygge: "just one step further back", said the one being photographed. u is across the pier, v out along it, y metres above the deck (the lake is .55 below). */
export const SNAP = 26, BRINK = 37.75, TEETER = 8.4, FALL = 9.9, SPLASH = 10.65, UP = 14.8, DRY = 17, SHAKE = 18.8, CLICKS = [3.5, 6.1], LAKE = -.55;
export function snap(time: number) {
  const t = wrap(time, SNAP), back = keyed([[1.6, 33.2], [2.9, 34.7], [4.2, 34.7], [5.5, 36.3], [6.8, 36.3], [8.1, BRINK]], t), f = clamp((t - FALL) / (SPLASH - FALL)), up = clamp((t - UP) / (DRY - UP)), home = ss(t, 20.6, 24.2);
  const wet = t >= SPLASH && t < UP, v = t < FALL ? back : t < SPLASH ? BRINK + 1.35 * f : t < UP ? 39.1 - 3.1 * ss(t, 12.4, 14.4) : 36 + (33.2 - 36) * home;
  const u = t < SPLASH ? 0 : t < UP ? 3.05 * ss(t, 12.4, 14.4) : 3.05 - 1.35 * ss(t, DRY - .7, DRY) - 1.7 * home, y = t < FALL ? 0 : t < SPLASH ? .9 * f - 2.6 * f * f : wet ? -1.7 : -1.7 * (1 - ss(t, UP, DRY - .5));
  const model = keyed([[10.9, 30.4], [12.2, 36.9], [21, 36.9], [24.4, 30.4]], t);
  return { t, u, v, y, fall: f, wet, up, home, model };
}
