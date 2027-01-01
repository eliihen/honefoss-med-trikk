import * as THREE from 'three'; import { afterEach, expect, test } from 'vitest'; import { net } from './load'; import { BAR, BELLOWS, ends, joint, lay, lie } from '../src/sim/cars'; import { FIT } from '../src/sim/network'; import { PLACES, RS, Sim } from '../src/sim/sim';
import { carsOf, MODELS, modelOf, simLayout, useInSim } from '../src/trams/models'; import { bellows, noseDepth, profile, halfAt } from '../src/trams/build';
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
for (const m of MODELS.filter(m => m.look)) test(`${m.id}: bellows and couplers reach both cars in every curve`, () => {
  const cars = carsOf(m), W = m.look!.W / 2; let short = 0, long = 1, where = '';
  for (const p of Object.values(N.paths)) for (let s = 40; s < p.length; s += 3) { const o = lay(cars, p, s); m.joints.forEach((j, i) => {
    const bar = j === 'coupler', g = joint(cars, o, i, bar, W), A = ends(cars[i], o[i]), B = ends(cars[i + 1], o[i + 1]), half = (bar ? BAR : BELLOWS) * g.k; long = Math.max(long, g.k);
    for (const [c, e] of [[A, A.r], [B, B.f]] as const) { const hx = c.f.x - c.r.x, hz = c.f.z - c.r.z, L = Math.hypot(hx, hz); for (const l of bar ? [0] : [-W, W]) { const d = Math.abs((e.x - hz / L * l - g.m.x) * g.d.x + (e.y - g.m.y) * g.d.y + (e.z + hx / L * l - g.m.z) * g.d.z) - half; if (d > short) { short = d; where = `${p.id}@${s} joint ${i}`; } } }
  }); }
  expect(short, where).toBeLessThan(1e-6); expect(long, 'never stretched out of shape').toBeLessThan(2.6);
});
for (const m of MODELS) test(`${m.id}: every seat and standing place is inside a car, clear of its walls and ends`, () => {
  useInSim(m); const cars = carsOf(m), bad: string[] = []; const W = m.look ? halfAt(profile(m.look), m.look.winBot) : 1.325;
  PLACES.forEach((p, i) => PLACES.forEach((q, j) => { if (j < i && !p[2] && !q[2] && Math.hypot(p[0] - q[0], p[1] - q[1]) < .4) bad.push(`${p[0].toFixed(2)} ${p[1].toFixed(2)} and ${q[0].toFixed(2)} ${q[1].toFixed(2)}`); }));
  for (const flip of [false, true]) for (const [u0, l0, sit] of PLACES) {
    const u = flip ? 32 - u0 : u0, l = flip ? -l0 : l0, i = cars.findIndex(c => u > c.a && u < c.b), d = m.mods[i], f = d && (d.flip ? d.back : d.front), r = d && (d.flip ? d.front : d.back), cab = (e?: string) => e ? noseDepth(e === 'nose' ? m.look!.nose : m.look!.rear) + .12 : sit ? .2 : 0;
    if (i < 0 || u < cars[i].a + cab(f) || u > cars[i].b - cab(r) || Math.abs(l) > W - BODY) bad.push(`${u.toFixed(2)} ${l.toFixed(2)} ${sit}`);
  }
  expect(bad).toEqual([]);
});
for (const id of ['sm53', 't3', 'citylink'] as const) test(`${id}: riders ride inside the cars, at the seat as it is drawn`, { timeout: 60000 }, () => {
  const m = modelOf(id), s = new Sim(net()); useInSim(m); s.reset(15 * 3600, 3); let rode = 0, worst = 0, steep = 0;
  for (let i = 0; i < 1800; i++) {
    s.step(.5); for (const t of s.trams) { const o = lie(FIT.cars, t.path, t.s), at = t.riders.map(r => r.place); expect(new Set(at).size).toBe(at.length); for (const r of t.riders) { expect(r.place).toBeLessThan(PLACES.length); if (r.state !== RS.Riding) continue; rode++; const p = PLACES[r.place], [u, l] = t.flips % 2 ? [32 - p[0], -p[1]] : p, k = FIT.cars.findIndex(c => u > c.a && u < c.b); expect(k, `${t.path.id}@${t.s} ${r.u}`).toBeGreaterThanOrEqual(0); 
      // the same axes as TramView.drawKit: along the car, level across it, and square to both
      const c = o[k], X = new THREE.Vector3(c.f.x - c.r.x, c.f.y - c.r.y, c.f.z - c.r.z).normalize(), Z = new THREE.Vector3(-X.z, 0, X.x).normalize(), Y = new THREE.Vector3().crossVectors(Z, X), seat = new THREE.Vector3((c.f.x + c.r.x) / 2, (c.f.y + c.r.y) / 2 + .02, (c.f.z + c.r.z) / 2).addScaledVector(X, (FIT.cars[k].a + FIT.cars[k].b) / 2 - u).addScaledVector(Z, l).addScaledVector(Y, m.look!.floor);
      worst = Math.max(worst, seat.distanceTo(new THREE.Vector3(r.x, r.y, r.z))); steep = Math.max(steep, Math.abs(X.y)); } }
  }
  expect(rode).toBeGreaterThan(1000); expect(steep, 'riders were on a slope too').toBeGreaterThan(.04); expect(worst, 'metres from the seat as drawn').toBeLessThan(.02);
});
for (const m of MODELS.filter(m => m.joints.includes('bellows'))) test(`${m.id}: no daylight between the folds of the bellows`, () => {
  const L = m.look!, g = new THREE.Mesh(bellows(L), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), open: string[] = [];
  for (let x = -.23; x < .231; x += .01) for (let y = L.floor + .02; y < L.roof - .15; y += .11) { ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)); if (!ray.intersectObject(g).length) open.push(`${x.toFixed(2)} ${y.toFixed(2)}`); }
  expect(open).toEqual([]);
});
