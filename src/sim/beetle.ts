import { keyed } from './gags'; import { way, type XZ } from './horns'; import { cruise } from './pranks';
/** The man and the red Beetle outside Norsk Samferdselshistorisk Senter. He has just mended it, or so he thinks: it will not move when he pushes, drives off when he leans on it, comes round behind him, swallows him with the bonnet and takes him for a ride. Then it spits him out onto his creeper, which rolls him back under it: it wants him to go on. Nobody says a word.
 *  Timing only, no rendering here. The stage is the yard: metres, the car's nose towards +x, z away from the shed, the car's place in the middle. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Once round the yard, in the direction the nose points. */
export const LAP = way([[0, 0], [6, 0], [11.5, .7], [15.6, 3.6], [15.8, 8], [12, 11], [5, 11.8], [-4, 11.8], [-11, 11.2], [-15.3, 8], [-15.3, 3.6], [-11.5, .7], [-6, 0]], true);
export const LENGTH = 4.07, WIDTH = 1.54, WHEEL = .32, AXLE = 1.2;
export const BEETLE = 64, OUT = 9, UP = 11.4, DOWN = 16, BLINK = 19.6, PUSH = 24.2, REST = 28.4, GO = 31, RISE = 32.6, GIVE_UP = 37.4, BEHIND = 42.4, TURN = 44, GULP = 45, SHUT = 45.9, RIDE = 46.6, HOME = 56, SPIT = 57.2, LAND = 58.4, LIFT = 59.2, UNDER = 60.8;
/** Where the man gives up the chase, and how far round the car stops, just behind him. */
export const TIRED: XZ = [6.4, 0], STOP = TIRED[0] - LENGTH / 2 - 1.1, LURCH = .75;
/** Metres the car has driven; whole laps bring it home. */
export function drive(t: number) { const L = LAP.L; return t < GO ? 0 : t < BEHIND ? (L + STOP) * cruise((t - GO) / (BEHIND - GO), .14) : t < GULP - .3 ? L + STOP : t < RIDE ? L + STOP + LURCH * ss(t, GULP - .3, GULP + .05) : t < HOME ? L + STOP + LURCH + (L - STOP - LURCH) * cruise((t - RIDE) / (HOME - RIDE), .14) : 0; }
/** How high the rear is jacked up, 0 to 1. */
export const jacked = (t: number) => t < DOWN ? 1 : t < LIFT ? 1 - clamp((t - DOWN) / .22) ** 2 : ss(t, LIFT, LIFT + .5);
/** The bonnet, 0 shut to 1 open: for the swallowing, resting on the man while he rides, and when he is thrown out. */
export const bonnet = (t: number) => keyed([[GULP - 1.1, 0], [GULP - .5, 1], [GULP + .5, 1], [SHUT, .2], [SPIT - .12, .2], [SPIT + .1, 1], [SPIT + 1, 1], [SPIT + 1.3, 0]], t);
/** The engine lid at the back: open while he works. */
export const lid = (t: number) => keyed([[0, 1], [14.6, 1], [15.1, 0], [UNDER - .6, 0], [UNDER - .2, 1]], t);
/** The car has a go at a wink: both lamps, 0 to 1. */
export const lamps = (t: number) => { const on = (a: number, b: number) => t >= a && t < b ? 1 : 0; return Math.max(on(BLINK, BLINK + .28), on(BLINK + .5, BLINK + .78), on(REST + 1.4, REST + 1.65), on(GO - .3, HOME + .3), on(SPIT - .5, SPIT - .25), on(LIFT, LIFT + .25), on(LIFT + .45, LIFT + .7)); };
/** The creeper he lies on: how far out from under the car, metres. */
export const IN = .5, CLEAR = 2.3, creeper = (t: number) => keyed([[OUT, IN], [UP - .9, CLEAR], [LAND + .1, CLEAR], [UNDER, IN]], t);
/** Where along the car he lies: between the axles. */
export const LIE = -.35;
const ROUND = way([[LIE, CLEAR], [-1.6, 2.3], [-2.9, 1.5], [-3.1, .8]]), FRONTWARDS = way([[-3.1, .8], [-2.7, 2], [0, 1.9], [2.2, 1.7], [3.1, .8]]), BACKWARDS = way([[3.1, .8], [2.3, 1.8], [0, 1.9], [-2.3, 1.5], [-2.75, 0]]), CHASE = way([[-3.2, 0], [0, .1], [4, .1], [6.4, 0]]);
export type Doing = 'under' | 'up' | 'walk' | 'lids' | 'look' | 'push' | 'lean' | 'fall' | 'run' | 'puff' | 'turn' | 'gulp' | 'ride' | 'fly' | 'land';
/** The man on the stage: what he is at, where, which way he faces (dx, dz) and how fast he walks. While he rides or lies on the creeper his place is the car's or the creeper's. */
export function mechanic(t: number): { do: Doing; x: number; z: number; dx: number; dz: number; v: number } {
  const go = (w: typeof ROUND, a: number, b: number, e = .15) => ({ ...w.at(w.L * cruise((t - a) / (b - a), e)), v: t > a && t < b ? w.L / (b - a) : 0 }), still = (d: Doing, x: number, z: number, dx: number, dz: number) => ({ do: d, x, z, dx, dz, v: 0 });
  if (t < UP - .9 || t >= LAND) return { ...still(t >= LAND && t < LAND + .5 ? 'land' : 'under', LIE, creeper(t), 0, 1) };
  if (t < UP + .4) return still('up', LIE, CLEAR, 0, 1);
  if (t < 14) return { do: 'walk', ...go(ROUND, UP + .4, 14) };
  if (t < 17.4) return still('lids', -3.1, .8, .8, -.6);
  if (t < 20.6) return { do: 'walk', ...go(FRONTWARDS, 17.4, 20.6) };
  if (t < 22) return still('look', 3.1, .8, -.9, -.45);
  if (t < PUSH) return { do: 'walk', ...go(BACKWARDS, 22, PUSH) };
  if (t < REST) return still('push', -2.75, 0, 1, 0);
  if (t < GO) return still('lean', -2.75 + .3 * ss(t, REST, REST + .7), 0, -1, 0);
  if (t < RISE + .9) return still('fall', -2.45, 0, -1, 0);
  if (t < GIVE_UP) { const k = ss(t, RISE + .9, RISE + 1.4); return { do: 'run', ...go(CHASE, RISE + 1.2, GIVE_UP, .2), ...(k < 1 ? { x: -2.45 - .75 * k, z: 0 } : {}) }; }
  if (t < TURN) return still('puff', TIRED[0], TIRED[1], 1, 0);
  if (t < GULP) return still('turn', TIRED[0], TIRED[1], 1 - 2 * ss(t, TURN, TURN + .45), Math.sin(Math.PI * ss(t, TURN, TURN + .45)));
  return still(t < SHUT ? 'gulp' : t < SPIT ? 'ride' : 'fly', 0, 0, -1, 0);
}
/** From the bonnet over the wing to the creeper, 0 to 1. */
export const thrown = (t: number) => clamp((t - SPIT) / (LAND - SPIT));
