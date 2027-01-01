import { afterEach, expect, test } from 'vitest'; import { net } from './load'; import { lay, lie } from '../src/sim/cars'; import { FIT } from '../src/sim/network'; import { local, PLACES, RS, Sim } from '../src/sim/sim';
import { carsOf, MODELS, modelOf, simLayout, useInSim } from '../src/trams/models'; import { noseDepth, profile, halfAt } from '../src/trams/build';
afterEach(() => useInSim(modelOf('forslag')));
const N = net(), P = () => ({ x: 0, y: 0, z: 0 }), BODY = .2;   // half the width of a person, arms aside
/** How far a point is to the side of a car's middle line, and along it from the front. */
const inCar = (c: { f: { x: number; z: number }; r: { x: number; z: number } }, q: { x: number; z: number }) => { const hx = c.f.x - c.r.x, hz = c.f.z - c.r.z, L = Math.hypot(hx, hz), dx = q.x - c.f.x, dz = q.z - c.f.z; return { side: (dz * hx - dx * hz) / L, back: -(dx * hx + dz * hz) / L, L }; };
for (const m of MODELS) test(`${m.id}: bogies stay under the cars and the cars stay joined in every curve`, () => {
  const cars = carsOf(m), off = simLayout(m).off; let worst = 0, gap = 0, len = 0, where = '';
  for (const p of Object.values(N.paths)) for (let s = 40; s < p.length; s += 3) {
    const o = lay(cars, p, s); o.forEach((c, i) => { len = Math.max(len, Math.abs(Math.hypot(c.f.x - c.r.x, c.f.y - c.r.y, c.f.z - c.r.z) - (cars[i].b - cars[i].a))); if (i && cars[i].a - cars[i - 1].b < .01) gap = Math.max(gap, Math.hypot(c.f.x - o[i - 1].r.x, c.f.z - o[i - 1].r.z)); });
    for (const b of m.bogies) { const i = cars.findIndex(c => b.u + off < c.b), d = Math.abs(inCar(o[i], p.at(s - b.u - off, P())).side); if (d > worst) { worst = d; where = `${p.id}@${s} bogie ${b.u}`; } }
  }
  expect(gap).toBeLessThan(1e-6); expect(worst, where).toBeLessThan(m.id === 'avenio' ? .3 : .1); expect(len, 'cars keep their length').toBeLessThan(.5);
});
for (const m of MODELS) test(`${m.id}: every seat and standing place is inside a car, clear of its walls and ends`, () => {
  useInSim(m); const cars = carsOf(m), bad: string[] = []; const W = m.look ? halfAt(profile(m.look), m.look.winBot) : 1.325;
  for (const flip of [false, true]) for (const [u0, l0, sit] of PLACES) {
    const u = flip ? 32 - u0 : u0, l = flip ? -l0 : l0, i = cars.findIndex(c => u > c.a && u < c.b), d = m.mods[i], f = d && (d.flip ? d.back : d.front), r = d && (d.flip ? d.front : d.back), cab = (e?: string) => e ? noseDepth(e === 'nose' ? m.look!.nose : m.look!.rear) + .12 : sit ? .2 : 0;
    if (i < 0 || u < cars[i].a + cab(f) || u > cars[i].b - cab(r) || Math.abs(l) > W - BODY) bad.push(`${u.toFixed(2)} ${l.toFixed(2)} ${sit}`);
  }
  expect(bad).toEqual([]);
});
for (const id of ['sm53', 't3', 'citylink'] as const) test(`${id}: riders ride inside the cars, also after the visitor has changed tram on the way`, { timeout: 60000 }, () => {
  const m = modelOf(id), s = new Sim(net()); useInSim(modelOf('forslag')); s.reset(15 * 3600, 3); for (let i = 0; i < 1200; i++) s.step(.5); useInSim(m); s.refit(); let rode = 0, worst = 0;
  for (let i = 0; i < 1800; i++) {
    s.step(.5); for (const t of s.trams) { const o = lie(FIT.cars, t.path, t.s), at = t.riders.map(r => r.place); expect(new Set(at).size).toBe(at.length); for (const r of t.riders) { expect(r.place).toBeLessThan(PLACES.length); if (r.state !== RS.Riding) continue; rode++; const k = o.findIndex((c, j) => { const q = inCar(c, r); return q.back > 0 && q.back < q.L && Math.abs(r.u - FIT.cars[j].a - q.back) < .7; }); expect(k, `${t.path.id}@${t.s} ${r.u}`).toBeGreaterThanOrEqual(0); worst = Math.max(worst, Math.abs(inCar(o[k], r).side)); } }
  }
  expect(rode).toBeGreaterThan(1000); expect(worst).toBeLessThan(m.width / 2 - .2); void local;
});
