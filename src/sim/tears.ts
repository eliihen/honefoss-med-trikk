import { keyed, type Keys } from './gags';
/** Thorbjørnrud Hotell, where «Hver gang vi møtes» is recorded: one artist sings to three others on a sofa, and they cry so much that the sofa floats.
 *  Timing only, no rendering here. Metres on a stage of its own: x to the left and z ahead, towards the lake. Nobody says a word, and the artists are made up. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One song: the guests give way one by one, the set fills up, the sofa drifts round, somebody pulls the plug, and singer and guest hug and change places. */
export const SONG = 37, CRY = [3.2, 4.9, 6.6], DRIFT = [12, 20.5], PULL = 21, WHIRL = [21.3, 23.9], HUSH = 24.2, EMPTY = 26.6, BOW = 26.6, CLAP = [26.9, 29], RISE = 29.2, HUG = 30.8, PART = 32.8, SIT = 34.4, DROP = 28.9, CORK = 33;
/** The set is a round tub: radius inside, height of the edge, how deep the tears get, and how deep the sofa lies in them. */
export const TUB = { r: 3.4, wall: .16, h: .52, full: .44, draft: .18 }, SOFA = { z: -2.1, w: 2.46, d: .95 }, SEATS = [.72, 0, -.72], MIC: XZ = [0, -.42], RISER = { r: .72, h: .2 };
type XZ = [number, number]; type Way = [t: number, x: number, z: number][];
/** Hips of someone seated, and where they stand before they sit down. */
export const HIPS = SOFA.z + .05, EDGE = -1.42;
const HUGS: XZ = [-.62, -.98], NEAR = .19, HOME: XZ = [1.7, 4.9], PLUG: XZ = [.5, 4.15], ASIDE: XZ = [1.15, 4.5];
/** Where the plug sits, on the side that faces the lake. */
export const TAP: XZ = [0, TUB.r + TUB.wall];
const walk = (w: Way, t: number, still: number) => { const kx: Keys = w.map(k => [k[0], k[1]]), kz: Keys = w.map(k => [k[0], k[2]]), at = (u: number): XZ => [keyed(kx, u), keyed(kz, u)], [x, z] = at(t), [a, b] = at(t + .02), dx = a - x, dz = b - z, going = Math.hypot(dx, dz) > .004; return { x, z, going, face: going ? Math.atan2(dx, dz) : still }; };
/** Depth of the tears above the floor. */
export const level = (t: number) => TUB.full * ss(t, CRY[1], 16.5) * (1 - ss(t, PULL, EMPTY));
/** How far round the sofa has come: one slow lap while the tub is full, and a quick one in the whirl when the plug is out. */
export const turned = (t: number) => 2 * Math.PI * (ss(t, DRIFT[0], DRIFT[1]) + ss(t, WHIRL[0], WHIRL[1]));
/** Artist at the microphone and artists on the sofa in round n. Every round the singer changes places with the next seat, so that all four get their turn. */
export const cast = (n: number) => { const c = [0, 1, 2, 3]; for (let i = 0, m = ((n % 12) + 12) % 12; i < m; i++) { const k = 1 + i % 3; [c[0], c[k]] = [c[k], c[0]]; } return c; };
export function tears(time: number) {
  const n = Math.floor(time / SONG), t = time - n * SONG, who = cast(n), swap = ((n % 3) + 3) % 3, deep = level(t), angle = turned(t), lift = Math.max(0, deep - TUB.draft), c = Math.cos(angle), s = Math.sin(angle);
  const people: { x: number; z: number; face: number; going: boolean; /** 0 standing, 1 seated */ sit: number; role: number; hug: number }[] = [], hug = ss(t, HUG, HUG + .4) * (1 - ss(t, PART - .4, PART)), spin = Math.PI * ss(t, HUG + .3, PART - .3);
  who.forEach((id, role) => {
    const seat = role ? role - 1 : swap, me = role === 0 || role - 1 === swap; let p = { x: SEATS[seat], z: HIPS, face: 0, going: false }, sit = 1;
    if (role === 0) {
      if (t < HUG) p = walk([[BOW + 2.4, 0, 0], [BOW + 3.2, -.6, -.12], [HUG - .2, HUGS[0], HUGS[1] + NEAR]], t, t < BOW + 2 ? angle + Math.PI : Math.PI);
      else if (t >= PART) p = walk([[PART, HUGS[0], HUGS[1] - NEAR], [SIT - .5, SEATS[seat], EDGE]], t, 0); sit = ss(t, SIT, SIT + .8); if (t > SIT) p = { x: SEATS[seat], z: mix(EDGE, HIPS, sit), face: 0, going: false };
    } else if (me && t > RISE) {
      sit = 1 - ss(t, RISE, RISE + .6); if (t < RISE + .6) p = { x: SEATS[seat], z: mix(HIPS, EDGE, 1 - sit), face: 0, going: false }; else if (t < HUG) p = walk([[RISE + .6, SEATS[seat], EDGE], [HUG - .2, HUGS[0], HUGS[1] - NEAR]], t, 0);
      else p = walk([[PART, HUGS[0], HUGS[1] + NEAR], [PART + .6, -.6, -.12], [PART + 1.4, 0, 0]], t, Math.PI);
    }
    // a hug with half a turn in it, so that each ends up on the other's side
    if (me && t >= HUG && t < PART) { const a = spin + (role ? Math.PI : 0); p = { x: HUGS[0] + Math.sin(a) * NEAR, z: HUGS[1] + Math.cos(a) * NEAR, face: a + Math.PI, going: false }; }
    // those on the sofa follow it round
    if (sit === 1 && !(role === 0 && t < SIT)) p = { ...p, x: p.x * c + p.z * s, z: p.z * c - p.x * s, face: angle }; if (role === 0 && t < SIT) sit = 0;
    people[id] = { ...p, sit, role, hug: me ? hug : 0 };
  });
  const runner = walk([[PULL - 2.2, ...HOME], [PULL - .6, ...PLUG], [PULL + .5, ...PLUG], [PULL + 1.3, ...ASIDE], [CORK - 1.2, ...ASIDE], [CORK - .4, ...PLUG], [CORK + .5, ...PLUG], [CORK + 2, ...HOME]], t, Math.PI);
  return { t, n, who, people, runner, angle, lift, deep, /** how hard each seat cries */ cry: CRY.map((a, i) => ss(t, a, a + 4) * (1 - ss(t, HUSH - .6 + i * .2, HUSH + .5 + i * .2))), /** the plug is out */ out: t >= PULL && t < CORK };
}
