import { describe, expect, it } from 'vitest'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Ground } from '../src/world/terrain'; import type { RawBuilding } from '../src/data'; import type { P2 } from '../src/world/kit'; import { inPoly } from '../src/world/gable'; import { HERO } from '../src/world/centre';
import { APSE, AXIS, CHANCEL, CLEAR, CHAPEL, chapel, church, FENCE, graves, NAVE, type Part, PORCH, RANDSFJORD_BUILDINGS, randsfjordClear, SIDE, toPath, TOWER, TURRET, VESTRY } from '../src/world/randsfjordplan';
const bytes = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))), json = (n: string) => JSON.parse(bytes(n).toString()), B: RawBuilding[] = json('buildings.json');
const t = bytes('terrain.bin'), G = new Ground(json('meta.json'), t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer), h = (p: P2) => G.h(p[0], -p[1]);
const map = (id: number) => B.find(b => b[0] === id)!, ring = (id: number) => { const r = map(id)[10][0], o: P2[] = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 10, r[i + 1] / 10]); return o; };
const box = (p: Part, at: (u: number, v: number) => P2, m = 0): P2[] => [at(p.u[0] - m, p.v[0] - m), at(p.u[1] + m, p.v[0] - m), at(p.u[1] + m, p.v[1] + m), at(p.u[0] - m, p.v[1] + m)];
const side: Part = { u: SIDE.u, v: [AXIS - SIDE.out, AXIS + SIDE.out], eave: SIDE.eave, ridge: SIDE.top };
describe('Randsfjord kirke', () => {
  it('replaces the generic church and chapel', () => { for (const id of RANDSFJORD_BUILDINGS) { expect(map(id), String(id)).toBeTruthy(); expect(HERO.has(id)).toBe(true); } });
  it('stands on the outlines on the map, both ways round', () => {
    const c = [box(NAVE, church, .8), box(PORCH, church, .8), box(side, church, .8), box({ ...CHANCEL, u: [-14.2, -7.6] }, church, .8)], k = [box(CHAPEL, chapel, .8), box(VESTRY, chapel, .8)];
    ring(RANDSFJORD_BUILDINGS[0]).forEach((p, i) => expect(c.some(q => inPoly(...p, q)), `church ${i}`).toBe(true)); ring(RANDSFJORD_BUILDINGS[1]).forEach((p, i) => { const d = chapel(5.2, .25), porch = Math.hypot(p[0] - d[0], p[1] - d[1]) < 2.2; expect(porch || k.some(q => inPoly(...p, q)), `chapel ${i}`).toBe(true); });
    const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const [o, r] of [[box(NAVE, church, -.5), ring(RANDSFJORD_BUILDINGS[0])], [APSE.map(([u, v]) => church(u * .97, v * .9)), ring(RANDSFJORD_BUILDINGS[0])], [box(CHAPEL, chapel, -.5), ring(RANDSFJORD_BUILDINGS[1])]] as [P2[], P2[]][]) o.forEach((p, i) => { expect(inPoly(...p, r)).toBe(true); expect(inPoly(...mid(p, o[(i + 1) % o.length]), r)).toBe(true); });
  });
  it('has its heights from the scan, and they add up', () => {
    // measured: ridge of the nave 168.1, of the chapel 163; the ground 156 and 155.5
    expect(Math.abs(h(church(0, 0)) - 156.2)).toBeLessThan(.4); expect(Math.abs(h(chapel(0, 0)) - 155.5)).toBeLessThan(.4); expect(NAVE.ridge).toBeCloseTo(168.1); expect(CHAPEL.ridge).toBeCloseTo(163);
    for (const p of [PORCH, CHANCEL]) { expect(p.ridge).toBeLessThan(NAVE.ridge); expect(p.eave).toBeLessThan(NAVE.eave); } expect(SIDE.top).toBeLessThan(CHANCEL.eave); expect(TOWER.belfry).toBeGreaterThan(NAVE.ridge); expect(TOWER.tip).toBeGreaterThan(TOWER.eave + 7); expect(TURRET.top).toBeGreaterThan(CHAPEL.ridge); expect(TOWER.u + TOWER.half).toBeLessThan(PORCH.u[1]);
    // the tower is over the entrance in the north-east, not over the altar
    expect(TOWER.u - TOWER.half).toBeGreaterThan(NAVE.u[1] - 2); expect(church(TOWER.u, 0)[1]).toBeGreaterThan(church(0, 0)[1] + 5);
  });
  it('has doors that are neither buried nor in the air', () => { const a = 156.42 - h(church(PORCH.u[1] + 2.4, AXIS)); expect(a).toBeGreaterThan(.1); expect(a).toBeLessThan(1.3); });
  it('keeps trees and cars off all the ground it means to', () => { for (const c of CLEAR) { const m: P2 = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2]; for (const q of c) expect(randsfjordClear(m[0] + (q[0] - m[0]) * .99, -(m[1] + (q[1] - m[1]) * .99))).toBe(true); } });
  it('has gravestones off the paths and out of the houses, and a fence on dry land around it', () => { const g = graves(); expect(g.length).toBeGreaterThan(150); expect(g.length).toBeLessThan(700); for (const [x, n] of g) { expect(randsfjordClear(x, -n)).toBe(false); expect(toPath([x, n])).toBeGreaterThan(1.9); for (const b of B) if (Math.abs(b[8] / 10 - x) < 30 && Math.abs(b[9] / 10 - n) < 30) expect(inPoly(x, n, ring(b[0])), `${b[0]}`).toBe(false); } for (const p of FENCE) expect(randsfjordClear(p[0], -p[1])).toBe(false); });
});
