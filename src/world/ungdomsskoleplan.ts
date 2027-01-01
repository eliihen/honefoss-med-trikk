import type { P2 } from './kit'; import { inPoly } from './gable';
/** Haugsbygd ungdomsskole beside the tram stop, opened in 1984 and extended in 1993. No drawing here.
 *  Metres in the school's own axes: u eastwards from the western eave, v northwards from the southern eave of the main roof. The outline on the map is that of the eaves, as the laser scan shows; the walls stand IN metres inside it. Heights above sea level are from the scan. */
export const UNGDOMSSKOLE_BUILDINGS = [308441480];
const O: P2 = [3602.7, 836.4], K = Math.hypot(1, .0555), C = 1 / K, S = .0555 / K;
export const su = (u: number, v: number): P2 => [O[0] + u * C - v * S, O[1] + u * S + v * C];
export type Box = [u0: number, u1: number, v0: number, v1: number];
/** The eaves, how far inside them the walls are, and how steep every roof is. */
export const EAVE = 218.1, IN = .9, SLOPE = .4;
/** The three wings under one roof, as their eaves lie: along the tram stop, across, and along the pitch. */
export const WINGS = { south: [0, 16.6, 0, 53.9], cross: [0, 41.8, 32.2, 53.9], north: [25.1, 41.8, 32.2, 72.9] } satisfies Record<string, Box>;
/** The walls all the way round, counterclockwise from the south-western corner. */
export const WALLS: P2[] = [[.9, .9], [15.7, .9], [15.7, 33.1], [40.9, 33.1], [40.9, 72], [26, 72], [26, 53], [.9, 53]];
/** Floors: the lower one is level with the stop, the upper one with the yard and the bank behind. */
export const LOW = 211.5, UP = 214.8;
/** The brick bay by the entrance (walls), and the roofs on posts: over the entrance, towards the stop, in the yard and at the gable porch towards the pitch. `low` is the height at the outer edge and `high` where the roof meets the wall. */
export const BAY: Box = [10.1, 13.9, -2.4, .9];
export const PORCH = { entrance: { r: [4, 9.9, -2.7, .9], low: 213.3, high: 215.9 }, stop: { r: [-3.9, .9, 14.7, 30.2], low: 213.6, high: 215.45 } } satisfies Record<string, { r: Box; low: number; high: number }>;
export const YARD = { u: 18.9, v: 29.9, from: 22.6, to: 37.7 }, GABLE = { r: [39.9, 45.5, 60.1, 65.6] as Box, eave: 217.7, top: 218.8 };
/** The balcony towards the pitch, level with the upper floor. */
export const DECK: Box = [40.9, 45.2, 53.6, 72.4];
export const rect = ([a, b, c, d]: Box): P2[] => [su(a, c), su(b, c), su(b, d), su(a, d)];
/** Height of the main roof over a point, with the parts that run on over the yard and the bay, or null outside. */
export function roofAt(u: number, v: number) {
  let h = -1; for (const [a, b, c, d] of Object.values(WINGS) as Box[]) { const e = Math.min(u - a, b - u, v - c, d - v); if (e >= 0) h = Math.max(h, EAVE + e * SLOPE); }
  if (h > 0) return h; const e = u > 16.6 && u <= YARD.u && v >= YARD.from && v <= 32.2 ? 16.6 - u : -9, f = u >= 16.6 && u <= YARD.to && v >= YARD.v && v < 32.2 ? v - 32.2 : -9, g = u >= BAY[0] && u <= BAY[1] && v >= -2.8 && v < 0 ? v : -9, m = Math.max(e, f, g); return m > -9 ? EAVE + m * SLOPE : null;
}
const FREE = ([[-5, 18, -6, 55], [15, 43, 26, 55], [24, 48, 52, 75], [15, 25, 9, 30]] as Box[]).map(rect);
/** No automatic trees or parked cars inside the walls, under the roofs or on the terrace. */
export const ungdomsskoleClear = (x: number, z: number) => x > 3585 && x < 3660 && z < -825 && z > -920 && FREE.some(p => inPoly(x, -z, p));
