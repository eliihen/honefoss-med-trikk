import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest'; import { net } from './load'; import { Rail } from '../src/sim/rail'; import { Ground } from '../src/world/terrain'; import type { RawBuilding } from '../src/data';
import { BRIDGE, EDGE, inside, ISLAND, island, KERB, LOT, SPACES, SQUARE, southTrack, squareLevel, stationMakesWay, TERRACE, WALL, yardGone } from '../src/world/stationplan';
const gz = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))), meta = JSON.parse(gz('meta.json').toString()), t = gz('terrain.bin'), G = new Ground(meta, t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer), R = new Rail(JSON.parse(gz('rail.json').toString())), at = (s: number, l: number) => R.at(s, l, { x: 0, y: 0, z: 0 });
const pts: [number, number][] = []; for (const p of Object.values(net().paths)) for (let i = 0; i < p.n; i++) { const x = p.xyz[i * 3], n = -p.xyz[i * 3 + 2]; if (x > -900 && x < -350 && n > -100 && n < 150) pts.push([x, n]); }
test('trams keep clear of the square, the island platform and the car park', () => {
  const hit: string[] = []; let near = 99; expect(pts.length).toBeGreaterThan(100); for (const [x, n] of pts) for (let a = 0; a < 6.28; a += .5) { const X = x + 2 * Math.cos(a), N = n + 2 * Math.sin(a); if (inside(X, N, SQUARE) || inside(X, N, TERRACE) || X > LOT.x0 && X < LOT.x1 && N > LOT.n0 && N < -23) hit.push(`${x}, ${n}`); } expect(hit).toEqual([]);
  for (let s = ISLAND[0]; s <= ISLAND[1]; s += 2) { const [a, b] = island(R, s); for (let l = a; l <= b; l += 1) { const o = at(s, l); for (const [x, n] of pts) near = Math.min(near, Math.hypot(x - o.x, n + o.z)); } } expect(near).toBeGreaterThan(3);
});
test('the island platform is 250 m long, wide enough, and lies between two tracks', () => {
  expect(ISLAND[1] - ISLAND[0]).toBe(250); for (let s = ISLAND[0]; s <= ISLAND[1]; s += 5) { const [a, b] = island(R, s); expect(a).toBe(EDGE); expect(b - a).toBeGreaterThan(s < 200 ? 8 : 3.5); const o = at(s, southTrack(R, s)); expect(yardGone(o.x, o.z), `southern track at ${s}`).toBe(false); }
});
test('the square runs from the street down to a hall well below the tracks, without steps', () => {
  const h = (e: number, n: number) => G.h(e, -n), f = squareLevel(h); for (const [e, n] of KERB) expect(Math.abs(f(e, n) - h(e, n))).toBeLessThan(.35);
  const rail = at(60, 0).y; for (const p of WALL.slice(0, 2)) expect(rail - f(...p)).toBeGreaterThan(4);
  for (let e = -441; e < -384; e += 1) for (let n = 76; n < 111; n += 1) if (inside(e, n, SQUARE) && inside(e + 1, n, SQUARE)) expect(Math.abs(f(e + 1, n) - f(e, n)), `${e}, ${n}`).toBeLessThan(.3);
});
test('the car park has room for 225 cars, and the footbridge clears trains and buildings', () => {
  expect(SPACES).toBe(225); const [A, B] = BRIDGE, under = LOT.h - .45; expect(under - at(238, 0).y).toBeGreaterThan(6.9);
  for (const b of JSON.parse(gz('buildings.json').toString()) as RawBuilding[]) { const r = b[10][0]; for (let i = 0; i <= 60; i++) for (const w of [-1.7, 1.7]) { const f = i / 60, L = Math.hypot(B[0] - A[0], B[1] - A[1]), x = A[0] + (B[0] - A[0]) * f - (B[1] - A[1]) / L * w, n = A[1] + (B[1] - A[1]) * f + (B[0] - A[0]) / L * w; const p: [number, number][] = []; for (let k = 0; k < r.length; k += 2) p.push([r[k] / 10, r[k + 1] / 10]); if (inside(x, n, p)) expect((b[3] + b[6]) / 20, `building ${b[0]}`).toBeLessThan(under - .5); } }
});
test('only trees and cars on the station ground make way', () => { expect(stationMakesWay(-420, -90)).toBe(true); expect(stationMakesWay(-800, 50)).toBe(true); for (const [x, n] of [[-480, 80], [-400, 120], [-500, 20], [0, 0], [-640, -60]]) expect(stationMakesWay(x, -n)).toBe(false); });
