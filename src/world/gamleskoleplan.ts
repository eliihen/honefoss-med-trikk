import type { P2 } from './kit'; import { inPoly } from './gable';
/** The old Hønefoss skole, Hønengata 9, since 2023 Frivillighetens hus: outline, levels and window rows only, no drawing. The outline is from OpenStreetMap, straightened by up to 0.4 m. Heights are from the laser scan (ground, eaves, ridges); levels on the walls and the places of the windows are measured in photos, scaled to the scan. */
export const SCHOOL = 691025471;
/** The gymnasium and swimming hall of 1971 by the river. It is still on the map and in a photo from July 2023, but in the laser scan there is a grass slope where it stood, so it is taken as pulled down. */
export const GYM = 691025470;
/** Two outbuildings behind the wing. Tall trees hang over them, so the map data has them 14 and 17 m high; the height here is a guess. */
export const SHEDS: Record<number, P2[]> = { 1041651704: [[228.6, 341.1], [226.5, 335.5], [232.8, 333], [235, 338.6]], 1041657644: [[244.8, 335.6], [239.8, 337.4], [240.2, 338.5], [238.5, 339.1], [235.6, 331.4], [242.3, 328.9]] };
export const SCHOOL_BUILDINGS = [SCHOOL, GYM, ...Object.keys(SHEDS).map(Number)];
const O: P2 = [187.9, 297.4], L0 = Math.hypot(13.9, 24.4), DU: P2 = [13.9 / L0, 24.4 / L0];
/** Metres along Hønengata towards the north and in from the street, from the south-west corner. */
export const at = (u: number, v: number): P2 => [O[0] + DU[0] * u + DU[1] * v, O[1] + DU[1] * u - DU[0] * v];
/** The house of 1891 (LONG by DEEP), the narrower part north of it (from BACK) and the wing of 1923 towards the river. */
export const LONG = 28.1, DEEP = 17.7, BACK = 6.9;
export const WING = { inner: [225.3, 318.8] as P2, se: [245.8, 310.5] as P2, ne: [249.6, 319.9] as P2, nw: [216.4, 333.4] as P2 };
/** The clock tower in the inner corner: its front from left to right, seen from the yard. */
export const TOWER = { a: [221, 319.8] as P2, b: [225, 318.2] as P2, side: 4.4 };
export const LEVEL = { base: 74.8, plinth: 77.3, floors: [78.5, 82.4, 86.55], heads: [80.9, 84.8, 88.5], cornice: 86.1, eave: 89.05, ridge: 94.2, low: 91.5, tower: 92.5, spire: 101.7 };
/** Middles of the windows: three and three along the house of 1891, and along the wing from the tower. */
export const WEST = [2.15, 4.65, 7.15, 11.55, 14.05, 16.55, 21, 23.5, 25.95], YARD = [...WEST, 29.3, 31.8, 34.3], SOUTH = [1.35, 4.35, 7.4, 10.45, 13.45, 16.5, 19.5], SOUTH_TOP = [1.3, 3.85, 6.35, 8.85, 11.45, 14.05, 16.65, 19.25];
/** Counterclockwise, without the tower, the porch, the stair tower and the sheds, which are drawn on their own. */
export const OUTLINE: P2[] = [at(0, 0), at(0, DEEP), TOWER.a, TOWER.b, WING.inner, WING.se, WING.ne, WING.nw, at(LONG, BACK), at(LONG, 0)];
/** The shelter in the forecourt, and the fence round that and along the yard, with the gate between its two parts. All are where the scan and the photo from 2023 agree; the last few metres in the east are a guess. */
export const SHELTER: P2 = [198.3, 282], FENCE: P2[] = [[186.4, 296.3], [186.8, 284.5], [191, 280.6], [203, 274.6]], FENCE2: P2[] = [[206.2, 273.2], [214, 270.9], [222.5, 268.8], [231, 266.8]];
/** The asphalt between the house, the fence and the slope down to the river. */
export const COURT: P2[] = [[187.1, 285], [191.2, 281], [203, 275], [206.2, 273.6], [214, 271.3], [222.5, 269.2], [231, 267.2], [243, 268], [247, 309.5], WING.se, WING.inner, TOWER.b, TOWER.a, at(0, DEEP), at(0, 0)];
/** x, z in the scene: no automatic trees or parked cars on the house, its steps, the sheds or the shelter. */
export const gamleskoleClear = (x: number, z: number) => { if (x < 180 || x > 256 || -z < 270 || -z > 340) return false; const n = -z, near = (c: P2, r: number) => Math.hypot(x - c[0], n - c[1]) < r; return inPoly(x, n, OUTLINE) || near(SHELTER, 3.6) || near([221.5, 316], 4) || near(at(7, 19), 3.4) || near(at(21, 19), 3.4) || near(at(-1.5, 8.8), 3.2) || near(at(39.2, 4), 3); };
