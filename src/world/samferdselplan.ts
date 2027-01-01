import type { P2 } from './kit'; import { inPoly } from './gable'; import { way } from '../sim/horns';
/** Norsk Samferdselshistorisk Senter, Vinterroveien 2B, in the old goods shed at Hønefoss station: outlines and levels only, no drawing. The outline is from OpenStreetMap, heights from the laser scan. */
export const NSHS = 180066411, NSHS_BUILDINGS = [NSHS];
const O: P2 = [-786.7, 18.3], DU: P2 = [.99137, .13109];
/** Metres along the shed towards the east and across it towards the tracks, from the south-west corner. */
export const at = (u: number, v: number): P2 => [O[0] + DU[0] * u - DU[1] * v, O[1] + DU[1] * u + DU[0] * v];
export const AXIS = DU;
/** The low wing in the west, the tall shed, the lower gable and the flat-roofed end towards the gate: walls from and to, along u and v. */
export const WEST = { u0: .2, u1: 25.5, v0: 1.1, v1: 8.7 }, HALL = { u0: 25.5, u1: 70.4, v0: 4.5, v1: 15.6 }, LOW = { u0: 70.4, u1: 78.2, v0: 5.2, v1: 9.8 }, FLAT = { u0: 70.4, u1: 86, v0: 9.8, v1: 15.7 };
/** The closed part under the deep roof, its front in line with the low wing. From photos on the centre's own site. */
export const DEEP = { u0: 25.5, u1: 61.6, v0: 1.1, v1: 4.5 };
/** Roofs: the height at some v, as straight lines between the points (v, height). */
export const ROOF: Record<'west' | 'hall' | 'bare' | 'low' | 'flat', P2[]> = { west: [[.3, 100.45], [4.75, 102.3], [9.6, 100.25]], hall: [[-.3, 99.95], [4.6, 101.05], [10.6, 104.3], [16, 101]], /** where the roof stops short of the eastern part of the deck */ bare: [[3.7, 100.56], [10.6, 104.3], [16, 101]], low: [[4.8, 101], [8.5, 103.05], [11.3, 101.45]], flat: [[9.6, 100.95], [16, 100.05]] };
export const SHORT = 61.6;                                                                       // the deep roof ends here
export const roofAt = (p: P2[], v: number) => { let i = 0; while (i + 2 < p.length && p[i + 1][0] < v) i++; const [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); };
/** Loading decks at the height of a goods wagon's floor: round the west wing, along the south side, and the long one that runs on westwards. Each is u0, u1, v0, v1. */
export const DECK = 97.5, DECKS: [number, number, number, number][] = [[-62, -11, 0, 6], [-11, 0, -1.4, 11.2], [0, 25.5, -1.4, 11.2], [25.5, 67.5, -.5, 4.5]], GROUND = 96.35, BASE = 95.6;
/** The siding the veteran train stands on, from the gate westwards (OpenStreetMap ways 54, 206, 207, 211, 210, 213). */
export const SIDING = way([[-663, 16.2], [-676.3, 12.5], [-683.4, 10.5], [-693, 7.8], [-697.5, 6.6], [-720.2, 3], [-758.8, -2.4], [-776.8, -4.8], [-783.6, -5.3], [-794.5, -5.6], [-806.1, -4.8], [-816.9, -3.8]]);
/** El 11 2085 and two coaches: lengths over the couplings, and how far from the gate the front stands. By the gate after the photo of January 2022; further in, where the laser scan has it, when the drive to the new station's car park crosses the siding. */
export const TRAIN = [14.45, 23.3, 23.3], FRONT = { gate: 2.2, yard: 77.6 };
/** Gantry crane that lifted goods between wagons and lorries: middle of the beam, half the distance between the legs, half the length of the beam, top. From the laser scan; the southern legs stand .4 m further north, to clear the new station's ramp. */
export const CRANE = { at: [-737, -18.75] as P2, legs: 4.45, beam: 5.55, top: 106.3 };
/** The fence towards the road, with two double gates; placed by sighting from the camera of the photo. */
export const FENCE: P2[] = [[-659.2, -9], [-660.4, -1], [-660.8, 7], [-660.6, 23.4], [-659.6, 30.4], [-658.6, 36.5]], GATES: [number, number][] = [[1, 2], [3, 4]];
/** Where the gag is played: in the yard between the shed and the train, looking away from the shed. */
export const STAGE = at(41, -8.6), AHEAD: P2 = [DU[1], -DU[0]];
/** The asphalt in the yard, drawn here instead of the service road on the map. */
export const PAVED: P2[] = [at(-3, -15.5), at(126, -15.5), at(126.6, 2), at(87, 9), at(78, 4), at(60, 0), at(-3, -1)], nshsPaved = (x: number, z: number) => inPoly(x, -z, PAVED);
const AREA: P2[] = [at(-64, 12), at(88, 17.5), at(126, 6), at(126, -6), at(88, -18), at(52, -46), at(40, -44), at(38, -29), at(-26, -28), at(-64, -3)];
export const nshsClear = (x: number, z: number) => inPoly(x, -z, AREA);
