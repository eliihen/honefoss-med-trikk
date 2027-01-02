import { existsSync, readdirSync } from 'node:fs'; import { expect, test } from 'vitest';
import { SPANS } from '../src/sim/byplan'; import { ASK_FAR, ASK_NEAR, askFade, askShown, type AskId, PARK_ASKS, PLAN_ASKS } from '../src/ui/asks'; import { planInfo } from '../src/ui/bridges'; import { BYPLAN_LABELS } from '../src/world/byplan';

const ALL: AskId[] = [...PLAN_ASKS.map(a => a.id), ...PARK_ASKS], text = (id: AskId) => (['nb', 'en'] as const).map(l => planInfo[id][l]());
test('every bridge in the plan has one question mark, and Petersøya only over the long one', () => {
  const over = PLAN_ASKS.map(a => a.over as string); expect(over.filter(o => o.startsWith('Petersøya'))).toEqual(['Petersøya bru øst']);
  for (const b of SPANS) expect(over.some(o => b.name[0].startsWith(o)), b.id).toBe(b.id !== 'petersoya-vest');
  for (const o of over) if (!['Hønefoss bru', 'Eiklibrua', 'Nye Eikli', 'Søndre torv', 'Elvelangs opp fossen', 'Øya', 'Styggedalskrysset', 'Begna bru'].includes(o)) expect(BYPLAN_LABELS.find(l => l[2].startsWith(o))?.[2], o).not.toMatch(/tunnel/);
});
const late = (id: string) => id === 'eikli' || id === 'eiklisida';
test('no question mark today, Eiklibrua and the houses by it from phase 2 only, the pavilion on Søndre torv and the path on Sagdammen and Øya from phase 1 with or without the plan, and the others follow the checkbox', () => {
  for (const plan of [true, false]) { expect(askShown('e16', 0, plan, true)).toBe(false); expect(askShown('e16', 2, plan, true)).toBe(true); expect(askShown('e16', 2, plan, false)).toBe(false); }   // the junction on E16 comes with Ringeriksbanen
  for (const plan of [true, false]) for (const rail of [true, false]) for (const p of [0, 1, 2, 3, 4]) expect(askShown('begna', p, plan, rail)).toBe(p > 2);   // trams share the railway over Begna bru from phase 3
  for (const { id } of PLAN_ASKS) { if (id === 'e16' || id === 'begna') continue; expect(askShown(id, 0, true, true), id).toBe(false); for (const p of [1, 2, 3, 4]) { expect(askShown(id, p, true, false), id).toBe(!late(id) || p > 1); expect(askShown(id, p, false, true), id).toBe(late(id) && p > 1 || id === 'sondretorv' || id === 'sagdammen' || id === 'oya'); } }
});
test('question marks are clear up close, fade with distance and are gone far away', () => {
  expect(askFade(0)).toBe(1); expect(askFade(ASK_NEAR)).toBe(1); expect(askFade(ASK_FAR)).toBe(0); expect(askFade(5000)).toBe(0); for (let d = ASK_NEAR; d < ASK_FAR; d += 50) expect(askFade(d + 50)).toBeLessThan(askFade(d));
});
test('the roundabout is said to be our own, in both languages', () => { const [nb, en] = text('rundkjoring'); expect(nb).toContain('ikke med i byplanen eller mobilitetsplanen'); expect(en).toContain('not in the city plan or the mobility plan'); });
test('the windows are honest about what the plans do not say', () => { for (const [id, nb, en] of [['stasjon', 'bare en illustrasjon', 'only an illustration'], ['eiklisida', 'bør ikke rives', 'should not be torn down'], ['elvelangs', 'åpnet høsten 2022', 'opened in autumn 2022'], ['sondretorv', 'Utseendet er ikke endelig', 'Its looks are not final'], ['sagdammen', 'ikke åpen for publikum', 'not open to the public'], ['oya', 'ikke lenger vil være så aktuelle å bygge', 'no longer be so relevant to build'], ['begna', 'vårt forslag, og står ikke i noen plan', 'our own proposal and is not in any plan'], ['e16', 'vedtatt, men ikke finansiert', 'adopted but not funded'], ['sykkelrute', 'Trikken er vårt forslag', 'The tram is our own proposal']] as const) { const [a, b] = text(id); expect(a).toContain(nb); expect(b).toContain(en); } });
test('each window says what the plans say, what has happened and what was there before, with the same pictures and links in both languages', () => {
  for (const id of ALL) {
    const [nb, en] = text(id); for (const s of [nb, en]) { expect(s, id).toMatch(/^<h2>/); expect(s, id).not.toMatch(/undefined|NaN/); expect(s.match(/<blockquote>/g)!.length, id).toBeGreaterThanOrEqual(id === 'rundkjoring' ? 1 : 2); expect(s.match(/<h3>/g)!.length, id).toBeGreaterThanOrEqual(5); }
    const all = (s: string, r: RegExp) => [...s.matchAll(r)].map(m => m[1]); for (const r of [/src="([^"]+)"/g, /href="([^"]+)"/g]) expect(all(nb, r), id).toEqual(all(en, r));
    for (const a of all(nb, /alt="([^"]*)"/g)) expect(a).not.toMatch(/[<>]/); for (const a of all(nb, /href="([^"]+)"/g)) expect(a).toMatch(/^https:\/\//);
  }
});
test('every picture exists, and every picture in the folder is used', () => {
  const used = new Set(ALL.flatMap(text).flatMap(s => [...s.matchAll(/src="[^"]*bruer\/([^"]+)"/g)].map(m => m[1])));
  for (const p of used) expect(existsSync(new URL(`../public/bruer/${p}`, import.meta.url)), p).toBe(true); expect([...used].sort()).toEqual(readdirSync(new URL('../public/bruer', import.meta.url)).filter(f => f.endsWith('.webp')).sort());
});
