import type { Rail } from '../sim/rail'; import type { P2 } from './kit'; import { stablingMakesWay } from '../sim/stabling';
/** Where the new Hønefoss station goes: outlines and levels only, no drawing. It exists only together with Ringeriksbanen.
 *  Based on the FRE16 plan (station hall and square at about +91.5, tracks at +97, footbridge, commuter car park at +105) with the 250 m platforms of track plan v7 in plan 529. */
export const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** The kerb of Arnemannsveien, west to east, and the wall under the tracks and the 1909 building, north to south and then east along the tram line. */
export const KERB: P2[] = [[-438.7, 111.7], [-422, 102.5], [-393.9, 84.3], [-383.6, 78]], WALL: P2[] = [[-441.5, 109], [-440.5, 77.5], [-405, 76], [-385, 75.2]];
/** The lowered square, and the terrace between the hall front and the 1909 building. */
export const SQUARE: P2[] = [...KERB, ...[...WALL].reverse()], TERRACE_H = 97.4, TERRACE: P2[] = [WALL[1], WALL[0], [-449, 109], [-448.2, 103.1], [-445.35, 81.1], [-445.2, 77.5]];
/** The end of today's drive to the car park, between the tram line and the new wall. */
export const DRIVE: P2[] = [[-408, 77], [-408, 73.6], [-386, 72.6], [-386, 76.5]];
/** Commuter car park south of the tracks, its ramp and the turn between them. */
export const LOT = { x0: -866, x1: -728, n0: -78, n1: -33, h: 105 }, RAMP: { x: number; h: number }[] = [{ x: -700, h: 96.1 }, { x: -852, h: 105 }], RAMP_N = -27, RAMP_W = 6.4;
const box = (x0: number, x1: number, n0: number, n1: number): P2[] => [[x0, n0], [x1, n0], [x1, n1], [x0, n1]];
export const BRIDGE: P2[] = [[-730, -34], [-619, 49.6]];
const nearLine = (x: number, n: number, p: P2[], r: number) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], dx = b[0] - a[0], dn = b[1] - a[1], f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (n - a[1]) * dn) / (dx * dx + dn * dn))); if (Math.hypot(x - a[0] - dx * f, n - a[1] - dn * f) < r) return true; } return false; };
export const DRIVEWAY: P2[] = [[-684, 21.5], [-684, 2], [-688, -16], [-694, -24], [-700, -27]];
/** Trees and parked cars that make way for the station and for the train parking at Tolpinrud (scene coordinates). */
export const stationMakesWay = (x: number, z: number) => { if (stablingMakesWay(x, z)) return true; const n = -z; if (x < -875 || x > -375 || n < -82 || n > 118) return false;
  return inside(x, n, SQUARE) || inside(x, n, TERRACE) || inside(x, n, box(LOT.x0 - 3, LOT.x1 + 3, LOT.n0 - 3, -22)) || inside(x, n, box(-730, -698, -32, -22)) || nearLine(x, n, BRIDGE, 5) || nearLine(x, n, DRIVEWAY, 5); };
/** Sidings that are taken up for the new island platform and the car park (OpenStreetMap ways 34, 35, 50 and 100 in lines.json order), each from switch to switch. The east end of way 34 stays: it joins the southern track to the main line. */
const GONE: P2[][] = [
  [[-665.1, 49.6], [-501.1, 55], [-481.6, 54.8], [-460.3, 52.4], [-432.2, 45.4], [-404.1, 34.6], [-379.6, 20.9], [-355.3, 4], [-333.6, -17.2], [-305.8, -51.3]],
  [[-326.6, -30.8], [-345.8, -10.6], [-360.1, 1.5], [-376.9, 13.7], [-396.1, 24.8], [-414.6, 33.5], [-438.1, 42.5], [-462.6, 47.5], [-485, 50], [-504.8, 50.6], [-522.5, 49.9], [-628.4, 46.5]],
  [[-833, -17.9], [-829.5, -19.8], [-810.3, -26.9], [-771.8, -38.1]],
  [[-591.5, 62.2], [-582, 62], [-574.2, 62.3], [-500.3, 64.7], [-479.6, 64.6], [-463, 63.3], [-440.4, 58.8], [-417.8, 52.1], [-393.8, 42.2], [-369, 28], [-354.4, 17.1], [-337.8, 2.7], [-333.9, -1.8], [-324.2, -12.1], [-315.1, -23.4], [-308.7, -32.4], [-301.3, -43.6], [-295, -54.9], [-289.1, -66.8], [-272.2, -101.9]]];
