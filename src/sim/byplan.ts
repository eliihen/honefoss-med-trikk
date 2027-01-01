/** Byplan 431: cycle tracks, river paths and new bridges. Lines, heights and cyclists only, no rendering here.
 *  Places are model metres, east and north. Heights are worked out from the ground that is passed in. */
import { AREAS, CLEARED, CYCLE, WALKS } from './byplanData';
import { HALVES } from './roundabout';
import { DECK_W, LEVEL, LONG, SHORT } from './weave';
export { AREAS, CLEARED, CYCLE, WALKS };
export type EN = [number, number];
export interface Part { kind: 't' | 'x' | 's'; p: [number, number, number][] }
export interface Walk { id: string; plan: string; w: number; p: EN[] }
export type Look = 'weave' | 'girder' | 'slender' | 'road';
export interface Span { id: string; plan: string; name: [string, string]; status: [string, string]; look: Look; w: number; /** How far the middle rises above the line between the ends. */ rise: number; /** Distance between piers. */ gap: number; /** Where the bridge ends and the rest is a road on the ground. */ land?: number; /** Levels the deck passes through between its ends, instead of `rise`: metres along the bridge (below 0: before the end) and height above the sea. */ levels?: [s: number, h: number][]; p: EN[] }
const OPEN: [string, string] = ['ikke finansiert', 'not funded'], LATER: [string, string] = ['på lang sikt', 'long term'], MAYBE: [string, string] = ['mulig, bare båndlagt', 'possible, land reserved only'], PLAN: [string, string] = ['planlagt', 'planned'];
/** The new bridges. Ends meet the ground. B1, Hønefoss bru, already stands in the model. B4, Eiklibrua, is shared with the tram: see eikli.ts. B6 runs into a tunnel: see tangent.ts. */
export const SPANS: Span[] = [
  { id: 'petersoya-vest', plan: 'B2', name: ['Petersøya bru vest', 'Petersøya bridge west'], status: OPEN, look: 'weave', w: DECK_W, rise: 0, gap: 30, levels: [[8, LEVEL], [-32, LEVEL]], p: SHORT },
  { id: 'petersoya-ost', plan: 'B2', name: ['Petersøya bru øst', 'Petersøya bridge east'], status: OPEN, look: 'weave', w: DECK_W, rise: 0, gap: 36, levels: [[34, LEVEL]], p: LONG },
  { id: 'kvernbergsund', plan: 'B3', name: ['Kvernbergsund sykkelbru', 'Kvernbergsund cycle bridge'], status: PLAN, look: 'girder', w: 4.4, rise: .5, gap: 38, p: [[9.8, -752], [9.8, -762.6], [9.2, -765.6], [-3.3, -802.7], [-6.2, -811.3], [-10.9, -828.8], [-12.6, -837.7], [-14, -849.6], [-14.5, -858.7], [-13.5, -879.7], [-14.8, -894.8], [-18.5, -910.5]] },
  { id: 'krakstad', plan: 'B5', name: ['Krakstadbrua', 'Krakstad bridge'], status: LATER, look: 'slender', w: 4, rise: 1.8, gap: 40, p: [[577, -858], [603, -853.5], [630, -847], [655, -836], [675, -818], [690, -798], [704, -781]] },
  { id: 'tangent', plan: 'B6', name: ['Nordre tangent', 'Nordre tangent'], status: MAYBE, look: 'road', w: 10, rise: 1.2, gap: 46, land: 204, p: [[-654, 217], [-651, 229], [-641, 239.5], [-625, 246.3], [-600, 257], [-394, 340.5]] },
];
export interface Stop { s: number; x: number; n: number; /** Half the width. */ w: number; h: number; ground: number; part: number; kind: 't' | 'x' | 's'; /** On one of the new bridges or on Hønefoss bru. */ deck: boolean }
export interface Track { id: string; plan: string; name: string; q: Stop[] }
export interface Bridge extends Span { q: Stop[]; length: number }
type Height = (x: number, n: number) => number;
/** Hønefoss bru in its own axes: metres along it from the middle of the river, and metres to the east. */
export const OLD = { o: [-30.6, 45.3], u: [.399, .917], r: [.917, -.399], from: -58, to: 158 };
export const alongOld = (x: number, n: number) => { const e = x - OLD.o[0], f = n - OLD.o[1]; return [e * OLD.u[0] + f * OLD.u[1], e * OLD.r[0] + f * OLD.r[1]]; };
/** The new pavement outside the western railing of Hønefoss bru: where it starts and ends (on land), and its inner edge. Today there is only the pavement inside the railing. */
export const FOOT = { from: -57.9, to: 157, inner: -2.45 };
/** Its outer edge, which moves out where there is room past the houses. */
export const footEdge = (s: number) => -4.25 - 1.6 * Math.max(0, Math.min(1, (s + 14) / 18));
/** Height of the deck of Hønefoss bru, the new pavement included, from a tram track across it, or null beside the bridge. */
export const oldDeck = (T: ArrayLike<number>) => {
  const over: [s: number, y: number][] = []; for (let i = 0; i < T.length; i += 3) { const [s, v] = alongOld(T[i], -T[i + 2]); if (Math.abs(v) < 12) over.push([s, T[i + 1]]); }
  return (x: number, n: number) => { const [s, v] = alongOld(x, n); if (s < OLD.from || s > OLD.to || v < (s >= FOOT.from && s <= FOOT.to ? footEdge(s) - .02 : -2.6) || v > 10.3) return null; let best = 1e9, y = 0; for (const o of over) { const d = Math.abs(o[0] - s); if (d < best) { best = d; y = o[1]; } } return y; };
};

