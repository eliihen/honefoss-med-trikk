/** The new E16 junction at Styggedalen (Heradsbygda), part of the Ringeriksbanen and E16 project: a four-lane road beside the railway, an oval roundabout over it, and rv. 35, Askveien and Dalsveien led into or under it. No rendering here.
 *  Lines: the adopted plan map for Ringerike, March 2020. Levels: read from the project's 3D picture (plan description, figure 4-39) and the laser scan, good to about a metre and a half; the plan map gives none.
 *  `groundwork` works out the fills and cuttings on a grid. The terrain itself is shared with today's town, so it is never changed: world/styggdalen.ts draws the new ground, and world/cut.ts leaves out the old where `mask` says so. */
import { N, OLD, RING_EDGE, ROADS, type Row, S, TEE } from './styggdalenData'; import type { Rail } from './rail';
export { N, RING_EDGE, ROADS, S, TEE, type Row };
export type P2 = [number, number]; type P3 = [number, number, number]; type Height = (x: number, n: number) => number;
/** The roundabout: middle, level, half axes outside, of the island, and of the line the cars follow. */
export const RING = { c: [-2312, -2074] as P2, z: 118, out: [42, 27.3] as P2, inn: [23, 13.5] as P2, lane: [33.5, 20.6] as P2 };
export const ringAt = (a: number, r: P2): P2 => [RING.c[0] + Math.cos(a) * r[0], RING.c[1] + Math.sin(a) * r[1]];
export const SMALL = new Set(['PW', 'PE']), RAMPS = new Set(['NW', 'NE', 'SW', 'SE']);
/** Half the width of a road's asphalt. */
export const halfOf = (id: string) => SMALL.has(id) ? 1.5 : RAMPS.has(id) || id === 'DW' || id === 'DE' ? 3.1 : id === 'F' || id === 'DA' ? 2.5 : 4.25;
/** Points every `st` metres at most, with everything in between worked out evenly. */
export function dense<T extends number[]>(q: readonly T[], st = 4): T[] { const o: T[] = [q[0]]; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / st)); for (let j = 1; j <= k; j++) o.push(a.map((v, e) => v + (b[e] - v) * j / k) as T); } return o; }
/** Height and sideways place of a carriageway at a latitude. */
export function across(q: Row[], n: number): Row { let i = 1; while (i < q.length - 1 && q[i][1] > n) i++; const a = q[i - 1], b = q[i], f = Math.max(0, Math.min(1, (a[1] - n) / (a[1] - b[1]))); return a.map((v, e) => v + (b[e] - v) * f) as Row; }

/** A road with its widths. A ramp starts out at E16 with a lane that narrows into the carriageway beside it, TAPER metres long. */
const TAPER = 88;
export function road(id: keyof typeof ROADS, st = 4): Row[] {
  const q = dense(ROADS[id], st).map(p => [...p, halfOf(id)] as Row); if (!RAMPS.has(id)) return q;
  const [x, n, , h] = q[0], west = id[1] === 'W', dir = id[0] === 'N' ? 1 : -1, side = west ? -1 : 1, edge = (m: number) => { const c = across(west ? S : N, m); return [c[0] + side * c[3], c[2]]; }, out = (x + side * h - edge(n)[0]) * side, o: Row[] = [];
  for (let d = TAPER; d > 0; d -= st) { const m = n + dir * d, [e, z] = edge(m), f = 1 - d / TAPER, w = Math.max(.3, out * f * f * (3 - 2 * f)), i = .3 + Math.max(0, 2 * h - out - .3) * f ** 3; o.push([e + side * (w - i) / 2, m, z, (w + i) / 2]); } return [...o, ...q];
}

/** Where the new roads meet today's: the end, and the way today's road goes on from there. Beyond it today's ground and road stay. */
export const JOINTS: { at: P2; d: P2; half: number }[] = [...(['E', 'A', 'DW', 'DE', 'DA', 'PE', 'PW', 'F'] as const).map(id => [ROADS[id].at(-3)!, ROADS[id].at(-1)!, halfOf(id)] as const), [ROADS.W[2], ROADS.W[0], 4.25] as const, [[-2045.5, -756], [-2049, -748], 4.4] as const].map(([a, b, half]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { at: [b[0], b[1]], d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], half }; });

