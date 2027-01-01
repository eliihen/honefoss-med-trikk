import { frame, type P2 } from './kit'; import { inPoly } from './gable';
/** Ringerikes Kornsilo, Asbjørnsens gate 10 (founded 1951): outlines and levels only, no drawing.
 *  Everything is in the silo's own axes, uv(u, v): u along the railway towards the east-north-east, v away from the street. Outlines are from OpenStreetMap, corrected with the laser scan; heights (metres above sea level) are from the scan. */
const ORIGIN: P2 = [800, 923], A = 17.8 * Math.PI / 180;
export const AXIS: P2 = [Math.cos(A), Math.sin(A)], F = frame(ORIGIN, AXIS);
export const uv = (u: number, v: number): P2 => { const q = F(u, v, 0); return [q[0], q[1]]; };
export const back = (x: number, n: number): P2 => { const e = x - ORIGIN[0], m = n - ORIGIN[1]; return [e * AXIS[0] + m * AXIS[1], m * AXIS[0] - e * AXIS[1]]; };
/** The silo itself, the mill beside it, the hall to the west, the shop by the street and the three steel silos across the railway. */
export const SILO_BUILDINGS = [1041637865, 1041637866, 690998161, 690998162, 1041637847, 1041637848, 1041637849];
export interface Box { u: [number, number]; v: [number, number]; top: number }
export const MILL: Box = { u: [-21.9, -11.8], v: [-12.1, -.9], top: 95.8 }, MIDDLE: Box = { u: [-11.8, -2], v: [-11.9, -.9], top: 96.5 }, FRONT: Box = { u: [-7.3, -2], v: [-17, -11.9], top: 95.8 };
export const TOWER: Box = { u: [-2, 3.4], v: [-17, -.9], top: 120.6 }, SHOULDER: Box = { u: [3.4, 7], v: [-17, -12.2], top: 115.9 }, BINS: Box = { u: [3.4, 17.4], v: [-12.2, -.8], top: 117.2 };
/** The gallery with the conveyors, on top of the round silos. */
export const GALLERY: Box = { u: [17.4, 48.1], v: [-10.7, -2.6], top: 119.1 };
export const HALL: Box = { u: [-42.3, -22], v: [-29.5, -1], top: 90 }, SHOP: Box = { u: [-42.3, -34.1], v: [-50.4, -29.7], top: 86.2 };
export const BOXES = [MILL, MIDDLE, FRONT, TOWER, SHOULDER, BINS, GALLERY, HALL, SHOP];
/** The concrete silos in two rows, three narrow and two wide in each: middle and radius. The row along the railway is only known from the scan. */
export const ROUND: [number, number, number][] = [[20.1, -10.5, 2.65], [25.4, -10.5, 2.65], [30.7, -10.5, 2.65], [38.3, -10.7, 3.7], [45.7, -10.7, 3.7], [20.1, -3.3, 2.65], [25.4, -3.3, 2.65], [30.7, -3.3, 2.65], [38.3, -2.5, 3.7], [45.7, -2.5, 3.7]];
export const ROUND_TOP = 115.7;
/** The steel silos: middles; the eaves and the tip of the cone. */
export const STEEL: P2[] = [[52.4, 33.5], [68.3, 35.6], [84.4, 37.6]], STEEL_R = 7.55, STEEL_EAVE = 98.8, STEEL_TIP = 102.9;
/** The conveyor bridge over the railway, its underside, and the walkway over the steel silos. */
export const BRIDGE: [P2, P2] = [[43.1, .4], [43.6, 31.4]], BRIDGE_LOW = 91.3, WALK = 104;
/** The baskets of stone towards the street, with the gate between them. Too thin for the scan, which smears them; their height and the gate are measured in the photo. */
export const STONES: [P2, P2, number][] = [[[-32.4, -50.6], [-5.3, -50.6], 85.2], [[4, -50.6], [26, -52.6], 85.2]];
/** The two conveyors that load lorries: from and to, u, v and height. The gag in sim/grain.ts plays below the end of the first. */
export const ARMS: { from: [number, number, number]; to: [number, number, number]; wall?: number }[] = [{ from: [6.9, -19.6, 86.2], to: [12.2, -19.3, 88.5] }, { from: [20.6, -12.9, 86], to: [21.2, -18.8, 87], wall: 91.5 }], SPOT: P2 = [12.2, -19.3];
const SITE = ([[-43.5, -52], [28, -54], [25, -14], [51, -15.5], [51, 2.5], [-43.5, 1]] as P2[]).map(p => uv(...p));
export const siloClear = (x: number, z: number) => inPoly(x, -z, SITE) || STEEL.some(s => { const [a, b] = uv(...s); return Math.hypot(x - a, -z - b) < STEEL_R + 1.5; });
