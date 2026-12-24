import { describe, expect, test } from 'vitest'; import { closest, net } from './load'; import { RS, Sim } from '../src/sim/sim';
const aboard = (s: Sim) => s.trams.reduce((a, t) => a + t.riders.length, 0);
/** Two hours of afternoon rush. One test file per phase, so they run side by side. */
export const rush = (phase: number) => describe(`phase ${phase}`, () => {
  test('afternoon rush: spacing, safety and rider accounts', { timeout: 60000 }, () => {
    const s = new Sim(net()); s.reset(14.75 * 3600, phase); const start = aboard(s), c0 = { ...s.counts }; s.departures = []; let min = 99, who = '', crowd = 0, jump = 0; const mid = new Map<number, [number, number]>();
    for (let i = 0; i < 2 * 7200; i++) {
      s.step(.5); if (i % 3 === 0) { const c = closest(s); if (c.d < min) { min = c.d; who = c.who; } }
      for (const t of s.trams) { const q = t.path.at(t.s - 16, { x: 0, y: 0, z: 0 }), m = mid.get(t.id); if (m) { const d = Math.hypot(q.x - m[0], q.z - m[1]); if (d > jump) jump = d; } mid.set(t.id, [q.x, q.z]); }
      if (i % 40 === 0) { crowd = Math.max(crowd, ...s.trams.map(t => t.riders.length)); expect(s.counts.boarded - c0.boarded + start).toBe(s.counts.alighted - c0.alighted + aboard(s)); }
    }
    expect(min, who).toBeGreaterThan(2.75); expect(crowd).toBeGreaterThan(15); expect(jump).toBeLessThan(15); // 100 km/h is 13.9 m in half a second
    // from one hour into the rush: the common stretch keeps its 7.5 minutes
    const by = new Map<string, number[]>(); for (const d of s.departures) if (d.t > 15.75 * 3600) { const k = `${d.line} ${d.pf}`; by.set(k, [...by.get(k) ?? [], d.t]); }
    const branch = /stas|nedre|oppen|hil|hvals|haug|hade|jevn|honen[34]/;
    // green, Eggemoen - Almemoen: every 15 minutes in the rush, with some waiting at the station and for meets on the single track
    for (const [k, v] of by) if (k.startsWith('green')) { expect(v.length, k).toBeGreaterThan(2); v.slice(1).forEach((t, i) => expect(Math.abs(t - v[i] - 900), `${k} at ${(t / 3600).toFixed(2)}`).toBeLessThan(200)); }
      else if (!branch.test(k)) { expect(v.length, k).toBeGreaterThan(6); v.slice(1).forEach((t, i) => expect(Math.abs(t - v[i] - 450), `${k} at ${(t / 3600).toFixed(2)}`).toBeLessThan(75)); }
      else if (/nedre|oppen|hil|haug|hade|jevn/.test(k)) v.slice(1).forEach((t, i) => expect(Math.abs(t - v[i] - 1350), `${k} at ${(t / 3600).toFixed(2)}`).toBeLessThan(460));
  });
});