/** Points every `step` metres along a line of [east, north, half width]. */
export function sample(p: readonly (readonly number[])[], step: number, w = 1) {
  const o: { s: number; x: number; n: number; w: number }[] = [{ s: 0, x: p[0][0], n: p[0][1], w: p[0][2] ?? w }]; let s = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) continue; const k = Math.max(1, Math.ceil(L / step));
    for (let j = 1; j <= k; j++) { const t = j / k; o.push({ s: s + L * t, x: a[0] + (b[0] - a[0]) * t, n: a[1] + (b[1] - a[1]) * t, w: (a[2] ?? w) + ((b[2] ?? w) - (a[2] ?? w)) * t }); }
    s += L;
  }
  return o;
}
/** Lowest line that stays above the given heights and is never steeper than `grade`: dips are bridged, banks get a ramp. */
export function ramp(q: { s: number; h: number }[], grade: number) {
  for (let i = 1; i < q.length; i++) q[i].h = Math.max(q[i].h, q[i - 1].h - grade * (q[i].s - q[i - 1].s));
  for (let i = q.length - 2; i >= 0; i--) q[i].h = Math.max(q[i].h, q[i + 1].h - grade * (q[i + 1].s - q[i].s));
}
/** Nearest place on a sampled line: distance sideways, distance along, and the height there. */
export function nearest(q: Stop[], x: number, n: number) {
  let best = { d: 1e9, s: 0, h: 0 };
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], dx = b.x - a.x, dn = b.n - a.n, L2 = dx * dx + dn * dn || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (n - a.n) * dn) / L2)), d = Math.hypot(a.x + dx * t - x, a.n + dn * t - n);
    if (d < best.d) best = { d, s: a.s + (b.s - a.s) * t, h: a.h + (b.h - a.h) * t };
  }
  return best;
}
/** Steepest a path gets where it leaves the ground. */
export const GRADE = .12;
export interface Plan { cycle: Track[]; walks: Track[]; bridges: Bridge[] }
/** ground: height of the terrain; water: its level, or null on land; old: deck of Hønefoss bru, or null beside it. */
export function survey(ground: Height, water: (x: number, n: number) => number | null, old: (x: number, n: number) => number | null): Plan {
  const bridges = SPANS.map((b): Bridge => {
    const pts = sample(b.p, 2, b.w / 2), L = pts[pts.length - 1].s, z0 = ground(...b.p[0]) + .1, D = b.land ?? L, end = pts.find(o => o.s >= D - .01)!, z1 = ground(end.x, end.n) + .1;
    const via = b.levels && [[0, z0], ...b.levels.map(([s, h]) => [s < 0 ? L + s : s, h]), [L, z1]], along = (s: number) => { const i = via!.findIndex(v => v[0] >= s - .001), [b0, b1] = [via![Math.max(0, i - 1)], via![i]], t = Math.max(0, Math.min(1, (s - b0[0]) / (b1[0] - b0[0] || 1))); return b0[1] + (b1[1] - b0[1]) * t * t * (3 - 2 * t); };
    const q = pts.map((o): Stop => { const t = Math.min(1, o.s / D), g = ground(o.x, o.n); return { ...o, h: o.s > D ? g + .25 : Math.max(via ? along(o.s) : z0 + (z1 - z0) * t + b.rise * 4 * t * (1 - t), g + .1), ground: g, part: 0, kind: 't', deck: true }; });
    ramp(q, b.look === 'road' ? .16 : .08); return { ...b, q, length: L };
  });
  // asked for every point of every path, most of them far from any bridge
  const box = bridges.map(b => around(b.q.map(o => [o.x, o.n, b.w / 2 + 1] as const)));
  const deck = (x: number, n: number) => { for (const [i, b] of bridges.entries()) { if (!box[i](x, n)) continue; const e = nearest(b.q, x, n); if (e.d < b.w / 2 && e.s > .01 && e.s < b.length - .01) return e.h; } return old(x, n); };
  const track = (id: string, plan: string, name: string, parts: { kind: 't' | 'x' | 's'; p: readonly (readonly number[])[] }[], w: number): Track => {
    const q: Stop[] = [], up = id.startsWith('rund') ? .08 : 0; let s = 0;   // the new paving of the roundabout lies on top of the old street
    parts.forEach((part, k) => { const o = sample(part.p, 2, w); for (const e of o) { const g = ground(e.x, e.n), d = deck(e.x, e.n), l = water(e.x, e.n); q.push({ ...e, s: s + e.s, ground: g, h: d ?? Math.max(g + up, l === null ? -99 : l + .6), part: k, kind: part.kind, deck: d !== null }); } s += o[o.length - 1].s; });
    ramp(q, GRADE); return { id, plan, name, q };
  };
  return { bridges, cycle: [...CYCLE, ...HALVES].map(c => track(c.id, c.plan, c.name, c.parts, 1.1)), walks: WALKS.map(w => track(w.id, w.plan, w.id, [{ kind: 't', p: w.p }], w.w / 2)) };
}
/** Box around points with a margin each, for a quick no before a costly test; m widens it. */
export function around(p: readonly (readonly [x: number, n: number, margin: number])[]) {
  let x0 = 1e9, x1 = -1e9, n0 = 1e9, n1 = -1e9; for (const [x, n, m] of p) { x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); n0 = Math.min(n0, n - m); n1 = Math.max(n1, n + m); }
  return (x: number, n: number, m = 0) => x >= x0 - m && x <= x1 + m && n >= n0 - m && n <= n1 + m;
}
/** Is a point on, or within `margin` of, anything the plan builds on the ground? Uses a coarse grid, so it is cheap to ask for every tree. */
export function clearing(plan: Plan, margin = 1.2) {
  const cells = new Set<number>(), S = 2, key = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
  for (const t of [...plan.cycle, ...plan.walks, ...plan.bridges]) for (const o of t.q) { const r = o.w + margin; for (let x = -r; x <= r; x += S / 2) for (let n = -r; n <= r; n += S / 2) if (x * x + n * n <= r * r) cells.add(key(Math.round((o.x + x) / S), Math.round((o.n + n) / S))); }
  return (x: number, n: number) => cells.has(key(Math.round(x / S), Math.round(n / S))) || AREAS.some(a => inside(a.p, x, n));
}
export const inside = (p: readonly (readonly number[])[], x: number, n: number) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** Routes people ride from end to end: Gummikrysset to Osloveien, the station axis and Petersøya. The last one is the way back from Osloveien, around the other side of the roundabout. */
export const RIDES = [['nordsida', 'kongens', 'rund-vest', 'osloveien'], ['stasjonsaksen'], ['petersoya'], ['nordsida', 'kongens', 'rund-ost', 'osloveien']];
/** Rides in one direction only, and the ride that goes back. */
const ONE_WAY: Record<number, { dir: 1 | -1; back: number }> = { 0: { dir: 1, back: 3 }, 3: { dir: -1, back: 0 } };
export interface Cyclist { ride: number; s: number; dir: 1 | -1; v: number; top: number; seed: number; x: number; n: number; h: number; hx: number; hn: number }
/** People on bikes. They keep to the right, and wait at a crossing until no tram is near. */
export class Cyclists {
  all: Cyclist[] = []; readonly lines: Stop[][]; private r = 17;
  constructor(plan: Plan, count: number) {
    this.lines = RIDES.map(ids => { const o: Stop[] = []; for (const id of ids) { const q = plan.cycle.find(c => c.id === id)!.q, s = o.length ? o[o.length - 1].s : 0; for (const e of q) if (!o.length || e.s > 0) o.push({ ...e, s: s + e.s }); } return o; });
    const total = this.lines.reduce((a, l) => a + l[l.length - 1].s, 0);
    this.lines.forEach((l, ride) => { const L = l[l.length - 1].s, k = Math.max(2, Math.round(count * L / total)); for (let i = 0; i < k; i++) { const c: Cyclist = { ride, s: L * (i + .8 * this.rnd()) / k, dir: ONE_WAY[ride]?.dir ?? (i % 2 ? 1 : -1), v: 4, top: 4 + 2.2 * this.rnd(), seed: this.rnd(), x: 0, n: 0, h: 0, hx: 1, hn: 0 }; this.place(c); this.all.push(c); } });
  }
  private rnd() { return (this.r = (this.r * 16807) % 2147483647) / 2147483647; }
  /** Index of the stretch that holds s. */
  private find(l: Stop[], s: number) { let a = 0, b = l.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (l[m].s <= s) a = m; else b = m - 1; } return a; }
  private place(c: Cyclist) {
    const l = this.lines[c.ride], i = this.find(l, c.s), a = l[i], b = l[i + 1], L = b.s - a.s || 1, t = Math.max(0, Math.min(1, (c.s - a.s) / L)), hx = (b.x - a.x) / L * c.dir, hn = (b.n - a.n) / L * c.dir, side = Math.min(.55, (a.w + (b.w - a.w) * t) * .5);
    c.x = a.x + (b.x - a.x) * t + hn * side; c.n = a.n + (b.n - a.n) * t - hx * side; c.h = a.h + (b.h - a.h) * t; c.hx = hx; c.hn = hn;
  }
  /** busy: is a tram close to this place? */
  step(dt: number, busy: (x: number, n: number) => boolean) {
    for (const c of this.all) {
      const l = this.lines[c.ride], L = l[l.length - 1].s, here = l[this.find(l, c.s)], s = c.s + c.dir * 5, ahead = s > 0 && s < L ? l[this.find(l, s)] : null;
      let want = c.top; if (ahead && ahead.kind === 'x' && here.kind === 't' && busy(ahead.x, ahead.n)) want = 0;
      for (const o of this.all) if (o !== c && o.ride === c.ride && o.dir === c.dir) { const d = (o.s - c.s) * c.dir; if (d > 0 && d < 4) want = Math.min(want, d < 2.4 ? 0 : o.v); }
      c.v += Math.max(-5 * dt, Math.min(1.4 * dt, want - c.v)); c.s += c.dir * c.v * dt;
      if (c.s >= L || c.s <= 0) { c.s = Math.max(0, Math.min(L, c.s)); c.dir = c.dir === 1 ? -1 : 1; const turn = ONE_WAY[c.ride]; if (turn) { const end = c.s > 0; c.ride = turn.back; const m = this.lines[c.ride]; c.s = end ? m[m.length - 1].s : 0; } }
      this.place(c);
    }
  }
}
