import type { P2 } from './kit';
import { inside } from './stationplan';
/** The red brick building between Øya and Pipeplassen (no drawing). The illustration booklet for Øya has a new building there, up to +90.5 (page 6): PLAN is its outline, traced from the
 *  booklet. Nothing shows what it will look like, so levels, windows, shops and the roof terrace are ours. It is a little smaller than the outline in the north, where Elvelangs passes. */
export const PLAN: P2[] = [[-153.5, 70.5], [-133.75, 74.8], [-130.3, 58.6], [-123.9, 59.9], [-125.6, 37.6], [-151.4, 43.2]];
export const MAX = 90.5;
/** The high wing by the square and the lower one behind it, counter-clockwise. */
export const SOUTH: P2[] = [[-151.35, 43.25], [-125.65, 37.67], [-123.96, 59.85], [-130.32, 58.57], [-152.2, 54.13]];
export const NORTH: P2[] = [[-152.2, 54.13], [-131.25, 58.38], [-134.6, 74.1], [-153.4, 70.0]];
/** Floors: the street floor, level with the square, and the ones above it; then the roof and the top of the parapet. */
export const FLOORS = [76.75, 81.15, 84.05, 86.95], ROOF = { south: 89.65, north: 86.95 }, TOP = { south: 90.4, north: 87.45 };
/** Trees of the map data that stand here today. */
export const loftClear = (x: number, n: number) => x > -156 && x < -121 && n > 35 && n < 77 && [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => inside(x + a, n + b, PLAN));
