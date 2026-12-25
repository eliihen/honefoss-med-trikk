import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { Ground, Patch } from '../src/world/terrain'; import { net } from './load';
import { at, BEDS, CHIMNEY, decking, FLOOR, LEVEL, mound, MOUNDS, paving, SQUARE, STAIR, TORG, TREES } from '../src/world/lloydsSquares'; import type { P2 } from '../src/world/kit';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const G = new Ground(json('meta.json'), file('terrain.bin')); G.patch = new Patch(file('centre.bin')); const h = (x: number, n: number) => G.h(x, -n);
const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const toUV = (x: number, n: number): P2 => { const o = at(0, 0), a = at(1, 0), c = a[0] - o[0], s = a[1] - o[1], dx = x - o[0], dn = n - o[1]; return [dx * c + dn * s, -dx * s + dn * c]; };
const culture = (json('buildings.json') as [number, ...unknown[]][]).find(b => b[0] === 707085318)!, hus: P2[] = []; { const o = (culture[10] as number[][])[0]; for (let i = 0; i < o.length; i += 2) hus.push([o[i] / 10, o[i + 1] / 10]); }
test('the paving covers the ground, and lies at kote 76 where the factory stood', () => {
  for (let x = -130; x < -60; x += .5) for (let n = 22; n < 90; n += .5) if (inside(x, n, SQUARE)) expect(paving(h, x, n), `${x},${n}`).toBeGreaterThan(h(x, n) + .1);
  for (const [u, v] of [[35, 30], [45, 38], [55, 40]]) expect(paving(h, ...at(u, v))).toBeCloseTo(LEVEL, 1);
  for (let u = 12; u < 78; u += .5) for (let v = -23; v < 0; v += .5) if (inside(u, v, TORG)) expect(decking(h, u, v), `${u},${v}`).toBeGreaterThan(h(...at(u, v)) + .05);
});
test('mounds and trees keep clear of the houses and stay on the square', () => {
  for (const [r, a0, a1, w] of MOUNDS) for (let a = a0; a <= a1; a += 2) for (const d of [-w * .6, 0, w * .6]) { const x = CHIMNEY[0] + Math.cos(a * Math.PI / 180) * (r + d), n = CHIMNEY[1] + Math.sin(a * Math.PI / 180) * (r + d); expect(inside(x, n, SQUARE) && !inside(x, n, hus), `${r} ${a} ${d}`).toBe(true); }
  for (const [x, n] of TREES) { const [u, v] = toUV(x, n); expect(inside(x, n, SQUARE) && !inside(x, n, hus), `${x},${n}`).toBe(true); expect(u > STAIR.u0 - 1 && v < STAIR.v1 + 1).toBe(false); expect(mound(x, n)).toBeLessThan(.6); }
});
test('the stair has steps one can walk, and ends at the first floor', () => { const s = (FLOOR - LEVEL) / STAIR.steps; expect(s).toBeGreaterThan(.14); expect(s).toBeLessThan(.185); expect((STAIR.u1 - STAIR.u0 - 1.2) / STAIR.steps).toBeGreaterThan(.28); });
test('Tømmertorget keeps off the street, and its beds lie on the deck', () => {
  const N = net(); for (const id in N.paths) { const p = N.paths[id].xyz; for (let i = 0; i < p.length; i += 3) { const [u, v] = toUV(p[i], -p[i + 2]); if (u < 0 || u > 80 || v < -40) continue; expect(inside(u, v - 0, TORG), id).toBe(false); for (const q of TORG) expect(Math.hypot(q[0] - u, q[1] - v), id).toBeGreaterThan(5); } }
  for (const b of BEDS) for (const p of b) expect(inside(...p, TORG), p.join()).toBe(true);
});
