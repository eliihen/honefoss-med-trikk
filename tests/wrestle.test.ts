import { describe, expect, it } from 'vitest';
import { BOUT, hands, LET_GO, PIN, SLAM, TABLE, TOP, wrestle } from '../src/sim/wrestle';
/** Steinliveien 9 with its garage, and the neighbours, [east, north]. */
const HOUSES = [[[-3592.8, 2407.9], [-3594.6, 2411], [-3602.9, 2406.3], [-3598.2, 2398], [-3587.8, 2403.9], [-3590.8, 2409.1]], [[-3589.7, 2402.5], [-3597.3, 2398.4], [-3594.1, 2392.7], [-3586.6, 2396.8]], [[-3597.4, 2415.6], [-3595.3, 2416.8], [-3598.1, 2422], [-3608.6, 2416.2], [-3603.9, 2407.7], [-3595.6, 2412.3]], [[-3587.2, 2389.5], [-3585, 2390.8], [-3588, 2395.9], [-3598.4, 2389.8], [-3593.7, 2381.6], [-3585.4, 2386.5]]];
describe('the arm wrestling in Steinliveien', () => {
  it('moves without jumps, and starts again where it ended', () => { let p = wrestle(0).angle; for (let t = .01; t < BOUT * 2; t += .01) { const { angle } = wrestle(t); expect(Math.abs(angle - p)).toBeLessThan(.13); p = angle; } });
  it('nearly goes wrong for the bodybuilder, who then wins every time', () => { expect(wrestle(SLAM).angle).toBeLessThan(-.9); for (let t = PIN; t < LET_GO; t += .1) expect(wrestle(t).angle).toBeGreaterThan(1.3); });
  it('puts the hands down on the table, never through it', () => { for (let t = 0; t < BOUT; t += .01) expect(hands(wrestle(t).angle)[1]).toBeGreaterThan(TOP + .05); expect(hands(wrestle(PIN).angle)[1]).toBeLessThan(TOP + .12); });
  it('has room behind the house', () => { for (const h of HOUSES) h.forEach((a, i) => { const b = h[(i + 1) % h.length], dx = b[0] - a[0], dy = b[1] - a[1], f = Math.min(1, Math.max(0, ((TABLE[0] - a[0]) * dx + (TABLE[1] - a[1]) * dy) / (dx * dx + dy * dy))); expect(Math.hypot(TABLE[0] - a[0] - dx * f, TABLE[1] - a[1] - dy * f)).toBeGreaterThan(2.5); }); });
});
