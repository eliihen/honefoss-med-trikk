import { readFileSync } from 'node:fs'; import { expect, test } from 'vitest';
import { clearing, inside, survey, type EN } from '../src/sim/byplan'; import { along, eikli, EIKLI_CLEARED } from '../src/sim/eikli'; import { BLOCKS, built, corners, SCHOOL } from '../src/sim/eikliSite';
import { net } from './load';
import { gunzipSync } from 'node:zlib'; import { Ground, Patch } from '../src/world/terrain';
import { north } from '../src/world/nature';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const G = new Ground(json('meta.json'), file('terrain.bin')); G.patch = new Patch(file('centre.bin')); const N = net(), h = (x: number, n: number) => G.h(x, -n), P = eikli(N.paths.RU, h), plan = survey(h, () => null, () => null), B = json('buildings.json') as [number, ...unknown[]][];
const gap = (b: typeof BLOCKS[number], x: number, n: number) => { const [s, v] = along(x, n); return Math.hypot(Math.max(b.s[0] - s, 0, s - b.s[1]), Math.max(b.v[0] - v, 0, v - b.v[1])); };
test('new houses keep clear of trams, paths and each other', () => {
  for (const b of BLOCKS) {
    for (const id in N.paths) { const p = N.paths[id].xyz; let d = 1e9; for (let i = 0; i < p.length; i += 3) d = Math.min(d, gap(b, p[i], -p[i + 2])); expect(d, `${b.id} ${id}`).toBeGreaterThan(4); }
    for (const w of [...plan.walks, ...plan.cycle, ...P.ways]) expect(Math.min(...w.q.map(o => gap(b, o.x, o.n) - o.w)), `${b.id} ${w.id}`).toBeGreaterThan(.4);
    for (const c of BLOCKS) if (c !== b) expect(Math.min(b.s[1], c.s[1]) - Math.max(b.s[0], c.s[0]) > 0 && Math.min(b.v[1], c.v[1]) - Math.max(b.v[0], c.v[0]) > 0, `${b.id} ${c.id}`).toBe(false);
    for (const q of SCHOOL.ring) expect(gap(b, ...q), `${b.id} school`).toBeGreaterThan(1);
  }
});
test('new houses stand on no other building', () => { const hit: string[] = []; for (const b of B) { if (EIKLI_CLEARED.includes(b[0])) continue; const r = (b[10] as number[][])[0], ring: EN[] = []; for (let i = 0; i < r.length; i += 2) ring.push([r[i] / 10, r[i + 1] / 10]); if (Math.hypot(ring[0][0] - 20, ring[0][1] + 1020) > 200) continue; for (const k of BLOCKS) if (ring.some(q => gap(k, ...q) < .5) || corners(k).some(q => inside(ring, ...q))) hit.push(`${k.id} ${b[0]}`); } expect(hit).toEqual([]); });
test('today keeps every tree and house that the plan and the bridge take away', () => {
  for (const id of EIKLI_CLEARED) expect(B.some(b => b[0] === id), String(id)).toBe(true);
  const c = clearing(plan), t = new DataView(file('trees.bin')); let total = 0, today = 0, later = 0; const gone = (x: number, n: number) => c(x, n) || P.clear(x, n) || built(x, n);
  for (let o = 0; o + 6 <= t.byteLength; o += 6) { const x = t.getUint16(o, true) / 4 + G.m.x0, n = north(G, t, o), only = (t.getUint8(o + 5) & 127) > 1; if (Math.abs(x) > 1000 || Math.abs(n) > 1300) { if (only) throw new Error('a tree for today only, far from Eikli'); continue; } total++; if (only) { today++; expect(x > -31 && x < 341 && n > -1131 && n < -929).toBe(true); } else if (!gone(x, n)) later++; }
  expect(today).toBeGreaterThan(5); expect(later).toBeLessThan(total - today);
});
