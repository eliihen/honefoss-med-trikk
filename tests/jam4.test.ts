import { expect, test } from 'vitest'; import { net } from './load'; import { Sim } from '../src/sim/sim'; import { defaultPlan } from '../src/sim/timetable';
// Green, red trams that turn at the station and the Heradsbygda tram share the track into it. Whatever frequency is chosen, they must not end up waiting for each other.
for (const every of [10, 15, 20, 30]) for (const red of [0, 1]) test(`phase 4 keeps moving with green every ${every} min${red ? ', red more often' : ''}`, { timeout: 60000 }, () => {
  const plan = defaultPlan(); plan.E.every = [every, every]; if (red) for (const k of ['RL', 'RJ', 'RG'] as const) plan[k].every = [15, 20]; const s = new Sim(net(), plan); s.reset(14.5 * 3600, 4, 1800); const still = new Map<number, number>(); let worst = 0, who = '';
  for (let i = 0; i < 2 * 4800; i++) { s.step(.5); for (const t of s.trams) { const w = t.state === 'run' && t.v < .1 ? (still.get(t.id) ?? 0) + .5 : 0; still.set(t.id, w); if (w > worst) { worst = w; who = `${t.svc.id} at ${Math.round(t.s)} on ${t.path.id}`; } } }
  expect(worst, who).toBeLessThan(600);
});
