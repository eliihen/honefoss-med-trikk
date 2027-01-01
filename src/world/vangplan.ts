import type { P2 } from './kit'; import { inPoly } from './gable';
/** Vang skole in Haugsbygd, built in 1917, 1969 and 2000, and Haugsbygd Arena from 2023. No drawing here.
 *  Metres in the school's own axes: u eastwards from the front of the yellow house, v northwards from its south end. Outlines from OpenStreetMap, heights above sea level from the laser scan.
 *  The arena took the place of the gym and is neither on the map nor in the scan. Its front was measured in a photo with a known lens (File:Haugsbygd Arena ved Vang skole …, Wikimedia Commons): 35 m wide, 8 m high and facing due north. The hall behind was measured against that front in the builder's drone photo (psju.no). Where it all stands is from satellite pictures (Sentinel-2, 2021 against 2025 and 2026), to within about 5 m. The ground was lowered along the hall's south and east sides when it was built; the terrain here is from before. */
export const VANG_BUILDINGS = [308441481];
const O: P2 = [3591.1, 730.6], K = Math.hypot(1, .0566), C = 1 / K, S = .0566 / K;
export const uv = (u: number, v: number): P2 => [O[0] + u * C - v * S, O[1] + u * S + v * C];
/** One roof: [u from, u to, v from, v to], the side its eave is on, and the heights there and at the opposite side. */
export interface Part { r: [number, number, number, number]; side: 's' | 'e' | 'n' | 'w'; eave: number; top: number }
export const PARTS = {
  // the wing of 2000 with the main entrance, highest towards the north
  entry: { r: [-11, 24.5, -17, -6], side: 's', eave: 216.5, top: 219.5 }, box: { r: [-14.6, -11, -16.1, -12.8], side: 'w', eave: 214.7, top: 215.5 }, behind: { r: [10.6, 25.7, -6, 1.4], side: 'n', eave: 215.85, top: 217.85 },
  west: { r: [-18.6, -7.7, -40, -17], side: 'w', eave: 212.85, top: 215.85 }, lantern: { r: [-7.7, -2.5, -29, -17], side: 'w', eave: 216.2, top: 217.85 }, back: { r: [-7.7, 1.2, -38.5, -29], side: 'e', eave: 212.2, top: 214.7 }, side: { r: [-2.5, 1.2, -29, -19.1], side: 'e', eave: 212.2, top: 213.3 }, porch: { r: [-2.5, 16.5, -19.1, -17], side: 's', eave: 212.3, top: 212.9 },
  // lean-tos on the yard side of the yellow house and of the wing north of it
  yard: { r: [10.2, 13.6, 1.4, 28.6], side: 'e', eave: 215, top: 217.4 }, yard2: { r: [10.2, 13.6, 28.6, 45], side: 'e', eave: 215, top: 217.4 },
  // the red wings to the north and along the yard, each with a row of windows where one roof steps up from the other
  north: { r: [.7, 10.2, 28.6, 46.5], side: 'w', eave: 216.25, top: 218.95 }, low: { r: [.7, 4, 46.5, 67.3], side: 'w', eave: 216.2, top: 217.2 }, high: { r: [4, 11.2, 46.5, 69.6], side: 'w', eave: 218.7, top: 220.9 },
  class: { r: [11.2, 72.8, 50.3, 60.2], side: 'n', eave: 216.35, top: 219.1 }, sunny: { r: [11.2, 72.8, 44.7, 50.3], side: 's', eave: 215.6, top: 217.15 },
} satisfies Record<string, Part>;
/** The yellow house: eaves, ridge and how steep the roof is towards the street and towards the yard. */
export const YELLOW = { p: [[0, 0], [10.2, 0], [10.2, 28.6], [0, 28.6], [0, 19.5], [-.6, 19.5], [-.6, 9.1], [0, 9.1]] as P2[], eave: 220, ridge: 225.2, steep: .945, flat: .6 };
export const LINK = { r: [2.9, 10.6, -6, 0] as Part['r'], top: 219.8 };
/** The two storeys along the front (u0 to u1, mid to north), and the sports hall behind (h0 to h1, south to mid), which is lower and narrower. */
export const ARENA = { u0: 68.8, u1: 103.9, north: 85.5, mid: 68, south: 17, top: 219.8, h0: 72.8, h1: 103.3, hall: 218.3 };
export const rect = ([a, b, c, d]: Part['r']): P2[] => [uv(a, c), uv(b, c), uv(b, d), uv(a, d)];
/** Height of the roof over a point, or null outside. */
export function roofAt(u: number, v: number) {
  let h = -1; const within = (r: Part['r']) => u >= r[0] && u <= r[1] && v >= r[2] && v <= r[3];
  for (const { r, side, eave, top } of Object.values(PARTS) as Part[]) if (within(r)) { const k = side === 'w' ? (u - r[0]) / (r[1] - r[0]) : side === 'e' ? (r[1] - u) / (r[1] - r[0]) : side === 's' ? (v - r[2]) / (r[3] - r[2]) : (r[3] - v) / (r[3] - r[2]); h = Math.max(h, eave + (top - eave) * k); }
  const y = YELLOW; if (within([0, 10.2, 0, 28.6])) h = Math.max(h, Math.min(y.eave + Math.min(u, v, 28.6 - v) * y.steep, y.ridge - (u - (y.ridge - y.eave) / y.steep) * y.flat)); if (within([-.6, 5.5, 9.1, 19.5])) h = Math.max(h, y.eave + Math.min((u + .6) * y.steep, Math.min(v - 9.1, 19.5 - v) * y.steep * 1.058)); /* the hip over the middle */ if (within(LINK.r)) h = Math.max(h, LINK.top); if (within([ARENA.u0, ARENA.u1, ARENA.mid, ARENA.north])) h = Math.max(h, ARENA.top); if (within([ARENA.h0, ARENA.h1, ARENA.south, ARENA.mid])) h = Math.max(h, ARENA.hall);
  return h < 0 ? null : h;
}
const FREE = ([[-20, 28, -42, 4], [-3, 16, -2, 72], [10, 71, 42, 62], [66, 107, 14, 91], [-34, 0, -20, 0]] as Part['r'][]).map(rect);
/** No automatic trees or parked cars inside the walls, in front of the entrances or on the forecourt. */
export const vangClear = (x: number, z: number) => x > 3540 && x < 3710 && z < -670 && z > -850 && FREE.some(p => inPoly(x, -z, p));
