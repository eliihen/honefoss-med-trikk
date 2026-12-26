/** Nordre tangent (B6): the tunnel from the bridge over Begna, under Vestergata and the railway, to the street that meets Hønengata north of Nordre Torg. The impact assessment assumes a tunnel through St. Hanshaugen, but no drawing shows it, so the line is our own. No rendering here.
 *  The terrain is never changed: it is the same in today's town. Instead both mouths stand on the ground, and earth is laid over the roof until the hill takes over. */
import { clearing, sample, type EN, type Plan } from './byplan'; import { within } from './roundabout';

type Height = (x: number, n: number) => number;
/** Underground, from the west mouth to the east mouth. */
export const LINE: EN[] = [[-394.6, 341.9], [-366, 353.5], [-319, 377], [-289, 390], [-247, 404], [-171, 424], [-123, 428], [-35, 424], [40, 416], [90, 430], [112, 431], [133, 421.3]];
/** From the east mouth down to Hønengata, along today's street from the second point. */
export const ROAD: EN[] = [[133, 421.3], [152, 412.9], [184, 394.5], [197, 386.6]];
/** Half the width of that road: a house stands 3.3 m from the middle of today's street. */
export const HALF = 3;
/** Today's footpath up the hill, moved to the side of the mouth. */
export const PATH: EN[] = [[154.5, 417], [149, 419.6], [141, 423.8], [136.2, 427.6], [121, 434.9], [112, 438], [104, 434], [100, 428.4]];
/** Size of the tube: half the width inside and outside, height inside, top of the roof. */
export const TUBE = { half: 4.3, out: 6.2, high: 5.2, top: 6.4 };
/** How steep the earth falls away to the left and right of someone looking out: the east mouth has houses close by. */
export interface Mouth { at: EN; /** Out of the hill. */ d: EN; h: number; slope: [number, number]; reach: number }
export interface Tunnel { mouths: [Mouth, Mouth]; q: { s: number; x: number; n: number; h: number }[]; clear: (x: number, n: number) => boolean }

const unit = (a: EN, b: EN): EN => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
/** The earth over a mouth: u metres into the hill, v metres to the left looking out. */
export const crown = (m: Mouth, v: number) => m.h + TUBE.top - Math.max(0, Math.abs(v) - TUBE.out) * m.slope[v > 0 ? 0 : 1];
export const place = (m: Mouth, u: number, v: number): EN => [m.at[0] - m.d[0] * u - m.d[1] * v, m.at[1] - m.d[1] * u + m.d[0] * v];
export const LOW = 75.5, GRADIENT = .07;
export function tunnel(plan: Plan, ground: Height): Tunnel {
  const b = plan.bridges.find(o => o.id === 'tangent')!, west: Mouth = { at: LINE[0], d: unit(LINE[1], LINE[0]), h: b.q[b.q.length - 1].h, slope: [.8, .8], reach: 24 };
  const at = LINE[LINE.length - 1], east: Mouth = { at, d: unit(LINE[LINE.length - 2], at), h: 0, slope: [30, 3], reach: 32 }; east.h = Math.max(...[-4, 0, 4].map(v => ground(...place(east, 0, v)))) + .1;
  const p = sample(LINE, 2), L = p[p.length - 1].s, q = p.map(o => ({ s: o.s, x: o.x, n: o.n, h: Math.max(LOW, west.h - GRADIENT * o.s, east.h - GRADIENT * (L - o.s)) }));
  const lines = [...sample(ROAD, 2, HALF), ...sample(PATH, 2, .8)], mouths: [Mouth, Mouth] = [west, east];
  const all = [...lines.map(o => [o.x, o.n]), ...mouths.map(m => m.at)], far = 50, [x0, x1, n0, n1] = [Math.min(...all.map(o => o[0])) - far, Math.max(...all.map(o => o[0])) + far, Math.min(...all.map(o => o[1])) - far, Math.max(...all.map(o => o[1])) + far];
  const clear: Tunnel['clear'] = (x, n) => x > x0 && x < x1 && n > n0 && n < n1 && (lines.some(o => Math.hypot(o.x - x, o.n - n) < o.w + 1.5) || mouths.some(m => { const e = m.at[0] - x, f = m.at[1] - n, u = e * m.d[0] + f * m.d[1], v = e * m.d[1] - f * m.d[0]; return u > -8 && u < m.reach && Math.abs(v) < TUBE.out + 3; }));
  return { mouths, q, clear };
}
/** Ground that Byplan 431 builds on (scene x and z), the tunnel mouths and the new roundabout included: no tree or parked car of today's stays there. */
export function byplanClear(plan: Plan, ground: Height) { const c = clearing(plan), t = tunnel(plan, ground); return (x: number, z: number) => c(x, -z) || t.clear(x, -z) || within(x, -z, 1); }
