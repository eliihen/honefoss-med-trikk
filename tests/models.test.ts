import { afterEach, expect, test } from 'vitest'; import { net } from './load'; import { RS, Sim } from '../src/sim/sim'; import { FIT, TRAM_LEN } from '../src/sim/network';
import { doorsOf, MODELS, modelOf, simLayout, spans, useInSim } from '../src/trams/models';
afterEach(() => useInSim(modelOf('forslag')));
test('every model adds up: modules fill its length, doors match on both sides, the sim uses real doors', () => {
  for (const m of MODELS.filter(m => m.look)) {
    const sp = spans(m); expect(sp[0][0], m.id).toBe(0); expect(sp.at(-1)![1], m.id).toBeCloseTo(m.len, 2);
    const r = doorsOf(m, 1), l = doorsOf(m, -1); expect(r.length, m.id).toBeGreaterThanOrEqual(3);
    // turned round, the left side is the right side: a tram looks the same after it changes direction
    const turned = l.map(d => m.len - d[0]).sort((a, b) => a - b); expect(turned.length, m.id).toBe(r.length); turned.forEach((u, i) => expect(u, m.id).toBeCloseTo(r[i][0], 3));
    const { off, doors } = simLayout(m); expect(doors.length).toBe(4); for (const u of doors) { expect(r.some(d => Math.abs(d[0] + off - u) < 1e-6), `${m.id} ${u}`).toBe(true); expect(u).toBeGreaterThan(0); expect(u).toBeLessThan(TRAM_LEN); }
    for (const b of m.bogies) expect(b.u > 0 && b.u < m.len, m.id).toBe(true);
  }
});
test('the default tram keeps the original doors and does 100 km/h', () => { useInSim(modelOf('forslag')); expect(FIT.vmax * 3.6).toBeCloseTo(100); expect(FIT.over).toBe(0); expect(simLayout(modelOf('forslag')).doors).toEqual([5.5, 12, 20, 26.5]); });
for (const id of ['sm53', 'avenio', 'citylink']) test(`${id}: trams keep to the top speed, run on time and do not run into each other`, { timeout: 60000 }, () => {
  const m = modelOf(id); useInSim(m); const s = new Sim(net()); s.reset(15 * 3600, 3); s.departures = []; let vmax = 0, gap = 1e9, rode = 0;
  for (let i = 0; i < 2 * 3600; i++) {
    s.step(.5); for (const t of s.trams) { vmax = Math.max(vmax, t.v); for (const o of s.trams) if (o !== t && o.path === t.path && o.s > t.s) gap = Math.min(gap, o.s - t.s - m.len); }
    rode = Math.max(rode, s.riders.filter(r => r.state === RS.Riding).length);
  }
  expect(vmax).toBeLessThanOrEqual(m.kmh / 3.6 + .05); expect(gap, 'front to front, less the model length').toBeGreaterThan(1.5); expect(rode).toBeGreaterThan(20);
  const by = new Map<string, number[]>(); for (const d of s.departures) if (d.t > 15.5 * 3600 && d.pf.startsWith('sent')) { const k = `${d.line} ${d.pf}`; by.set(k, [...by.get(k) ?? [], d.t]); }
  expect(by.size).toBeGreaterThan(0); for (const [k, v] of by) v.slice(1).forEach((t, i) => expect(Math.abs(t - v[i] - 450), k).toBeLessThan(90));
});
