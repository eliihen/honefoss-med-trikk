/** The Eikli side of Byplan 431, traced from the plan's illustration map: housing on both sides of the shared street, the green courtyard behind it, what is left of the school, and the trees.
 *  Comes with Eiklibrua in phase 2. Buildings are given in the bridge's own axes (see `at` in eikli.ts), everything else in metres east and north. No rendering here. */
import { around, inside, sample, type EN } from './byplan';
import { along, at, type EikliPlan, type Way } from './eikli';

export interface Block { id: string; s: [number, number]; v: [number, number]; floors: number; color: string; /** Built into the bank: the ground floor follows the courtyard. */ bank?: boolean }
/** The map's block nearest Osloveien on the south side is left out, and those along the street are pulled back a little: the tram curve and the square need the room. */
export const BLOCKS: Block[] = [
  { id: 'N1', s: [38.5, 48.1], v: [-77, -66.2], floors: 2, color: '#e2d9cb' }, { id: 'N2', s: [28.9, 38.1], v: [-68.1, -59.2], floors: 2, color: '#cbb99e' }, { id: 'N3', s: [16.7, 26.7], v: [-32.3, -21.2], floors: 3, color: '#dfd5c5' },
  { id: 'N4', s: [11, 19.6], v: [-20.8, -13.4], floors: 3, color: '#b0775b' }, { id: 'N5', s: [25.3, 34.9], v: [-20.5, -13.4], floors: 3, color: '#ded7c7' }, { id: 'N6', s: [35.2, 43.1], v: [-21.5, -13.4], floors: 4, color: '#d1bc9f' },
  { id: 'N7', s: [48.4, 55.7], v: [-21.5, -13.4], floors: 3, color: '#dacdbc' }, { id: 'N8', s: [56, 64.5], v: [-21.5, -13.4], floors: 4, color: '#b0775b' },
  { id: 'S2', s: [7, 13.4], v: [12.8, 21.1], floors: 3, color: '#ded7c7' }, { id: 'S3', s: [13.6, 23], v: [11.6, 22.2], floors: 4, color: '#b0775b' }, { id: 'S4', s: [28.8, 38.4], v: [13.8, 25.3], floors: 3, color: '#dfd5c5' },
  { id: 'S5', s: [38.7, 48.7], v: [11.6, 23.9], floors: 4, color: '#d4c4b3' }, { id: 'S6', s: [49.1, 60.3], v: [11.9, 24.9], floors: 4, color: '#e2d9cb' }, { id: 'S7', s: [60.6, 68.5], v: [14.6, 25.8], floors: 3, color: '#b0775b' },
  { id: 'T1', s: [-15.2, -5], v: [40, 57.5], floors: 3, color: '#cbb99e' }, { id: 'T2', s: [-4.5, 9], v: [45.9, 57.5], floors: 4, color: '#dfd5c5' }, { id: 'T3', s: [9.4, 25.2], v: [42.8, 57.7], floors: 4, color: '#d1bc9f' },
  { id: 'T4', s: [25.6, 42], v: [43.3, 58], floors: 4, color: '#e2d9cb', bank: true }, { id: 'T5', s: [42.5, 55.6], v: [41.3, 57], floors: 4, color: '#b0775b', bank: true },
];
export const corners = (b: Block, m = 0): EN[] => [at(b.s[0] - m, b.v[1] + m), at(b.s[1] + m, b.v[1] + m), at(b.s[1] + m, b.v[0] - m), at(b.s[0] - m, b.v[0] - m)];
/** The north wing of Gamle Eikli skole, which the map keeps. The rest makes way for the street and the housing. */
export const SCHOOL = { id: 681415634, ring: [[8.2, -1003.4], [19.2, -998.5], [8.3, -976.6], [11.1, -975.2], [8.8, -970.5], [-4.4, -977], [.4, -987.3], [1.8, -986.7], [7.5, -998.1], [6, -998.8]] as EN[] };
export const YARD: EN[] = [[16, -970.5], [25, -963.5], [36.5, -986.5], [34.5, -990.5], [23, -993], [16.5, -975.5]];
/** The round places in the courtyard: east, north, radius. */
export const ROUNDS: [number, number, number][] = [[11.6, -1062.1, 5.4], [18.6, -1062.1, 4.6]];
export const BED = { x: 40.7, n: -1053.2, a: 5.2, b: 3 };
export const PATHS: Way[] = [
  { id: 'gard-vest', w: 1, p: [[-20.5, -1074.4], [-10, -1074.6], [0, -1069.3], [7.4, -1064.4]] },
  { id: 'gard-nord', w: 1, p: [at(25.9, 9.4), at(25.9, 23), [11.8, -1057.4]] },
  { id: 'gard-ost', w: 1, p: [[22.9, -1061.4], [32, -1058.5], [40.5, -1057.8], [50.5, -1053.5]] },
];
/** Trees on the map: courtyard and street trees, then the ones on the river bank. */
export const TREES: EN[] = [[-6, -942.4], [-7.9, -946.9], [-4.3, -947.1], [21.4, -1002.9], [31.9, -993.6], [37.6, -996.4], [-9.7, -984.3], [27.4, -1057.6], [31.9, -1054.3], [45.3, -1058.6], [-3.6, -1069.3], [0, -1072.9], [-5.3, -1075.7], [-19.7, -1077.6], [-20.3, -1060.7], [-11.4, -1070.7], [57.1, -1051.1], [65.7, -1058.3], [62.9, -1070]];
export const BANK: EN[] = [[16.9, -923.6], [13.1, -930.7], [21.4, -932.9], [19.6, -942.4], [23.1, -947.9], [34.3, -955], [30.7, -961.4], [39.3, -964], [41.4, -978.6], [52.1, -987.4], [52.1, -999.3], [8.6, -919.7], [25.4, -938.9], [29.7, -947.9], [42.6, -970.3], [55.7, -1032.9], [63.3, -1030.7], [61.1, -1043.3], [53.6, -1049.3], [60.7, -1055], [58.9, -1064.3], [57.1, -1072.1], [66.9, -1090], [74.3, -1095.7], [74.7, -1085.7], [73.3, -1052.1], [72.6, -1060.7], [77.9, -1060.7], [70.3, -1077.6], [60.7, -1080.7]];
/** Everything between Osloveien and the bank: no cars are left standing here. */
export const SITE: EN[] = [[-13, -942], [14, -957], [38, -1003], [56, -1035], [60, -1084], [-23, -1108], [-19.5, -1040], [-17.5, -1000]];
const paths = PATHS.map(p => ({ w: p.w, q: sample(p.p, 1, p.w) }));
const box = around([...BLOCKS.flatMap(b => corners(b).map(p => [...p, 1] as const)), ...YARD.map(p => [...p, 1] as const), ...SCHOOL.ring.map(p => [...p, 1] as const), ...ROUNDS.map(([x, n, r]) => [x, n, r + 1] as const), [BED.x, BED.n, BED.a + 1], ...paths.flatMap(p => p.q.map(o => [o.x, o.n, p.w + 1] as const))]);
/** Is a place on, or within `m` metres of, something built here? */
export const built = (x: number, n: number, m = 1.5) => { if (!box(x, n, m * 1.5)) return false; const [s, v] = along(x, n); return BLOCKS.some(b => s > b.s[0] - m && s < b.s[1] + m && v > b.v[0] - m && v < b.v[1] + m) || inside(YARD, x, n) || inside(SCHOOL.ring, x, n) || ROUNDS.some(r => Math.hypot(x - r[0], n - r[1]) < r[2] + m) || Math.hypot((x - BED.x) / (BED.a + m), (n - BED.n) / (BED.b + m)) < 1 || paths.some(p => p.q.some(o => Math.hypot(o.x - x, o.n - n) < p.w + m)); };
/** Where trees and parked cars go when Eiklibrua comes (scene x and z). */
export function eikliClear(plan: EikliPlan) { const clear = (x: number, z: number) => plan.clear(x, -z) || built(x, -z); return { clear, noCars: (x: number, z: number) => clear(x, z) || inside(SITE, x, -z) }; }
