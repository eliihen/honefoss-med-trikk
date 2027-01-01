import { expect, test, vi } from 'vitest'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { type RawBuilding } from '../src/data'; import { groundOf } from '../src/load/jobs'; import { frame, Kit, type P2, type P3 } from '../src/world/kit'; import { kubenRear } from '../src/world/kubenrear'; import { buildKuben } from '../src/world/kuben'; import * as THREE from 'three';
import { BEND, BODY, CORNER, CUT0, CUT1, D, DECK, GATE, gate, O, RED0, RED1, SEAM, TOWER } from '../src/world/kubenplan';
// leaves are painted on a canvas, which is not there in the tests
vi.mock('../src/world/plants', async old => ({ ...await old<object>(), leafMaterial: () => undefined }));
const bytes = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(Buffer.from(bytes(n)).toString());
const G = groundOf(json('meta.json'), bytes('terrain.bin'), bytes('centre.bin')), h = (x: number, n: number) => G.h(x, -n), F = frame(O, D), xy = (p: P2): P2 => { const q = F(p[0], p[1], 0); return [q[0], q[1]]; };
const ring = (json('buildings.json') as RawBuilding[]).find(b => b[0] === 300732964)![10][0] as unknown as number[], map: P2[] = []; for (let i = 0; i < ring.length; i += 2) map.push([ring[i] / 10, ring[i + 1] / 10]);
const away = (q: P2, p: P2[]) => Math.min(...p.map((a, i) => { const b = p[(i + 1) % p.length], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(a[0] + x * t - q[0], a[1] + y * t - q[1]); }));
const walls: { a: P2; d: P2; s: P2[] }[] = [], tris: P3[][] = [];
kubenRear(new Proxy({}, { get: (_, k) => k === 'wall' ? (a: P2, d: P2, s: P2[]) => { walls.push({ a, d, s }); } : k === 'quad' ? (_m: string, ...q: P3[]) => { tris.push(q.slice(0, 4)); } : k === 'tri' ? (_m: string, ...q: P3[]) => { tris.push(q.slice(0, 3)); } : () => undefined }) as Kit, F, h);
test('the rear stands on the outline of the map', () => { for (const p of [RED0, RED1, CORNER, BEND, ...SEAM, CUT0, CUT1]) expect(away(xy(p), map), String(p)).toBeLessThan(.4); });
test('a painted wall covers every stretch of the rear, from below the ground to the roof', () => {
  const round: P2[] = [RED0, RED1, CORNER, BEND, SEAM[0]], south: P2[] = [SEAM[3], CUT0, CUT1, [-2.05, 33]];
  for (const line of [round, south]) for (let i = 0; i + 1 < line.length; i++) for (let t = .02; t < 1; t += .04) {
    const p: P2 = [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t], q = xy(p);
    const over = walls.filter(w => { const L = Math.hypot(...w.d), x = ((q[0] - w.a[0]) * w.d[0] + (q[1] - w.a[1]) * w.d[1]) / L, y = ((q[0] - w.a[0]) * w.d[1] - (q[1] - w.a[1]) * w.d[0]) / L; return x > -.1 && x < L + .1 && Math.abs(y) < .15; });
    expect(over.length, String(p)).toBeGreaterThan(0); expect(Math.min(...over.flatMap(w => w.s.map(s => s[1]))), String(p)).toBeLessThan(h(q[0], q[1])); expect(Math.max(...over.flatMap(w => w.s.map(s => s[1]))), String(p)).toBeGreaterThan(87);
  }
});
test('the entrance to the car park meets the drive of the map, level with the ground and high enough for a car', () => {
  const m = gate((GATE.a + GATE.b) / 2), q = xy(m), ends = (json('lines.json').roads as [number, number, number[]][]).filter(r => r[0] === 2).flatMap(r => [[r[2][0] / 10, r[2][1] / 10], [r[2].at(-2)! / 10, r[2].at(-1)! / 10]] as P2[]);
  expect(Math.min(...ends.map(e => Math.hypot(e[0] - q[0], e[1] - q[1])))).toBeLessThan(3);
  for (const s of [GATE.a, GATE.b]) { const e = xy(gate(s, -.6)); expect(Math.abs(h(e[0], e[1]) - h(q[0], q[1])), String(s)).toBeLessThan(.5); }
  const hole = walls.find(w => w.s.length === 8)!; expect(hole.s[2][1] - h(q[0], q[1])).toBeGreaterThan(2.3); expect(hole.s[3][0] - hole.s[2][0]).toBeGreaterThan(5);
  // the inside ends before it reaches the other side of the building
  expect(BODY(true).length - BODY(false).length).toBe(4); expect(GATE.deep).toBeLessThan(10); expect(TOWER).toBeGreaterThan(DECK); expect(tris.every(t => t.flat().every(Number.isFinite))).toBe(true);
});

