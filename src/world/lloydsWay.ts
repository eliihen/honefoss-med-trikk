import { frame, type P2 } from './kit';
/** Elvelangs past Lloyds (no drawing): from Hønefoss bru over the north of Tømmertorget, through the open passage where the tower meets the hall, and over Pipeplassen to the path up to Sagdammen.
 *  The plan for Lloyds (421) asks for it: § 3.2.1 gives the route, § 5.1.1.5 a passage with mostly transparent walls, without steps, well lit and open all day and night, and figure 16 in
 *  the description of the change from 2024 draws the line. None of them gives widths or levels, so those are ours. */
/** u runs north along the old gable wall, v west, away from the street. */
export const F = frame([-48, 16.9], [6.1, 77.6]);
export const at = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; };
const C = Math.hypot(6.1, 77.6), c = 6.1 / C, s = 77.6 / C;
export const toUV = (x: number, n: number): P2 => { const a = x + 48, b = n - 16.9; return [c * a + s * b, c * b - s * a]; };
/** Half the width of the way. */
export const HALF = 1.5;
/** Opening in the railings along Hønefoss bru, in metres along the old bridge as in sim/byplan.ts. */
export const GATE: P2 = [32.9, 37.5];
/** Points the way goes through, first in (u, v), then from Pipeplassen on in metres east and north. Where it ends the path of the Øya plan goes on. */
const POINTS: P2[] = [...([[65.1, -20.4], [67.9, -15], [71, -7.6], [72.4, 0], [72.1, 6], [69.4, 12], [66.4, 19], [63.9, 26.5], [60.6, 33.4], [57, 38]] as P2[]).map(q => at(...q)),
  [-85.5, 74.3], [-90.3, 76.7], [-95.2, 76], [-100.6, 75.3], [-103.9, 72.8], [-105.3, 68.4], [-111.5, 65.4], [-119.5, 63.3], [-126.2, 62.3]];
/** The middle line, about every half metre: east, north and metres from the start. */
export const WAY: [number, number, number][] = (() => {
  const o: [number, number, number][] = []; let L = 0; const put = (p: P2) => { const q = o.at(-1); if (q) L += Math.hypot(p[0] - q[0], p[1] - q[1]); o.push([p[0], p[1], L]); };
  for (let i = 0; i + 1 < POINTS.length; i++) {
    const a = POINTS[Math.max(0, i - 1)], b = POINTS[i], d = POINTS[i + 1], e = POINTS[Math.min(POINTS.length - 1, i + 2)], k = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / .5);
    for (let j = 0; j < k; j++) { const t = j / k; put([0, 1].map(m => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t ** 3)) as P2); }
  }
  put(POINTS.at(-1)!); return o;
})();
/** Distance from the middle of the way, and how far along it that is. */
export function wayAt(x: number, n: number): { d: number; s: number } {
  let d = 1e9, l = 0;
  for (let i = 0; i + 1 < WAY.length; i++) { const a = WAY[i], b = WAY[i + 1], X = b[0] - a[0], N = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (n - a[1]) * N) / (X * X + N * N || 1))), e = Math.hypot(x - a[0] - X * t, n - a[1] - N * t); if (e < d) { d = e; l = a[2] + (b[2] - a[2]) * t; } }
  return { d, s: l };
}
/** Where the way starts to climb from Pipeplassen, and where it meets the path from Sagdammen. */
const CLIMB = wayAt(-99, 75.6).s, END = WAY.at(-1)![2], FOOT = 76.06, TOP = 78.2;
/** Lowest level of the paving near the way, so that it climbs evenly; nothing (−∞) away from it. */
export const climb = (x: number, n: number) => { if (x > -96 || n < 56) return -Infinity; const { d, s } = wayAt(x, n), t = (s - CLIMB) / (END - CLIMB); return t <= 0 ? -Infinity : FOOT + (TOP - FOOT) * t - Math.max(0, d - HALF - .3) * .3; };

/** The passage in (u, v): open towards the colonnade in the east, and towards Pipeplassen between the stair and the corner of the tower. The old gable house, which ends at v = 19.6, stays south of it. */
export const PASSAGE: P2[] = [[63.2, 8.5], [74.6, 8.5], [68.2, 24.5], [64.4, 35.6], [61.2, 35.6], [58, 35.6], [58, 20.4], [62.6, 19.9]];
/** Columns that carry the tower over it. */
export const COLUMNS: P2[] = [[61.2, 24.4]];
/** Even slope from the terrace (77) down to the square, about 1 in 24. */
export const passageFloor = (v: number) => 77 - .92 * Math.max(0, Math.min(1, (v - 9.5) / 22));
/** Underside of the floor above. */
export const CEILING = 80.64;
