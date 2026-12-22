import { expect, test } from 'vitest'; import { closest, net } from './load'; import { Sim } from '../src/sim/sim'; import { buildServices, defaultPlan, Plan, phases } from '../src/sim/timetable';
test('the default plan is the one in the proposal', () => {
  expect(phases([1350, 1350, 1350])).toEqual([0, 450, 900]); const s = buildServices(net(), 3), at = (id: string) => s.find(x => x.id === id)!.t.filter(t => t >= 7 * 3600 && t < 8 * 3600).length;
  expect([at('B+'), at('RL') + at('RJ+') + at('RG+')]).toEqual([8, 8]); for (const x of s) for (let i = 1; i < x.t.length; i++) expect(x.t[i] - x.t[i - 1], x.id).toBeGreaterThan(200);
});
const every = (b: [number, number], l: [number, number], j: [number, number], g: [number, number]): Plan => { const p = defaultPlan(); p.B.every = b; p.RL.every = l; p.RJ.every = j; p.RG.every = g; return p; };
// the ends of the scale, and a lopsided one: trams must keep apart and keep moving
for (const [name, plan, phase] of [['all lines as often as allowed', every([5, 5], [10, 10], [20, 20], [20, 20]), 3], ['lopsided', every([7.5, 10], [20, 15], [30, 60], [30, 20]), 3], ['sparse', every([30, 60], [60, 60], [60, 60], [60, 60]), 3], ['phase 2 dense', { ...defaultPlan(), B: { on: true, every: [5, 5] }, RS: { on: true, every: [5, 5] } }, 2]] as [string, Plan, number][])
  test.concurrent(`frequencies: ${name}`, { timeout: 90000 }, async () => {
    const s = new Sim(net(), plan); s.reset(15 * 3600, phase); let min = 99, who = '', late = 0, wl = '', n = 0; const still = new Map<number, [number, number]>(); let stuck = 0;
    for (let i = 0; i < 2 * 5400; i++) { s.step(.5); if (i % 4 === 0) { const c = closest(s); if (c.d < min) { min = c.d; who = c.who; } } n = Math.max(n, s.trams.length); for (const t of s.trams) { const o = still.get(t.id); if (!o || t.state !== 'run' || o[0] !== t.s) still.set(t.id, [t.s, s.time]); else if (s.time - o[1] > stuck) stuck = s.time - o[1]; if (t.state === 'dwell' && t.stopT < 1) { const d = s.time - t.sched[t.call]; if (d > late) { late = d; wl = `${t.svc.id} ${t.svc.calls[t.call].stop}`; } } } }
    console.log(name, 'closest', min.toFixed(2), who, '| latest', (late / 60).toFixed(1), 'min', wl, '| longest halt', stuck.toFixed(0), 's | trams', n); expect(min, who).toBeGreaterThan(2.75); expect(stuck, name).toBeLessThan(480); expect(late, wl).toBeLessThan(720); expect(n).toBeLessThan(48);
  });
test('match day adds trams through Schjongslunden before and after the match', () => {
  const via = (ph: number, m: boolean, a: number, b: number) => buildServices(net(), ph, undefined, m).filter(s => s.calls.some(c => c.stop === 'schj')).reduce((n, s) => n + s.t.filter(t => t >= a * 3600 && t < b * 3600).length, 0);
  for (const ph of [2, 3]) { expect(via(ph, true, 16.5, 18.3)).toBeGreaterThan(via(ph, false, 16.5, 18.3)); expect(via(ph, true, 19.5, 21.3)).toBeGreaterThan(via(ph, false, 19.5, 21.3) * 1.5); expect(via(ph, true, 7, 9)).toBe(via(ph, false, 7, 9)); }
});
