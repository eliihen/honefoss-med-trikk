/** Shooting practice at one goal, as pure functions of time. q = metres out from the goal line, w = metres sideways from the middle of the goal, h = height. */
export type At = [q: number, w: number, h: number];
export type Outcome = 'goal' | 'save' | 'over' | 'post';
export interface Shot { n: number; spot: [number, number]; aim: [w: number, h: number]; end: Outcome; flight: number; bend: number; dive: number; party: number }
export const GOAL_W = 7.32, GOAL_H = 2.44, BALL_R = .11;
/** One round: run-up, shot, reaction, and back in line. */
export const ROUND = 8.5, KICK = 2;
export const SQUAD = 6, PILE: [number, number] = [21, 11];
export const queue = (rank: number): [number, number] => [27 + rank * 1.5, -5 - (rank % 2) * .5];
const rnd = (n: number, k: number) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a: number, b: number, f: number) => a + (b - a) * f, clamp = (v: number) => Math.max(0, Math.min(1, v));

export function shot(n: number, goal = 0): Shot {
  const r = (k: number) => rnd(n + goal * 1000, k), p = r(1), end: Outcome = p < .55 ? 'goal' : p < .8 ? 'save' : p < .9 ? 'over' : 'post', side = r(2) < .5 ? -1 : 1, spot: [number, number] = [14 + r(3) * 5, (r(4) - .5) * 10];
  const wide = side * (end === 'save' ? .3 + r(5) * 2.5 : 1.2 + r(5) * 2.1), aim: [number, number] = end === 'post' ? [side * GOAL_W / 2, .5 + r(6) * 1.4] : end === 'over' ? [side * r(5) * 3, 3.1 + r(6) * 1.3] : [wide, .3 + r(6) * 1.75];
  // the keeper reads the saves; of the goals, some are out of reach and some send him the wrong way
  return { n, spot, aim, end, flight: .62 + spot[0] * .016, bend: (r(7) - .5) * 2.4, dive: end === 'save' ? side : r(8) < .5 ? side : -side, party: Math.floor(r(9) * 4) };
}
/** Height after a drop from h, with two dying bounces. */
const drop = (h: number, t: number) => { const f = Math.sqrt(2 * h / 9.81); if (t < f) return h - 4.905 * t * t; t -= f; for (const k of [.45, .2]) { const v = 9.81 * f * k, d = 2 * v / 9.81; if (t < d) return v * t - 4.905 * t * t; t -= d; } return 0; };
/** Where the ball ends up after the shot. */
export function rest(s: Shot): [number, number] { const k = Math.sign(s.aim[0]) || 1; return s.end === 'goal' ? [-1.2, s.aim[0] * .85] : s.end === 'save' ? [5.5, k * 8] : s.end === 'over' ? [-3.6, s.aim[0] * 1.15] : [8, k * 6.5]; }
/** The ball of shot s, t seconds into its round. It is rolled out just before t = 0 and collected in the round after. */
export function ballAt(s: Shot, t: number): At {
  const [bq, bw] = s.spot, R = BALL_R; if (t < KICK) { const f = clamp((t + 1.4) / 1.6), e = 1 - (1 - f) ** 2; return [mix(PILE[0], bq, e), mix(PILE[1], bw, e), R]; }
  t -= KICK; const [aw, ah] = s.aim, out = rest(s), stop = s.end === 'save' ? .7 : 0;
  if (t < s.flight) { const f = t / s.flight; return [mix(bq, stop, f), mix(bw, aw, f) + s.bend * Math.sin(Math.PI * f), Math.max(R, mix(R, ah, f) + 4 * .45 * f * (1 - f))]; }
  t -= s.flight; const home = ROUND - KICK - s.flight + 1.2;
  if (t < home) { const run = s.end === 'goal' ? .16 : s.end === 'over' ? .5 : 1.5, f = clamp(t / run), e = s.end === 'goal' ? f : 1 - (1 - f) ** 2; const q = s.end === 'goal' ? (f < 1 ? mix(0, -1.55, f) : mix(-1.55, out[0], clamp((t - run) / .8))) : mix(stop, out[0], e); return [q, mix(aw, out[1], e), R + (s.end === 'goal' ? (f < 1 ? ah * (1 - .1 * f) : drop(ah * .9, t - run)) : drop(ah, t))]; }
  // collected: around the post if it lies behind the goal line, then back to the pile
  const f = clamp((t - home) / 3), e = f * f * (3 - 2 * f), mq = 5, mw = s.end === 'over' ? 7.5 : (out[1] + PILE[1]) / 2 * .6, a = (1 - e) ** 2, b = 2 * e * (1 - e), c = e * e;
  return [a * out[0] + b * mq + c * PILE[0], a * out[1] + b * mw + c * PILE[1], R];
}
