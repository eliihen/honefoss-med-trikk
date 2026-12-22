import { describe, expect, it } from 'vitest';
import { BOUT, LAP, lost, lostAt, TREES } from '../src/sim/lost';

/** Kartverket's buildings as boxes [u0, u1, v0, v1]; the slanting western wing is tested against its sloping wall. */
const SOLID = [[0, 17.4, -39, 0], [-7.8, 10.7, -80.8, -37], [10, 41, -80.5, -37], [40.6, 64.3, -50.5, -7], [61, 63.6, -8, .8], [64.2, 89.2, -69, -.4], [89, 93.3, -58.5, -38.5], [91, 104.3, -59.6, -54], [-16.4, -7, -44, -36.6], [-11.4, -7.6, -36, -14.9]];
const WEST = [[-23.9, -53.8], [-16.4, -44], [-16.4, -31.4], [-43.5, -31.4], [-45.5, -37]];
const inside = (u: number, v: number) => { let r = false; WEST.forEach((a, i) => { const b = WEST[(i + 4) % 5]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) r = !r; }); return r; };
const times = Array.from({ length: 20000 }, (_, i) => i * .05);
describe('the man with the map', () => {
  it('keeps clear of walls and trees', () => { for (const t of times) { const [u, v] = lostAt(t), at = `t ${t.toFixed(1)}: ${u.toFixed(1)}, ${v.toFixed(1)}`; for (const [a, b, c, d] of SOLID) if (u > a - .5 && u < b + .5 && v > c - .5 && v < d + .5) throw new Error(`wall, ${at}`); if (inside(u, v)) throw new Error(`west wing, ${at}`); for (const [a, b] of TREES) if (Math.hypot(u - a, v - b) < .9) throw new Error(`tree ${a}, ${b}, ${at}`); } });
  it('gets all the way round, in spite of turning back each time', () => { expect(lost(times[times.length - 1]).s).toBeGreaterThan(LAP); for (let n = 0; n < 5; n++) { const s = Array.from({ length: 100 }, (_, i) => lost((n + i / 100) * BOUT).s); expect(Math.max(...s) - s[99]).toBeGreaterThan(1.5); expect(s[99] - s[0]).toBeGreaterThan(8); } });
  it('moves without jumps', () => { let a = lostAt(0); for (const t of times) { const b = lostAt(t); expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(.08); a = b; } });
});
