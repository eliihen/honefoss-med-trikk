import type { P2 } from './kit';
/** Jevnaker rådhus: Jevnaker samfunnshus on Nesbakken, Kirkegata 6, where the municipality has its offices and council, and the fire station built on to it. Outlines and levels only, no drawing.
 *  Measured in the building's own axes: u along the front towards the north-east, v into the building towards the north-west. Outlines are from OpenStreetMap and heights from the laser scan.
 *  What lies in front of or behind the roof edge (balcony, walls, windows, sign, flagpole) is measured in a press photo of the front, by fitting a camera to eleven roof corners the scan shows. */
export const RADHUS_BUILDINGS = [529661931, 529661928];
const O: P2 = [6949, 8152.8]; export const AXIS: P2 = [.63556, .77205];
/** From the building's axes to east and north. */
export const radhus = (u: number, v: number): P2 => [O[0] + AXIS[0] * u - AXIS[1] * v, O[1] + AXIS[1] * u + AXIS[0] * v];
/** The ground in front, the upper floor (level with the ground behind) and the roofs. */
export const LEVEL = { front: 141.75, upper: 145.05, roof: 148.5, station: 145.45, box: 149.95, lantern: 152.1 };
/** Edge of the main roof, counterclockwise. */
export const ROOF: P2[] = [[-.6, .1], [.2, -.9], [23.3, -1.2], [23.3, -5.7], [25.2, -7.8], [40.5, -7.9], [42.7, -6.1], [43.1, 14.5], [41.9, 15.6], [42.1, 37.2], [35.7, 37.3], [35.3, 34.5], [32.8, 32], [32.8, 29.5], [30, 27], [30, 24.4], [28.6, 22.9], [21.1, 23.1], [19.4, 24.7], [19.7, 40.4], [1.4, 40.7], [-.7, 42.9], [-32.3, 43.6], [-33.4, 42.6], [-33.6, 40.9], [-36.5, 40.9], [-36.8, 29.6], [-.4, 29]];
/** The walls below it. The front is from the photo; how far back the others stand is a guess. */
export const WALLS: P2[] = [[.3, .4], [25.2, .4], [25.2, -6.2], [40.8, -6.2], [40.8, 36.4], [36.4, 36.4], [36.1, 34.2], [33.6, 31.7], [33.6, 29.2], [30.8, 26.7], [30.8, 24.1], [28.9, 22.1], [20.7, 22.2], [18.6, 24.3], [18.8, 39.6], [1, 39.9], [-1.1, 42.1], [-32, 42.8], [-32.8, 40.1], [-36.5, 40.1], [-36.5, 30.4], [.3, 30]];
/** The balcony, from the corner by the fire station round the council wing to where the ground comes up on the far side. The last two points are at the wall. */
export const BALCONY: P2[] = [[-.5, .4], [-.8, -1.1], [.1, -1.9], [22.4, -2], [22.4, -6.2], [24.8, -8.7], [40.9, -8.8], [43.7, -6.5], [43.9, 14.3], [40.8, 14.3]];
/** The fire station and the low room behind it, which is missing on the map but there in the scan. */
export const STATION: P2[] = [[-23.3, 0], [-22.2, -.8], [-9.8, -1], [-8.8, 0], [-8.7, 1.6], [-.3, 1.5], [.2, 13.5], [-10.9, 13.6], [-10.9, 21.4], [-18.5, 21.4], [-18.5, 13.9], [-22, 14], [-22.9, 13.2]];
/** The storey-high box on the roof of the council wing: u, u, v, v. */
export const BOX = [25.2, 35.2, -6.2, 9.6] as const;
/** The roof light over the hall: middle, half the width at the foot and at the top. */
export const LANTERN = { u: 17.1, v: 12.4, foot: 3.1, top: 1.6 };
/** Flagpole on the lawn, and its height above sea level at the top. */
export const POLE: [number, number, number] = [25.5, -22, 158.7];
/** The birch on the lawn, by the scan and the photo: place and top. */
export const BIRCH: [number, number, number] = [13.3, -27.4, 151.9];
const inside = (u: number, v: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > v) !== (p[j][1] > v) && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
export const under = (u: number, v: number) => inside(u, v, ROOF) || inside(u, v, BALCONY) || inside(u, v, STATION);
/** x, z in the scene: no automatic trees or parked cars here. */
export const radhusClear = (x: number, z: number) => { const e = x - O[0], n = -z - O[1]; if (Math.hypot(e, n) > 70) return false; const u = e * AXIS[0] + n * AXIS[1], v = -e * AXIS[1] + n * AXIS[0]; for (const [a, b] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (under(u + a, v + b)) return true; return Math.hypot(u - POLE[0], v - POLE[1]) < 3 || Math.hypot(u - BIRCH[0], v - BIRCH[1]) < 7; };
