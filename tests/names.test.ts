import { expect, test } from 'vitest'; import { net } from './load'; import { Sim } from '../src/sim/sim'; import { isSpy, nameOf, NEST } from '../src/sim/names';
test('about half of those who travel to or from Eggemoen Nord are spies, and nobody else', { timeout: 60000 }, () => {
  const s = new Sim(net()); s.reset(7 * 3600, 4); const all = new Map(s.riders.map(r => [r.id, r])); for (let i = 0; i < 4 * 7200; i++) { s.step(.5); for (const r of s.riders) all.set(r.id, r); }
  const nest = [...all.values()].filter(r => r.origin === NEST || r.dest === NEST), spies = [...all.values()].filter(isSpy);
  expect(nest.length).toBeGreaterThan(40); expect(spies.every(r => nest.includes(r))).toBe(true); expect(spies.length / nest.length).toBeGreaterThan(.3); expect(spies.length / nest.length).toBeLessThan(.7);
});
test('the share is a half over many seeds, and the visitor is never a spy', () => {
  const p = (i: number, mine = false) => ({ seed: (i * .618034) % 1, origin: NEST, dest: 'sent', mine }), n = Array.from({ length: 10000 }, (_, i) => i);
  expect(n.filter(i => isSpy(p(i))).length / 10000).toBeCloseTo(.5, 1); expect(n.some(i => isSpy(p(i, true)))).toBe(false);
});
test('a name stays with its person, and names vary', () => {
  const names = Array.from({ length: 1000 }, (_, i) => nameOf(i / 1000)); expect(names).toEqual(Array.from({ length: 1000 }, (_, i) => nameOf(i / 1000)));
  expect(new Set(names).size).toBeGreaterThan(850); for (const n of [...names, ...Array.from({ length: 1000 }, (_, i) => nameOf(i / 1000, true))]) expect(n).not.toMatch(/undefined/);
});
