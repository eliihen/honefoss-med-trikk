import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { expect, test } from 'vitest';
import { groundOf } from '../src/load/jobs'; import type { RawBuilding } from '../src/data'; import type { P2 } from '../src/world/kit'; import { inPoly } from '../src/world/gable'; import { HERO, heroClear } from '../src/world/centre'; import { BRIDGE, DRIVEWAY, LOT, RAMP, RAMP_N, RAMP_W } from '../src/world/stationplan';
import { AHEAD, at, CRANE, DECK, DECKS, DEEP, FENCE, FLAT, FRONT, HALL, LOW, NSHS, nshsClear, ROOF, roofAt, SIDING, STAGE, TRAIN, WEST } from '../src/world/samferdselplan';
import { BEETLE, BEHIND, bonnet, CLEAR, creeper, DOWN, drive, GO, GULP, HOME, IN, jacked, LAND, LAP, lamps, LENGTH, LIE, lid, LIFT, mechanic, OUT, PUSH, RIDE, SHUT, SPIT, STOP, thrown, TIRED, UNDER, UP, WIDTH } from '../src/sim/beetle';
const file = (n: string) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, json = (n: string) => JSON.parse(new TextDecoder().decode(file(n)));
const G = groundOf(json('meta.json'), file('terrain.bin'), file('centre.bin')), h = (p: P2) => G.h(p[0], -p[1]), hyp = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const box = (o: { u0: number; u1: number; v0: number; v1: number }): P2[] => [at(o.u0, o.v0), at(o.u1, o.v0), at(o.u1, o.v1), at(o.u0, o.v1)], HOUSE = [WEST, HALL, DEEP, LOW, FLAT].map(box), decks = DECKS.map(([u0, u1, v0, v1]) => box({ u0, u1, v0, v1 }));
const gap = (q: P2, p: P2[], closed = true) => closed && inPoly(q[0], q[1], p) ? 0 : Math.min(...p.slice(0, closed ? undefined : -1).map((a, i) => { const b = p[(i + 1) % p.length], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y))); return Math.hypot(q[0] - a[0] - x * t, q[1] - a[1] - y * t); }));
/** From the stage of the gag to the map. */
const LEFT: P2 = [-AHEAD[1], AHEAD[0]], onMap = (x: number, z: number): P2 => [STAGE[0] + LEFT[0] * x + AHEAD[0] * z, STAGE[1] + LEFT[1] * x + AHEAD[1] * z];
/** The four corners of the car. */
const corners = (t: number) => { const c = LAP.at(drive(t)); return [-1, 1].flatMap(a => [-1, 1].map(b => onMap(c.x + c.dx * a * LENGTH / 2 - c.dz * b * WIDTH / 2, c.z + c.dz * a * LENGTH / 2 + c.dx * b * WIDTH / 2))); };

test('the walls keep within the outline on the map, and the generic building is left out', () => {
  const r = (json('buildings.json') as RawBuilding[]).find(b => b[0] === NSHS)![10][0], ring: P2[] = []; for (let i = 0; i < r.length; i += 2) ring.push([r[i] / 10, r[i + 1] / 10]); for (const p of HOUSE) for (const q of p) expect(gap(q, ring), String(q)).toBeLessThan(.75);
  expect(HERO.has(NSHS)).toBe(true); for (const q of [at(40, 10), STAGE, at(-40, 3), CRANE.at] as P2[]) { expect(nshsClear(q[0], -q[1]), String(q)).toBe(true); expect(heroClear(q[0], -q[1])).toBe(true); } expect(nshsClear(-619, -18)).toBe(false);
});
test('roofs clear the walls and the decks, and the decks the ground', () => {
  expect(roofAt(ROOF.hall, 10.6)).toBe(104.3); expect(roofAt(ROOF.hall, HALL.v0)).toBeCloseTo(roofAt(ROOF.bare, HALL.v0), 0); expect(roofAt(ROOF.hall, .1) - DECK, 'headroom under the deep roof').toBeGreaterThan(2.3);
  for (const [p, o] of [[ROOF.west, WEST], [ROOF.hall, HALL], [ROOF.low, LOW], [ROOF.flat, FLAT]] as const) { expect(p[0][0]).toBeLessThan(o.v0); expect(p[p.length - 1][0]).toBeGreaterThan(o.v1); for (const v of [o.v0, o.v1]) expect(roofAt(p, v)).toBeGreaterThan(99.9); } expect(roofAt(ROOF.low, LOW.v1)).toBeGreaterThan(roofAt(ROOF.flat, LOW.v1));
  // where one roof stands up over the next there must be a wall between them: these are the spots the walls are drawn for
  expect(DEEP.v0, 'the front in line with the low wing').toBe(WEST.v0); expect(roofAt(ROOF.west, 4.75)).toBeGreaterThan(roofAt(ROOF.hall, 4.75) + 1); expect(roofAt(ROOF.west, 6)).toBeLessThan(roofAt(ROOF.hall, 6)); expect(roofAt(ROOF.flat, LOW.v1)).toBeGreaterThan(100.7);
  for (const p of decks) for (const q of p) expect(h(q), String(q)).toBeLessThan(DECK + .05);
});
test('the train stands on its siding, clear of the decks, the fence and the crane, and of the new station when that is there', () => {
  const L = TRAIN.reduce((a, b) => a + b); for (const [k, s0] of Object.entries(FRONT)) for (let s = s0; s <= s0 + L; s++) { const p = SIDING.at(s), q: P2 = [p.x, p.z]; for (const d of [...decks, ...HOUSE]) expect(gap(q, d), `${k} ${s}`).toBeGreaterThan(2.6); expect(gap(q, FENCE, false)).toBeGreaterThan(2); expect(Math.abs(q[0] - CRANE.at[0]) > 2.5 || q[1] - CRANE.at[1] > CRANE.beam + 1.9, `crane ${q}`).toBe(true);
    if (k === 'yard') { expect(gap(q, DRIVEWAY, false)).toBeGreaterThan(6); expect(gap(q, BRIDGE, false)).toBeGreaterThan(6); } }
  expect(FRONT.yard + L).toBeLessThan(SIDING.L); expect(CRANE.at[1] - CRANE.legs - .3, 'the ramp to the car park').toBeGreaterThan(RAMP_N + RAMP_W / 2 + .2); expect(CRANE.at[0]).toBeLessThan(RAMP[0].x); expect(LOT.n1).toBeLessThan(RAMP_N);
});

