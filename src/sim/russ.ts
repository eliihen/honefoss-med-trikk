import { keyed, type Keys } from './gags'; import { way, type XYZ, type XZ } from './horns'; import { cruise } from './pranks';
/** The russ at Ringerike videregående: three of them hoist the headteacher's moped up on the turret while he is indoors. He comes out to ride home and looks everywhere but up, until it comes down again, with him underneath.
 *  Pure mime: no words, neither spoken nor written. Timing only, no rendering here. The axes are those of the school (world/oldschool.ts): x is v, away from Stangs gate, z is u, towards the west, and y is metres above the raised square. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const RUSS = 68, /** rope thrown */ THROW = 4.6, TIED = 6, HAUL = 7, UPTOP = 18, CHEER = 18.4, OUTSIDE = 20.5, GAPE = 25.6, SEARCH = 29.4, ASK = 33, POINT = 33.3, BACK = 37.4, TOOT = [38, 39.4], TIPS = 41, EDGE = 42.7, LANDS = 43.5, CHASE = 44.3, DIVED = 54.6, PARKS = 58.4, WAGS = 60, INSIDE = 67.4;
/** Height of the square above the sea, and the heights that matter above it. */
export const SQUARE = 78.165, TIP: XYZ = [33.3, 94.75 - SQUARE, 2.4], EAVE = 86.95 - SQUARE;
/** The roof below the turret, on the side towards the square. */
export const roofAt = (z: number) => EAVE + .718 * (z + 2);
export const SPOT: XZ = [36.5, -5.2], DOOR: XZ = [34, -29.9], LINE: XZ[] = [[43.55, -13], [44.95, -13], [46.35, -13]], HIDE: XZ[] = [[59.35, -16.2], [59.35, -14.7], [59.35, -13.2]];
/** Things on the square to stay clear of: benches (round) and bicycle racks (a, b opposite corners). */
export const BENCHES: [number, number, number][] = [[43.33, -29.11, .95], [42.29, -10.1, 1.05], [50.6, -9.37, 1.05], [51.62, -29.58, 1.12], [44.7, -20.82, .92]], RACKS: [XZ, XZ][] = [[[40.2, -25.9], [41.5, -14.6]], [[47.6, -23.2], [48.8, -16.9]]];
/** Down the broad steps in the south: height of the ground on the way to where they hide. */
export const floorAt = (x: number) => -.80 * clamp((x - 56.05) / 2.8);

