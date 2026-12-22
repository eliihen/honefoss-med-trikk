import { describe, expect, it } from 'vitest';
import { chase, CHASE, manAt, pigAt, route, LAP } from '../src/sim/pig';

/** Things in the factory yard, as boxes [u0, u1, v0, v1]: the halls, the hut on its island, the entrance bed and the parked cars. */
const SOLID = [[0, 90, -22.4, 5], [13.2, 90, -32.3, 5], [19.7, 90, -59, 5], [6.2, 14.4, -53.4, -44], [-11, 2.2, -53.4, -43.4], [-15.6, -10.6, -36, 0]];
const times = Array.from({ length: 30000 }, (_, i) => i * .02);
describe('the escaped pig', () => {
  it('keeps both clear of walls, plants and cars', () => { for (const t of times) for (const [[u, v], r] of [[pigAt(t), .35], [manAt(t), .3]] as const) for (const [a, b, c, d] of SOLID) if (u > a - r && u < b + r && v > c - r && v < d + r) throw new Error(`t ${t}: ${u.toFixed(1)}, ${v.toFixed(1)}`); });
  it('nearly gets caught every time, but never is', () => { for (let n = 0; n < 20; n++) { let low = 99, high = 0; for (let t = 0; t < CHASE; t += .02) { const c = chase(n * CHASE + t), g = c.pig - c.man; low = Math.min(low, g); high = Math.max(high, g); } expect(low).toBeGreaterThan(1.6); expect(low).toBeLessThan(1.9); expect(high).toBeLessThan(LAP / 2); } });
  it('moves without jumps', () => { for (const f of [pigAt, manAt]) { let a = f(0); for (const t of times) { const b = f(t); expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(.2); a = b; } } expect(route(LAP + 1)[0]).toBeCloseTo(route(1)[0], 6); });
});
