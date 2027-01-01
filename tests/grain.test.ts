import { expect, test } from 'vitest'; import { CRACK, DOOR, EATEN, EMPTY, FAT, FEAST, FULL, GONE, GRAIN, grain, LAID, LEAVES, OPENS } from '../src/sim/grain'; import { ARMS, ROUND, SPOT } from '../src/world/siloplan';
const jump = (f: (t: number) => number[], a: number, b: number) => { let w = 0, p = f(a); for (let t = a + .02; t <= b; t += .02) { const q = f(t); w = Math.max(w, Math.hypot(...q.map((v, i) => v - p[i]))); p = q; } return w; };
test('man, hen and chick move without jumping, the seam of the loop included', () => {
  expect(jump(t => { const m = grain(t).man; return [m.x, m.z]; }, 0, GRAIN * 2)).toBeLessThan(.12); expect(jump(t => { const h = grain(t).hen; return [h.x, h.y, h.z]; }, OPENS, GONE)).toBeLessThan(.15); expect(jump(t => { const c = grain(t).young; return [c.x, c.z]; }, CRACK, GONE)).toBeLessThan(.1);
});
test('the heap grows until the silo is empty, and the hen grows as it goes down', () => {
  expect(grain(FULL).heap).toBe(0); expect(grain(EMPTY).heap).toBe(1); let was = grain(FEAST); for (let t = FEAST; t <= EATEN; t += .1) { const g = grain(t); expect(g.heap).toBeLessThanOrEqual(was.heap + 1e-9); expect(g.size).toBeGreaterThanOrEqual(was.size - 1e-9); was = g; }
  expect(grain(EATEN + .1).heap).toBeCloseTo(0); expect(grain(EATEN + .1).size).toBeCloseTo(FAT); expect(grain(LAID + .5).size).toBeCloseTo(1);
});
test('there is one egg, then one chick, and both birds are behind the door before it shuts', () => {
  for (let t = 0; t < GRAIN; t += .05) { const g = grain(t); expect(g.egg && g.chick).toBe(false); if (g.door === 0) expect(g.hen.out && t > OPENS + .1 || g.chick).toBe(false); }
  for (const b of [grain(GONE - .02).hen, grain(GONE - .02).young, grain(OPENS + .1).hen]) { const [x, n] = [SPOT[0] + b.x, SPOT[1] - b.z]; expect(Math.hypot(x - ROUND[0][0], n - ROUND[0][1]), 'inside the silo').toBeLessThan(ROUND[0][2] - .9); } expect(grain(LEAVES).chick).toBe(true);
});
test('the stage agrees with the silo: the spout is above it and the door in its wall', () => {
  expect(ARMS[0].to[0]).toBe(SPOT[0]); expect(ARMS[0].to[1]).toBe(SPOT[1]); expect(Math.hypot(SPOT[0] + DOOR[0] - ROUND[0][0], SPOT[1] - DOOR[1] - ROUND[0][1])).toBeCloseTo(ROUND[0][2], 1);
});
