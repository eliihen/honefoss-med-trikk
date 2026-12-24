/** The roundabout by Kvernbergsund bru, rebuilt the Dutch way as part of Byplan 431 (our own proposal): a compact ring with one lane, a one-way cycle track
 *  around it with priority over the cars, and the trams straight through the middle island. Lines and numbers only, no rendering here.
 *  Places are model metres, east and north. Angles are degrees from east, counterclockwise, which is also the way the traffic runs. */
import type { Part } from './byplan';
type P = [number, number];
/** Placed so that both pairs of tram tracks cross the island: the blue line west of the middle, the red line north-east of it. */
export const C: P = [17.8, -694];
/** Radii: edge of the pool, apron that long vehicles may drive over, inner and outer edge of the lane, cycle track, footpath. */
export const R = { pool: 4.6, apron: 11.9, in: 13, out: 18, cycle: 20.8, foot0: 22.1, foot1: 24 };
/** Half the width of the cycle track. */
export const CYCLE_W = 1.15;
export const LANE = (R.in + R.out) / 2;
/** Middle and size of today's roundabout: what sticks out from under the new one turns into a small park. */
export const OLD = { c: [27.3, -702] as P, r: 20 };
export const polar = (r: number, deg: number): P => [C[0] + r * Math.cos(deg * Math.PI / 180), C[1] + r * Math.sin(deg * Math.PI / 180)];
export const arc = (r: number, a: number, b: number, step = 5): P[] => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => polar(r, a + (b - a) * i / n)); };
/** Smooth curve through points, with a point about every metre. */
export function smooth(p: readonly P[], step = 1): P[] {
  const o: P[] = [p[0]]; for (let i = 0; i + 1 < p.length; i++) {
    const b = p[i], c = p[i + 1], a = p[i - 1] ?? b, d = p[i + 2] ?? c, L = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(1, Math.round(L / step)), l0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || L, l1 = Math.hypot(d[0] - c[0], d[1] - c[1]) || L;
    // tangents scaled to the piece, so that uneven spacing gives no loops
    const m = (k: 0 | 1): [number, number] => { const e = (b[k] - a[k]) / l0, f = (c[k] - b[k]) / L, g = (d[k] - c[k]) / l1; return [i ? (e * L + f * l0) / (l0 + L) * L : f * L, i + 2 < p.length ? (f * l1 + g * L) / (l1 + L) * L : f * L]; }, X = m(0), Y = m(1);
    for (let j = 1; j <= n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; o.push([h0 * b[0] + h1 * X[0] + h2 * c[0] + h3 * X[1], h0 * b[1] + h1 * Y[0] + h2 * c[1] + h3 * Y[1]]); }
  }
  return o;
}
export interface Lane { id: string; /** Into the ring, or out of it. */ way: 'in' | 'out'; /** Where it meets the ring. */ at: number; p: P[] }
/** The arms: each lane in the direction of travel. They end where the streets of today carry on. */
export const LANES: Lane[] = ([
  { id: 'kongens gate', way: 'out', at: 88, p: [[13.2, -676.6], [7.8, -670.8], [3.3, -663.4]] },
  { id: 'kongens gate', way: 'in', at: 172, p: [[-.2, -664.4], [.2, -672], [1.2, -681]] },
  { id: 'osloveien', way: 'out', at: 245, p: [[16.4, -715], [19.8, -726], [21.6, -737], [22.1, -747.6]] },
  { id: 'osloveien', way: 'in', at: 310, p: [[25.7, -747.6], [26.8, -737], [26.9, -727], [25.8, -716.5]] },
  { id: 'sundgata', way: 'out', at: 316, p: [[33.6, -706.3], [40, -710.4], [47, -714.9], [52.5, -719.8], [58.7, -730]] },
  { id: 'sundgata', way: 'in', at: 345, p: [[60.9, -729.5], [57.8, -719], [54, -711.3], [47, -704.4], [39.6, -700.2]] },
  { id: 'owrens gate', way: 'out', at: 355, p: [[37.2, -690.6], [43, -688.6], [51, -687.3], [60.4, -684.9]] },
  { id: 'owrens gate', way: 'in', at: 62, p: [[66.2, -676.2], [50, -681], [40, -684], [32.6, -683]] }] as Lane[]).map(l => ({ ...l, p: smooth(l.way === 'in' ? [...l.p, polar(LANE, l.at), polar(LANE, l.at + 8)] : [polar(LANE, l.at - 8), polar(LANE, l.at), ...l.p]) }));
