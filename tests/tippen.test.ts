import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest'; import { net } from './load'; import { groundOf } from '../src/load/jobs'; import { clearings } from '../src/load/clear'; import { park } from '../src/world/nature'; import { Levels } from '../src/world/water'; import { Rail } from '../src/sim/rail'; import { oldDeck, survey } from '../src/sim/byplan'; import type { RawBuilding } from '../src/data';
import { CANAL, FOOTBRIDGE, HOUSES, KIOSK, NORTH, QUAY_RING, ridge, rise, SHORE, SOUTH, STREET, STREET_BRIDGE, STREET_W, tippenSite, TREES, WATER, within, type EN } from '../src/sim/tippen';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const meta = json('meta.json'), G = groundOf(meta, file('terrain.bin'), file('centre.bin')), W = new Levels(file('water.bin'), G.patch), N = net(), B = json('buildings.json') as RawBuilding[];
const rails: EN[] = Object.values(N.paths).flatMap(p => Array.from({ length: p.n }, (_, i): EN => [p.xyz[i * 3], -p.xyz[i * 3 + 2]])).filter(([x, n]) => x > -90 && x < 140 && n > -190 && n < 110);
/** Points along an outline, about one per metre. */
const edge = (r: EN[]) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); return Array.from({ length: k }, (_, j): EN => [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); });
const area = (r: EN[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2, shrink = (r: EN[], k = .93): EN[] => { const c = r.reduce((s, p): EN => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]); return r.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };

test('outlines run counter-clockwise and the roofs are sensible', () => { for (const o of HOUSES) { expect(area(o.ring), o.id).toBeGreaterThan(30); expect(rise(o), o.id).toBeGreaterThan(1.5); for (const [x, n] of ridge(o)) expect(within(o.ring.map(p => { const c = o.ring.reduce((s, q): EN => [s[0] + q[0] / o.ring.length, s[1] + q[1] / o.ring.length], [0, 0]); return [c[0] + (p[0] - c[0]) * 1.02, c[1] + (p[1] - c[1]) * 1.02]; }), x, n), o.id).toBe(true); } });
test('nothing stands in the way of trams, cyclists or the bridge', () => {
  const deck = oldDeck(N.paths.BN.xyz), plan = survey((x, n) => G.h(x, -n), (x, n) => W.level(x, -n) ?? null, deck), hit: string[] = [];
  for (const o of HOUSES) for (const [x, n] of edge(o.ring)) { if (rails.some(p => Math.hypot(p[0] - x, p[1] - n) < 3)) hit.push(`${o.id} tram ${x.toFixed(0)},${n.toFixed(0)}`); if (deck(x, n) !== null && n > -13) hit.push(`${o.id} bridge ${x.toFixed(0)},${n.toFixed(0)}`); if (plan.cycle.some(c => c.q.some(p => Math.hypot(p.x - x, p.n - n) < p.w + .5))) hit.push(`${o.id} cycle ${x.toFixed(0)},${n.toFixed(0)}`); }
  for (const [x, n] of rails) if (tippenSite(x, n)) hit.push(`site ${x.toFixed(0)},${n.toFixed(0)}`); expect(hit).toEqual([]);
});
test('houses stand on the site, clear of each other, the street, the canal and what stays', () => {
  const hit: string[] = [];
  for (const o of HOUSES) { const s = shrink(o.ring), e = edge(s); for (const q of HOUSES) if (q !== o && e.some(p => within(shrink(q.ring), ...p))) hit.push(`${o.id} in ${q.id}`); for (const p of e) { if (!within(NORTH, ...p) && !within(SOUTH, ...p)) { hit.push(`${o.id} off ${p.map(v => v.toFixed(0))}`); break; } }
    for (const r of [CANAL, QUAY_RING, STREET_BRIDGE, FOOTBRIDGE]) if (e.some(p => within(r, ...p))) hit.push(`${o.id} in the water`);
    for (const p of edge(o.ring)) if (STREET.some((a, i) => { const b = STREET[i + 1]; if (!b) return false; const dx = b[0] - a[0], dn = b[1] - a[1], f = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dn) / (dx * dx + dn * dn))); return Math.hypot(a[0] + dx * f - p[0], a[1] + dn * f - p[1]) < STREET_W / 2 + 1; })) { hit.push(`${o.id} in the street`); break; } }
  // of today's generic buildings only the pump house is on the site, and it stays
  const inside = B.filter(b => { const r = b[10][0]; for (let i = 0; i < r.length; i += 2) if (tippenSite(r[i] / 10, r[i + 1] / 10)) return true; return false; }), hero = new Set([706934034, 708180093, 540256987]); expect(inside.map(b => b[0]).filter(i => !hero.has(i))).toEqual([1041656866]);
  const pump = inside.find(b => b[0] === 1041656866)![10][0], ring = Array.from({ length: pump.length / 2 }, (_, i): EN => [pump[i * 2] / 10, pump[i * 2 + 1] / 10]); for (const o of HOUSES) if (edge(ring).some(p => within(o.ring, ...p))) hit.push(`${o.id} in the pump house`); expect(hit).toEqual([]);
});
test('trees and the kiosk are not in houses or water', () => { for (const [x, n] of [...TREES, KIOSK] as number[][]) { for (const o of HOUSES) expect(within(o.ring, x, n), `${o.id} ${x},${n}`).toBe(false); expect(within(CANAL, x, n) && n < 12, `${x},${n}`).toBe(false); expect(tippenSite(x, n), `${x},${n}`).toBe(true); } });
test('ground floors are at the level of the ground outside', () => { for (const o of HOUSES) { const h = edge(o.ring).map(([x, n]) => G.h(x, -n)).sort((a, b) => a - b); expect(Math.abs(h[h.length >> 1] - o.z), `${o.id}: ${h[h.length >> 1].toFixed(1)}`).toBeLessThan(1.6); expect(o.foot, o.id).toBeLessThan(o.z - 1); } });
test('the canal is level with the river', () => { expect(Math.abs((W.level(60, 10) ?? 0) - WATER)).toBeLessThan(.3); });
test('trees and parked cars on the site are sets of their own, which come and go with the checkbox', () => {
  const c = clearings(G, N, new Rail(json('rail.json')), json('lines.json'), meta, W); expect(c.tree(30, 135, false)).toBe(3); expect(c.tree(30, 135, true)).toBe(1); expect(c.car.tippen(30, 135)).toBe(true); expect(c.tree(300, 300, false)).not.toBe(3);
  for (const { k, n, m } of park(file('cars.bin'), G, N, c.car)) if (k !== 's1' && k !== 't') for (let i = 0; i < n; i++) expect(tippenSite(m[i * 16 + 12], -m[i * 16 + 14]), `car in ${k}`).toBe(false);
});
test('the wall by the river stands in the water, from the canal to the quay', () => { for (const [x, n] of SHORE.slice(1, -1)) expect(G.h(x, -n), `${x},${n}`).toBeLessThan(WATER + .3); });
