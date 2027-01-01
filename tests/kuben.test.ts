import { expect, test } from 'vitest'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { type RawBuilding } from '../src/data'; import { groundOf } from '../src/load/jobs'; import { frame, type Kit, type P2, type P3 } from '../src/world/kit'; import { kubenRear } from '../src/world/kubenrear';
import { BEND, BODY, CORNER, CUT0, CUT1, D, DECK, GATE, gate, O, RED0, RED1, SEAM, TOWER } from '../src/world/kubenplan';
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
  // nothing solid stands in the opening, and the inside ends before it reaches the other side of the building
  expect(BODY(true).length - BODY(false).length).toBe(4); expect(GATE.deep).toBeLessThan(10); expect(TOWER).toBeGreaterThan(DECK); expect(tris.every(t => t.flat().every(Number.isFinite))).toBe(true);
});
