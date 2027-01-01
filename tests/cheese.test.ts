import { readFileSync } from 'node:fs'; import { describe, expect, it } from 'vitest';
import { BITES, BUDGET, cheese, CHEESE, CUTS, HALT, PATCHES, PODIUM, RING, rolled, slice, STEAL } from '../src/sim/cheese';
const all = (f: (t: number) => void, step = .05) => { for (let t = 0; t < BUDGET; t += step) f(t); };
describe('the state budget at Klækken', () => {
  it('moves everyone without jumps, the seam of the loop included', () => {
    const at = (t: number) => { const o = cheese(t); return [o.thief, ...o.ministers, o.boss, o.cart].map(p => [p.x, p.z]); }; let p = at(0);
    for (let t = .02; t <= BUDGET + .02; t += .02) { const q = at(t); q.forEach((a, i) => expect(Math.hypot(a[0] - p[i][0], a[1] - p[i][1]), `${i} at ${t.toFixed(2)}`).toBeLessThan(.2)); p = q; }
  });
  it('rolls the trolley twice round and back to where it stood', () => { expect(rolled(STEAL)).toBe(0); expect(rolled(HALT)).toBeCloseTo(2 * RING.L, 6); expect(Math.hypot(cheese(HALT).cart.x, cheese(HALT).cart.z)).toBeLessThan(1e-6); });
  it('keeps people clear of the trolley and of each other', () => all(t => {
    const o = cheese(t), who = [...o.ministers, o.boss, o.thief]; who.forEach((p, i) => { const dx = p.x - o.cart.x, dz = p.z - o.cart.z, u = Math.abs(dx * o.cart.dx + dz * o.cart.dz), v = Math.abs(dx * o.cart.dz - dz * o.cart.dx); expect(u > CHEESE.l / 2 || v > CHEESE.d / 2, `${i} in the cheese at ${t.toFixed(2)}`).toBe(true); for (let k = 0; k < i; k++) expect(Math.hypot(p.x - who[k].x, p.z - who[k].z), `${k} and ${i} at ${t.toFixed(2)}`).toBeGreaterThan(.4); });
  }));
  it('keeps the trolley clear of the podium', () => all(t => { const { cart } = cheese(t); for (const x of [-PODIUM.w / 2, PODIUM.w / 2]) { const dx = .35 + x - cart.x, dz = PODIUM.z0 - cart.z; expect(Math.abs(dx * cart.dx + dz * cart.dz) > CHEESE.l / 2 + .5 || Math.abs(dx * cart.dz - dz * cart.dx) > CHEESE.d / 2, `at ${t.toFixed(2)}`).toBe(true); } }));
  it('has everyone behind a slice when the cheese is taken, and fills the hole with the slices', () => {
    for (const i of [0, 1, 2]) { expect(slice(STEAL - .5, i).held).toBeGreaterThan(.95); expect(slice(CUTS[i] - .1, i).shown).toBe(false); expect(slice(PATCHES[i] + .1, i).shown).toBe(false); expect(cheese(BITES[i] + .1).hole).toBe(i + 1); expect(cheese(PATCHES[i] + .1).hole).toBe(2 - i); }
    const o = cheese(BUDGET - .01); expect(o.hole).toBe(0); expect(o.cut).toBeCloseTo(0, 6); expect(o.belly).toBe(0); for (const k of ['up', 'ahead'] as const) expect(o.grip[k], k).toBeCloseTo(cheese(0).grip[k], 2);
  });
  it('is told without words', () => expect(readFileSync(new URL('../src/actors/cheese.ts', import.meta.url), 'utf8')).not.toContain('shout'));
});
