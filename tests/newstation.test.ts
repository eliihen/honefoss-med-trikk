import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest'; import { net } from './load'; import { AREAS, CYCLE, sample, SPANS, WALKS } from '../src/sim/byplan'; import { FRONT, PLAT_Y, Rail, TRAIN_DOORS, TRAIN_LEN } from '../src/sim/rail'; import { RS, Sim } from '../src/sim/sim'; import { Ground } from '../src/world/terrain';
import { north } from '../src/world/nature'; import { onTrack, stretches } from '../src/world/roads'; import type { RawBuilding } from '../src/data';
import { BRIDGE, EDGE, inside, ISLAND, island, KERB, LOT, SPACES, SQUARE, southTrack, squareLevel, stationMakesWay, TERRACE, WALL, yardGone } from '../src/world/stationplan';
const gz = (n: string) => gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))), meta = JSON.parse(gz('meta.json').toString()), t = gz('terrain.bin'), G = new Ground(meta, t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer), R = new Rail(JSON.parse(gz('rail.json').toString())), at = (s: number, l: number) => R.at(s, l, { x: 0, y: 0, z: 0 });
const pts: [number, number][] = []; for (const p of Object.values(net().paths)) for (let i = 0; i < p.n; i++) { const x = p.xyz[i * 3], n = -p.xyz[i * 3 + 2]; if (x > -900 && x < -350 && n > -100 && n < 150) pts.push([x, n]); }
/** Today's tracks as they are drawn, a point every half metre: x, north, and whether it stays when the new station is shown. */
const tracks = (JSON.parse(gz('lines.json').toString()).rails as [number, number[]][]).filter(w => w[0] === 0).map(([, p]) => { const v: { x: number; y: number; z: number }[] = []; for (let i = 0; i < p.length; i += 2) v.push({ x: p[i] / 10, y: 0, z: -p[i + 1] / 10 }); const gone = yardGone(v); return stretches(v, (x, z) => gone(x, z) ? 2 : 0).flatMap(([g, q]) => q.flatMap((b, i) => { if (!i) return [[b.x, -b.z, !g] as const]; const a = q[i - 1], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2); return Array.from({ length: n }, (_, k) => [a.x + (b.x - a.x) * (k + 1) / n, -a.z - (b.z - a.z) * (k + 1) / n, !g] as const); })); });
test('trams keep clear of the square, the island platform and the car park', () => {
  const hit: string[] = []; let near = 99; expect(pts.length).toBeGreaterThan(100); for (const [x, n] of pts) for (let a = 0; a < 6.28; a += .5) { const X = x + 2 * Math.cos(a), N = n + 2 * Math.sin(a); if (inside(X, N, SQUARE) || inside(X, N, TERRACE) || X > LOT.x0 && X < LOT.x1 && N > LOT.n0 && N < -23) hit.push(`${x}, ${n}`); } expect(hit).toEqual([]);
  for (let s = ISLAND[0]; s <= ISLAND[1]; s += 2) { const [a, b] = island(R, s); for (let l = a; l <= b; l += 1) { const o = at(s, l); for (const [x, n] of pts) near = Math.min(near, Math.hypot(x - o.x, n + o.z)); } } expect(near).toBeGreaterThan(3);
});
test('the island platform is 250 m long, wide enough, and lies between two tracks', () => {
  expect(ISLAND[1] - ISLAND[0]).toBe(250); for (let s = ISLAND[0]; s <= ISLAND[1]; s += 5) { const [a, b] = island(R, s); expect(a).toBe(EDGE); expect(b - a).toBeGreaterThan(s < 200 ? 8 : 3.5); const o = at(s, southTrack(R, s)); expect(tracks.some(w => w.some(([x, y, on]) => on && Math.hypot(x - o.x, y + o.z) < .8)), `southern track at ${s}`).toBe(true); }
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
test('the train stands within the island platform, and passengers use that platform without crossing the track or leaving the ground', { timeout: 60000 }, () => {
  expect(FRONT - TRAIN_LEN).toBeGreaterThan(ISLAND[0]); expect(FRONT).toBeLessThan(ISLAND[1]); expect(Math.abs(FRONT - TRAIN_LEN / 2 - (ISLAND[0] + ISLAND[1]) / 2)).toBeLessThan(5);
  const line = Array.from({ length: 281 }, (_, s) => ({ s, ...at(s, 0) })), lat = (x: number, z: number) => { let b = line[0], d = 1e9; for (const o of line) { const q = Math.hypot(o.x - x, o.z - z); if (q < d) { d = q; b = o; } } return { s: b.s, l: -((x - b.x) * -b.hz + (z - b.z) * b.hx) * -R.side * -1, d }; };
  const probe = at(100, 5), sign = Math.sign(lat(probe.x, probe.z).l), bad = new Set<string>(); const doors = new Set<number>(); let waited = 0, boarded = 0, off = 0;
  for (const [hour, phase] of [[7, 3], [16, 3], [14, 4]]) { const s = new Sim(net()); s.rail = R; s.reset(hour * 3600, phase); for (let i = 0; i < 2 * 1900; i++) { s.step(.5); if (i % 4) continue;
    for (const r of s.riders) { if (r.state === RS.TrainBoard) doors.add(r.door); if (r.x < -760 || r.x > -330 || r.z < -160 || r.z > 60 || r.state === RS.Riding || r.state === RS.Boarding || r.state === RS.Alighting || r.state === RS.TrainRide) continue; const o = lat(r.x, r.z), l = o.l * sign, rail = line[o.s].y, on = o.s > ISLAND[0] && o.s < ISLAND[1] && o.d < 12;
      if (r.state === RS.TrainWait) { waited++; const [a, b] = island(R, o.s); if (!(l > a && l < b && Math.abs(r.y - rail - PLAT_Y) < .1)) bad.add(`waits off the platform at ${o.s}, ${l.toFixed(1)}`); }
      if (on && o.s > 220 && o.s < 225 && Math.abs(r.y - rail - PLAT_Y) < .1 && l > 3.1 && l < 5.6) bad.add(`state ${r.state} walks into the footbridge stairs at ${o.s}, ${l.toFixed(1)}`);
      const down = r.y < rail - 1.2 && (on || o.d < 24); if (on && Math.abs(l) < 1.5 && !down && Math.abs(r.y - rail - .8) > .1) bad.add(`state ${r.state} on the track at ${o.s}, ${l.toFixed(1)}`);
      const g = G.h(r.x, r.z), h = r.y - g; if (h > 2.6) bad.add(`state ${r.state} floats ${h.toFixed(1)} m at ${r.x.toFixed(0)}, ${(-r.z).toFixed(0)}`); } } boarded += s.counts.toTrain; off += s.counts.fromTrain; }
  console.log('waiting samples', waited, 'boarded', boarded, 'off the train', off); expect([...bad].slice(0, 20)).toEqual([]); expect(doors.size).toBe(TRAIN_DOORS.length); expect(waited).toBeGreaterThan(500); expect(boarded).toBeGreaterThan(60); expect(off).toBeGreaterThan(60);
});
test('no track is cut off where the old sidings are taken up', () => {
  const near = (w: number, x: number, y: number, kept: boolean) => tracks.some((q, i) => i !== w && q.some(o => (o[2] || !kept) && Math.hypot(o[0] - x, o[1] - y) < .6)), loose: string[] = [];
  tracks.forEach((q, w) => q.forEach(([x, y, on], i) => { if (!on || x < -720) return;   // further west a siding is shortened for the car park
    const end = i === 0 || i === q.length - 1, cut = !end && (!q[i - 1][2] || !q[i + 1][2]); if ((cut || end && near(w, x, y, false)) && !near(w, x, y, true)) loose.push(`way ${w} at ${x.toFixed(0)}, ${y.toFixed(0)}`); }));
  expect(loose).toEqual([]); expect(tracks.some(w => w.some(([x, y, on]) => on && inside(x, y, [[LOT.x0, LOT.n0], [LOT.x1, LOT.n0], [LOT.x1, LOT.n1], [LOT.x0, LOT.n1]])))).toBe(false);
});
test('no tree is left where the train runs, and few are lost', () => {
  const b = gz('trees.bin'), dv = new DataView(b.buffer, b.byteOffset, b.length), on = onTrack(JSON.parse(gz('lines.json').toString()).rails), way: { x: number; z: number }[] = []; for (let p = 0; p < 700; p += 2) { const o = R.atIn(p, 0, { x: 0, y: 0, z: 0 }); way.push({ x: o.x, z: o.z }); } let gone = 0; const hit: string[] = [];
  for (let o = 0; o + 6 <= b.length; o += 6) { const x = b.readUInt16LE(o) / 4 + G.m.x0, z = -north(G, dv, o); if (on(x, z)) { gone++; continue; } if (way.some(p => Math.abs(p.x - x) < 2.4 && Math.hypot(p.x - x, p.z - z) < 2.4)) hit.push(`${x}, ${-z}`); }
  expect(hit).toEqual([]); expect(gone).toBeGreaterThan(40); expect(gone).toBeLessThan(80);
});
test('only the station square of the city plan lies on the new station, so the rest can stay', () => {
  const lines = [...CYCLE.flatMap(c => c.parts.map(p => ({ id: c.id, p: p.p as number[][], w: 1.1 }))), ...[...WALKS, ...SPANS].map(w => ({ id: w.id, p: w.p as number[][], w: w.w / 2 }))], hit = new Set<string>();
  for (const l of lines) for (const o of sample(l.p, 1, l.w)) for (let a = 0; a < 6.28; a += .5) { const x = o.x + (o.w + .3) * Math.cos(a), n = o.n + (o.w + .3) * Math.sin(a); if (stationMakesWay(x, -n)) hit.add(l.id); }
  for (const a of AREAS) for (let x = -900; x < 200; x += 1) for (let n = -80; n < 260; n += 1) if (inside(x, n, a.p) && stationMakesWay(x, -n)) hit.add(a.id);
  expect([...hit]).toEqual(['stasjonstorg']);
});
