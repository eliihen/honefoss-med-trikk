import { cruise } from './pranks';
/** What goes wrong under the spout at the grain silo, without a word: the lever breaks off, the man is buried in grain, and a hen eats him free. She grows with every peck, lays an egg to match, and is her old size again. The chick is not.
 *  Timing only, no rendering here. Metres on a stage with the spout above the origin: x to the left and z ahead, towards the street, as seen from the silo. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
export type XZ = [number, number];
export const GRAIN = 46, PULL = 1.6, FLOW = 2, FULL = 4.2, PUSH = 4.8, SNAP = 5.5, THROW = 7, RUNS = 7.5, UNDER = 8.5, LIFTS = 9.2, EMPTY = 14.2, LID = 15, OPENS = 15.4, OUT = 16, ARRIVES = 20, TASTE = 20.5, FEAST = 21.4, EATEN = 27, UNLID = 28, SITS = 29, LAID = 31.6, CRACK = 33.4, LEAVES = 35.4, GONE = 41, SHUTS = 41.8, TIDY = 36.6, PUTS = 37.6, PICKS = 40.2, MENDS = 43, READY = 44.4;
export const SPOUT = 4.62, POST: XZ = [-1.9, .2], STAND: XZ = [-2.55, .2], STICK: XZ = [-4.1, 1.1], SIDE: XZ = [-1, .75], /** the door in the foot of the first silo, and the way it faces */ DOOR: XZ = [7.305, -6.218], FACES: XZ = [-.2245, .9745], PLATE: XZ = [2.5, .7], NEST: XZ = [2.5, .7], HOP: XZ = [3.7, 1.8];
export const HEAP = 1.36, SPREAD = 1.55, FAT = 5, EGG = 1.05;
const inside: XZ = [DOOR[0] - FACES[0] * 1.3, DOOR[1] - FACES[1] * 1.3], front: XZ = [DOOR[0] + FACES[0] * 1.6, DOOR[1] + FACES[1] * 1.6];
/** Along a broken line at one pace: place and the way ahead. */
const along = (p: XZ[], k: number) => { const d = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), L = d.reduce((a, b) => a + b, 0); let s = clamp(k) * L, i = 0; while (i < d.length - 1 && s > d[i]) s -= d[i++]; const a = p[i], b = p[i + 1], f = s / d[i]; return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), dx: (b[0] - a[0]) / d[i], dz: (b[1] - a[1]) / d[i], far: clamp(k) * L }; };
const IN = [inside, front, PLATE], HOME = [HOP, front, inside], YOUNG = [NEST, HOP, front, inside];
/** Pecks: how far down the head is, 0 to 1. */
const peck = (t: number) => t > TASTE && t < TASTE + .5 ? Math.sin((t - TASTE) / .5 * Math.PI) : t > FEAST && t < EATEN ? .5 - .5 * Math.cos((t - FEAST) * Math.PI * 2 * 2.5) : 0;
export function grain(time: number) {
  const t = time - Math.floor(time / GRAIN) * GRAIN, eaten = cruise((t - FEAST) / (EATEN - FEAST)), poured = clamp((t - FULL) / (EMPTY - FULL));
  /** 0 to 1: the volume of the heap */ const heap = poured * (1 - eaten), flow = ss(t, FLOW, FLOW + .15) * (1 - ss(t, EMPTY - .5, EMPTY));
  const size = 1 + (FAT - 1) * Math.cbrt(eaten) * (1 - ss(t, LAID, LAID + .35)), hop = clamp((t - LAID) / .8);
  const come = along(IN, cruise((t - OUT) / (ARRIVES - OUT))), go = along(HOME, cruise((t - LEAVES) / (GONE - 1 - LEAVES))), tail = along(YOUNG, cruise((t - LEAVES - .7) / (GONE - LEAVES - .7)));
  const toHeap = Math.hypot(...PLATE), hen = t < ARRIVES ? come : t < LAID ? { x: PLATE[0], z: PLATE[1], dx: -PLATE[0] / toHeap, dz: -PLATE[1] / toHeap, far: 0 } : t < LEAVES ? { x: mix(PLATE[0], HOP[0], hop), z: mix(PLATE[1], HOP[1], hop), dx: -.75, dz: -.66, far: 0 } : go;
  // the man: from the lever to the spout, aside when he is free, to the stick and back to the lever
  const legs: [number, number, XZ, XZ][] = [[RUNS, UNDER, STAND, [0, 0]], [UNLID + .5, SITS + .6, [0, 0], SIDE], [PICKS - 1.8, PICKS, SIDE, STICK], [PICKS + .8, MENDS - .4, STICK, STAND]]; let man = { x: STAND[0], z: STAND[1], dx: 1, dz: 0, far: 0, moving: false };
  for (const [a, b, p, q] of legs) if (t >= a) { const w = along([p, q], cruise((t - a) / (b - a))); man = { ...w, moving: t < b }; }
  return { t, flow, heap, size, peck: peck(t), hen: { ...hen, y: t > LAID ? 2.6 * hop * (1 - hop) : 0, out: t > OPENS && t < GONE, walking: (t > OUT && t < ARRIVES) || (t > LEAVES && t < GONE - 1) }, sit: ss(t, SITS, SITS + .7) * (1 - ss(t, LAID, LAID + .2)), strain: ss(t, SITS + .6, LAID) * (t < LAID ? 1 : 0),
    /** the egg, and from CRACK the chick in its shell */ egg: t >= LAID && t < CRACK, chick: t >= CRACK && t < GONE, young: tail, wobble: t > LAID + .9 && t < CRACK ? ss(t, LAID + .9, CRACK) * Math.sin(t * 23) : 0,
    man, door: ss(t, OPENS, OUT) * (1 - ss(t, GONE, SHUTS)), lever: t < SNAP ? ss(t, PULL, FLOW) - .55 * ss(t, PUSH, SNAP) : t < MENDS ? null : 0,
    /** where the bucket is */ bucket: t < LIFTS - .5 ? 'ground' as const : t < LID - .3 ? 'high' as const : t < UNLID ? 'head' as const : t < PUTS ? 'hand' as const : 'ground' as const, full: t > PUTS || t < FLOW ? 0 : t < FULL ? (t - FLOW) / (FULL - FLOW) : t < LID - .3 ? 1 : 0,
    stick: t < SNAP ? 'post' as const : t < THROW ? 'hand' as const : t < THROW + .7 ? 'air' as const : t < PICKS ? 'lost' as const : t < MENDS ? 'hand' as const : 'post' as const };
}