/** Every surface of the whole building, as triangles. */
const whole: P3[][] = []; {
  const K = Object.create(Kit.prototype); K.group = new THREE.Group(); K.tri = (_: string, a: P3, b: P3, c: P3) => { whole.push([a, b, c]); }; K.quad = (_: string, a: P3, b: P3, c: P3, d: P3) => { whole.push([a, b, c], [a, c, d]); };
  K.wall = (o: P2, d: P2, s: P2[]) => { const W = frame(o, d); for (const t of THREE.ShapeUtils.triangulateShape(s.map(p => new THREE.Vector2(...p)), [])) whole.push(t.map(i => W(s[i][0], 0, s[i][1]))); }; for (const k of ['tube', 'rail', 'pane', 'beam']) K[k] = () => undefined; buildKuben(K, h);
}
/** Distance along the ray to the first surface. */
const hit = (o: P3, d: P3) => { let best = Infinity; for (const [a, b, c] of whole) {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; if (Math.abs(det) < 1e-9) continue;
  const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < -1e-6 || u > 1 + 1e-6) continue; const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < -1e-6 || u + v > 1 + 1e-6) continue;
  const t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; if (t > 0 && t < best) best = t; } return best; };
// The map has a low bay outside the red wall round the bend. The laser scan has open ground there, so it is not built.
const bay = (u: number, v: number) => (u - RED0[0]) * (RED1[1] - RED0[1]) - (v - RED0[1]) * (RED1[0] - RED0[0]) > 0;
test('there is no hole in the roof anywhere', () => {
  const open: string[] = [], inside = (u: number, v: number) => { const q = xy([u, v]); let r = false; for (let i = 0, j = map.length - 1; i < map.length; j = i++) if ((map[i][1] > q[1]) !== (map[j][1] > q[1]) && q[0] < (map[j][0] - map[i][0]) * (q[1] - map[i][1]) / (map[j][1] - map[i][1]) + map[i][0]) r = !r; return r && away(q, map) > .35; };
  for (let u = -2; u < 168; u += .83) for (let v = -1; v < 60; v += .79) if (inside(u, v) && !(v > RED0[1] && v < RED1[1] + 2 && bay(u, v))) { const q = xy([u, v]), z = 130 - hit([q[0], q[1], 130], [0, 0, -1]); if (!(z > 86.5)) open.push(`${u.toFixed(1)},${v.toFixed(1)}: ${z.toFixed(1)}`); }
  expect(open).toEqual([]);
});
test('there is no hole in the walls all the way round', () => {
  const round: [P2, number][] = [[[0, -.8], 87], [[165.8, -.8], 91.4], [[167, 1.5], 91.4], [RED0, 94.3], [RED1, 93], [CORNER, 93], [BEND, 93], [SEAM[0], 93], [CUT0, 93], [CUT1, 87], [[-2, 2.3], 87]], open: string[] = [];
  round.forEach(([a, top], i) => { const b = round[(i + 1) % round.length][0], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L;
    for (let s = .05; s < L; s += .37) { const p: P2 = [a[0] + x * s + y * 2.5, a[1] + y * s - x * 2.5], o = xy(p), e = xy([p[0] - y, p[1] + x]), g = xy([a[0] + x * s, a[1] + y * s]), low = h(g[0], g[1]) + .5;
      for (let z = low; z < (i === 0 && a[0] + s > 131 ? 91.4 : top); z += .71) { const t = hit([o[0], o[1], z], [e[0] - o[0], e[1] - o[1], 0]), gateway = a === CORNER && s > GATE.a && s < GATE.b; if (t > (gateway ? 2.5 + GATE.deep : 6.5)) open.push(`${g.map(k => k.toFixed(0))} side ${i} at ${s.toFixed(1)}, ${z.toFixed(1)}: ${t.toFixed(1)}`); } } });
  expect(open).toEqual([]);
});
test('nothing stands in either lane of the entrance to the car park', () => {
  // the ticket machine has an island in the middle, between the lanes
  const shut: string[] = [];
  for (let s = GATE.a + .3; s < GATE.b - .2; s += .2) { if (Math.abs(s - (GATE.a + GATE.b) / 2) < .5) continue; const o = xy(gate(s, -2.5)), e = xy(gate(s, -1.5)), m = xy(gate((GATE.a + GATE.b) / 2)), low = h(m[0], m[1]); for (let z = low + .5; z < low + 2.4; z += .3) { const t = hit([o[0], o[1], z], [e[0] - o[0], e[1] - o[1], 0]); if (t < 2.5 + GATE.deep - .3) shut.push(`${s.toFixed(1)}, ${z.toFixed(1)}: ${t.toFixed(1)}`); } }
  expect(shut).toEqual([]);
});
