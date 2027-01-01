import { keyed, type Keys } from './gags'; import { cruise, oval } from './pranks';
/** Klækken hotell, where the government meets to work on its budget: the budget is a brown cheese as tall as a man, and every minister gets one thin slice.
 *  Timing only, no rendering here. Metres on a stage of its own: x to the left and z ahead, towards the hotel. Nobody says a word, so everything must show in what they do. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One round: the cheese is cut three times, everyone looks at a slice, the last in the queue takes the rest, rides it twice round and eats, and the slices go back to fill the hole. */
export const BUDGET = 42, CUTS = [1.2, 5, 8.8], POLISH = 12.3, SNEAK = 14.9, STEAL = 17, TURN = 18.2, SWIPE = 18.7, FLAT = 19.4, UP = 20.6, HOP = 20.4, BITES = [22, 23.6, 25.2], HALT = 30, OFF = 30.5, PATCHES = [34.2, 35.6, 37];
/** The cheese on its trolley: length, height, depth and the height of the deck. */
export const CHEESE = { l: 1.7, h: 1.35, d: 1.25, deck: .38 }, PODIUM = { z0: 1, z1: 2.4, w: 1.2, h: .5 }, REACH = 1.35, BLADE_X = .35;
export const RING = oval(5, 4.2);
/** The trolley's way round, starting and ending at the origin, heading for -x. */
export const track = (d: number) => { const p = RING.at(d); return { x: -p.x, z: p.z, dx: -p.dx, dz: p.dz }; };
export const rolled = (t: number) => 2 * RING.L * cruise((t - STEAL) / (HALT - STEAL), .14);
type XZ = [number, number]; type Way = [t: number, x: number, z: number][];
const QUEUE: XZ[] = [[BLADE_X, -1.6], [1.35, -2.1], [2.25, -2.5], [3.15, -2.9]], LOOK: XZ[] = [[-2.2, -2.4], [-1.5, -3.7], [-.1, -3.5]], GATHER: XZ[] = [[2.7, .35], [3.5, -.1], [3.7, 1]], GAPS = [3, 4.1, 5.2], LAST = 6.7, FILL: XZ = [1.5, 0], WAVE: XZ = [-.5, -1.85];
/** Walks between fixed places, with the way ahead. */
const walk = (w: Way, t: number) => { const kx: Keys = w.map(k => [k[0], k[1]]), kz: Keys = w.map(k => [k[0], k[2]]), at = (u: number): XZ => [keyed(kx, u), keyed(kz, u)], [x, z] = at(t), [a, b] = at(t + .02), dx = a - x, dz = b - z, l = Math.hypot(dx, dz); return { x, z, dx: l ? dx / l : 0, dz: l ? dz / l : 0, going: l > .003 }; };
/** The moment the trolley is so far ahead that whoever keeps this distance can set off. */
const start = (gap: number) => { let t = STEAL; while (rolled(t) < gap + .3) t += .02; return t; };
const SETS = GAPS.map(start);
/** After the trolley at a fixed distance, from where they stood when they noticed. */
const chase = (t: number, from: XZ, t0: number, gap: number, to: XZ) => { const at = (u: number): XZ => { const p = track(Math.max(0, rolled(u) - gap)), a = ss(u, t0, t0 + 1.8), b = ss(u, HALT + .6, HALT + 1.8), x = mix(from[0], p.x, a), z = mix(from[1], p.z, a); return [mix(x, to[0], b), mix(z, to[1], b)]; }, [x, z] = at(t), [c, d] = at(t + .02), l = Math.hypot(c - x, d - z); return { x, z, dx: l ? (c - x) / l : 0, dz: l ? (d - z) / l : 0, going: l > .004 }; };
export function cheese(time: number) {
  const t = time - Math.floor(time / BUDGET) * BUDGET, d = rolled(t), cart = track(d);
  // three ministers: forward in the queue, aside with the slice, after the cheese, and back with what they got
  const ministers = [0, 1, 2].map(i => {
    const q = CUTS[i] + 2.8; if (t >= SETS[i] && t < HALT + 1.8) return chase(t, LOOK[i], SETS[i], GAPS[i], GATHER[i]);
    const w: Way = [[0, ...QUEUE[i]]]; for (let k = 0; k < i; k++) w.push([CUTS[k] + 3, ...QUEUE[i - k]], [CUTS[k] + 3.9, ...QUEUE[i - k - 1]]); w.push([q, ...QUEUE[0]], [q + 1.6, ...LOOK[i]]);
    if (t >= HALT) return walk([[HALT + 1.8, ...GATHER[i]], [PATCHES[i] - 1.1, ...GATHER[i]], [PATCHES[i] - .2, ...FILL], [PATCHES[i] + .35, ...FILL], [PATCHES[i] + 2.1, ...QUEUE[i]]], t);
    return walk(w, t); });
  // the last one in the queue: up to the trolley on tiptoe, behind it, on to it, and with nothing to say for it afterwards
  const queue: Way = [[0, ...QUEUE[3]]]; for (let k = 0; k < 3; k++) queue.push([CUTS[k] + 3.1, ...QUEUE[3 - k]], [CUTS[k] + 4, ...QUEUE[2 - k]]);
  const riding = ss(t, HOP, HOP + .5) * (1 - ss(t, OFF, OFF + .5)); let thief;
  if (t < STEAL) thief = walk([...queue, [SNEAK, ...QUEUE[0]], [SNEAK + .9, 1.5, -1.3], [SNEAK + 1.7, 1.5, 0]], t);
  else if (t < OFF) { const back = mix(1.5, 1.13, riding); thief = { x: cart.x - cart.dx * back, z: cart.z - cart.dz * back, dx: cart.dx, dz: cart.dz, going: t < HOP }; }
  else thief = walk([[OFF, 1.13, 0], [OFF + .6, 1.3, -1.6], [33.6, 1.3, -1.6], [35.6, ...QUEUE[3]]], t);
  // the finance minister and the slicer; grip is where the hands hold it, from the feet: ahead, up, and how far it points up
  const z: Keys = [[0, 1.45]], ahead: Keys = [[0, .5]], lean: Keys = [[0, .12]]; const y0 = CHEESE.deck + CHEESE.h - PODIUM.h + .13, up: Keys = [[0, y0 + .14]];
  for (const c of CUTS) { z.push([c, 1.45], [c + 1.2, 1.9], [c + 1.5, 1.9], [c + 2.2, 1.15], [c + 2.6, 1.15], [c + 3.4, 1.45]); ahead.push([c, .5], [c + 1.2, .25], [c + 1.5, .25], [c + 2.2, .8], [c + 2.6, .8], [c + 3.4, .5]); up.push([c - .3, y0 + .14], [c, y0], [c + 1.2, y0], [c + 1.5, y0 + .14], [c + 2.2, y0 + .06], [c + 2.6, y0 + .06], [c + 3.4, y0 + .14]); lean.push([c, .22], [c + 1.2, -.08], [c + 1.5, -.05], [c + 2.2, .55], [c + 2.6, .55], [c + 3.4, .12]); }
  const down = ss(t, SWIPE + .25, FLAT) * (1 - ss(t, UP - .8, UP)), join = 25.2, tip = ss(t, SWIPE + .1, FLAT);
  let boss; if (t < SWIPE) boss = { x: BLADE_X, z: keyed(z, t), dx: 0, dz: -1, going: false }; else if (t < UP) boss = { x: BLADE_X, z: mix(1.45, -.05, tip), dx: 0, dz: -1, going: false }; else if (t < join) boss = walk([[UP, BLADE_X, -.05], [UP + 1, ...WAVE]], t); else if (t < HALT + 1.8) boss = chase(t, WAVE, join, LAST, [1.75, 1.15]); else boss = walk([[37.6, 1.75, 1.15], [38.7, 1.3, 2.7], [39.7, BLADE_X, 2.9], [41.2, BLADE_X, 1.45]], t);
  const stand = t < SWIPE ? PODIUM.h : t < UP ? PODIUM.h * (1 - ss(t, SWIPE + .3, FLAT)) : t > 39 ? PODIUM.h * ss(t, 39.75, 40.25) : 0;
  const grip = { ahead: keyed(ahead, t), up: keyed(up, t), pitch: 0 };
  const eaten = BITES.filter(b => t >= b).length, filled = PATCHES.filter(b => t >= b).length, cut = CUTS.reduce((s, c) => s + ss(t, c, c + 1.2), 0);
  return { t, cart, d, ministers, thief, riding, boss: { ...boss, y: stand, down, lean: keyed(lean, t) }, grip, /** bites missing */ hole: eaten - filled, /** slices off the top */ cut: cut - filled, belly: BITES.reduce((s, b) => s + ss(t, b, b + .5), 0) / 3 * (1 - ss(t, 36, 40)) };
}
/** Where slice i is: growing on the blade, being served, on the plate, or back in the cheese. */
export function slice(time: number, i: number) {
  const t = time - Math.floor(time / BUDGET) * BUDGET, c = CUTS[i], a = c + 1.8 + 2.8, set = SETS[i];
  return { shown: t > c && t < PATCHES[i], grown: clamp((t - c) / 1.2), served: ss(t, c + 2.15, c + 2.55), /** held up against the light, in front of the face */ held: ss(t, a, a + .5) * (1 - ss(t, set - .5, set)), back: ss(t, PATCHES[i] - .45, PATCHES[i]) };
}