/** Bridges: rv. 35 over the railway and the cycle path, by east; E16 over Korsdalen, by north. */
export const SPAN35 = { x0: -2268, x1: -2193, piers: [-2246, -2219] }, KORSDALEN = { n0: -3645, n1: -3540 };
/** Where E16 runs between walls under the roundabout. */
export const UNDER = { n0: -2146, n1: -2006 };
/** Today's Randsfjordbanen, north to south, past the stretch where E16 crosses it. It stays where it is; the plan moves it a little. */
export const TODAY: P2[] = [[-2160.2, -1516.9], [-2173.1, -1543.5], [-2183.2, -1566], [-2192.2, -1586.8], [-2202.1, -1611.3], [-2214.6, -1644.5], [-2229.3, -1688.1], [-2239.3, -1716.7], [-2246.3, -1735.3], [-2254.7, -1755.6], [-2261.7, -1771.3], [-2270.9, -1789.6], [-2281.9, -1809.1], [-2293.1, -1827.5], [-2302.3, -1841.1], [-2312.5, -1855.4], [-2322.4, -1868.1], [-2333.4, -1881], [-2342.3, -1890.9], [-2355.9, -1904.6], [-2369.6, -1917.2], [-2383.1, -1928.9], [-2400.1, -1941.4]];
/** A way between two walls, with the lowest ceiling it needs where the fill closes over it. */
export interface Trench { id: 'e16' | 'dal' | 'rail'; q: P3[]; half: number; clear: number }
const at = (q: readonly (readonly number[])[], x: number) => { for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { const f = (x - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; } } return null; };
export function trenches(ground: Height): Trench[] {
  const e: P3[] = []; for (let n = UNDER.n1; n >= UNDER.n0; n -= 4) { const s = across(S, n), o = across(N, n); e.push([(s[0] - s[3] + o[0] + o[3]) / 2, n, s[2]]); } const s = across(S, -2074), o = across(N, -2074);
  const d: P3[] = []; for (let x = -2394; x <= -2258; x += 4) { const west = x < -2352, a = at(west ? ROADS.DW : ROADS.DE, x)!, b = at(west ? ROADS.PW : ROADS.PE, x)!; d.push([x, (a[0] - 3.1 + b[0] + 1.5) / 2, a[1]]); }
  return [{ id: 'e16', q: e, half: (o[0] + o[3] - s[0] + s[3]) / 2 + 1.6, clear: 6 }, { id: 'dal', q: d, half: 7.4, clear: 5.1 }, { id: 'rail', q: dense(TODAY).map(p => [p[0], p[1], ground(p[0], p[1])] as P3), half: 4, clear: 6.4 }];
}
/** How far outside a trench a point is; negative inside. Its ends are square. */
export function outside(q: readonly (readonly number[])[], half: number, x: number, n: number) {
  let d = 1e9, r = 0; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, un = (b[1] - a[1]) / L, t = (x - a[0]) * ux + (n - a[1]) * un, c = Math.max(0, Math.min(L, t)), e = Math.hypot(x - a[0] - ux * c, n - a[1] - un * c); if (e < d) { d = e; const lat = Math.abs((x - a[0]) * un - (n - a[1]) * ux), over = i === 1 && t < 0 ? -t : i === q.length - 1 && t > L ? t - L : 0; r = over ? Math.max(lat - half, over) : e - half; } }
  return r;
}
export const inside = (p: readonly (readonly number[])[], x: number, n: number) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = [p[i], p[j]]; if ((a[1] > n) !== (b[1] > n) && x < (b[0] - a[0]) * (n - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const toLine = (p: readonly (readonly number[])[], x: number, n: number) => { let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = [p[j], p[i]], dx = b[0] - a[0], dn = b[1] - a[1], f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (n - a[1]) * dn) / (dx * dx + dn * dn || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * f, n - a[1] - dn * f)); } return d; };

