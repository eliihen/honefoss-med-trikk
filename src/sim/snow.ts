import { type EN, keyed, type Keys } from './gags';
/** What goes wrong at Ringkollen: on the ski jump, on the T-bar and on the turf roof. Timing and places only, no rendering here. Every scene is a loop. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = (t: number, T: number) => t - Math.floor(t / T) * T;

// ---------------------------------------------------------------- the ski jump: the skis make a perfect jump, without him
/** Metres along the axis of the K40, 0 at the edge of the table, downhill positive. He starts at BAR; the skis touch down at TOUCH, he does at THUD, and FENCE is where the snowball stops. */
export const LEAP = 30, GO = 2.6, LIP = 7, SKIS = 9.1, CRASH = 9.9, BURST = 15.6, SCORE = 17, ZERO = 19.2, HOME = 22.6, INSIDE = 27.6, BAR = -48, TOUCH = 40, THUD = 24, PARKED = 85.5, FENCE = 90, SHED: EN = [84, 11];
export function leap(time: number) {
  const t = wrap(time, LEAP), run = BAR * (1 - clamp((t - GO) / (LIP - GO)) ** 2), stop = SKIS + 2 * (PARKED - TOUCH) / (TOUCH / (SKIS - LIP));
  const ski = t < LIP ? run : t < SKIS ? TOUCH * (t - LIP) / (SKIS - LIP) : TOUCH + (PARKED - TOUCH) * (1 - (1 - clamp((t - SKIS) / (stop - SKIS))) ** 2), glide = clamp((t - LIP) / (SKIS - LIP));
  const f = clamp((t - LIP) / (CRASH - LIP)), roll = ss(t, CRASH, BURST), walk = ss(t, HOME, INSIDE);
  // up he goes, a moment of hope, and then straight down
  const u = t < LIP ? run : t < CRASH ? THUD * (1 - (1 - f) ** 2) : THUD + (FENCE - THUD) * roll + (SHED[0] - FENCE) * walk;
  return { t, u, v: SHED[1] * walk, ski, glide, rise: Math.sin(Math.min(1, f / .5) * Math.PI / 2), fall: clamp((f - .52) / .48) ** 2, ball: t >= CRASH && t < BURST ? .4 + 1.15 * roll : 0, walk };
}

// ---------------------------------------------------------------- the T-bar: he does not let go in time
export const LIFT_A: EN = [7003, -334], LIFT_B: EN = [7192, -42], WHEEL = 1.5, BARS = 30, PACE = 2.2;
export const LIFT_LENGTH = Math.hypot(LIFT_B[0] - LIFT_A[0], LIFT_B[1] - LIFT_A[1]), LIFT_D: EN = [(LIFT_B[0] - LIFT_A[0]) / LIFT_LENGTH, (LIFT_B[1] - LIFT_A[1]) / LIFT_LENGTH], ROPE = 2 * LIFT_LENGTH + 2 * Math.PI * WHEEL;
/** Point s metres along the rope from the bottom: up on the right-hand side, round the wheel at the top and down on the left. along: metres from the bottom station; a: how far round the top wheel, 0 to 1. */
export function rope(s: number) {
  s = wrap(s, ROPE); const L = LIFT_LENGTH, h = Math.PI * WHEEL, [x, n] = LIFT_D, at = (along: number, side: number, up: number) => ({ p: [LIFT_A[0] + x * along - n * side, LIFT_A[1] + n * along + x * side] as EN, along, side, up });
  if (s < L) return at(s, -WHEEL, 1); if (s < L + h) { const a = (s - L) / WHEEL; return at(L + Math.sin(a) * WHEEL, -Math.cos(a) * WHEEL, Math.cos(a)); }
  if (s < 2 * L + h) return at(2 * L + h - s, WHEEL, -1); const a = (s - 2 * L - h) / WHEEL; return at(-Math.sin(a) * WHEEL, Math.cos(a) * WHEEL, -Math.cos(a));
}
/** One loop is three bars, so the bar he is stuck on is always one of the lift's own. */
export const HOOK = 3 * ROPE / BARS / PACE, FROM = LIFT_LENGTH - 26, HOIST = 26 / PACE, RIP = HOIST + (Math.PI * WHEEL + 18) / PACE, THUMP = RIP + .6, UPRIGHT = RIP + 2.6, GONE = HOOK - .3;
export const HUT_TOP = LIFT_LENGTH + 6;
export function hook(time: number) {
  const t = wrap(time, HOOK), s = FROM + PACE * t, drop = rope(FROM + PACE * RIP), flee = clamp((t - UPRIGHT) / (GONE - UPRIGHT));
  return { t, bar: s, hang: ss(t, HOIST, HOIST + .8), off: t >= RIP, fall: clamp((t - RIP) / (THUMP - RIP)) ** 2, flee, along: t < RIP ? rope(s).along : drop.along + (HUT_TOP - drop.along) * flee, side: t < RIP ? rope(s).side : drop.side * (1 - ss(t, UPRIGHT, GONE)) };
}
/** Where bar k is, metres along the rope. Every third bar passes FROM when the loop starts. */
export const bar = (time: number, k: number) => wrap(FROM + PACE * time + k * ROPE / BARS, ROPE);
/** The run down for everybody else, from the lodge to the car park, west of the jumps. */
export const RUN_DOWN: EN[] = [[7196, -64], [7180, -100], [7152, -150], [7113, -200], [7086, -240], [7054, -300], [7032, -345], [6996, -390]];

// ---------------------------------------------------------------- Ringkollstua: the goat lives on the roof
/** Metres in the lodge's own frame: u across the long wing towards the car park (the ridge is at RIDGE, the eaves at 0 and EAVE), v along it. */
export const GOAT = 25, RIDGE = 6.15, EAVE = 12.3, ROW = -18, LADDER_V = -21.6, FOOT = 13.7, PILE = 18, TOPSIDE = 3.4, BUTT = 10.6, PLOP = 12, FREE = 16.4, BACK = 20.6;
export function goat(time: number) {
  const t = wrap(time, GOAT), climb = ss(t, .2, TOPSIDE), fly = clamp((t - BUTT) / (PLOP - BUTT)), home = ss(t, FREE + .8, BACK + 3.6);
  const creep: Keys = [[TOPSIDE, 11.6], [7.6, 8.7], [8.6, 8.7], [9.9, 9.5]], u = t < TOPSIDE ? FOOT + (11.6 - FOOT) * climb : t < BUTT ? keyed(creep, t) : t < PLOP ? 9.5 + (PILE - 9.5) * fly : PILE + (FOOT - PILE) * home, v = t < TOPSIDE ? LADDER_V : t < BUTT ? LADDER_V + (ROW - LADDER_V) * ss(t, TOPSIDE, 7.2) : ROW + (LADDER_V - ROW) * home;
  // it grazes, looks round, takes a run-up over the ridge and lets him have it
  const g: Keys = [[0, 7], [9.2, 7], [10, 5.4], [BUTT, 8.75], [11.2, 8.75], [14, 7]], turn: Keys = [[7.7, 0], [8.5, 1], [14.2, 1], [15.4, 0]], head: Keys = [[7.2, 1], [7.6, 0], [9.4, 0], [10, .55], [11, .55], [11.4, 0], [15.6, 0], [16.4, 1]];
  return { t, u, v, climb, fly, home, stuck: t >= PLOP && t < FREE, goat: keyed(g, t), turn: keyed(turn, t), graze: keyed(head, t) };
}