const jump = (f: (t: number) => number[], a: number, b: number) => { let w = 0, p = f(a); for (let t = a + .02; t <= b; t += .02) { const q = f(t); w = Math.max(w, Math.hypot(...q.map((v, i) => v - p[i]))); p = q; } return w; };
test('the car goes twice round the yard and ends where it began, without running into anything', () => {
  const pos = (t: number) => { const p = LAP.at(drive(t)); return [p.x, p.z]; }; expect(jump(pos, 0, BEETLE)).toBeLessThan(.35); for (const t of [0, GO, HOME, BEETLE]) expect(Math.hypot(...pos(t)), String(t)).toBeLessThan(.02); expect(LAP.at(0).dx).toBeGreaterThan(.99); expect(drive(HOME - .001)).toBeCloseTo(2 * LAP.L, 1);
  for (let t = 0; t < BEETLE; t += .1) for (const q of corners(t)) { for (const d of [...decks, ...HOUSE]) expect(gap(q, d), `${t.toFixed(1)} ${q}`).toBeGreaterThan(.5); for (const s0 of Object.values(FRONT)) for (let s = s0; s < s0 + 61; s += 2) { const p = SIDING.at(s); expect(hyp(q, [p.x, p.z]), `train at ${t.toFixed(1)}`).toBeGreaterThan(2); } expect(Math.hypot(q[0] - CRANE.at[0], q[1] - CRANE.at[1] - CRANE.legs)).toBeGreaterThan(3); }
  for (let s = 0; s < LAP.L; s++) { const a = LAP.at(s), b = LAP.at(s + 1); expect(Math.acos(Math.min(1, a.dx * b.dx + a.dz * b.dz)), `bend at ${s}`).toBeLessThan(.36); }
});
test('it comes up behind the man, who is looking the other way, and only then opens its mouth', () => {
  const c = LAP.at(drive(BEHIND)); expect(c.x).toBeCloseTo(STOP, 1); expect(TIRED[0] - c.x - LENGTH / 2).toBeCloseTo(1.1, 1); const m = mechanic(BEHIND + .5); expect(m.do).toBe('puff'); expect(m.dx).toBe(1); expect(bonnet(BEHIND)).toBe(0); expect(bonnet(GULP)).toBe(1); expect(bonnet((RIDE + HOME) / 2)).toBeCloseTo(.2); expect(mechanic((RIDE + HOME) / 2).do).toBe('ride'); expect(GULP).toBeLessThan(SHUT);
  for (let t = GO + 1.2; t < BEHIND; t += .05) { const p = LAP.at(drive(t)), o = mechanic(t); expect(Math.hypot(p.x - o.x, p.z - o.z), `clear of him at ${t.toFixed(2)}`).toBeGreaterThan(2.9); }
});
test('the man keeps his feet between his errands, and never walks through the car', () => {
  expect(jump(t => { const o = mechanic(t); return [o.x, o.z]; }, 0, GULP - .05)).toBeLessThan(.12); expect(jump(t => { const o = mechanic(t); return [o.dx, o.dz]; }, UP + .5, 13.9)).toBeLessThan(.2);
  for (let t = UP; t < GO; t += .05) { const o = mechanic(t); if (o.do === 'lean' || o.do === 'push') continue; expect(Math.abs(o.x) > LENGTH / 2 + .1 || Math.abs(o.z) > WIDTH / 2 + .35, `${t.toFixed(2)} ${o.x.toFixed(2)},${o.z.toFixed(2)}`).toBe(true); } expect(mechanic(PUSH + 1).do).toBe('push');
});
test('the loop closes: back on the creeper, under the car, with the jack up and the engine lid open', () => {
  expect(mechanic(0)).toEqual(mechanic(BEETLE - .001)); expect([creeper(0), creeper(BEETLE)]).toEqual([IN, IN]); expect([jacked(0), jacked(DOWN + 1), jacked(BEETLE)]).toEqual([1, 0, 1]); expect([lid(0), lid(GO), lid(BEETLE)]).toEqual([1, 0, 1]); expect(lamps(0)).toBe(0); expect(lamps(BEETLE)).toBe(0); expect(thrown(SPIT)).toBe(0); expect(thrown(LAND)).toBe(1); expect(creeper(LAND)).toBe(CLEAR); expect(jump(t => [creeper(t)], 0, BEETLE)).toBeLessThan(.1);
  expect(jacked(LIFT + .5), 'up before he is rolled under').toBe(1); expect(creeper(LIFT)).toBeGreaterThan(WIDTH / 2 + .3); expect(UNDER).toBeLessThan(BEETLE); expect(OUT).toBeLessThan(UP); expect(Math.abs(LIE)).toBeLessThan(.6);
});
