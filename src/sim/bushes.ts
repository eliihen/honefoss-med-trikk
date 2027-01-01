import { keyed, type Keys } from './gags'; import { cruise } from './pranks';
/** The camouflage drill at Helgelandsmoen. Timing only, no rendering here, and nobody says a word.
 *  A sergeant looks for recruits who are out as bushes, whistles them in, counts one too few and gives the last bush a proper telling-off. That one is a bush.
 *  Metres on a stage of its own: x to the left and z ahead as seen by someone facing the way the stage points. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
export type XZ = [number, number];
/** The drill in seconds: a whistle, out of hiding, in line, the count, off to the last bush, the telling-off, press-ups to show how, the tug, the fall, on the feet again, dismissed, in hiding, caught out, and round again. */
export const DRILL = 56, WHISTLE = 9.2, SPROUT = 10.4, FALL_IN = 15, COUNT = 15.8, TALLY = 21.4, MARCH = 23, SCOLD = 25, PRESS = 27.6, TUG = 32.2, ROOTS = 34.6, UP = 39.6, DISMISS = 43, HID = 46.6, HIDE = 45.2, LEAVE = 50.2;
/** Where the recruits hide, and the bush that is one. */
export const HOME: XZ[] = [[-7, -1.4], [-5.6, 3.4], [-3.1, 6.6], [-.6, 8.2], [6.6, 5.6], [7.2, 1.2]], BUSH: XZ = [3, 3.6];
export const MEN = HOME.length, line = (i: number): XZ => [(i - (MEN - 1) / 2) * 1.45, -3.4];
/** One of them moves a little whenever the sergeant looks the other way. */
export const SNEAK = 3, sneak = (t: number) => t < DISMISS ? -1.5 * ss(t, 3, 4.5) - 1.5 * ss(t, 6.7, 8.2) : 0;
const AT: XZ = [BUSH[0] - .9, BUSH[1] - .9];                     // where the sergeant stands by the bush
const X: Keys = [[0, -2], [2.6, 2], [3.4, 2], [6, -2], [6.8, -2], [8.4, 1.3], [COUNT, 1.3], [COUNT + 1.1, 3.6], [TALLY, -3.6], [MARCH, -3.6], [SCOLD, AT[0]], [ROOTS, AT[0]], [ROOTS + .5, AT[0] - .75], [UP, AT[0] - .75], [DISMISS, AT[0] - .75], [HIDE, BUSH[0]], [LEAVE, BUSH[0]], [LEAVE + 1.4, BUSH[0] - 1], [LEAVE + 2.6, BUSH[0] - 1], [DRILL, -2]];
const Z: Keys = [[0, .2], [MARCH, .2], [SCOLD, AT[1]], [ROOTS + .5, AT[1] - .75], [DISMISS, AT[1] - .75], [HIDE, BUSH[1]], [LEAVE, BUSH[1]], [LEAVE + 1.4, BUSH[1] - .8], [LEAVE + 2.6, BUSH[1] - .8], [DRILL, .2]];
export interface Recruit { x: number; z: number; /** 0 in hiding, 1 on the feet */ up: number; /** the way it faces */ face: number; /** how fast it runs, 0 to 1 */ run: number; salute: number; /** shaking with laughter */ laugh: number; /** a rustle in the leaves */ stir: number }
export function drill(time: number) {
  const t = time - Math.floor(time / DRILL) * DRILL, at = (q: number): XZ => [keyed(X, q), keyed(Z, q)], [x, z] = at(t), d = .04, a = at(Math.max(0, t - d)), b = at(Math.min(DRILL, t + d)), v: XZ = [(b[0] - a[0]) / (2 * d), (b[1] - a[1]) / (2 * d)], speed = Math.hypot(...v);
  const laugh = ss(t, ROOTS + .7, ROOTS + 1.2) * (1 - ss(t, UP - .6, UP - .2));
  const recruits: Recruit[] = HOME.map(([hx, hz], i) => {
    const late = i * .16, out = cruise((t - SPROUT - .5 - late) / (FALL_IN - SPROUT - 1.5)), home = cruise((t - DISMISS - .4 - late) / (HID - DISMISS - 1.6)), [lx, lz] = line(i), sx = hx + (i === SNEAK ? sneak(t) : 0), k = t < DISMISS ? out : 1 - home, creep = i === SNEAK && t < SPROUT ? Math.min(1, Math.abs(sneak(t + .05) - sneak(t - .05)) * 12) : 0;
    const go = k > .001 && k < .999 ? 1 : 0, s = t < DISMISS ? 1 : -1, back = t < DISMISS ? sx : hx, up = Math.max(ss(t, SPROUT + late, SPROUT + late + .35) * (1 - ss(t, HID - .6 + late, HID - .1 + late)), creep * .45);
    return { x: mix(back, lx, k), z: mix(hz, lz, k), up, face: go ? Math.atan2((lx - back) * s, (lz - hz) * s) : creep ? -Math.PI / 2 : 0, run: go || creep * .5, salute: Math.max(ss(t, FALL_IN - .3 + late / 2, FALL_IN + late / 2) * (1 - ss(t, COUNT + .4, COUNT + .8)), ss(t, UP + .5 + late / 2, UP + .8 + late / 2) * (1 - ss(t, DISMISS - .2, DISMISS + .2))), laugh, stir: Math.max(ss(t, 1 + i, 1.2 + i) * (1 - ss(t, 1.6 + i, 1.9 + i)), ss(t, WHISTLE, WHISTLE + .2) * (1 - ss(t, SPROUT, SPROUT + .3))) };
  });
  // the real one: shaken, pulled up by the roots, over the sergeant's head, and planted again
  const pull = clamp((t - ROOTS) / .7), on = ss(t, ROOTS + .7, ROOTS + .71) * (1 - ss(t, LEAVE, LEAVE + .01)), tug = t > TUG && t < ROOTS ? Math.max(0, Math.sin((t - TUG) * 7)) * .8 + .2 : 0;
  return { t, x, z, speed, way: Math.atan2(v[0], v[1]), recruits, pull, tug, /** the bush sits on the sergeant */ worn: on > .5, /** there is a hole where it stood */ hole: t > ROOTS && t < LEAVE, /** it is set down on the lawn, and stays there while the sergeant gets up out of it */ set: ss(t, HIDE, HIDE + .6) * (t < LEAVE ? 1 : 0), down: ss(t, ROOTS, ROOTS + .5) * (1 - ss(t, UP - 1.2, UP)), crouch: ss(t, HIDE, HIDE + .6) * (1 - ss(t, LEAVE - .5, LEAVE)),
    /** press-ups: 0 standing, 1 flat on the arms; and how far down */ flat: ss(t, PRESS, PRESS + .6) * (1 - ss(t, TUG - .7, TUG - .1)), dip: t > PRESS + .6 && t < TUG - .7 ? .5 - .5 * Math.cos((t - PRESS - .6) / (TUG - 1.3 - PRESS) * 4 * 2 * Math.PI) : 0,
    /** who is being counted */ count: t > COUNT + 1.1 && t < TALLY ? Math.min(MEN - 1, Math.max(0, Math.round(x / 1.45 + (MEN - 1) / 2))) : -1, whistle: ss(t, WHISTLE, WHISTLE + .15) * (1 - ss(t, WHISTLE + 1, WHISTLE + 1.2)) };
}
