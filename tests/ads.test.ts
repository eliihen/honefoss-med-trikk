import { expect, test } from 'vitest';
import { ADS, HOLD, PUSH, showing } from '../src/sim/ads';

test('the ads take turns, each for the same time, and start over', () => {
  ADS.forEach((ad, i) => { for (const t of [0, PUSH, HOLD - .01]) expect(showing(i * HOLD + t).ad).toBe(ad); });
  expect(showing(ADS.length * HOLD).ad).toBe(ADS[0]); expect(showing(ADS.length * HOLD).out).toBe(ADS[ADS.length - 1]);
});
test('a new ad pushes the old one out without a jump, and nothing comes before the first', () => {
  expect(showing(0)).toMatchObject({ ad: ADS[0], out: null, k: 1 });
  let last = 0; for (let t = 0; t <= PUSH; t += .05) { const s = showing(HOLD + t); if (s.k < 1) expect(s.out).toBe(ADS[0]); expect(s.k).toBeGreaterThanOrEqual(last); last = s.k; }
  expect(showing(HOLD + PUSH + .001)).toMatchObject({ out: null, k: 1 });
});
