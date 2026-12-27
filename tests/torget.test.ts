import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { groundOf } from '../src/load/jobs'; import { Ground, Patch } from '../src/world/terrain'; import { torvClear } from '../src/world/torv';
import * as T from '../src/sim/torget'; import { net } from './load';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const meta = json('meta.json'), scan = new Ground(meta, file('terrain.bin')); scan.patch = new Patch(file('centre.bin')); const G = groundOf(meta, file('terrain.bin'), file('centre.bin')), h = (x: number, n: number) => G.h(x, -n), was = (x: number, n: number) => scan.h(x, -n);
const houses = (json('buildings.json') as [number, ...unknown[]][]).map(b => { const o = (b[10] as number[][])[0], p: T.P[] = []; for (let i = 0; i < o.length; i += 2) p.push([o[i] / 10, o[i + 1] / 10]); return p; }).filter(p => p.some(q => Math.hypot(q[0] + 105, q[1] + 265) < 120));
const gap = (a: T.P, b: T.P) => Math.hypot(a[0] - b[0], a[1] - b[1]), [ce, cn] = T.PAVILION.at, disc = (at: T.P, r: number) => Array.from({ length: 16 }, (_, i): T.P => [at[0] + r * Math.cos(i * Math.PI / 8), at[1] + r * Math.sin(i * Math.PI / 8)]);
test('the terrace in the sketch is the level part of the square in the scan, with steps where it falls', () => {
  for (let x = ce - 12; x < ce + 2; x += 1) for (let n = cn - 1; n < cn + 14; n += 1) if (([[0, 0], [2, 0], [0, -2], [1.5, -1.5]] as const).every(([a, b]) => T.inside(x + a, n + b, T.TERRACE))) expect(Math.abs(was(x, n) + T.LIFT - T.TOP), `${x},${n}`).toBeLessThan(.25);
  const foot = T.outward(3.6)[2]; expect(T.TOP - was(...foot)).toBeGreaterThan(.6);
});
test('steps lie over the ground, and the lowest one ends within a step of the street', () => {
  for (let k = 1; k <= T.STEPS; k++) { const q = T.outward((k - .5) * T.TREAD); for (let i = 0; i + 1 < q.length; i++) for (let t = .02; t < 1; t += .04) { const x = q[i][0] + (q[i + 1][0] - q[i][0]) * t, n = q[i][1] + (q[i + 1][1] - q[i][1]) * t, top = T.TOP - k * T.RISE; expect(Math.max(top, h(x, n) + T.LIFT), `${k} ${i} ${t}`).toBeGreaterThan(h(x, n)); } }
  for (const p of T.outward(T.STEPS * T.TREAD + .1).slice(1, 3)) expect(h(...p) + T.LIFT - (T.TOP - T.STEPS * T.RISE)).toBeGreaterThan(-.16);
});
test('the pavilion stands on the terrace, clear of steps, houses, lamps and furniture', () => {
  for (const p of disc(T.PAVILION.at, T.PAVILION.floor)) { expect(T.inside(...p, T.TERRACE), `${p}`).toBe(true); expect(torvClear(p[0], -p[1])).toBe(true); expect(h(...p) + .1).toBeLessThan(T.TOP + T.PAVILION.step); }
  for (const p of disc(T.PAVILION.at, T.PAVILION.R + 2)) for (const o of houses) expect(T.inside(...p, o)).toBe(false);
  for (const o of [...T.TABLES, ...T.LOUNGE, ...T.NEW_PLANTERS, ...T.CABINETS]) expect(gap(o.at, T.PAVILION.at)).toBeGreaterThan(T.PAVILION.R + 1); for (const p of [...T.TREES, ...T.BED_TREES.map(b => b.at), ...T.LAMPS, ...T.MASTS]) expect(gap(p, T.PAVILION.at)).toBeGreaterThan(T.PAVILION.R - .1);
  expect(gap(T.CABINETS[0].at, T.PAVILION.at)).toBeLessThan(14);
});
test('what is on the square keeps off the houses, and the tables under the lights are inside the masts', () => {
  const things = [...T.TABLES, ...T.LOUNGE, ...T.NEW_PLANTERS, ...T.BENCHES, ...T.PLANTERS, ...T.CABINETS, ...T.BED_TREES].map(o => o.at), all = [...things, ...T.TREES, ...T.LAMPS, ...T.MASTS, ...T.CAFES, ...T.PLAYGROUND, T.FOUNTAIN.at, T.TENT.at];
  for (const p of all) { for (const o of houses) for (const q of disc(p, .7)) expect(T.inside(...q, o), `${p}`).toBe(false); expect(torvClear(p[0], -p[1]), `${p}`).toBe(true); }
  things.forEach((a, i) => things.slice(i + 1).forEach(b => expect(gap(a, b), `${a} ${b}`).toBeGreaterThan(1.2)));
  for (const o of T.TABLES) expect(T.inside(...o.at, T.MASTS)).toBe(true);
});
test('no tram runs over the square', () => { const N = net(); for (const id in N.paths) { const p = N.paths[id].xyz; for (let i = 0; i < p.length; i += 3) expect(gap([p[i], -p[i + 2]], T.PAVILION.at), id).toBeGreaterThan(60); } });
