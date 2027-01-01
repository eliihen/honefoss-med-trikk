import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { Ground, Patch } from '../src/world/terrain';
import { north } from '../src/world/nature'; import { FACING, forge, H, HELM, helmClear, L, NOSE, rimHeight, sightline } from '../src/world/hjelm'; import { frame, type P2 } from '../src/world/kit';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const G = new Ground(JSON.parse(new TextDecoder().decode(file('meta.json'))), file('terrain.bin')); G.patch = new Patch(file('centre.bin'));
const h = (p: P2) => G.h(p[0], -p[1]), F = frame(HELM, FACING), at = (u: number, v = 0) => { const p = F(u, v, 0); return h([p[0], p[1]]); }, rim = rimHeight(h);
test('the helmet rests on the slope: nose in front, neck behind, eyes above the ground', () => {
  expect(rim - NOSE).toBeLessThan(at(L)); expect(rim - NOSE).toBeGreaterThan(at(L) - 1);
  expect(at(-L), 'the neck does not hang in the air').toBeGreaterThan(rim - .5); expect(at(-L), 'nor is it buried').toBeLessThan(rim + 3);
  for (const v of [-3.4, 3.4]) expect(rim - 1.75, 'middle of an eye').toBeGreaterThan(at(6.5, v) + 1);
});
test('it is about as tall as the trees behind it and looks over the town', () => {
  const g = forge(rim); g.computeBoundingBox(); const b = g.boundingBox!; expect(b.max.y - b.min.y).toBeGreaterThan(15); expect(b.max.y - b.min.y).toBeLessThan(18); expect(b.max.y).toBeGreaterThan(rim + H);
  const p = g.getAttribute('position').array, n = g.getAttribute('normal').array; expect([...p, ...n].every(Number.isFinite)).toBe(true); for (let i = 0; i < n.length; i += 3) expect(Math.hypot(n[i], n[i + 1], n[i + 2])).toBeCloseTo(1, 3);
  const d = Math.hypot(...HELM), k = Math.hypot(...FACING); expect((-HELM[0] * FACING[0] - HELM[1] * FACING[1]) / d / k).toBeGreaterThan(.98);
});
test('no trees or houses stand in it', () => {
  const g = forge(rim), p = g.getAttribute('position').array; for (let i = 0; i < p.length; i += 3) expect(helmClear(p[i], p[i + 2])).toBe(true);
  const B = JSON.parse(new TextDecoder().decode(file('buildings.json'))) as [number, number, number, number, number, number, number, number, number, number, number[][], string][]; expect(B.filter(b => Math.hypot(b[8] / 10 - HELM[0], b[9] / 10 - HELM[1]) < 25).map(b => b[0])).toEqual([]);
});
test('only a few trees on the slope make way for the view from the streets', () => {
  const hides = sightline(h), b = file('trees.bin'), d = new DataView(b); let cut = 0, near = 0;
  for (let o = 0; o + 6 <= b.byteLength; o += 6) { const x = d.getUint16(o, true) / 4 + G.m.x0, n = north(G, d, o); if (Math.hypot(x - HELM[0], n - HELM[1]) > 200) continue; near++; if (hides(x, n, d.getUint8(o + 4) / 6)) cut++; }
  expect(cut).toBeGreaterThan(5); expect(cut, `of ${near}`).toBeLessThan(40);
  const [x, , ] = F(60, 0, 0), n = F(60, 0, 0)[1]; expect(hides(x, n, 40)).toBe(true); expect(hides(x, n, 1)).toBe(false); expect(hides(...[F(-30, 0, 0)[0], F(-30, 0, 0)[1]] as P2, 40), 'the trees behind stay').toBe(false);
});
