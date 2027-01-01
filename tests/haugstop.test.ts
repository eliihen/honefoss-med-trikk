import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { groundOf } from '../src/load/jobs'; import { Traffic } from '../src/actors/traffic'; import { HAUG_PHASE, WALK, WALK_OLD, WALK_W, walkGone } from '../src/sim/haug'; import { PHASE_PATHS } from '../src/world/tramway'; import { closest, net } from './load'; import { Sim } from '../src/sim/sim';
type P2 = [number, number];
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const meta = json('meta.json'), G = groundOf(meta, file('terrain.bin'), file('centre.bin')), N = net(), pf = N.platforms.haug1, pairs = (p: number[]) => p.flatMap((_, i) => i % 2 ? [] : [[p[i] / 10, p[i + 1] / 10] as P2]);
const toLine = (q: P2, l: P2[]) => { let d = 1e9; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], x = b[0] - a[0], y = b[1] - a[1], f = Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y || 1))); d = Math.min(d, Math.hypot(q[0] - a[0] - x * f, q[1] - a[1] - y * f)); } return d; };
const roads = (json('lines.json').roads as [number, number, number[]][]).map(([c, w, p]) => ({ c, w: w / 10, p: pairs(p) })), school = pairs((json('buildings.json') as [number, ...unknown[]][]).map(b => (b[10] as number[][])[0]).find(p => pairs(p).some(q => Math.hypot(q[0] - 3597, q[1] - 851) < 1))!), wall = [...school, school[0]];
const at = (path: string, s: number, lat = 0): P2 => { const o = N.paths[path].beside(s, lat, { x: 0, y: 0, z: 0 }); return [o.x, -o.z]; }, SIDE = 1.33, stops = [['GO', N.paths.GO.stops.at(-1)!.s], ['GI', N.paths.GI.stops[0].s]] as const;
test('a tram at the stop stands beside the road, and no car waits for it', () => {
  const cars = new Traffic(meta, null!, 0), streets = roads.filter(r => r.c < 4);
  for (const [id, s] of stops) for (let u = -16; u <= 16; u++) for (const lat of [-SIDE, 0, SIDE]) {
    const q = at(id, s + u, lat); for (const r of streets) expect(toLine(q, r.p) - r.w / 2, `${id} ${u} ${lat}`).toBeGreaterThan(.4); expect(cars.inLane(q[0], -q[1])).toBe(false); }
});
test('the platform is between the track and the school, with the path behind it', () => {
  const c = at(pf.path.id, pf.s, pf.side * 3); expect(toLine(c, wall)).toBeLessThan(6); expect(pf.side).toBe(-1); expect(N.paths.GI.stops[0].side).toBe(1);
  for (const [id, s] of stops) { const o = at(id, s, 3 * (id === 'GO' ? -1 : 1)); expect(Math.hypot(o[0] - c[0], o[1] - c[1])).toBeLessThan(.3); }
  const track = Array.from({ length: 80 }, (_, i) => at('GO', N.paths.GO.length - i * 2)).reverse();
  for (let i = 0; i + 1 < WALK.length; i++) for (let t = 0; t <= 1; t += .1) { const q: P2 = [WALK[i][0] + (WALK[i + 1][0] - WALK[i][0]) * t, WALK[i][1] + (WALK[i + 1][1] - WALK[i][1]) * t]; expect(toLine(q, wall) - WALK_W / 2, `wall ${q}`).toBeGreaterThan(.5); expect(toLine(q, track) - WALK_W / 2, `track ${q}`).toBeGreaterThan(SIDE + .3); }
  for (let u = -17; u <= 17; u++) expect(toLine(at('GO', pf.s + u, -4.5), WALK)).toBeGreaterThan(WALK_W / 2 - .01);
});
test('the track lies on the ground, with curves a tram can take, and the platform is not buried', () => {
  for (const [id, a, b] of [['GO', N.paths.GO.length - 190, N.paths.GO.length], ['GI', 0, 190]] as const) { const p = N.paths[id], o = { x: 0, y: 0, z: 0 };
    for (let s = a + 4; s < b - 4; s += 2) { p.at(s, o); const h = o.y - G.h(o.x, o.z); expect(h, `${id} ${s}`).toBeGreaterThan(-.12); expect(h, `${id} ${s}`).toBeLessThan(.5); const d = (x: number) => { const e = p.beside(x, 0, { x: 0, y: 0, z: 0 }); return Math.atan2(e.hz, e.hx); }; expect(Math.abs(d(s + 4) - d(s - 4)) / 8, `curve ${id} ${s}`).toBeLessThan(1 / 30); expect(Math.hypot(...[0, 1, 2].map(c => p.xyz[(s / 2 + 1 | 0) * 3 + c] - p.xyz[(s / 2 | 0) * 3 + c]))).toBeCloseTo(2, 1); } }
  for (let u = -17; u <= 17; u++) for (const l of [1.5, 3, 4.5]) { const o = pf.path.beside(pf.s + u, -l, { x: 0, y: 0, z: 0 }); expect(o.y + .3 - G.h(o.x, o.z), `${u} ${l}`).toBeGreaterThan(.1); }
});
test("today's path is the one that makes way, when the line comes", () => {
  const way = roads.find(r => r.p.some(q => Math.hypot(q[0] - WALK_OLD[1][0], q[1] - WALK_OLD[1][1]) < .1))!; expect(way.c).toBe(4); expect(way.p.slice(-3)).toEqual(WALK_OLD); expect(way.p.filter(([x, n]) => walkGone(x, -n)).length).toBe(3); expect(PHASE_PATHS[HAUG_PHASE]).toContain('GO');
});
test('people reach the platform without walking along the track, and trams turn there', () => {
  expect(pf.approaches.length).toBeGreaterThan(5); const track = Array.from({ length: 45 }, (_, i) => at('GO', N.paths.GO.length - i * 2));
  for (const f of pf.approaches) { const e: P2 = [f[f.length - 3], -f[f.length - 1]]; expect(toLine(e, WALK)).toBeLessThan(2); let on = 0; for (let i = 0; i + 5 < f.length; i += 3) for (let k = 0; k < 1; k += .1) { const q: P2 = [f[i] + (f[i + 3] - f[i]) * k, -(f[i + 2] + (f[i + 5] - f[i + 2]) * k)]; if (toLine(q, track) < 1.4) on += Math.hypot(f[i + 3] - f[i], f[i + 5] - f[i + 2]) * .1; } expect(on).toBeLessThan(9); }
  const s = new Sim(N); s.reset(7.5 * 3600, 3); let stood = 0, near = 1e9; for (let i = 0; i < 2400; i++) { s.step(.5); if (i % 4) continue; near = Math.min(near, closest(s).d); if (s.trams.some(t => t.v === 0 && Math.abs(t.path.at(t.s - 16, { x: 0, y: 0, z: 0 }).z + 863) < 3 && t.path.id[0] === 'G')) stood++; } expect(stood).toBeGreaterThan(5); expect(near).toBeGreaterThan(2.6);
}, 60000);
