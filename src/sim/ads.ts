/** The advertisements on the big screen on Alles kulturhus: which one shows when. Timing only, no rendering here. */
export const ADS = ['tram', 'elk', 'hen', 'helmet', 'bed', 'rail', 'screen', 'alles'] as const; export type Ad = typeof ADS[number];
/** Seconds each one stays, and how long the next one takes to push it out. */
export const HOLD = 8, PUSH = .6;
export interface Showing { ad: Ad; /** Seconds since it came. */ t: number; /** The one on its way out, and how far the new one has come in, 0 to 1. */ out: Ad | null; k: number }
export function showing(time: number): Showing {
  const n = Math.max(0, Math.floor(time / HOLD)), t = Math.max(0, time - n * HOLD), x = Math.min(1, t / PUSH), k = n ? x * x * (3 - 2 * x) : 1;
  return { ad: ADS[n % ADS.length], t, out: k < 1 ? ADS[(n - 1) % ADS.length] : null, k };
}