/** The grid of the new ground: corner, size of a square, and number of points each way; rows run from south to north. */
export const GRID = { x0: -2622, n0: -4095, st: 3, w: 281, h: 1136 };
/** Fills and cuttings fall 1:2. Within REACH metres of a road that is enough for the highest of them. */
const SLOPE = .5, REACH = 42;
export interface Groundwork { /** Height at every point of the grid; NaN where nobody has been. */ y: Float32Array; /** 255 for every square where the new ground replaces today's. */ mask: Uint8Array; trenches: Trench[]; /** The stretches of each trench the fill closes over, as indexes into its points. */ roofs: [number, number][][] }
/** One way through the ground. fb, cb: how much freer it stands than an open road there, for bridges (no fill) and between walls (no slope down to it). */
interface Way { q: Row[]; bed: number; drop: number; fill: (p: Row, i: number) => boolean; cut: boolean; fb?: (p: Row) => number; cb?: (p: Row) => number; force?: boolean }
const between = (v: number, a: number, b: number) => Math.max(0, Math.min(v - a, b - v));
/** The railway past the junction, as the ground meets it: fill only where it is on a bank. */
export function railRows(R: Rail) {
  const o = { x: 0, y: 0, z: 0 }, main: (Row & { bank?: boolean })[] = [], turnout: Row[] = []; for (let s = 2100; s <= R.tunnel; s += 6) { R.at(s, 0, o); const r: Row & { bank?: boolean } = [o.x, -o.z, o.y, 5]; r.bank = (R.raw.banked ?? []).some(([a, b]) => s >= a && s <= b); main.push(r); }
  for (const [a, b] of R.raw.inDraw ?? []) for (let p = Math.max(a, 2560); p <= b; p += 6) { R.atIn(p, 0, o); turnout.push([o.x, -o.z, o.y, 2.6]); } return { main, turnout };
}
/** Works out the new ground. `ground` is today's. Takes a tenth of a second or so, with breaks. */
export function* groundwork(ground: Height, R: Rail): Generator<void, Groundwork> {
  const { x0, n0, st, w, h } = GRID, lo = new Float32Array(w * h).fill(-1e9), hi = new Float32Array(w * h).fill(1e9), force = new Uint8Array(w * h), pin = new Float32Array(w * h), near = new Float32Array(w * h).fill(.8), rows = railRows(R), T = trenches(ground), dal = (p: Row) => 1.2 * between(p[0], -2394, -2258);
  const yes = () => true, both = { bed: 2.5, drop: .08, cut: true, force: true }, ways: Way[] = [
    ...[S, N].map(q => ({ ...both, q: dense(q), fill: (p: Row) => p[1] > KORSDALEN.n1 || p[1] < KORSDALEN.n0, fb: () => 0, cb: (p: Row) => 1.2 * between(p[1], UNDER.n0, UNDER.n1) })),
    ...(Object.keys(ROADS) as (keyof typeof ROADS)[]).map((id): Way => { const low = id === 'DW' || id === 'DE' || id === 'PW' || id === 'PE'; return { ...both, bed: SMALL.has(id) || id === 'F' || id === 'DA' ? .7 : 1.4, q: road(id), fill: p => id !== 'E' || p[0] < SPAN35.x0 || p[0] > SPAN35.x1, cb: id === 'E' ? p => -Math.min(1.9, .4 * between(p[0], SPAN35.x0, SPAN35.x1)) : low ? dal : undefined }; }),
    { q: rows.main, bed: 1, drop: .5, fill: p => !!(p as { bank?: boolean }).bank, cut: true }, { q: rows.turnout, bed: 1, drop: .3, fill: () => false, cut: true },
    { q: dense(TODAY).map(p => [p[0], p[1], ground(p[0], p[1]), 2.5] as Row), bed: .5, drop: .02, fill: () => false, cut: true, cb: p => 1.2 * between(p[1], TODAY[TODAY.length - 1][1], TODAY[0][1]) }];
  for (const W of ways) { for (let i = 1; i < W.q.length; i++) { const a = W.q[i - 1], b = W.q[i], up = W.fill(a, i) && W.fill(b, i), dx = b[0] - a[0], dn = b[1] - a[1], LL = dx * dx + dn * dn || 1, far = Math.max(a[3], b[3]) + W.bed + REACH, ca = W.cb?.(a) ?? 0, cb = W.cb?.(b) ?? 0;
      const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - far - x0) / st)), i1 = Math.min(w - 1, Math.floor((Math.max(a[0], b[0]) + far - x0) / st)), j0 = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - far - n0) / st)), j1 = Math.min(h - 1, Math.floor((Math.max(a[1], b[1]) + far - n0) / st));
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = x0 + k * st - a[0], n = n0 + j * st - a[1], f = Math.max(0, Math.min(1, (x * dx + n * dn) / LL)), d = Math.hypot(x - dx * f, n - dn * f) - a[3] - (b[3] - a[3]) * f, e = Math.max(0, d - W.bed), z = a[2] + (b[2] - a[2]) * f - W.drop, c = j * w + k;
        if (up) lo[c] = Math.max(lo[c], z - e * SLOPE); hi[c] = Math.min(hi[c], z + e * SLOPE + ca + (cb - ca) * f); if (W.force && d < st) { force[c] = 1; if (up && d < near[c]) { near[c] = d; pin[c] = z; } } } if (i % 120 === 0) yield; } yield; }
  // the roundabout and its arms
  { const b = RING_EDGE, xs = b.map(p => p[0]), ns = b.map(p => p[1]); for (let j = Math.ceil((Math.min(...ns) - REACH - n0) / st); j * st + n0 < Math.max(...ns) + REACH; j++) for (let k = Math.ceil((Math.min(...xs) - REACH - x0) / st); k * st + x0 < Math.max(...xs) + REACH; k++) { const x = x0 + k * st, n = n0 + j * st, d = inside(b, x, n) ? 0 : toLine(b, x, n), e = Math.max(0, d - 1.5), c = j * w + k, z = RING.z - .08; lo[c] = Math.max(lo[c], z - e * SLOPE); hi[c] = Math.min(hi[c], z + e * SLOPE); if (d < st) force[c] = 1; if (d < near[c] + .1) pin[c] = z; } yield; }
  // today's roads are taken up and covered with earth
  for (const [r, l] of OLD) { const q = dense(l, 6); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], far = r + 1; for (let j = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - far - n0) / st)); j < h && j * st + n0 <= Math.max(a[1], b[1]) + far; j++) for (let k = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - far - x0) / st)); k < w && k * st + x0 <= Math.max(a[0], b[0]) + far; k++) if (toLine([a, b], x0 + k * st, n0 + j * st) < r) force[j * w + k] = 1; } }
  yield;
  const y = new Float32Array(w * h).fill(NaN), moved = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) { for (let k = 0, c = j * w; k < w; k++, c++) if (lo[c] > -1e8 || hi[c] < 1e8 || force[c]) { const g = ground(x0 + k * st, n0 + j * st); y[c] = Math.min(Math.max(g, lo[c]), hi[c]); if (pin[c] && Math.abs(pin[c] - y[c]) < 1.2) y[c] = pin[c]; /* two roads side by side at different heights: each keeps its own bed */ if (force[c] || Math.abs(y[c] - g) > .12) moved[c] = 1; } if (j % 200 === 0) yield; }
  for (const t of T) for (const p of dense(t.q)) { const r = Math.ceil((t.half + st) / st), I = Math.round((p[0] - x0) / st), J = Math.round((p[1] - n0) / st); for (let j = J - r; j <= J + r; j++) for (let k = I - r; k <= I + r; k++) if (outside(t.q, t.half, x0 + k * st, n0 + j * st) < st) moved[j * w + k] = 1; }
  spread(moved, w, h);
  for (const { at: [X, M], d } of JOINTS) for (let j = Math.max(0, Math.floor((M - 60 - n0) / st)); j < h && j * st + n0 < M + 60; j++) for (let k = Math.max(0, Math.floor((X - 60 - x0) / st)); k < w && k * st + x0 < X + 60; k++) { const x = x0 + k * st - X, n = n0 + j * st - M, u = x * d[0] + n * d[1]; if (u > 0 && u < 50 && Math.abs(x * d[1] - n * d[0]) < 15) moved[j * w + k] = 0; }
  const mask = new Uint8Array(w * h); for (let j = 0; j + 1 < h; j++) for (let k = 0; k + 1 < w; k++) { const c = j * w + k; if (moved[c] || moved[c + 1] || moved[c + w] || moved[c + w + 1]) { mask[c] = 255; for (const e of [c, c + 1, c + w, c + w + 1]) if (Number.isNaN(y[e])) y[e] = ground(x0 + (e % w) * st, n0 + Math.floor(e / w) * st); } }
  const o: Groundwork = { y, mask, trenches: T, roofs: [] }; for (const t of T) o.roofs.push(t.id === 'e16' ? [] : roofs(o, t)); return o;
}
/** Takes in small patches of untouched ground between the roads, and then a little more all round, so that new and old ground can be blended along the edge. */
function spread(a: Uint8Array, w: number, h: number) {
  const pass = (r: number, v: number) => { const b = a.slice(); for (let j = 0; j < h; j++) { let run = -1e9; const fwd = (k: number, s: number) => { if (b[j * w + k] === v) run = k; else if (Math.abs(k - run) <= r && s * (k - run) > 0) a[j * w + k] = v; }; for (let k = 0; k < w; k++) fwd(k, 1); run = 1e9; for (let k = w - 1; k >= 0; k--) fwd(k, -1); }
    const c = a.slice(); for (let k = 0; k < w; k++) { let run = -1e9; for (let j = 0; j < h; j++) { if (c[j * w + k] === v) run = j; else if (j - run <= r) a[j * w + k] = v; } run = 1e9; for (let j = h - 1; j >= 0; j--) { if (c[j * w + k] === v) run = j; else if (run - j <= r) a[j * w + k] = v; } } };
  pass(8, 1); pass(5, 0);
}
/** Where the fill lies high enough over a trench to close it. Short gaps are closed too. */
function roofs(W: Groundwork, t: Trench) {
  const shut = t.q.map((p, i) => { const a = t.q[Math.max(0, i - 1)], b = t.q[Math.min(t.q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = (b[1] - a[1]) / L, rn = -(b[0] - a[0]) / L; const far = t.id === 'rail'; /* crosses at a slant: the culvert reaches out past the shoulder */ return Math.min(...(far ? [0] : [-1, 0, 1]).map(s => level(W, p[0] + rx * s * t.half, p[1] + rn * s * t.half) ?? 0)) > p[2] + t.clear + (far ? -1.5 : .7); }), o: [number, number][] = [];
  shut.forEach((v, i) => { const l = o[o.length - 1]; if (!v) return; if (l && i - l[1] < 3) l[1] = i; else o.push([i, i]); }); return o.filter(r => r[1] > r[0]);
}
const cellOf = (x: number, n: number) => { const { x0, n0, st, w, h } = GRID, u = (x - x0) / st, v = (n - n0) / st, k = Math.floor(u), j = Math.floor(v); return k < 0 || j < 0 || k >= w - 1 || j >= h - 1 ? null : { c: j * w + k, u: u - k, v: v - j }; };
/** Is today's ground replaced here? */
export const replaced = (W: Pick<Groundwork, 'mask'>, x: number, n: number) => { const o = cellOf(x, n); return !!o && W.mask[o.c] > 0; };
/** Height of the new ground, or null where it is today's. The fill over a culvert counts, a bridge does not. */
export function level(W: Pick<Groundwork, 'mask' | 'y'>, x: number, n: number) { const o = cellOf(x, n); if (!o || !W.mask[o.c]) return null; const { c, u, v } = o, a = W.y[c], b = W.y[c + 1], d = W.y[c + GRID.w], e = W.y[c + GRID.w + 1]; return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); }
/** As `level`, but down on the road where it runs between walls: for the camera and for clicks. */
export function floorAt(W: Groundwork, x: number, n: number) { const i = W.trenches.findIndex(t => outside(t.q, t.half, x, n) < 0); if (i >= 0) { const t = W.trenches[i]; let b = 0, d = 1e9; t.q.forEach((p, k) => { const e = Math.hypot(p[0] - x, p[1] - n); if (e < d) { d = e; b = k; } }); if (!W.roofs[i].some(r => b >= r[0] && b <= r[1])) return i ? t.q[b][2] : toLine(RING_EDGE, x, n) >= 0 && inside(RING_EDGE, x, n) && ((x - RING.c[0]) / RING.inn[0]) ** 2 + ((n - RING.c[1]) / RING.inn[1]) ** 2 > 1 ? RING.z : t.q[b][2]; } return level(W, x, n); }
/** Today's bridge for Askveien over E16, which goes. */
export const goneBridge = (b: { name: string; p: number[] }) => b.name === 'Askveien' && Math.hypot(b.p[0] + 2095.3, b.p[1] + 1917.6) < 3;
