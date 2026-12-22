import { describe, expect, it } from 'vitest';
import { ballAt, BALL_R, GOAL_H, GOAL_W, KICK, PILE, ROUND, shot } from '../src/sim/football';

const shots = Array.from({ length: 400 }, (_, n) => shot(n, n % 2));
describe('shooting practice', () => {
  it('has all four outcomes, and mostly goals', () => { const c = { goal: 0, save: 0, over: 0, post: 0 }; for (const s of shots) c[s.end]++; expect(Math.min(...Object.values(c))).toBeGreaterThan(10); expect(c.goal).toBeGreaterThan(c.save); });
  it('crosses the line inside the frame for a goal, and only then', () => { for (const s of shots) { const [q, w, h] = ballAt(s, KICK + s.flight + 1e-6), inside = Math.abs(w) < GOAL_W / 2 - BALL_R && h < GOAL_H - BALL_R; if (s.end === 'goal') { expect(q).toBeCloseTo(0, 2); expect(inside).toBe(true); expect(ballAt(s, KICK + s.flight + 2)[0]).toBeLessThan(-.5); } else if (s.end === 'save') { expect(q).toBeGreaterThan(.5); for (let t = 0; t < 2; t += .05) expect(ballAt(s, KICK + s.flight + t)[0]).toBeGreaterThan(.5); } else expect(inside).toBe(false); } });
  it('never jumps or sinks into the ground from roll-out to collection', () => { for (const s of shots) { let a = ballAt(s, -1.4); for (let t = -1.4; t < ROUND * 2; t += .01) { const b = ballAt(s, t); expect(b[2]).toBeGreaterThanOrEqual(BALL_R - 1e-9); expect(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])).toBeLessThan(.6); a = b; } expect(Math.hypot(a[0] - PILE[0], a[1] - PILE[1])).toBeLessThan(.01); } });
});
