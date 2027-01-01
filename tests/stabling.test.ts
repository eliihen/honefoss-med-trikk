import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { CAR, CARS_N, Rail, TRAIN_LEN } from '../src/sim/rail'; import { APRON, at, DAY, HALL, local, NIGHT, PLAT, PLATFORMS, ROAD, ROAD_HALF, SCREEN, Stabling, stablingMakesWay, STAND, TRACKS, TURN, YARD } from '../src/sim/stabling'; import { groundOf } from '../src/load/jobs'; import type { RawBuilding } from '../src/data'; import { net } from './load';
const gz = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))), meta = JSON.parse(gz('meta.json').toString()), buf = (n: string) => { const b = gz(n); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, G = groundOf(meta, buf('terrain.bin'), buf('centre.bin')), R = new Rail(JSON.parse(gz('rail.json').toString())), S = new Stabling(R);
const h = (u: number, v: number) => { const [x, n] = at(u, v); return G.h(x, -n); }, O = () => ({ x: 0, y: 0, z: 0 });
test('every track runs smoothly from its buffer stop to today\'s railway', () => {
  let tight = 1e9, steep = 0; for (const { p } of S.ways) for (let i = 9; i + 9 < p.length; i += 3) { const a = Math.atan2(p[i + 2] - p[i - 4], p[i] - p[i - 6]), b = Math.atan2(p[i + 8] - p[i + 2], p[i + 6] - p[i]), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (d > 1e-6) tight = Math.min(tight, 4 / d); steep = Math.max(steep, Math.abs(p[i + 4] - p[i + 1]) / 2); expect(Math.hypot(p[i + 3] - p[i], p[i + 5] - p[i + 2])).toBeLessThan(2.01); }
  expect(tight).toBeGreaterThan(150); expect(steep).toBeLessThan(.02);
});
test('rails, roads and paving lie on the bank, never under the ground', () => {
  for (const { p, n } of S.ways) for (let i = 0; i < n - 8; i++) { const over = p[i * 3 + 1] - G.h(p[i * 3], p[i * 3 + 2]); expect(over, `${local(p[i * 3], -p[i * 3 + 2])}`).toBeGreaterThan(-.05); expect(over).toBeLessThan(12.5); }
  for (let u = -36; u < 672; u += 4) { const [r, l] = S.edges(u); expect(l - r).toBeGreaterThan(10); for (let v = r; v <= l; v += 2) expect(h(u, v) - S.bank(u, v)!, `${u}, ${v}`).toBeLessThan(.3); }
  for (const [u, v] of [...YARD, ...APRON]) { const [r, l] = S.edges(u); expect(v).toBeLessThan(l); expect(v).toBeGreaterThan(r - 1); } for (const [u, v] of ROAD) if (u < 680) expect(v + ROAD_HALF).toBeLessThan(S.edges(u)[1] + .01);
});
test('trains clear the platforms, the hall, the road and each other', () => {
  expect(PLAT.to).toBeGreaterThan(STAND); for (const p of PLATFORMS) for (const v of TRACKS) expect(Math.abs(p - v) - PLAT.half).toBeGreaterThan(1.7);
  for (let u = HALL.from; u <= HALL.to; u += 2) { const f = (u - HALL.from) / (HALL.to - HALL.from), mid = S.v(0, HALL.from) * (1 - f) + S.v(0, HALL.to) * f; expect(Math.abs(S.v(0, u) - mid)).toBeLessThan(.5); expect(mid - HALL.half - S.v(7, u)).toBeGreaterThan(1.9); }
  for (let u = 0; u < 740; u += 4) { let r = 0; while (ROAD[r + 1][0] < u) r++; const [a, b] = [ROAD[r], ROAD[r + 1]], v = a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); expect(v - ROAD_HALF - S.v(0, u), `road at ${u}`).toBeGreaterThan(3); }
});
test('nothing stands where the yard is: houses, trams, the main line', () => {
  for (const b of JSON.parse(gz('buildings.json').toString()) as RawBuilding[]) { const r = b[10][0]; for (let i = 0; i < r.length; i += 2) { expect(stablingMakesWay(r[i] / 10, -r[i + 1] / 10), `${b[0]}`).toBe(false); const [u, v] = local(r[i] / 10, r[i + 1] / 10); if (u > SCREEN.from && u < SCREEN.to && Math.abs(v) < 200) expect(Math.abs(v - S.railway(u)[0] + SCREEN.off), `screen at ${b[0]}`).toBeGreaterThan(1.5); } }
  for (const p of Object.values(net().paths)) for (let i = 0; i < p.n; i++) expect(stablingMakesWay(p.xyz[i * 3], p.xyz[i * 3 + 2])).toBe(false);
  for (let s = 0; s < R.length; s += 4) for (const l of [-6, 6]) { const o = R.at(s, l, O()), [u, v] = local(o.x, -o.z), b = S.bank(u, v); if (b !== null && v > S.edges(u)[1]) expect(b, `${s}`).toBeLessThan(Math.max(G.h(o.x, o.z), o.y) + .1); }
});
test('trees make way wherever the bank rises out of the ground', () => { for (let u = -76; u < 760; u += 4) for (let v = -120; v < 96; v += 3) { const b = S.bank(u, v); if (b !== null && b > h(u, v) + 1) { const [x, n] = at(u, v); expect(stablingMakesWay(x, -n), `${u}, ${v}`).toBe(true); } } });
test('two double trains by day and five at night, moving without jumps and only when the railway is free', () => {
  expect(S.trains(12 * 3600).map(o => o.id)).toEqual(DAY); expect(S.trains(2.5 * 3600).length).toBe(DAY.length + NIGHT.length); expect(S.trains(2.5 * 3600).every(o => o.s === STAND && o.state === 'stand')).toBe(true); expect(new Set([...DAY, ...NIGHT]).size).toBe(5); expect(STAND - TRAIN_LEN).toBeGreaterThan(5);
  const was = new Map<number, { x: number; z: number }>(); let moves = 0; for (let time = 0; time < 86400; time += time < 6 * 3600 ? 1 : 60) { const now = S.trains(time), moving = now.filter(o => !(o.state === 'stand' && o.s === STAND)); expect(moving.length).toBeLessThan(2); if (moving.length) { moves++; for (const every of [900, 1800, 3600]) { R.every = every; expect(R.all(time).length, `${time}`).toBe(0); } R.every = 1800; }
    const here = new Set<number>(); for (const o of now) { here.add(o.id); for (const k of [0, CARS_N]) { const s = o.s - k * CAR; if (S.hidden(o, s)) continue; const q = S.pos(o, s, 0, O()), key = o.id * 100 + k, p = was.get(key); if (p && time < 6 * 3600) expect(Math.hypot(q.x - p.x, q.z - p.z), `${o.id} at ${time}`).toBeLessThan(23); was.set(key, { x: q.x, z: q.z }); } } for (const key of was.keys()) if (!here.has(Math.floor(key / 100))) was.delete(key); }
  expect(moves).toBeGreaterThan(1500);
});
test('no carriage jumps where a train changes direction, or loses its shape at the tunnel mouth', () => {
  for (const id of NIGHT) for (let i = 0; i < CARS_N; i++) { const a = S.pos({ id, state: 'in' }, -TURN - (i + .5) * CAR, 0, O()), b = S.pos({ id, state: 'stand' }, S.turn[id] - (i + .5) * CAR, 0, O()); expect(Math.hypot(a.x - b.x, a.z - b.z), `carriage ${i} to ${id}`).toBeLessThan(.15); }
  for (let d = 0; d < 14; d++) { const s = -R.inLen - d, a = S.pos({ id: 1, state: 'in' }, s + 8, 0, O()), b = S.pos({ id: 1, state: 'in' }, s - 8, 0, O()); expect(Math.hypot(a.x - b.x, a.z - b.z), `${d} m in`).toBeGreaterThan(15.5); const e = R.pos({ state: 'in', lane: 0 }, s + 8, 0, O()), f = R.pos({ state: 'in', lane: 0 }, s - 8, 0, O()); expect(Math.hypot(e.x - f.x, e.z - f.z), `main line, ${d} m in`).toBeGreaterThan(15.5); }
});
test('the camera meets the bank, and today\'s ground beyond it', () => {
  const [x, n] = at(150, 0); expect(S.over(x, -n)).toBeCloseTo(S.level(150) - .22); expect(S.over(x, -n)).toBeGreaterThan(G.h(x, -n) + 1); expect(S.over(0, 0)).toBe(-Infinity); const [a, b] = at(150, 300); expect(S.over(a, -b)).toBeLessThan(G.h(a, -b));
});
