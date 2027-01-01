import { keyed } from './gags'; import { cruise } from './pranks';
/** The restless weather vane on Haug kirke. A gust gets it spinning, it takes off like a helicopter, circles the spire and lands askew. The verger puts it right with a very long ladder, and is taken for a ride.
 *  Told without words. Timing only, no rendering here. The stage is outside the tower door: metres, x to the left (east) and z ahead (south) seen from the door, y up from the ground there. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, TAU = 2 * Math.PI;
export const VANE = 72, GUST = 3, LIFT = 9, LAND = 23, OPEN = 11.4, OUT = 12, LOOKED = 25.4, IN = 27.8, BACK = 28.4, SET = 31.6, UP = 33.2, EXTEND = 34.6, TALL = 38.4, CLIMB = 38.8, TOP = 47.4, RIGHT = 49.2, RIDE = 49.6, STOPS = 53.2, SLIDE = 56, DOWN = 59, SHORT = 61.6, LOWER = 62.4, HOME = 63.8, INSIDE = 67.4, CLOSED = 68.4, WINK = 69.2;
/** The rod of the vane on the stage, the ladder's side of the door, and where its foot stands. */
export const AXIS = { x: .42, z: -2.58 }, FOOT_Z = 6.75, PART = 5.2, PARTS = 7;
export const near = (time: number) => time - Math.floor(time / VANE) * VANE;
/** Where the vane is, from its place on the rod: metres, turned (yaw) and leaning (tilt). At rest its tail points south, to the ladder. */
export function vane(t: number) {
  const sway = .28 * Math.sin(t * TAU * 11 / VANE) * (1 - ss(t, 2, GUST) + ss(t, WINK + .9, WINK + 2)), a = 1.1 + 2 * TAU * cruise((t - LIFT - 1.4) / (LAND - LIFT - 3), .2), r = 6.4 * ss(t, LIFT + 1, LIFT + 4) * (1 - ss(t, LAND - 4.2, LAND - 1.4)), k = t - LAND;
  const y = keyed([[LIFT, 0], [LIFT + 1.8, 2.6], [LIFT + 4.2, 1.6], [LIFT + 6.8, -7.5], [LIFT + 9.6, 1.5], [LAND - 1.2, 2.2], [LAND, 0]], t), crooked = .5 * ss(t, LAND - .08, LAND + .08) * (1 - ss(t, TOP + .7, RIGHT));
  return { x: r * Math.cos(a), y, z: r * Math.sin(a), yaw: sway + 26 * TAU * cruise((t - GUST) / (LAND - GUST), .3) + 3 * TAU * cruise((t - RIDE) / (STOPS - RIDE), .25) + .5 * Math.sin((t - WINK) * 26) * ss(t, WINK, WINK + .15) * (1 - ss(t, WINK + .5, WINK + .9)),
    tilt: crooked + (k > 0 && k < 1.6 ? .3 * Math.sin(k * 15) * (1 - k / 1.6) ** 2 : 0), /** leans into the bend in flight */ bank: .3 * ss(t, LIFT + 1, LIFT + 3) * (1 - ss(t, LAND - 3, LAND - 1.2)), flying: t > LIFT && t < LAND };
}
export type Job = 'inside' | 'walk' | 'look' | 'carry' | 'raise' | 'crank' | 'climb' | 'push' | 'ride' | 'dizzy' | 'slide';
const DOOR = -2.55, HOLD = 4.15, line = (a: number, b: number, x: number) => a + (b - a) * x;
/** The verger. up: how far up the ladder, 0 to 1. */
export function verger(t: number): { job: Job; x: number; z: number; up: number; v: number; /** which way he walks along z */ way: 1 | -1 } {
  const go = (job: Job, a: number, b: number, t0: number, t1: number) => ({ job, x: .02, z: line(a, b, cruise((t - t0) / (t1 - t0), .12)), up: 0, v: Math.abs(b - a) / (t1 - t0), way: (b > a ? 1 : -1) as 1 | -1 }), at = (job: Job, up = 0) => ({ job, x: AXIS.x, z: FOOT_Z + .35, up, v: 0, way: -1 as const });
  /** round to the outer side of the ladder, or back beside it */
  const round = (k: number, way: 1 | -1) => ({ job: 'walk' as const, x: line(.02, AXIS.x, ss(k, .6, 1)) - .55 * Math.sin(k * Math.PI), z: line(HOLD, FOOT_Z + .35, k), up: 0, v: 2, way });
  if (t < OUT || t > INSIDE) return { ...go('inside', DOOR, DOOR, 0, 1), v: 0 }; if (t < 15) return go('walk', DOOR, 5.4, OUT, 15); if (t < LOOKED) return { ...go('look', 5.4, 5.4, 0, 1), v: 0 }; if (t < IN) return go('walk', 5.4, DOOR, LOOKED, IN); if (t < BACK) return { ...go('inside', DOOR, DOOR, 0, 1), v: 0 };
  if (t < SET) return go('carry', DOOR, HOLD, BACK, SET); if (t < UP) return { ...go('raise', HOLD, HOLD, 0, 1), v: 0 }; if (t < EXTEND) return round((t - UP) / (EXTEND - UP), 1); if (t < CLIMB) return at('crank'); if (t < TOP) return at('climb', cruise((t - CLIMB) / (TOP - CLIMB), .08)); if (t < RIDE) return at('push', 1); if (t < STOPS) return at('ride', 1); if (t < SLIDE) return at('dizzy', 1);
  if (t < DOWN) return at('slide', 1 - cruise((t - SLIDE) / (DOWN - SLIDE), .15)); if (t < SHORT) return at('crank'); if (t < LOWER) return round(1 - (t - SHORT) / (LOWER - SHORT), -1); if (t < HOME) return { ...go('raise', HOLD, HOLD, 0, 1), v: 0 }; return go('carry', HOLD, DOOR, HOME, INSIDE);
}
/** The ladder: the foot's z, how far it is raised (0 on his shoulder, 1 against the spire) and how far it is drawn out (0 to 1). */
export const ladder = (t: number) => ({ here: t > BACK && t < INSIDE, z: verger(t < SET ? t : t > HOME ? t : SET + .01).z + PART / 2, raised: ss(t, SET, UP) * (1 - ss(t, LOWER, HOME)), long: ss(t, EXTEND, TALL) * (1 - ss(t, DOWN, SHORT)) });
/** The tower door, 1 when wide open. */
export const door = (t: number) => ss(t, OPEN, OPEN + .5) * (1 - ss(t, INSIDE + .1, CLOSED));
