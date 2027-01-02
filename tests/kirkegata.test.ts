import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { groundOf } from '../src/load/jobs'; import { Traffic } from '../src/actors/traffic'; import * as S from '../src/sim/kirkegata'; import { net, raw } from './load';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const meta = json('meta.json'), G = groundOf(meta, file('terrain.bin'), file('centre.bin')), h = (x: number, n: number) => G.h(x, -n), gap = (a: S.P, b: S.P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const houses = (json('buildings.json') as [number, ...unknown[]][]).map(b => { const o = (b[10] as number[][])[0], p: S.P[] = []; for (let i = 0; i < o.length; i += 2) p.push([o[i] / 10, o[i + 1] / 10]); return p; }).filter(p => p.some(q => gap(q, [-55, -270]) < 90));
const area = (p: S.P[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);
test('the sketch fits the houses in the map', () => {
  const near = (p: S.P) => Math.min(...houses.flat().map(q => gap(p, q)));
  expect(near(S.px(475, 1259))).toBeLessThan(.3); expect(near(S.px(1733, 788))).toBeLessThan(.5); expect(near(S.px(1843, 1242))).toBeLessThan(.6); expect(near(S.px(258, 632))).toBeLessThan(.5);
});
test('everything stands on the square, and off the houses', () => {
  const on = [...S.NEW_TREES, ...S.OLD_TREES].filter((_, i) => ![5, 6, 15].includes(i)), things = [...S.BENCHES.map(b => b.at), ...S.RACKS, S.PLINTH.at, ...S.LAMPS, ...on, ...S.RIM];
  for (const p of things) expect(S.inside(...p, S.TORG), `${p}`).toBe(true);
  for (const p of [...things, ...S.NEW_TREES, ...S.OLD_TREES]) for (const o of houses) expect(S.inside(...p, o), `${p}`).toBe(false);
});
test('the basin is level, above the paving but low enough to sit on, and nothing stands in it', () => {
  const top = S.rim(h); for (const p of S.RIM) { const up = top - h(...p) - S.LIFT; expect(up).toBeGreaterThan(.05); expect(up).toBeLessThan(.75); }
  for (const p of [...S.BENCHES.map(b => b.at), ...S.RACKS, S.PLINTH.at, ...S.LAMPS, ...S.NEW_TREES, ...S.OLD_TREES, ...S.SPACES.flat(), ...S.FIRE]) expect(S.inside(...p, S.RIM), `${p}`).toBe(false);
  for (const p of S.WAVES.flat()) expect(S.inside(...p, S.RIM), `${p}`).toBe(true); expect(area(S.WATER) + area(S.STONE)).toBeCloseTo(area(S.BASIN), -1);
});
test('outlines run the same way round, so that their sides face out', () => { for (const p of [S.TORG, S.RIM, S.BASIN, S.WATER, S.STONE, ...S.BEDS, ...S.STRIPS, ...S.GRAVEL, ...S.SPACES]) expect(area(p), JSON.stringify(p[0])).toBeGreaterThan(0); });
test('cars, trams and people on their way keep out of the square or off the water', () => {
  for (const t of meta.traffic as { p: number[] }[]) for (let i = 0; i < t.p.length; i += 3) expect(S.inside(t.p[i], t.p[i + 1], S.TORG)).toBe(false);
  const N = net(); for (const id in N.paths) { const p = N.paths[id].xyz; for (let i = 0; i < p.length; i += 3) expect(gap([p[i], -p[i + 2]], [-55, -270]), id).toBeGreaterThan(30); }
  expect(new Traffic(meta, null!, 0).inLane(S.px(900, 800)[0], -S.px(900, 800)[1])).toBe(false); 
  const wet: string[] = []; for (const [id, l] of Object.entries(raw.approaches)) l.forEach((f, k) => { for (let i = 0; i + 5 < f.length; i += 3) for (let t = 0; t < 1; t += .1) if (S.inside(f[i] + (f[i + 3] - f[i]) * t, -f[i + 2] - (f[i + 5] - f[i + 2]) * t, S.RIM)) { wet.push(`${id} ${k}`); return; } }); expect(wet).toEqual([]);
});
