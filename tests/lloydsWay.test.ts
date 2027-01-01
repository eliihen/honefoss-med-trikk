import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { describe, expect, test } from 'vitest';
import { groundOf } from '../src/load/jobs'; import { alongOld, footEdge } from '../src/sim/byplan'; import { inside } from '../src/world/stationplan'; import type { P2 } from '../src/world/kit';
import { BROAD, CHIMNEY, onLloyds, paving, SQUARE, STAIR, TORG, TREES, walk } from '../src/world/lloydsSquares'; import { CEILING, COLUMNS, GATE, HALF, PASSAGE, passageFloor, toUV, WAY, wayAt } from '../src/world/lloydsWay';
import { FLOORS, loftClear, MAX, NORTH, PLAN, ROOF, SOUTH, TOP } from '../src/world/loftplan'; import { PATH, pathAt, RIVER_TREES } from '../src/world/oyaplan'; import { BENCHES, COURT, KIOSK, LAMPS, POLES, TABLES, TUBS } from '../src/world/plaza';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const G = groundOf(json('meta.json'), file('terrain.bin'), file('centre.bin')), h = (x: number, n: number) => G.h(x, -n), top = walk(h);
const hus: P2[] = []; { const o = ((json('buildings.json') as [number, ...unknown[]][]).find(b => b[0] === 707085318)![10] as number[][])[0]; for (let i = 0; i < o.length; i += 2) hus.push([o[i] / 10, o[i + 1] / 10]); }
/** Distance from a point to the edge of a polygon. */
const gap = (x: number, n: number, p: P2[]) => Math.min(...p.map((a, i) => { const b = p[(i + 1) % p.length], X = b[0] - a[0], N = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (n - a[1]) * N) / (X * X + N * N))); return Math.hypot(x - a[0] - X * t, n - a[1] - N * t); }));
const off = (x: number, n: number) => wayAt(x, n).d - HALF;
describe('Elvelangs past Lloyds', () => {
  test('runs without a break from the opening in the railing on Hønefoss bru to the path up the falls', () => {
    const [s, v] = alongOld(WAY[0][0], WAY[0][1]); expect(s).toBeGreaterThan(GATE[0] + 1); expect(s).toBeLessThan(GATE[1] - 1); expect(Math.abs(v - footEdge(s))).toBeLessThan(2);
    const e = WAY[WAY.length - 1], p = PATH[PATH.length - 1]; expect(Math.hypot(e[0] - p[0], e[1] - p[1])).toBeLessThan(.1); expect(Math.abs(top(e[0], e[1]) - p[2])).toBeLessThan(.15);
    for (let i = 0; i + 1 < WAY.length; i++) expect(Math.hypot(WAY[i + 1][0] - WAY[i][0], WAY[i + 1][1] - WAY[i][1])).toBeLessThan(.7);
  });
  test('has no steps, and the passage is no steeper than 1 in 20', () => {
    for (let i = 0; i + 4 < WAY.length; i++) { const a = WAY[i], b = WAY[i + 4], rise = Math.abs(top(b[0], b[1]) - top(a[0], a[1])) / (b[2] - a[2]), v = toUV(a[0], a[1])[1]; expect(rise, a.join()).toBeLessThan(v > 0 && v < 50 ? .05 : .15); expect(Math.abs(top(WAY[i + 1][0], WAY[i + 1][1]) - top(a[0], a[1]))).toBeLessThan(.12); }
    for (const [x, n] of WAY) for (const q of [[x, n]]) { const t = onLloyds(G, q[0], q[1]); expect(t, q.join()).not.toBeNull(); expect(t!).toBeGreaterThan(h(q[0], q[1])); }
  });
  test('keeps its full width inside the passage, clear of columns, stair, chimney, houses and trees', () => {
    const P = PASSAGE; for (const [x, n] of WAY) { const q = toUV(x, n); if (q[1] > 9 && q[1] < 35) { expect(inside(q[0], q[1], P), q.join()).toBe(true); P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (i === 0 || i === 4) return; expect(gap(q[0], q[1], [a, b]), `${q} ${i}`).toBeGreaterThan(q[1] > 31 ? 1.2 : HALF + .2); }); expect(q[0] > STAIR.u1 + .8 || q[1] > STAIR.v1).toBe(true); } }
    for (const c of COLUMNS) expect(Math.min(...WAY.map(([x, n]) => Math.hypot(toUV(x, n)[0] - c[0], toUV(x, n)[1] - c[1])))).toBeGreaterThan(HALF + .4);
    expect(off(...CHIMNEY)).toBeGreaterThan(4); for (const [x, n] of TREES) expect(off(x, n), `${x},${n}`).toBeGreaterThan(.5); for (const [x, n] of WAY) { expect(inside(x, n, hus)).toBe(false); expect(gap(x, n, hus), `${x},${n}`).toBeGreaterThan(HALF + .3); for (const w of [SOUTH, NORTH]) { expect(inside(x, n, w)).toBe(false); expect(gap(x, n, w)).toBeGreaterThan(HALF + .3); } }
    for (const [x, n] of WAY) { const [u, v] = toUV(x, n); expect(Math.hypot(Math.max(0, BROAD.u0 - u, u - BROAD.u1), Math.max(0, BROAD.v0 - v, v - BROAD.v1)), `${u},${v}`).toBeGreaterThan(HALF + .2); }
    expect(CEILING - passageFloor(0)).toBeGreaterThan(3); expect(TORG.length).toBe(7);
  });
});
describe('the brick building', () => {
  test('stays inside the outline and under the height in the booklet', () => { for (const w of [SOUTH, NORTH]) for (const [x, n] of w) expect(inside(x, n, PLAN) || gap(x, n, PLAN) < .12, `${x},${n}`).toBe(true); expect(Math.max(...Object.values(TOP), ROOF.south + .65)).toBeLessThanOrEqual(MAX); for (let i = 1; i < FLOORS.length; i++) expect(FLOORS[i] - FLOORS[i - 1]).toBeGreaterThan(2.8); });
  test('is clear of Elvelangs, Kulturhuset and the trees by the river', () => { for (const w of [SOUTH, NORTH]) for (let i = 0; i < w.length; i++) { const a = w[i], b = w[(i + 1) % w.length]; for (let t = 0; t < 1; t += .05) { const x = a[0] + (b[0] - a[0]) * t, n = a[1] + (b[1] - a[1]) * t; expect(pathAt(x, n).d, `${x},${n}`).toBeGreaterThan(1.5); expect(inside(x, n, hus)).toBe(false); expect(gap(x, n, hus)).toBeGreaterThan(1.5); } } for (const [x, n] of RIVER_TREES) expect(gap(x, n, PLAN)).toBeGreaterThan(1.5); });
  test('its street floor is level with the square, and no tree of today stands in it', () => { for (const n of [40, 44, 48, 52]) { const d = paving(h, -123.6, n) - FLOORS[0]; expect(Math.abs(d), `${n}`).toBeLessThan(.3); } expect(loftClear(-140, 60)).toBe(true); expect(loftClear(-110, 60)).toBe(false); });
});
test('tables, trees, lamps and the kiosk stand on the square, clear of the way, the houses, the trees and each other', () => {
  const all: [string, P2, number][] = [...TABLES.map((t, i): [string, P2, number] => [`table ${i}`, t.at, t.seats > 1 ? 1.1 : .9]), ['kiosk', KIOSK, 1.8], ...[-4, -2, 0, 2, 4].map((u): [string, P2, number] => [`court ${u}`, [COURT.at[0] + u, COURT.at[1]], COURT.w / 2]), ...POLES.map((p, i): [string, P2, number] => [`pole ${i}`, p, .2]), ...TUBS.map((p, i): [string, P2, number] => [`tub ${i}`, p, 1.15]), ...LAMPS.map((p, i): [string, P2, number] => [`lamp ${i}`, p, .15]), ...BENCHES.map(([x, n], i): [string, P2, number] => [`bench ${i}`, [x, n], .5])];
  for (const [k, [x, n], r] of all) { expect(inside(x, n, SQUARE), k).toBe(true); expect(off(x, n), k).toBeGreaterThan(r - .1); for (const w of [SOUTH, hus]) { expect(inside(x, n, w), k).toBe(false); expect(gap(x, n, w), k).toBeGreaterThan(r); } for (const [a, b] of TREES) expect(Math.hypot(x - a, n - b), `${k} tree ${a},${b}`).toBeGreaterThan(r + .3); for (const [m, [a, b], q] of all) if (m !== k && m.split(' ')[0] + k.split(' ')[0] !== 'courtcourt') expect(Math.hypot(x - a, n - b), `${k} ${m}`).toBeGreaterThan(r + q - .05); }
});