const LAP: XZ[] = [[42.7, -20.4], [43.55, -25.3], [48.35, -26.2], [52.75, -24.8], [53.75, -19.9]];
/** The moped's round, and the russ's, who jump down the steps at the end of theirs. */
export const RIDE = way([SPOT, [42.35, -6.8], [45.95, -8.8], [45.35, -12.6], [43.25, -15.9], ...LAP, [53.55, -15], [50.35, -12.8], [45.35, -13.4], [43.15, -16.4], ...LAP, [53.55, -15], [50.35, -12.6], [46.95, -10.2], [44.95, -7.8], [41.95, -7], SPOT]);
export const FLIGHT = way([[44.95, -13], [43.35, -15.6], ...LAP, [53.55, -15], [50.35, -12.8], [45.35, -13.4], [43.15, -16.4], ...LAP.slice(0, 4), [54.55, -19.4], [57.15, -16], [59.35, -14.7]]);
const line = (p: XYZ[], k: number): XYZ => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(...p[i].map((v, j) => v - p[i - 1][j]))); const d = clamp(k) * s[s.length - 1]; let i = 1; while (i < p.length - 1 && s[i] < d) i++; const q = (d - s[i - 1]) / (s[i] - s[i - 1]); return p[i].map((v, j) => p[i - 1][j] + (v - p[i - 1][j]) * q) as XYZ; };
const UP: XYZ[] = [[SPOT[0], 0, SPOT[1]], [35.6, 1.6, -4], [35.3, EAVE - .4, -3.9], [34.9, EAVE + .75, -2.8], [34.2, roofAt(-.6) + .35, -.6], [33.6, TIP[1] - 1.4, .6], TIP], HEAVES = 8;
/** How far the rope has been hauled in, 0 to 1: a heave, a breather, a heave. */
export const hauled = (t: number) => { const h = clamp((t - HAUL) / (UPTOP - HAUL)) * HEAVES, n = Math.floor(h); return (n + ss(h - n, 0, .65)) / HEAVES; };
const END = RIDE.at(0), FACE = Math.atan2(END.dx, END.dz), IN = RIDE.at(RIDE.L), PARKED = Math.atan2(IN.dx, IN.dz);
export interface Moped { p: XYZ; /** the way its nose points, 0 along z */ yaw: number; /** nose down */ pitch: number; roll: number; /** metres driven */ s: number; ridden: boolean }
export function moped(time: number): Moped {
  const t = time - Math.floor(time / RUSS) * RUSS, o: Moped = { p: [SPOT[0], 0, SPOT[1]], yaw: PARKED, pitch: 0, roll: 0, s: 0, ridden: false };
  if (t < HAUL) return o;
  if (t < TIPS) { const k = hauled(t); o.p = line(UP, k); o.yaw = PARKED * (1 - ss(k, 0, .15)) + Math.PI * ss(t, 24, 40.4) + .5 * Math.sin((t - UPTOP) * .9) * ss(t, UPTOP, 22) * (1 - ss(t, 38, 40.4)); o.pitch = keyed([[0, 0], [.1, -1.25], [.5, -1.25], [.62, -.65], [.85, -.8], [1, 0]], k) + .16 * Math.sin((t - UPTOP) * 5) * Math.exp(-(t - UPTOP) * .6) * (t > UPTOP ? 1 : 0) + .05 * Math.sin(t * 2.1) * ss(t, UPTOP, 22) * (1 - ss(t, 40, TIPS)); o.roll = t < UPTOP ? .12 * Math.sin(t * 3) * ss(k, 0, .1) * (1 - k) : 0; return o; }
  if (t < LANDS) { // off the turret, down the roof, over the edge
    const a = clamp((t - TIPS) / .7), b = clamp((t - TIPS - .7) / (EDGE - TIPS - .7)), c = clamp((t - EDGE) / (LANDS - EDGE)), z1 = -.3, z2 = -2.7, y1 = roofAt(z1) + .1, y2 = roofAt(z2) + .1; o.yaw = Math.PI;
    if (t < TIPS + .7) o.p = [TIP[0] + .5 * a, TIP[1] + (y1 - TIP[1]) * a * a + 1.4 * a * (1 - a), TIP[2] + (z1 - TIP[2]) * a]; else if (t < EDGE) { const d = b * b; o.p = [TIP[0] + .5 + 1.2 * d, y1 + (y2 - y1) * d, z1 + (z2 - z1) * d]; } else o.p = [35 + 1.5 * c, y2 * (1 - c * c), z2 + (SPOT[1] - z2) * c];
    o.pitch = keyed([[TIPS, 0], [TIPS + .7, .85], [TIPS + .9, .62], [EDGE, .62], [EDGE + .3, .75], [LANDS, 0]], t); return o; }
  if (t < PARKS) { const k = cruise((t - CHASE) / (PARKS - CHASE), .08), q = RIDE.at(o.s = RIDE.L * k); o.ridden = true; o.p = [q.x, t < CHASE ? .22 * Math.abs(Math.sin((t - LANDS) * 9)) * (1 - ss(t, LANDS, CHASE)) : 0, q.z]; const f = Math.atan2(q.dx, q.dz), n = RIDE.at(o.s + .5); o.yaw = t < CHASE ? Math.PI + (FACE - Math.PI) * ss(t, LANDS + .3, CHASE) : f; o.pitch = t < CHASE + 1 ? -.35 * Math.sin(Math.PI * clamp(t - CHASE)) : 0; let d = Math.atan2(n.dx, n.dz) - f; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); o.roll = Math.max(-.4, Math.min(.4, -d * 1.6)); return o; }
  return o;
}
/** Points the rope runs through, from their hands over the turret to the moped; and how much of it is there, 0 to 1. */
export const rope = (t: number) => t < THROW ? 0 : t < 30 ? ss(t, THROW, TIED) * (1 - ss(t, CHEER, CHEER + 1.2)) : 0;
export interface Who { x: number; y: number; z: number; dx: number; dz: number; /** metres a second */ v: number; here: boolean }
const go = (p: XZ[], a: number, b: number) => { const w = way(p); return { a, b, at: (t: number): Who => { const k = cruise((t - a) / (b - a), .12), q = w.at(w.L * k), on = t > a && t < b; return { ...q, y: floorAt(q.x), v: on ? w.L / (b - a) : 0, here: true }; } }; };
const SNEAK = LINE.map((l, i) => go([HIDE[i], [55.35, -15 + i * .9], [51.15, -14 + i * .6], ...(i ? [l] : [[44.75, -12], [43.4, -7.6], [39.5, -6.4], [37.3, -6.3]] as XZ[])], .3 + i * .25, i ? 4.2 : THROW)), JOIN = go([[37.3, -6.3], [39.5, -6.5], [43.2, -7.6], [44.6, -10.4], LINE[0]], 13, 15.6);
/** Russ number i. The first ties the rope on and shoves from below, then joins the others. */
export function russ(i: number, time: number): Who {
  const t = time - Math.floor(time / RUSS) * RUSS; if (t < (i ? 5 : JOIN.a)) return SNEAK[i].at(t); if (!i && t < JOIN.b) return JOIN.at(t); const [x, z] = LINE[i], start = CHASE - .5 + i * .12; if (t < start) return { x, y: 0, z, dx: 0, dz: 1, v: 0, here: true };
  if (t > DIVED + i * .12) return { x: HIDE[i][0], y: floorAt(HIDE[i][0]), z: HIDE[i][1], dx: -1, dz: 0, v: 0, here: true };
  // one after the other round the square, sliding over from their place in the line and to their place behind the steps
  const w = FLIGHT, k = cruise((t - start) / (DIVED - CHASE + .5), .05), q = w.at(w.L * k), off = (i - 1) * .55, a = 1 - ss(k, 0, .08), b = ss(k, .93, 1), lx = -q.dz * off * (1 - a) * (1 - b) + (LINE[i][0] - LINE[1][0]) * a + (HIDE[i][0] - HIDE[1][0]) * b, lz = q.dx * off * (1 - a) * (1 - b) + (LINE[i][1] - LINE[1][1]) * a + (HIDE[i][1] - HIDE[1][1]) * b;
  return { x: q.x + lx, y: floorAt(q.x + lx), z: q.z + lz, dx: q.dx, dz: q.dz, v: w.L / (DIVED - CHASE), here: true };
}
const STOP: XZ = [37.6, -7.4], LOOK: XZ = [40.25, -9.5], ASKS: XZ = [44.15, -10.8], OFFSIDE: XZ = [37.4, -6.1];
const HEAD = [go([DOOR, [37, -29.8], [37.7, -25], [37.7, -14], STOP], OUTSIDE, GAPE), go([STOP, LOOK], SEARCH - .8, SEARCH), go([LOOK, [39.9, -8], [42.4, -7.7], [44.2, -8.6], ASKS], 31.4, ASK), go([ASKS, [44.2, -8.6], [42.4, -7.7], [39, -6.3], SPOT], 35.6, BACK), go([OFFSIDE, [37.5, -9], [37.7, -14], [37.7, -25], [37, -29.8], DOOR], 62, INSIDE)];
/** The headteacher on foot. Between LANDS and PARKS he sits on the moped. */
export function head(time: number): Who {
  const t = time - Math.floor(time / RUSS) * RUSS; if (t >= LANDS && t < PARKS) { const m = moped(t); return { x: m.p[0], y: m.p[1], z: m.p[2], dx: Math.sin(m.yaw), dz: Math.cos(m.yaw), v: 0, here: true }; }
  if (t >= PARKS && t < HEAD[4].a) { const k = ss(t, PARKS + .2, PARKS + .9); return { x: SPOT[0] + (OFFSIDE[0] - SPOT[0]) * k, y: .25 * Math.sin(k * Math.PI), z: SPOT[1] + (OFFSIDE[1] - SPOT[1]) * k, dx: -.7, dz: .7, v: 0, here: true }; }
  let w = HEAD[0]; for (const h of HEAD) if (t >= h.a) w = h; return { ...w.at(t), here: t > OUTSIDE && t < INSIDE };
}
