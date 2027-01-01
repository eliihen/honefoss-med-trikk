import type { P2 } from './kit';
/** Haug kirke, Fløytingen 96: outlines and heights without any drawing, so that they can be tested.
 *  Measured in the church's own axes: u metres eastwards along the south wall of the nave from its south-west corner, v metres to the north.
 *  Outlines are from the map (OpenStreetMap 558315240); ground, eaves and ridges of the nave and the sacristy from the laser scan. The scan misses the thin spire, so
 *  the eaves of the tower and the tip are worked out from three photos with known corners in them, and may be a metre or so off. */
export const HAUG_BUILDINGS = [558315240];
export const HAUG_O: P2 = [3442.9, 702.9], HAUG_D: P2 = [21, -3.3];
const L = Math.hypot(...HAUG_D), X = HAUG_D[0] / L, Y = HAUG_D[1] / L;
export const haug = (u: number, v: number): P2 => [HAUG_O[0] + X * u - Y * v, HAUG_O[1] + Y * u + X * v];
/** The way back: map metres to the axes of the church. */
export const haugUV = (e: number, n: number): P2 => { const x = e - HAUG_O[0], y = n - HAUG_O[1]; return [x * X + y * Y, y * X - x * Y]; };
export interface Box { u0: number; u1: number; v0: number; v1: number }
export const NAVE = { u0: 0, u1: 21.3, v0: 0, v1: 10.65, eave: 221.75, ridge: 226.75 };
export const SACRISTY = { u0: 21.3, u1: 25.6, v0: 2.73, v1: 7.86, eave: 218.6, ridge: 220.95 };
/** The foot of the tower, up to the ledge. */
export const FOOT = { u0: -4.28, u1: 0, v0: 2.75, v1: 7.9, top: 221.5 };
/** The middle of the tower door in the south wall. */
export const DOOR_U = (FOOT.u0 + FOOT.u1) / 2;
/** The narrower shaft above, which stands a little way into the nave. */
export const SHAFT = { u0: -4.08, u1: .72, v0: 2.93, v1: 7.73, top: 230 };
/** Spire: half its width at the foot, the height of the foot and of the copper tip, and the top of the weather vane. */
export const SPIRE = { u: -1.68, v: 5.33, r: 1.5, foot: 231.2, tip: 246.5, vane: 248.9 };
/** Nærstadkapellet, a burial chapel of 3.3 by 4.7 m from the late 1700s. It is not on the map and hidden by a tree in the scan: size from Wikipedia, place and height from a photo from 2002. */
export const CHAPEL = { u0: 3.4, u1: 6.7, v0: 15, v1: 19.7, eave: 217.35, ridge: 219.6 };
/** Middles of the windows along the nave, the same on both sides. */
export const WINDOWS = [6.1, 8.5, 16.7];
/** Height of a gable roof above a point, over the walls. */
export const roofAt = (b: Box & { eave: number; ridge: number }, v: number) => b.ridge - Math.abs(v - (b.v0 + b.v1) / 2) * (b.ridge - b.eave) / ((b.v1 - b.v0) / 2);
/** The dry stone wall that holds up the old churchyard to the west and south, where the scan has the edge. */
export const WALL: P2[] = [[-10.8, 14], [-9.6, 8], [-8.4, 2], [-7.4, -2.5], [-5.4, -8], [-4.6, -18.5], [2, -17.8], [10, -15.8], [18, -13.6], [30, -11.4], [42, -7.6]];
const inside = (b: Box, u: number, v: number, r: number) => u > b.u0 - r && u < b.u1 + r && v > b.v0 - r && v < b.v1 + r;
/** Within r metres of the church or the chapel. */
export const nearHaug = (u: number, v: number, r: number) => [NAVE, SACRISTY, FOOT, CHAPEL].some(b => inside(b, u, v, r));
/** No automatic trees or cars in the walls. The big trees close by are real. */
export const haugClear = (x: number, z: number) => Math.abs(x - 3453) < 40 && Math.abs(z + 706) < 40 && nearHaug(...haugUV(x, -z), 1.4);
/** Headstones: in rows facing east, as in the photos. Where each one stands is a guess. */
export function stones() {
  const o: { u: number; v: number; w: number; h: number; c: number }[] = []; let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [u0, u1, v0, v1] of [[-2, 40, -11, 27], [-27, -13, -7, 13]]) for (let u = u0; u <= u1; u += 4.2) for (let v = v0; v <= v1; v += 2.1) { const a = u + rnd() * .5, b = v + rnd() * .5, skip = rnd() < .42, w = .55 + rnd() * .6, h = .45 + rnd() * .75, c = Math.floor(rnd() * 5); if (skip || nearHaug(a, b, 2.4) || (b < -16 + a * .16 + 3) || /* the verger's ladder */ (Math.abs(a - DOOR_U) < 2.5 && b > -7 && b < 3) || (a > 21 && a < 25 && b > 7 && b < 13)) continue; o.push({ u: a, v: b, w, h, c }); }
  return o;
}
