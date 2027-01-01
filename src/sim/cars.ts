import type { P3, Path } from './network';
/** One rigid car of a tram: from a to b, metres behind the front of the sim's slot, and the bogies it stands on (piv). A car without bogies hangs between its neighbours. */
export interface Car { a: number; b: number; piv: number[] }
/** Where a car is: the middle of its front end (f) and of its rear end (r), at rail height. */
export interface Lie { f: P3; r: P3 }
/** The original tram: four sections whose joints follow the track. */
export const SECTIONED: Car[] = [0, 8, 16, 24].map(a => ({ a, b: a + 8, piv: [a, a + 8] }));
const pt = (): P3 => ({ x: 0, y: 0, z: 0 });
/** from, moved d metres in the direction from q to p. */
const on = (from: P3, p: P3, q: P3, d: number): P3 => { const x = p.x - q.x, y = p.y - q.y, z = p.z - q.z, k = d / (Math.hypot(x, y, z) || 1); return { x: from.x + x * k, y: from.y + y * k, z: from.z + z * k }; };
const mid = (p: P3, q: P3): P3 => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 });
/**
 * Lays the cars on the track as real ones stand: the bogies follow the rails and the body is a straight line over them, so the middle of a long car leans into a curve and its ends swing out.
 * Joints stay together: a car without bogies hangs from its neighbours, and one with a single bogie is turned by a neighbour that stands firm, or else points along the track.
 */
export function lay(cars: Car[], path: Path, s: number): Lie[] {
  const o: Lie[] = cars.map(({ a, b, piv }) => {
    if (!piv.length) return { f: path.at(s - a, pt()), r: path.at(s - b, pt()) };
    const one = piv.length === 1, p = path.at(s - piv[0] + (one ? .9 : 0), pt()), q = path.at(s - piv[piv.length - 1] - (one ? .9 : 0), pt());
    if (one) { const m = path.at(s - piv[0], pt()); return { f: on(m, p, q, piv[0] - a), r: on(m, q, p, b - piv[0]) }; }
    return { f: on(p, p, q, piv[0] - a), r: on(q, q, p, b - piv[piv.length - 1]) };
  });
  const joined = (i: number) => i >= 0 && i + 1 < cars.length && cars[i + 1].a - cars[i].b < .01, n = (i: number) => cars[i].piv.length, held = cars.map(() => [false, false]);
  for (let i = 0; i < cars.length; i++) if (joined(i)) {
    const A = n(i), B = n(i + 1), J = A === B ? mid(o[i].r, o[i + 1].f) : A > B ? o[i].r : o[i + 1].f; o[i].r = { ...J }; o[i + 1].f = { ...J }; held[i][1] = A === 1 && B > 0; held[i + 1][0] = B === 1 && A > 0;
  }
  // a car on one bogie that is held at one end only: its free end is straight on from there, over the bogie
  cars.forEach((c, i) => { if (held[i][0] === held[i][1]) return; const m = path.at(s - c.piv[0], pt()); if (held[i][0]) o[i].r = on(m, m, o[i].f, c.b - c.piv[0]); else o[i].f = on(m, m, o[i].r, c.piv[0] - c.a); });
  return o;
}
// every rider asks for the tram they are in, and the drawing asks again, so the answers for the last few places are kept
const kept = new WeakMap<Path, { cars: Car[]; at: Map<number, Lie[]> }>();
/** As lay, but remembers the latest answers for each path. */
export function lie(cars: Car[], path: Path, s: number): Lie[] {
  let k = kept.get(path); if (!k || k.cars !== cars) kept.set(path, k = { cars, at: new Map() });
  let o = k.at.get(s); if (!o) { if (k.at.size > 40) k.at.clear(); k.at.set(s, o = lay(cars, path, s)); } return o;
}
