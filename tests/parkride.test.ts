import { expect, test } from 'vitest'; import { BAYS, FLOORS, GARAGES, ROWS, SPACES } from '../src/sim/parkride'; import { buildServices } from '../src/sim/timetable';
import { ASK_FAR, askShown, PARK_ASKS, PLAN_ASKS } from '../src/ui/asks'; import { planInfo } from '../src/ui/bridges'; import { MINUTES } from '../src/ui/parkride'; import { net, raw } from './load';
test('each P+R garage has a question mark from the phase it is built in, whatever the checkboxes say, and never today', () => {
  expect(PARK_ASKS).toEqual(GARAGES.map(g => g.id)); for (const a of PLAN_ASKS) expect(PARK_ASKS).not.toContain(a.id);
  for (const g of GARAGES) for (const plan of [true, false]) for (const rail of [true, false]) for (const p of [0, 1, 2, 3, 4]) expect(askShown(g.id, p, plan, rail), `${g.id} ${p}`).toBe(p >= g.phase); expect(GARAGES.every(g => g.phase > 0)).toBe(true);
});
test('each garage stands by a tram stop called P+R', () => { for (const g of GARAGES) { const d = Object.values(raw.stops).filter(s => s.name.endsWith('P+R')).map(s => Math.hypot(s.x - g.x, s.z + g.n)); expect(Math.min(...d), g.id).toBeLessThan(200); } expect(SPACES).toBe(FLOORS * BAYS * ROWS); });
test('no mark is near the opening picture at Hønefoss bru', () => { for (const g of GARAGES) expect(Math.hypot(g.x + 10, g.n - 80)).toBeGreaterThan(ASK_FAR); });
test('the minutes in the windows are those of the timetable', () => {
  const N = net(); for (const g of GARAGES) for (const r of MINUTES[g.id]) { const s = buildServices(N, g.phase).filter(s => s.key === r.line).find(s => { const at = (k: string) => s.calls.findIndex(c => c.stop === k); return at(r.from) >= 0 && at(r.to) > at(r.from); })!, at = (k: string) => s.dep[s.calls.findIndex(c => c.stop === k)];
    expect(Math.round((at(r.to) - at(r.from)) / 60), `${r.from} ${r.to}`).toBe(r.min); for (const l of ['nb', 'en'] as const) expect(planInfo[g.id][l]().split('<figure>')[0]).toContain(` ${r.min} `); }
});
test('the windows say what the council decided, what can go wrong, and that the garages are our own', () => { for (const id of PARK_ASKS) { const nb = planInfo[id].nb(), en = planInfo[id].en(); for (const w of ['tok kommunestyret ut både innfartsparkeringen og trafikantbetalingen', 'vårt eget forslag', 'bare 86 personer svarte', 'Det kan også slå feil']) expect(nb).toContain(w); for (const w of ['the city council took out both park and ride and road user charging', 'our own proposal', 'only 86 people answered', 'It can also go wrong']) expect(en).toContain(w); } });
