import { expect, test } from 'vitest'; import { net } from './load'; import { RS, Sim } from '../src/sim/sim';
test('a rider waits, boards, travels, gets off at the destination and walks away', { timeout: 30000 }, () => {
  const s = new Sim(net()); s.reset(8 * 3600, 3); const r = s.riders.filter(r => r.state === RS.Arriving && r.leg === 0 && !r.waited).at(-1)!; const seen: RS[] = []; let last = [r.x, r.z], jump = 0, off = 1e9;
  for (let i = 0; i < 6 * 3600 * 4 && r.state !== RS.Gone; i++) {
    s.step(.25); if (seen.at(-1) !== r.state) seen.push(r.state); if (r.state !== RS.Riding) jump = Math.max(jump, Math.hypot(r.x - last[0], r.z - last[1])); last = [r.x, r.z];
    if (r.state === RS.Leaving && off === 1e9) { const p = s.net.raw.stops[r.dest]; off = Math.hypot(r.x - p.x, r.z - p.z); }
  }
  expect(seen.slice(-5)).toEqual([RS.Boarding, RS.Riding, RS.Alighting, RS.Leaving, RS.Gone]); expect(off).toBeLessThan(90); expect(jump).toBeLessThan(1.2);
});
test('switching phase at any moment works', { timeout: 30000 }, () => {
  const s = new Sim(net()); for (const [h, p] of [[6, 1], [8.3, 3], [12, 0], [12.1, 2], [23.5, 3], [16.2, 1], [3, 3]]) { s.reset(h * 3600, p); s.advance(30); expect(s.trams.length > 0).toBe(p > 0 && h > 5.5); }
});
test('match evening fills the trams from Schjongslunden', () => {
  const run = (m: boolean) => { const s = new Sim(net()); s.matchDay = m; s.reset(20.2 * 3600, 2); let n = 0; for (let i = 0; i < 3600; i++) s.step(.5); n = s.riders.filter(r => r.origin === 'schj').length; return n; };
  expect(run(true)).toBeGreaterThan(run(false) * 3);
});
test('trams that change direction stay on the same rails', { timeout: 30000 }, () => {
  const s = new Sim(net()); for (const p of [1, 2, 3, 4]) { s.reset(15 * 3600, p); const prev = new Map<number, [number, number, number]>();
    for (let i = 0; i < 7200; i++) { s.step(.5); for (const t of s.trams) { const q = t.path.at(t.s - 16, { x: 0, y: 0, z: 0 }), o = prev.get(t.id); if (o && o[2] !== t.flips) expect(Math.hypot(q.x - o[0], q.z - o[1]), `${t.svc.id} ${t.path.id}`).toBeLessThan(.6); prev.set(t.id, [q.x, q.z, t.flips]); } } }
});
