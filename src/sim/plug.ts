import { cruise } from './pranks';
/** The angler on the dam at Damtjern. Something enormous bites: he hauls up the bath plug of the lake. The water goes down the drain and the four ducks with it, in good order, through the dam and out of the door of the valve house below. He gets the plug back in, the ducks fly home over his head, and he looks as if nothing has happened. Then he casts again, in the same place.
 *  Told without words. Timing only, no rendering here. The stage is the crest: metres, x to the left and z out over the lake as seen by the angler, y up from the crest. */
export type V3 = [number, number, number];
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const PLUG = 54, BITE = 5, HAUL = 6, POP = 12, THUD = 13.2, SWIRL = 13, UP = 15.4, SEE = 17.4, SUCK = 21, BURST = 24, PEEK = 25, GRAB = 27.6, HEAVE = 29.4, THROW = 30, PLUGGED = 31.2, SHUT = 35, TAKE = 36, FLY = 5.4, CAST = 47, WET = 49.2;
export const DUCKS = 4, GAP = .8, AFTER = .55;
export const near = (time: number) => time - Math.floor(time / PLUG) * PLUG;
/** The angler, the hole in the lake under his float, and where the plug lands beside him. */
export const MAN = { x: 0, z: .35 }, HOLE = { x: 1.5, z: 9 }, LIES: V3 = [1.15, .17, .35], RING = 5.2;
/** What the scene needs to know of the dam: the water, where the pipe leaves the valve house and which way it runs (along x and z, and y as its top). All from the crest. */
export interface Site { water: number; /** foot of the door */ door: V3; /** top of the pipe where the first and the last duck sit */ pipe: [V3, V3] }
/** How strong the whirlpool is, 0 to 1. */
export const swirl = (t: number) => ss(t, SWIRL, SWIRL + 3.5) * (1 - ss(t, PLUGGED, PLUGGED + 1.1));
/** Water out of the valve house, and its door, 0 to 1. */
export const gush = (t: number) => ss(t, BURST, BURST + .25) * (1 - ss(t, PLUGGED + .5, PLUGGED + 2.4)), door = (t: number) => ss(t, BURST, BURST + .18) * (1 - ss(t, SHUT, SHUT + .7));
const ring = (a: number, r: number): [number, number] => [HOLE.x + r * Math.cos(a), HOLE.z + r * Math.sin(a)], SLOW = .11, turn = (i: number, t: number) => -1.2 + SLOW * t - i * .21;
const throwTo = (a: V3, b: V3, k: number, up: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k) + 4 * up * k * (1 - k), mix(a[2], b[2], k)];
/** The plug: out of sight until it pops up, then beside him, over his head, and back where it belongs. */
export function plug(t: number, water: number): { at: V3; seen: boolean; tumble: number } {
  const home: V3 = [HOLE.x, water, HOLE.z], up: V3 = [MAN.x, 2.3, MAN.z + .1];
  if (t < POP || t > PLUGGED) return { at: home, seen: false, tumble: 0 };
  if (t < THUD) { const k = (t - POP) / (THUD - POP); return { at: throwTo(home, LIES, k, 3.2), seen: true, tumble: 2 * Math.PI * k }; }
  if (t < GRAB) return { at: LIES, seen: true, tumble: 0 };
  if (t < THROW) { const k = ss(t, GRAB + .5, HEAVE); return { at: [mix(LIES[0], up[0], k), mix(LIES[1], up[1], k), LIES[2] + .1 * k + .5 * Math.sin(k * Math.PI)], seen: true, tumble: 0 }; }
  const k = (t - THROW) / (PLUGGED - THROW); return { at: throwTo(up, home, k, 1.1), seen: true, tumble: 2 * Math.PI * ss(k, 0, 1) };
}
/** The float: on the water above the hole, gone while the plug is on the hook and until he casts again. */
export function float(t: number, water: number): { at: V3; seen: boolean } {
  const rest = water + .03 * Math.sin(t * 2 * Math.PI * 27 / PLUG);
  if (t < POP) return { at: [HOLE.x, t < BITE ? rest : water - .5 * ss(t, BITE, BITE + .3) * (.75 + .25 * Math.cos((t - BITE) * 7)), HOLE.z], seen: true };
  if (t < CAST + .5) return { at: [0, 0, 0], seen: false };
  const k = clamp((t - CAST - .5) / (WET - CAST - .5)), a: V3 = [0, 3.2, -1.2]; return { at: k < 1 ? throwTo(a, [HOLE.x, water, HOLE.z], k, 2) : [HOLE.x, rest, HOLE.z], seen: true };
}
export type Where = 'lake' | 'down' | 'pipe' | 'shot' | 'sit' | 'fly';
/** Flight home: over the crest just above his head, then down to the place in the line that fits the start of the loop. */
const OVER: V3 = [.2, 2.35, .1], hermite = (a: number, m: number, b: number, n: number, k: number) => { const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * b + (k3 - k2) * n; };
const spot = (i: number, s: Site): V3 => [0, 1, 2].map(k => mix(s.pipe[0][k], s.pipe[1][k], i / (DUCKS - 1))) as V3;
export const gone = (i: number) => SUCK + GAP * i, shot = (i: number) => BURST + .15 + GAP * i, take = (i: number) => TAKE + AFTER * i, home = (i: number) => take(i) + FLY;
/** Duck i: where it is, which way its bill points (yaw, 0 along x, towards -z for a quarter turn), and how it is tilted. */
export function duck(i: number, t: number, s: Site): { where: Where; at: V3; yaw: number; pitch: number; roll: number } {
  const on = (a: number, r: number, y: number, where: Where, inward = 0, pitch = 0, roll = 0) => { const [x, z] = ring(a, r); return { where, at: [x, y, z] as V3, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) + inward, pitch, roll }; };
  const bob = .012 * Math.sin(t * 2 * Math.PI * 20 / PLUG + i * 1.7);
  if (t < gone(i)) {
    const from = SWIRL + .8, k = clamp((t - from) / (gone(i) - from)), e = ss(t, gone(i) - .45, gone(i)); // faster and faster, closer and closer, and then down, tail last
    return on(turn(i, t) + 4.2 * Math.PI * k ** 2.6, .12 + (RING - .12) * (1 - k ** 2.2), s.water + bob - .75 * e, e > 0 ? 'down' : 'lake', -.5 * k, -1.1 * e, -.35 * k);
  }
  const p = spot(i, s), along = Math.atan2(-(s.pipe[0][2] - s.pipe[1][2]), s.pipe[0][0] - s.pipe[1][0]);
  if (t < shot(i)) return { where: 'pipe', at: [s.door[0], s.door[1] + .4, s.door[2]], yaw: along, pitch: 0, roll: 0 };
  if (t < shot(i) + 1) { const k = t - shot(i); return { where: 'shot', at: throwTo([s.door[0], s.door[1] + .45, s.door[2]], p, k, 1.1), yaw: along, pitch: -2 * Math.PI * ss(k, 0, .9), roll: 0 }; }
  const shake = ss(t, shot(i) + 1.3, shot(i) + 1.5) * (1 - ss(t, shot(i) + 2.3, shot(i) + 2.6)), back = Math.PI * ss(t, take(i) - 1.6, take(i) - 1);
  if (t < take(i)) return { where: 'sit', at: p, yaw: along + back + .28 * shake * Math.sin(t * 26), pitch: 0, roll: .25 * shake * Math.sin(t * 26 + 1) };
  if (t < home(i)) {
    const g = (T: number): V3 => { // two curves that meet over the man
      const q = clamp((T - take(i)) / FLY), m = .5, [x1, z1] = ring(turn(i, home(i) - PLUG), RING), a = turn(i, home(i) - PLUG), end: V3 = [x1, s.water, z1], v: V3 = [1.5, -.6, 5], out: V3 = [SLOW * RING * FLY * m * -Math.sin(a), 0, SLOW * RING * FLY * m * Math.cos(a)], off: V3 = [0, 2.2, 0], k = q < m ? (q / m) : (q - m) / (1 - m), e = k;
      return [0, 1, 2].map(c => q < m ? hermite(p[c], off[c], OVER[c], v[c], e) : hermite(OVER[c], v[c], end[c], out[c], e)) as V3; };
    const at = g(t), a = g(t - .04), b = g(t + .04), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], flat = Math.hypot(d[0], d[2]), k = ss(t, take(i), take(i) + .9), L = ss(t, home(i) - .7, home(i)), lake = on(turn(i, home(i) - PLUG), RING, 0, 'lake').yaw;
    let way = flat > 1e-4 ? Math.atan2(-d[2], d[0]) : along + Math.PI; const lerp = (u: number, w: number, f: number) => u + Math.atan2(Math.sin(w - u), Math.cos(w - u)) * f; way = lerp(lerp(along + Math.PI, way, k), lake, L);
    return { where: 'fly', at, yaw: way, pitch: Math.max(-.6, Math.min(.8, Math.atan2(d[1], Math.max(.05, flat)))) * k * (1 - L), roll: 0 };
  }
  return on(turn(i, t - PLUG), RING, s.water + bob, 'lake');
}
/** Wings out, 0 to 1. */
export const wings = (i: number, t: number) => ss(t, take(i) - .25, take(i)) * (1 - ss(t, home(i), home(i) + .4)) + ss(t, shot(i), shot(i) + .2) * (1 - ss(t, shot(i) + 1, shot(i) + 1.3));
/** Lying rod: 0 in his hands, 1 on the crest. Its angle up from level, and how hard it bends. */
export const laid = (t: number) => ss(t, POP + .1, POP + .5) * (1 - ss(t, 33.4, 34.2)), bend = (t: number) => t < POP ? ss(t, BITE, BITE + .4) * .35 + ss(t, HAUL, HAUL + 1) * (.5 + .12 * Math.sin((t - HAUL) * 4)) : .8 * (1 - ss(t, POP, POP + .15));
export const lift = (t: number) => .5 + .45 * ss(t, HAUL, HAUL + 1.2) * (1 - ss(t, POP, POP + .4)) + 1.9 * ss(t, CAST - .8, CAST) * (1 - ss(t, CAST + .25, CAST + .6));
/** He sits on his backside after the pop; ducks under the ducks; 0 to 1. */
export const sat = (t: number) => ss(t, POP + .05, POP + .5) * (1 - ss(t, UP - 1, UP)), duckUnder = (t: number) => ss(t, TAKE + FLY * .5 - 1, TAKE + FLY * .5 - .5) * (1 - ss(t, take(DUCKS - 1) + FLY * .5 + .4, take(DUCKS - 1) + FLY * .5 + 1.1));
/** Turned round to look over the fence: 0 towards the lake, 1 down the valley. */
export const peek = (t: number) => cruise((t - PEEK) / .7, .3) * (1 - cruise((t - GRAB + .6) / .6, .3));
