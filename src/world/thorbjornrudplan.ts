import type { P2, P3 } from './kit';
/** Thorbjørnrud Hotell in Jevnaker: outlines and levels only, no drawing. The white villa (Direktørboligen) and the hotel behind it, low wings with one-sided roofs round small courtyards.
 *  Measured in the hotel's own axes: u metres east and v metres north from O, turned 3.4° so that both follow the walls. Outlines are from OpenStreetMap, and every roof is a plane fitted to the laser scan (0.4 m a metre in nearly all of them). Heights are metres above Z. */
export const THORB_BUILDINGS = [12765087, 947867085, 179846411, 947867112, 947863270];
export const O: P2 = [7760, 8270], Z = 130, TURN = -.05956; const c = Math.cos(TURN), s = Math.sin(TURN);
export const at = (u: number, v: number): P2 => [O[0] + u * c - v * s, O[1] + u * s + v * c], at3 = (u: number, v: number, h: number): P3 => [...at(u, v), Z + h];
/** Local metres east and north to the hotel's axes. */
export const uv = (x: number, n: number): P2 => { const a = x - O[0], b = n - O[1]; return [a * c + b * s, b * c - a * s]; };
/** u0, u1, v0, v1 */
export type Rect = [number, number, number, number];
/** A wing with a one-sided roof. up: which way the roof rises; the wall on that side stands up over the flat roofs. windows: a band under the eave. */
export interface Shed { r: Rect; up: 'n' | 's' | 'e' | 'w'; lo: number; hi: number; windows?: boolean; vents?: boolean }
export const SHEDS: Record<string, Shed> = {
  south: { r: [11.9, 41.1, -1.6, 6.8], up: 'n', lo: 13, hi: 16.4 }, tower: { r: [26, 38.3, 8.6, 19.4], up: 'w', lo: 14.1, hi: 19 }, towerPorch: { r: [20.9, 26, 12, 16.1], up: 'e', lo: 15.5, hi: 17.7 },
  galleryWest: { r: [11.7, 40.7, 21.4, 28.1], up: 's', lo: 13.1, hi: 15.8 }, galleryEast: { r: [40.7, 57.3, 16.6, 28.1], up: 's', lo: 13.1, hi: 17.7 }, entrance: { r: [40.7, 53.5, 11.4, 16.6], up: 'n', lo: 13.9, hi: 16, windows: true },
  link: { r: [9.9, 18.3, 29.2, 37], up: 'w', lo: 13, hi: 16.3 }, west: { r: [-.4, 7, 34.6, 52.9], up: 'e', lo: 12.2, hi: 15.2, windows: true },
  north1: { r: [4.9, 26.8, 72.7, 79.9], up: 's', lo: 11.4, hi: 14.4, windows: true, vents: true }, north2: { r: [28.4, 50.2, 68.7, 76.1], up: 's', lo: 11.4, hi: 14.4, windows: true, vents: true },
  court1: { r: [12.1, 26.8, 54.5, 62], up: 'n', lo: 11.5, hi: 14.4, windows: true }, court2: { r: [28.4, 43, 50.9, 58], up: 'n', lo: 11.5, hi: 14.3, windows: true }, court3: { r: [11.9, 26.5, 38, 45.3], up: 's', lo: 12.3, hi: 15.2, windows: true }, court4: { r: [28.2, 43, 34.3, 41.8], up: 's', lo: 12.3, hi: 15.2, windows: true },
  mid1: { r: [46.5, 53.5, 31, 45.5], up: 'w', lo: 12.2, hi: 15, windows: true }, mid2: { r: [50, 57.2, 52.3, 67.1], up: 'w', lo: 11.4, hi: 14.4, windows: true, vents: true }, mid3: { r: [53, 60.6, 68.5, 83.1], up: 'w', lo: 11.6, hi: 14.5, windows: true, vents: true },
  east1: { r: [66, 73.3, 30.9, 48.8], up: 'w', lo: 11.4, hi: 14.3, windows: true, vents: true }, east2: { r: [69, 77, 50.6, 69.5], up: 'w', lo: 11.4, hi: 14.6, windows: true, vents: true }, east3: { r: [73, 80.6, 70.3, 92.1], up: 'w', lo: 11.5, hi: 14.4, windows: true, vents: true },
  hall: { r: [57.3, 73.4, 4.5, 21.6], up: 'n', lo: 14.4, hi: 21.2 }, hallNorth: { r: [57.3, 75, 25, 28.2], up: 's', lo: 14, hi: 15.3 },
  store: { r: [81, 87.5, -9, -.3], up: 'e', lo: 14.3, hi: 16.9 },
};
/** The big hall by the water, with glass in both ends. */
export const HALL: Shed = { r: [35.3, 52.2, 94.1, 119.9], up: 'e', lo: 9.55, hi: 18.1 };
/** Flat roofs: corridors with glass from floor to roof. floor: a bridge, open underneath. white: walls without glass. round: the end to the east is an apse. */
export interface Flat { r: Rect; h: number; floor?: number; white?: boolean; round?: boolean }
export const FLATS: Flat[] = [
  { r: [8.1, 11.7, 17.6, 38], h: 13.35 }, { r: [11.7, 24, 18.6, 21.6], h: 12.6 }, { r: [24, 26.2, 9.6, 21.6], h: 13.4, white: true }, { r: [26, 35.4, 19.2, 21.6], h: 14.4, white: true }, { r: [13.8, 32.6, 6.6, 9.6], h: 13.2 }, { r: [41, 45.3, -1, 4.2], h: 13.7, white: true },
  { r: [7, 9.1, 36.3, 63], h: 12.6 }, { r: [2.1, 9.1, 52.7, 62.5], h: 12.7 }, { r: [6.3, 9.1, 62.5, 73], h: 11.7 }, { r: [9, 28.6, 70.1, 73], h: 11.8 }, { r: [24.7, 28.6, 63, 70.2], h: 11.85 }, { r: [26.6, 51, 66.5, 69], h: 11.9 },
  { r: [9, 32.6, 61.8, 64], h: 11.95 }, { r: [26.6, 41.3, 57.8, 60.3], h: 11.9 }, { r: [26.6, 28.6, 55.7, 62], h: 12 }, { r: [9, 28.4, 35.9, 38.2], h: 12.65 }, { r: [24.6, 46.6, 32.2, 34.5], h: 12.6 }, { r: [26.4, 28.4, 34.3, 41], h: 12.65 }, { r: [43.9, 47.2, 32.2, 55], h: 12.6 }, { r: [42.8, 44.1, 34.3, 38.7], h: 12.6 },
  { r: [47.6, 50.2, 54.9, 69], h: 11.95 }, { r: [47, 69.2, 48.3, 51.3], h: 11.95 }, { r: [47, 50.2, 51, 55], h: 12.3 }, { r: [50, 55.8, 66.9, 68.7], h: 12 }, { r: [51.2, 53.2, 68.5, 83.2], h: 11.95 },
  { r: [63.8, 66.2, 32.7, 50], h: 11.9 }, { r: [67.3, 69.2, 48.7, 72.6], h: 11.6 }, { r: [69, 73.2, 69.3, 74.7], h: 11.9 }, { r: [71.2, 73.2, 74.6, 90.4], h: 12.3 },
  { r: [51.2, 54.2, 83, 94.2], h: 11.8, floor: 8.6 }, { r: [52.1, 54.2, 94.1, 101.4], h: 12.7, white: true }, { r: [52.1, 60.6, 106.4, 114.4], h: 12.2, white: true }, { r: [52.1, 58.3, 101.3, 106.4], h: 15.9, white: true, round: true }, { r: [52.1, 56.8, 114.3, 119], h: 9.7, white: true }, { r: [71.6, 73.7, 90.3, 93.4], h: 9.6, white: true },
];
/** The sloping glass roof between the great hall and the wing north of it. */
export const LIGHT: Rect = [57.3, 73.4, 21.6, 25];
/** The villa: the house and its wing to the east, the porch between them, and the portico towards the lake. */
export const VILLA = { house: [-10.7, 1.3, 5, 28.1] as Rect, wing: [-5, 7.1, 20.6, 28.1] as Rect, porch: [1.3, 3.7, 17.4, 20.6] as Rect, portico: [-14, -10.7, 13.2, 20] as Rect, floor: 11.65, eave: 14.75, knee: 18.1, inset: 1.35, slope: .84, gable: 16.7 };
/** Tents on wooden decks, the greenhouse and the kitchen garden, placed from the aerial photo of 2025 with a camera fitted to the roofs (about a metre off). */
export const TENTS: P2[] = [[19, 92.4], [-5.4, 75.4], [-37.9, 79.6], [-28.7, 67.4], [-39.5, 61.9]], GREENHOUSE: Rect = [-10.6, -6.2, -27.5, -12], POLE: P2 = [-29.9, 16.5];
export const BEDS: P2[] = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const u = -12.5 - j * 2.5, v = -32.4 - i * 3.6 - (j > 4 ? 1.5 : 0); BEDS.push([u, v]); } for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) BEDS.push([-14.5 - j * 2.8, -14 - i * 3.6 - j * .8]);
/** The round set on the lawn towards the lake, where the gag plays. */
export const SET: P2 = [-33, 38];
/** The cottage by the harbour, along one long side and round. */
export const COTTAGE: P2[] = [[-17.8, 78.9], [-16.1, 86.4], [-20.3, 87.4], [-22.1, 79.9]];
/** The jetty, and the breakwater round the small harbour north of the garden: a straight wall from the shore and a curved one. */
export const JETTY: P2[] = [[-64.5, -14], [-83, -18.5]], MOLE: P2[] = [[31, 133.2], [7, 133.2]], ARC = { u: -9, v: 137.5, r: 12.6, from: 130, to: -20 };
export const within = (r: Rect, u: number, v: number, m = 0) => u > r[0] - m && u < r[1] + m && v > r[2] - m && v < r[3] + m;
/** Height of a one-sided roof over a point. */
export const roof = (q: Shed, u: number, v: number) => { const [a, b, d, e] = q.r, t = q.up === 'n' ? (v - d) / (e - d) : q.up === 's' ? (e - v) / (e - d) : q.up === 'e' ? (u - a) / (b - a) : (b - u) / (b - a); return q.lo + (q.hi - q.lo) * t; };
/** The highest hotel roof over a point, or null outside. The villa is not included. */
export const top = (u: number, v: number) => { let h: number | null = null; for (const q of [...Object.values(SHEDS), HALL]) if (within(q.r, u, v)) h = Math.max(h ?? 0, roof(q, u, v)); for (const f of FLATS) if (within(f.r, u, v)) h = Math.max(h ?? 0, f.h); return h; };
/** Inside a house, margin m included. */
export const inHouse = (u: number, v: number, m = 0) => [...Object.values(SHEDS), HALL, ...FLATS].some(q => within(q.r, u, v, m)) || [LIGHT, VILLA.house, VILLA.wing, VILLA.porch, VILLA.portico].some(r => within(r, u, v, m));
/** x, z in the scene: no automatic trees or parked cars here. */
export const thorbClear = (x: number, z: number) => { if (x < 7650 || x > 7870 || -z < 8200 || -z > 8420) return false; const [u, v] = uv(x, -z); return inHouse(u, v, 1.6) || Math.hypot(u - SET[0], v - SET[1]) < 8 || TENTS.some(t => Math.hypot(u - t[0], v - t[1]) < 5.5) || within(GREENHOUSE, u, v, 1.5) || Math.hypot(u + 19.6, v - 83) < 5 || BEDS.some(b => Math.hypot(u - b[0], v - b[1]) < 3); };