/** Where a track (its points: x, z in the scene) is taken up. It asks about one track at a time, so the ones that stay are whole right up to the switches. */
export const yardGone = (way: { x: number; z: number }[]) => { const mine = GONE.filter(p => p.filter(q => way.some(o => Math.hypot(o.x - q[0], o.z + q[1]) < .06)).length > 2); return (x: number, z: number) => mine.some(p => nearLine(x, -z, p, .35)); };
/** The track that stays south of the island platform (way 42, then way 35), east to west. */
const SOUTH: P2[] = [[-326.6, -30.8], [-359.4, -3.6], [-372.7, 5.9], [-392.9, 18.2], [-414.1, 28.1], [-440.3, 37.3], [-464.1, 42.9], [-484.9, 45.4], [-503.2, 45.8], [-564.2, 43.4], [-578.6, 43.5], [-589.3, 43.5], [-628.4, 46.5], [-665.1, 49.6]];
/** The new island platform runs from ISLAND[0] to ISLAND[1] along the line, 250 m. EDGE: from the middle of a track to the platform edge. */
export const ISLAND = [10, 260], EDGE = 1.78;
/** Sideways distance from the line at s to the southern track. */
export function southTrack(R: Rail, s: number) {
  const o = R.at(s, 0, { x: 0, y: 0, z: 0 }), hx = o.hx, hn = -o.hz, along = (p: P2) => (p[0] - o.x) * hx + (p[1] + o.z) * hn; let best = 1e9;
  for (let i = 0; i + 1 < SOUTH.length; i++) { const a = along(SOUTH[i]), b = along(SOUTH[i + 1]); if (a * b > 0 || a === b) continue; const f = a / (a - b), x = SOUTH[i][0] + (SOUTH[i + 1][0] - SOUTH[i][0]) * f, n = SOUTH[i][1] + (SOUTH[i + 1][1] - SOUTH[i][1]) * f, l = Math.hypot(x - o.x, n + o.z); if (l < best) best = l; }
  return best;
}
/** Northern and southern edge of the island platform at s, metres south of the line. */
export const island = (R: Rail, s: number): [number, number] => [EDGE, southTrack(R, s) - EDGE];
// ------------------------------------------------------------------ the square: u metres along Arnemannsveien from the 1909 building eastwards, r metres from the road towards the station
export const O: P2 = [-436.7, 115.3], D: P2 = [.8501, -.5266], Q: P2 = [D[1], -D[0]];
export const at = (u: number, r: number): P2 => [O[0] + D[0] * u + Q[0] * r, O[1] + D[1] * u + Q[1] * r];
export const local = (e: number, n: number): P2 => [(e - O[0]) * D[0] + (n - O[1]) * D[1], (e - O[0]) * Q[0] + (n - O[1]) * Q[1]];
/** Level of the square: it meets the road along the kerb and evens out to a slope of 4.5 % towards the hall. h is the height of today's ground (east, north). */
export function squareLevel(h: (e: number, n: number) => number) {
  const edge: P2[] = []; for (let i = 0; i + 1 < KERB.length; i++) { const [a, b] = [KERB[i], KERB[i + 1]], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= m; k++) { const e = a[0] + (b[0] - a[0]) * k / m, n = a[1] + (b[1] - a[1]) * k / m; edge.push([e, n]); } }
  const road = edge.map(([e, n]) => { const [u, r] = local(e, n); return { u, r, h: h(e, n) }; });
  return (e: number, n: number) => { const [u, r] = local(e, n); let i = 0; while (i + 2 < road.length && road[i + 1].u < u) i++; const a = road[i], b = road[i + 1], f = Math.max(0, Math.min(1, (u - a.u) / (b.u - a.u || 1))), rh = a.h + (b.h - a.h) * f, r0 = a.r + (b.r - a.r) * f, k = Math.max(0, Math.min(1, (r - r0) / 7)), s = k * k * (3 - 2 * k); return rh * (1 - s) + (91.45 + .045 * u) * s; };
}
/** Rows of the commuter car park: north edge of the stalls, first and last x. 2.5 m each. */
export const ROWS: { n: number; x0: number; x1: number }[] = [{ n: -34, x0: -853.5, x1: -728.5 }, { n: -45, x0: -858.25, x1: -735.75 }, { n: -50, x0: -858.25, x1: -735.75 }, { n: -61, x0: -859.25, x1: -734.25 }, { n: -66, x0: -859.25, x1: -791.75 }];
export const SPACES = ROWS.reduce((a, r) => a + Math.round((r.x1 - r.x0) / 2.5), 0);
