import { keyed, type Keys } from './gags'; import { cruise } from './pranks';
/** The engineers at Hvalsmoen build a bridge. Timing only, no rendering here, and nobody says a word.
 *  A general will not wet the boots, so six engineers carry out a bridge in three parts and lay it over the puddle, standing in the water to do it. The general marches over. Then a child in rubber boots goes straight through, and back, and the general cannot help it.
 *  Metres on a stage of its own: x to the left and z ahead as seen by someone facing the way the stage points, with the puddle at the origin. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
export type XZ = [number, number];
/** In seconds: the general stops at the water, points at it, the parts go out, attention, over the bridge, across, the child comes, in the water, all eyes on the general, the run-up, the leap, the landing, enough, parts back, and round again. */
export const LOOP = 52, HALT = 3.4, POINT = 3.9, CARRY = 6, READY = 14.6, CROSS = 16, OVER = 24, CHILD = 23.5, WADE = 26, THROUGH = 30.4, STOMP = 33.4, DOUBT = 35, RUN = 36.3, LEAP = 37.4, LAND = 38.1, ENOUGH = 43, CLEAR = 43.6, HOME = 50.4;
export const PUDDLE = { rx: 5.6, rz: 2.7 }, wet = (x: number, z: number) => (x / PUDDLE.rx) ** 2 + (z / PUDDLE.rz) ** 2 < 1;
/** The bridge: parts, length of each, width of the roadway, height of the deck, how high it is carried, where the parts wait, and where the two who carry each one stand from the middle of it. */
export const PARTS = 3, PART = 2, WIDE = 1.6, DECK = .34, RAMP = 1, LIFT = .14, STORE = -6.9, GRIP = 1.15;
export const SERGEANT: XZ = [-2.9, -4.9], partZ = (k: number) => (k - (PARTS - 1) / 2) * PART;
const TRIP = 5.4, out = (k: number) => CARRY + k * 1.5, back = (k: number) => CLEAR + (PARTS - 1 - k) * .7;
/** Height of the way across at z, when the bridge is there. */
/** What the whole bridge rests on: one straight line from end to end, whatever the ground does under it. h is the height of the ground along the middle. */
export const rest = (h: (z: number) => number) => { const e = PARTS * PART / 2, a = h(-e), slope = (h(e) - a) / (2 * e); return { slope, at: (z: number) => a + slope * (z + e) }; };
export const deck = (z: number) => DECK * clamp((PARTS * PART / 2 + RAMP - Math.abs(z)) / RAMP);
/** One part: where it is, how high it is held, and how fast it is carried. */
export function part(k: number, t: number) {
  const a = t - out(k), b = t - back(k), go = (q: number) => cruise((q - .5) / (TRIP - 1)), held = (q: number) => ss(q, 0, .5) * (1 - ss(q, TRIP - .5, TRIP)), n = b > 0 ? 1 - go(b) : go(a), q = b > 0 ? b : a;
  return { x: mix(STORE, 0, n), z: partZ(k), y: LIFT * held(q), held: held(q), moving: q > .5 && q < TRIP - .5 ? 1 : 0, laid: n === 1 };
}
const GX: Keys = [[0, 0], [DOUBT, 0], [RUN, 0], [LEAP, 2.8], [HOME - 1.6, 2.8], [HOME, 0]];
const GZ: Keys = [[0, -10.6], [.6, -10.6], [HALT, -5], [CROSS, -5], [OVER, 5.2], [RUN, 5.2], [LEAP, 3.5], [LAND, .6], [ENOUGH + 1.2, .6], [HOME - 1.6, -10.6]];
const CX: Keys = [[0, 6], [CHILD, 6], [WADE, 3.9], [THROUGH, 3.9], [STOMP, 4.7], [ENOUGH + .8, 4.7], [ENOUGH + 5.6, 6]], CZ: Keys = [[0, 9.6], [CHILD, 9.6], [WADE, 3.6], [THROUGH, -3.8], [THROUGH + .5, -3.8], [STOMP, .3], [ENOUGH + .8, .3], [ENOUGH + 5.6, 9.6]];
/** The march over the bridge keeps an even pace. */
const genZ = (t: number) => t > CROSS && t < OVER ? mix(-5, 5.2, cruise((t - CROSS) / (OVER - CROSS), .08)) : keyed(GZ, t), childZ = (t: number) => t > WADE && t < THROUGH ? mix(3.6, -3.8, cruise((t - WADE) / (THROUGH - WADE), .08)) : keyed(CZ, t);
export const HOP = .72, hop = (t: number, a: number, b: number) => { const n = Math.floor((b - a) / HOP); return t > a && t < a + n * HOP ? Math.sin((t - a) / HOP % 1 * Math.PI) : 0; };
const hops: [number, number][] = [[WADE, THROUGH], [THROUGH + .7, DOUBT], [LAND + .5, ENOUGH]], jumps: [number, number] = [LAND + .35, ENOUGH];
export const general = (t: number): XZ => [keyed(GX, t), genZ(t)], child = (t: number): XZ => [keyed(CX, t), childZ(t)];
/** Every time a pair of boots comes down in the water: when, where and how hard. */
export const SPLASHES: { t: number; x: number; z: number; k: number }[] = [
  ...hops.flatMap(([a, b]) => Array.from({ length: Math.floor((b - a) / HOP) }, (_, i) => a + (i + 1) * HOP)).map(t => ({ t, x: child(t)[0], z: child(t)[1], k: .6 })), { t: LAND, x: general(LAND)[0], z: general(LAND)[1], k: 1.7 },
  ...Array.from({ length: Math.floor((jumps[1] - jumps[0]) / HOP) }, (_, i) => jumps[0] + (i + 1) * HOP).map(t => ({ t, x: general(t)[0], z: general(t)[1], k: 1 })),
].filter(s => wet(s.x, s.z)).sort((a, b) => a.t - b.t);
export function puddle(time: number) {
  const t = time - Math.floor(time / LOOP) * LOOP, d = .04, vel = (f: (t: number) => XZ) => { const a = f(Math.max(0, t - d)), b = f(Math.min(LOOP, t + d)), v: XZ = [(b[0] - a[0]) / (2 * d), (b[1] - a[1]) / (2 * d)]; return { speed: Math.hypot(...v), way: Math.atan2(v[0], v[1]) }; };
  const [gx, gz] = general(t), [cx, cz] = child(t), flying = clamp((t - LEAP) / (LAND - LEAP)), parts = Array.from({ length: PARTS }, (_, k) => part(k, t));
  return { t, parts,
    /** two to each part, one on either side of it and always facing it */ crew: parts.flatMap(p => [-1, 1].map(s => ({ x: p.x + s * GRIP, z: p.z, held: p.held, moving: p.moving, side: s, wet: wet(p.x + s * GRIP, p.z) }))),
    general: { x: gx, z: gz, ...vel(general), /** above the ground */ on: Math.abs(gx) < WIDE / 2 && t > CROSS - 1 && t < RUN + .6 ? deck(gz) / DECK : 0, y: (Math.abs(gx) < WIDE / 2 && t > CROSS - 1 && t < RUN + .6 ? deck(gz) : 0) + 1.1 * 4 * flying * (1 - flying) + .3 * hop(t, ...jumps), leap: flying > 0 && flying < 1 ? 1 : 0 },
    child: { x: cx, z: cz, ...vel(child), y: .28 * Math.max(...hops.map(h => hop(t, ...h))) },
    /** the general points at the water */ point: ss(t, POINT, POINT + .4) * (1 - ss(t, CARRY - .7, CARRY - .2)), salute: ss(t, READY, READY + .4) * (1 - ss(t, OVER - .6, OVER - .1)), /** everyone follows the child */ gape: ss(t, CHILD + 1.4, CHILD + 2.2) * (1 - ss(t, DOUBT - .6, DOUBT)), /** and then looks at the general */ stare: ss(t, DOUBT - .6, DOUBT) * (1 - ss(t, CLEAR - .5, CLEAR)),
    /** a look down at the boots, then to both sides */ doubt: ss(t, DOUBT - .9, DOUBT - .4) * (1 - ss(t, RUN - .2, RUN)), /** spray on those nearest */ flinch: ss(t, LAND, LAND + .12) * (1 - ss(t, LAND + .9, LAND + 1.5)) };
}
