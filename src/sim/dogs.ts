/** The couple out with their seven pinschers in the park by Jevnaker sentrum. No rendering here.
 *  Places are metres in the model: [east, north]. */
export type EN = [number, number];
/** Trees in and beside the park, from the map data (trees.bin), which they walk round. */
export const TREES: EN[] = [[7005.5, 8188.5], [7003.5, 8161.5], [7008.5, 8151.5], [6979.5, 8145.5], [7014.5, 8123.5]];
/** Closed walk: down the footpath by the community centre, through the park on its paths, along the walking and cycling path, and back across the lawn. It never crosses the street or the tracks. */
const ROUTE: EN[] = [[6986.6, 8176.6], [6980, 8170], [6972, 8162], [6965, 8154], [6967.5, 8148], [6975, 8142.4], [6980.5, 8141], [6985.5, 8143.8], [6990.5, 8147], [6994.2, 8144.5], [6996.5, 8138], [7000.5, 8130.8], [7006.5, 8124], [7013, 8119.4], [7022, 8120.6], [7033, 8122.4], [7040, 8126], [7041.5, 8133], [7037, 8143], [7027.5, 8150.5], [7017, 8157], [7010, 8165], [7002, 8171], [6993.5, 8175.4]];
const pts: EN[] = [], at: number[] = [0];
for (let i = 0; i < ROUTE.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => ROUTE[(i + k + ROUTE.length) % ROUTE.length]), T = (p: EN, q: EN) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])), x = T(a, b), y = T(b, c), z = T(c, d); // centripetal, as in lost.ts
  for (let k = 0; k < 20; k++) { const t = k / 20 * y, f = (q: 0 | 1) => { const A = (a[q] * -t + b[q] * (t + x)) / x, B = (b[q] * (y - t) + c[q] * t) / y, C = (c[q] * (y + z - t) + d[q] * (t - y)) / z, D = (A * (y - t) + B * (t + x)) / (x + y), E = (B * (y + z - t) + C * t) / (y + z); return (D * (y - t) + E * t) / y; }; pts.push([f(0), f(1)]); } }
pts.push(pts[0]); for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
export const LAP = at[at.length - 1];
const on = (s: number): EN => { s -= Math.floor(s / LAP) * LAP; let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; } const t = (s - at[lo]) / (at[hi] - at[lo]); return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t]; };
/** Point s metres along the walk, `side` metres to its left. The direction is taken over a metre, so that nobody at the side swings about in the bends. */
export function route(s: number, side = 0): EN { const p = on(s), a = on(s - .5), b = on(s + .5), x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y); return [p[0] - y / L * side, p[1] + x / L * side]; }

/** They walk for a while, then stop so that somebody can have a sniff. */
export const BOUT = 34, HALT = 25.5, GO = BOUT;
const SPEED: [t: number, v: number][] = [[0, 0], [1.2, 1.2], [24, 1.2], [HALT, 0], [BOUT, 0]];
const far = (t: number) => { let s = 0; for (let i = 0; i + 1 < SPEED.length; i++) { const [a, v] = SPEED[i], [b, w] = SPEED[i + 1]; if (t <= a) break; const d = Math.min(t, b) - a; s += v * d + (w - v) * d * d / (2 * (b - a)); } return s; };
const STEP = far(BOUT), ease = (t: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** n: which bout, t: the time into it, s: metres walked. */
export function walk(time: number) { const n = Math.floor(time / BOUT), t = time - n * BOUT; return { n, t, s: n * STEP + far(t) }; }

export type Coat = 'black' | 'red';
/** The dogs: metres ahead of the couple and to their left, the coat, the collar, and who holds the lead: 0 the woman, on the left, 1 the man. */
export const DOGS: { ahead: number; side: number; coat: Coat; collar: string; by: 0 | 1 }[] = [
  { ahead: 1.35, side: 1.25, coat: 'black', collar: '#d8362a', by: 0 }, { ahead: 2.25, side: .85, coat: 'red', collar: '#2f6fb0', by: 0 }, { ahead: 1.5, side: .4, coat: 'black', collar: '#e6b93c', by: 0 },
  { ahead: 2.6, side: .05, coat: 'black', collar: '#3f9a55', by: 1 }, { ahead: 1.55, side: -.45, coat: 'red', collar: '#8a4fa0', by: 1 }, { ahead: 2.3, side: -.85, coat: 'black', collar: '#e07a2c', by: 1 }, { ahead: 1.3, side: -1.25, coat: 'black', collar: '#3bb0b8', by: 1 }];
/** The woman and the man, to the left of the walk. */
export const COUPLE = [.42, -.42];
export const personAt = (time: number, i: number) => route(walk(time).s, COUPLE[i]);
/** Each dog strays a little from its place. It depends on the distance walked, so they stand still when the couple does. */
export function dogAt(time: number, i: number): EN { const { s } = walk(time), d = DOGS[i]; return route(s + d.ahead + .16 * Math.sin(s * .33 + i * 2.1), d.side + .1 * Math.sin(s * .47 + i * 1.7)); }
/** What a dog does in the break, 0 to 1: two have their noses in the grass and two sit down; they take turns. */
export function restOf(time: number, i: number) { const { n, t } = walk(time), k = (i + n) % DOGS.length, on = (late: number) => ease(t, HALT + late, HALT + late + .7) * (1 - ease(t, GO - 1.3, GO - .5)); return { sniff: k === 0 ? on(.1) : k === 3 ? on(.8) : 0, sit: k === 2 ? on(.5) : k === 5 ? on(1.3) : 0 }; }
/** The wide paths they use, from the map data (the narrow ones in the park are only painted on the ground): half the width, and the middle line. */
export const PATHS: [number, EN[]][] = [[1.5, [[6989.5, 8179.2], [6972.3, 8162.4], [6962.2, 8151.7]]], [1.5, [[6997.3, 8113.2], [7007.2, 8116.4], [7020.6, 8119.8], [7031.7, 8121.6], [7038.7, 8122.3], [7051.1, 8122.4]]]];
/** These are drawn 9 cm above the ground. How far above it the soles are at a place: up on a path, down in the grass beside it. */
export const PAVED = .092;
export function footing([e, n]: EN) { let off = 9; for (const [hw, l] of PATHS) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = l[i], u = l[i + 1][0] - a, v = l[i + 1][1] - b, t = Math.max(0, Math.min(1, ((e - a) * u + (n - b) * v) / (u * u + v * v))); off = Math.min(off, Math.hypot(e - a - u * t, n - b - v * t) - hw); } return PAVED * (1 - ease(off, -.1, .25)); }