export const lane = (id: string, way: Lane['way']) => LANES.find(l => l.id === id && l.way === way)!;
/** Where a lane crosses a circle around the middle: how far along it, and the direction there. */
export function cross(l: Lane, r: number) {
  let s = 0; for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], da = Math.hypot(a[0] - C[0], a[1] - C[1]) - r, db = Math.hypot(b[0] - C[0], b[1] - C[1]) - r, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (da * db <= 0 && da !== db) { const t = da / (da - db), x = a[0] + (b[0] - a[0]) * t, n = a[1] + (b[1] - a[1]) * t; return { s: s + L * t, x, n, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] as P, deg: (Math.atan2(n - C[1], x - C[0]) * 180 / Math.PI + 360) % 360 }; } s += L; }
  return null;
}

/** Where the two cycle routes from the streets reach the ring: Kongens gate along Owrens gate in the north-east, Osloveien in the south-west. */
const NE = 50, SW = 240;
const part = (kind: Part['kind'], a: number, b: number): Part => ({ kind, p: arc(R.cycle, a, b, 4).map(([x, n]) => [x, n, CYCLE_W]) });
/** The cycle track around the ring in two halves, in the order the plan is ridden, from north to south. Bikes run counterclockwise only: southbound in the west half, northbound in the east half. */
export const HALVES: { id: string; plan: string; name: string; parts: Part[] }[] = [
  { id: 'rund-vest', plan: 'S3', name: 'Rundkjøringen, vestsida', parts: [part('t', NE, 98), part('x', 98, 151), part('t', 151, SW)] },
  { id: 'rund-ost', plan: 'S3', name: 'Rundkjøringen, østsida', parts: [part('t', NE + 360, 398), part('s', 398, 382), part('x', 382, 338), part('t', 338, 332), part('s', 332, 315), part('t', 315, 303), part('x', 303, 252), part('t', 252, SW)] },
];

/** Cars that pass through: the line for each direction, from the bridge to the one-way streets in the north-east and back. The ring is the part both ways share. */
export const CARS: [P[], P[]] = [
  [...lane('osloveien', 'in').p, ...arc(LANE, 320, 345, 4), ...lane('owrens gate', 'out').p],
  [...smooth([[143.5, -636], [139.6, -643.5], [134.8, -650.5], [129.2, -656], [123.4, -658.8], [111, -663.3], [88.6, -669.7], [66.2, -676.2]]).slice(0, -1), ...lane('owrens gate', 'in').p, ...arc(LANE, 72, 235, 4), ...lane('osloveien', 'out').p]];
/** The streets of today that the new roundabout replaces: the old ring and its arms, out to where the new lanes take over. `line` is east, north, in metres. */
export const OLD_REACH = 47;
export function replacedRoad(kind: number, line: readonly P[]) {
  const d = line.map(p => Math.hypot(p[0] - OLD.c[0], p[1] - OLD.c[1]));
  if (kind < 2) return Math.min(d[0], d[d.length - 1]) < OLD.r + 1;
  // the short footpaths over the arms, which lead to crossings that are gone
  let L = 0; for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); return kind === 4 && L < 18 && d.every(e => e < 37);
}
/** Is a place inside the area that is rebuilt? */
export const within = (x: number, n: number, m = 0) => Math.hypot(x - C[0], n - C[1]) < R.foot1 + m || Math.hypot(x - OLD.c[0], n - OLD.c[1]) < OLD.r + m;
/** Cars give way to whoever is on the cycle track, or about to reach the place where the lane crosses it. */
export function giveWay(car: { x: number; n: number; hx: number; hn: number }, bikes: readonly { x: number; n: number; hx: number; hn: number }[]) {
  const e = car.x - C[0], f = car.n - C[1]; if (e * e + f * f > 42 * 42) return false;
  // the first place ahead, up to 15 m off, which is what it takes to stop at full speed, where the car would be on the cycle track
  for (let a = 2.6; a < 15; a += .8) { const x = car.x + car.hx * a, n = car.n + car.hn * a, d = Math.hypot(x - C[0], n - C[1]); if (Math.abs(d - R.cycle) > 1) continue; if (Math.abs(Math.hypot(e, f) - R.cycle) < 2.6) return false;   // already across: clear it
    for (const b of bikes) { const u = x - b.x, v = n - b.n, D = Math.hypot(u, v); if (Math.abs(Math.hypot(b.x - C[0], b.n - C[1]) - R.cycle) < 2 && (D < 2.4 || D < 18 && u * b.hx + v * b.hn > 0)) return true; } return false; }
  return false;
}
