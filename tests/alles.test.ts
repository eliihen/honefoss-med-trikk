import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest'; import { net } from './load';
import { survey } from '../src/sim/byplan'; import { groundOf } from '../src/load/jobs'; import { ALLES, ALLES_BUILDINGS, alles } from '../src/world/alles'; import { BRUTORGET, BRUTORGET_BUILDINGS, PODIUM } from '../src/world/brutorget'; import { HERO } from '../src/world/centre';
const gz = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))), file = (n: string) => { const b = gz(n); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const G = groundOf(JSON.parse(gz('meta.json').toString()), file('terrain.bin'), file('centre.bin')), N = net(), B = JSON.parse(gz('buildings.json').toString()) as [number, ...unknown[]][];
type E = [number, number];
const hits = (x: number, n: number, p: E[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const gap = (x: number, n: number, p: E[]) => hits(x, n, p) ? 0 : Math.min(...p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, n - a[1] - dy * t); }));
const parts: [string, E[]][] = [...Object.entries(ALLES).map(([k, p]): [string, E[]] => [k, p.map(q => alles(...q))]), ...Object.entries(BRUTORGET)];
test('the footprints agree with the map', () => {
  for (const id of [...ALLES_BUILDINGS, ...BRUTORGET_BUILDINGS]) { expect(HERO.has(id)).toBe(true); expect(B.some(b => b[0] === id)).toBe(true); }
  const ring = (B.find(b => b[0] === ALLES_BUILDINGS[0])![10] as number[][])[0]; for (let i = 0; i < ring.length; i += 2) { const [x, n] = [ring[i] / 10, ring[i + 1] / 10]; expect(Math.min(...parts.slice(0, 5).map(([, p]) => gap(x, n, p))), `${x},${n}`).toBeLessThan(3); }
});
test('trams and cyclists go clear of the houses', () => {
  for (const [name, p] of parts) for (const [id, path] of Object.entries(N.paths)) { const a = path.xyz; let d = 1e9; for (let i = 0; i + 2 < a.length; i += 3) if (Math.abs(a[i] + 80) < 90 && Math.abs(a[i + 2] - 90) < 90) d = Math.min(d, gap(a[i], -a[i + 2], p)); expect(d, `${name} ${id}`).toBeGreaterThan(2); }
  const plan = survey((x, n) => G.h(x, -n), () => null, () => null);
  // the screen wall hangs high over the street, everything else stands beside it
  for (const [, p] of parts.filter(q => q[0] === 'screen')) for (const [x, n] of p) expect(76.9 - G.h(x, -n)).toBeGreaterThan(4.5);
  // the traced line of Byplan 431 already grazes the corner of the hall on the map: the model must not come closer than the map does
  const ring = (B.find(b => b[0] === ALLES_BUILDINGS[0])![10] as number[][])[0], map: E[] = []; for (let i = 0; i < ring.length; i += 2) map.push([ring[i] / 10, ring[i + 1] / 10]);
  for (const [name, p] of parts) if (name !== 'screen') for (const c of plan.cycle) for (const o of c.q) expect(gap(o.x, o.n, p), `${name} ${c.id} ${o.x.toFixed(0)},${o.n.toFixed(0)}`).toBeGreaterThan(Math.min(1.35, gap(o.x, o.n, map) - .4));
});
test('the ground is under the houses, not over their decks', () => {
  for (const u of [-8, -6, -3.4]) for (const v of [2, 5, 8, 12]) expect(G.h(...((p: E): E => [p[0], -p[1]])(alles(u, v))), `${u},${v}`).toBeLessThan(76.4 - Math.min(4.1, .5 * v));
  const [a, b] = [PODIUM[4], PODIUM[0]]; for (let t = 0; t <= 1; t += .05) { const x = a[0] + (b[0] - a[0]) * t + 1.2, n = a[1] + (b[1] - a[1]) * t; expect(G.h(x, -n), `${x.toFixed(0)},${n.toFixed(0)}`).toBeLessThan(77); } for (let e = -128; e < -100; e += 3) for (let n = -86; n > -118; n -= 3) if (hits(e, n, PODIUM)) expect(G.h(e, -n)).toBeLessThan(82.5);
});
