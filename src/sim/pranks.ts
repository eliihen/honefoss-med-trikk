import { keyed, type Keys } from './gags';
/** What goes wrong at Riddergården, the schools, USN, Klækken, Follum and Eggemoen. Timing only, no rendering here.
 *  Every scene is a loop on a stage of its own: metres, x to the left and z ahead as seen by someone facing the way the stage points, y up. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = (t: number, T: number) => t - Math.floor(t / T) * T, mix = (a: number, b: number, k: number) => a + (b - a) * k, G = 9.81;
/** 0 to 1 at an even pace, with a soft start and stop. */
export const cruise = (x: number, e = .15) => { x = clamp(x); const v = 1 / (1 - e); return x < e ? v * x * x / (2 * e) : x > 1 - e ? 1 - v * (1 - x) ** 2 / (2 * e) : v * (x - e / 2); };
export interface Spot { x: number; z: number; /** the way ahead */ dx: number; dz: number }
/** An oval that starts and ends at the origin, heading for +x, measured in metres along it. */
export function oval(rx: number, rz: number) {
  const N = 240, s = [0], p = (a: number): [number, number] => [rx * Math.sin(a), rz * (1 - Math.cos(a))]; for (let i = 1; i <= N; i++) { const a = p((i - 1) / N * 2 * Math.PI), b = p(i / N * 2 * Math.PI); s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = s[N]; return { L, at(d: number): Spot { d = wrap(d, L); let i = 1; while (i < N && s[i] < d) i++; const a = (i - 1 + (d - s[i - 1]) / (s[i] - s[i - 1])) / N * 2 * Math.PI, [x, z] = p(a), u = rx * Math.cos(a), w = rz * Math.sin(a), l = Math.hypot(u, w); return { x, z, dx: u / l, dz: w / l }; } };
}

// ---------------------------------------------------------------- Riddergården: the guide leans on the armour, and the armour wants its helmet back
export const ARMOUR = 38, LEANS = 3.6, CLANG = 6.4, HELMET = 7.1, RISEN = 11.6, FLEE = 12.6, CAUGHT = 28.4, CROWNED = 30.2, COURT = oval(4.2, 9), GUIDE_X = .95;
export function armour(time: number) {
  const t = wrap(time, ARMOUR), run = COURT.L * 2, from = COURT.L * .022, g = cruise((t - FLEE) / (CAUGHT - .6 - FLEE)), a = cruise((t - FLEE - .7) / (CAUGHT - FLEE - .7));
  return { t, guide: t < FLEE ? null : COURT.at(from + run * g), suit: COURT.at(run * a), running: t > FLEE && t < CAUGHT, lean: ss(t, LEANS, LEANS + 1) * (1 - ss(t, CLANG, CLANG + .2)), sprawl: ss(t, CLANG, CLANG + .45) * (1 - ss(t, 9, 10.6)),
    /** 1: every piece in its place; 0: a heap on the ground */ whole: t < CLANG ? 1 : 1 - ss(t, CLANG, CLANG + .55) + ss(t, 10.2, RISEN), helmet: t < HELMET ? 0 : t < CAUGHT ? 1 : 1 - ss(t, CAUGHT, CROWNED - .5) };
}

// ---------------------------------------------------------------- Hønefoss videregående: the car drives off with the mechanic under the bonnet
export const GARAGE = 30, HONK = 3.2, SHUT = 3.5, IGNITE = 5, HALT = 18.5, HOOD = 19.8, SOOT = 20.6, WIPED = 27, YARD = oval(13, 6.5), JOG = oval(6, 2.6);
export function garage(time: number) {
  const t = wrap(time, GARAGE), k = cruise((t - IGNITE) / (HALT - IGNITE)), bonnet = 1 - ss(t, SHUT - .2, SHUT) + ss(t, HOOD - .25, HOOD + .15);
  return { t, k, car: YARD.at(YARD.L * k), teacher: JOG.at(JOG.L * cruise((t - IGNITE - .8) / (HALT - IGNITE - .8))), driving: t > IGNITE && t < HALT, bonnet, dive: ss(t, 0, .9) * (1 - ss(t, SOOT - .3, SOOT + .5)), soot: t >= HOOD && t < WIPED };
}

// ---------------------------------------------------------------- USN: caps in the air, and one of them comes back like a boomerang
export const GRADS = 24, TOSS = 3.4, CATCH = 5.6, PASS = 6.6, TURN = 2.4, PLONK = PASS + 2 * TURN, RISE = 17, RETURN = 18.8, THROWER = 4, ORBIT = 3.4;
/** Where graduate i stands: two rows in front of the lectern at the origin. */
export const graduate = (i: number): [number, number] => [(i % 3 - 1) * 1.5 + (i > 2 ? .5 : 0), 4.6 + Math.floor(i / 3) * 1.3];
export function grads(time: number) {
  const t = wrap(time, GRADS), up = clamp((t - TOSS) / (CATCH - TOSS)), air = 4 * up * (1 - up);
  // the last cap: up, out behind the rector, twice past an empty space above the lectern, and home on the third try
  const a = Math.PI * 2 * (t - PASS) / TURN, circle = [Math.sin(a) * ORBIT, 1.62 + .12 * Math.sin(a * .5) ** 2, -ORBIT + Math.cos(a) * ORBIT], join = ss(t, TOSS + .7, PASS - .5), [gx, gz] = graduate(THROWER), rise = clamp((t - TOSS) / 1.6), toss = [gx, 1.86 + 3.6 * Math.sin(rise * Math.PI / 2), gz], hit = clamp((t - PLONK) / 1);
  const cap = t < TOSS ? [gx, 1.86, gz] : t < PLONK ? toss.map((v, i) => mix(v, circle[i], join)) : [.25 * hit, 1.62 + 2.4 * hit - 4 * hit * hit, -.1 - .9 * hit];
  const duck = [PASS, PASS + TURN].reduce((m, c) => Math.max(m, ss(t, c - .5, c - .2) * (1 - ss(t, c + .2, c + .55))), 0), gloat = ss(t, PASS + TURN + .7, PASS + TURN + 1) * (1 - ss(t, PLONK - .02, PLONK + .02));
  return { t, air, cap: cap as [number, number, number], spin: t > TOSS && t < PLONK + 1 ? t * 13 : 0, duck, gloat, down: ss(t, PLONK, PLONK + .5) * (1 - ss(t, RISE, RISE + 1.3)), fetch: ss(t, RETURN, RETURN + 1.6) - ss(t, RETURN + 2.1, GRADS - .5), back: t >= RETURN + 1.8 };
}

// ---------------------------------------------------------------- Benterud skole: the teacher on the nest swing goes all the way round, and into the hoop
export const SWING = 32, ROPE = 2.3, PIVOT = 3, SWAY = 2.6, FIRST = 1.2, OVER = FIRST + 5 * SWAY, LET_GO = .9, HOOP: [number, number] = [9, 3.05], SPIN = 4.6, OFF = OVER + (4 * Math.PI + LET_GO) / SPIN, FLIGHT = 1.35, SWISH = OFF + FLIGHT, DROPS = SWISH + 5, LANDED = DROPS + Math.sqrt(2 * HOOP[1] / G), WALK = LANDED + 2.6;
export function swing(time: number) {
  const t = wrap(time, SWING), w = 2 * Math.PI / SWAY, size = .12 + 1.75 * clamp((t - FIRST) / (OVER - FIRST)) ** 1.2, tau = t - OFF, home = ss(t, WALK, SWING - 1.2);
  // out of the last swing and twice round the bar; after he has left, the seat calms down
  const seat = t < FIRST ? 0 : t < OVER ? size * Math.sin(w * (t - FIRST)) * ss(t, FIRST, FIRST + 1) : t < OFF ? (t - OVER) * SPIN : LET_GO * Math.exp(-.3 * tau) * Math.cos(w * tau), a: [number, number] = [ROPE * Math.sin(LET_GO), PIVOT - ROPE * Math.cos(LET_GO)], f = clamp(tau / FLIGHT), vy = (HOOP[1] - a[1]) / FLIGHT + G * FLIGHT / 2;
  const z = t < OFF ? ROPE * Math.sin(seat) : t < SWISH ? mix(a[0], HOOP[0], f) : t < WALK ? HOOP[0] : mix(HOOP[0], 0, home), y = t < OFF ? PIVOT - ROPE * Math.cos(seat) : t < SWISH ? a[1] + vy * f * FLIGHT - G / 2 * (f * FLIGHT) ** 2 : t < DROPS ? HOOP[1] : t < LANDED ? HOOP[1] - G / 2 * (t - DROPS) ** 2 : (PIVOT - ROPE) * ss(t, SWING - 1.1, SWING - .1);
  return { t, seat, z, y: Math.max(0, y), on: t < OFF, fly: t >= OFF && t < SWISH ? f : 0, stuck: t >= SWISH && t < DROPS, sit: t >= LANDED && t < WALK ? 1 - ss(t, WALK - 1, WALK) : 0, home };
}

// ---------------------------------------------------------------- Helgerud skole: the pupil stands on the caretaker's hose
export const HOSE = 27, STEP = 3.4, PEER = 7, FREE = 9.6, BLAST = 10.3, RIDE = 11, TAP = 19, SPLAT = 19.8, DRIP = 22.4, TAP_X = -7.5, FOOT_X = -3.6;
export function hose(time: number) {
  const t = wrap(time, HOSE), ride = ss(t, RIDE, RIDE + .8) * (1 - ss(t, TAP - .2, TAP)), w = t - BLAST, up = ss(t, BLAST, RIDE + .3), fall = clamp((t - TAP) / (SPLAT - TAP)), high = 2 + .9 * Math.sin(w * 1.9) + .35 * Math.sin(w * 4.7), home = ss(t, DRIP, HOSE - .6), far = ss(t, RIDE, RIDE + 1.2) * (1 - home);
  const Q = Math.min(t, TAP) - RIDE, x = far * 2.6 * Math.sin(Q * 1.35), z = far * (1.4 + 1.7 * Math.sin(Q * 2.1 + .6)), lift = up * Math.max(.2, high);
  return { t, x, z, y: t < BLAST ? 0 : t < TAP ? lift : lift0() * (1 - fall * fall), ride, flat: ss(t, SPLAT - .15, SPLAT) * (1 - ss(t, DRIP - 1, DRIP)), home,
    /** water from the nozzle, 0 to 1 */ jet: t < STEP ? 1 : t < BLAST ? 0 : t < TAP ? 2.2 : t > HOSE - .6 ? ss(t, HOSE - .6, HOSE - .1) : 0, bulge: t < STEP ? 0 : t < FREE ? ss(t, STEP, FREE) : t < BLAST ? 1 : 0, at: mix(FOOT_X - .45, -.3, clamp((t - FREE) / (BLAST - FREE))), foot: ss(t, STEP - .3, STEP) * (1 - ss(t, FREE - .15, FREE)), peer: ss(t, PEER, PEER + .7) * (1 - ss(t, BLAST, BLAST + .1)), tap: ss(t, 12, 17.5) - ss(t, TAP + 3, HOSE - .8) };
  function lift0() { const q = TAP - BLAST; return Math.max(.2, 2 + .9 * Math.sin(q * 1.9) + .35 * Math.sin(q * 4.7)); }
}

// ---------------------------------------------------------------- Klækken: one porter, nine pieces of luggage
export const LUGGAGE = 30, SET_OFF = 1.4, TRIP = 12.4, FACE_DOWN = 13, RAIN = 13.9, PLING = 17.2, TIP = 19.2, CARRY = 21.4, STEPS = 11.5;
/** Width, height and depth of each piece, from the bottom of the pile. The last one is the hatbox. */
export const BAGS: [number, number, number][] = [[1, .34, .56], [.92, .3, .52], [.8, .36, .5], [.86, .24, .46], [.66, .3, .42], [.72, .22, .4], [.52, .28, .34], [.42, .2, .3], [.34, .22, .34]];
const FOOTING = BAGS.map((_, i) => BAGS.slice(0, i).reduce((s, b) => s + b[1], 0)), landing = (i: number) => RAIN + i * .28;
export function porter(time: number) {
  const t = wrap(time, LUGGAGE), go = cruise((t - SET_OFF) / (TRIP - SET_OFF)), home = cruise((t - CARRY) / (LUGGAGE - 1.2 - CARRY)), z = STEPS * go * (1 - home), wild = ss(t, 4, TRIP);
  return { t, z, x: Math.sin(z * .9) * .75 * Math.sin(clamp(z / STEPS) * Math.PI), wild, home, walking: (t > SET_OFF && t < TRIP) || (t > CARRY && t < LUGGAGE - 1.2), down: ss(t, TRIP, FACE_DOWN) * (1 - ss(t, TIP + .8, CARRY)), hold: t < TRIP ? 1 : ss(t, LUGGAGE - 1, LUGGAGE - .1) };
}
/** Middle of the underside of piece i, and how far it tips. */
export function bag(time: number, i: number) {
  const o = porter(time), { t, x, z } = o, h = FOOTING[i], k = (h + .1) / 2.4, T0 = Math.min(t, TRIP), on = t < landing(i) ? 1 : 0, sway = (Math.sin(T0 * 2.6) * .55 + Math.sin(T0 * 4.3) * .2) * o.wild * k * k * on, arms = { x: x + sway * 1.3, y: .86 + h, z: z + .5 + .5 * k * k * o.wild * Math.sin(T0 * 1.9) * on }, head = { x, y: mix(.42, 1.76, 1 - o.down) + h, z: z + mix(.75, 0, 1 - o.down) }, land = landing(i);
  if (t < TRIP) return { ...arms, tip: -sway * .5, air: false };
  if (t >= land) { const k = o.hold; return { x: mix(head.x, arms.x, k), y: mix(head.y, arms.y, k), z: mix(head.z, arms.z, k), tip: 0, air: false }; }
  // up out of his arms, all over the sky, and down on top of him in the same order
  const f = (t - TRIP) / (land - TRIP), T = land - TRIP, y0 = arms.y, vy = (head.y - y0) / T + G * .45 * T / 2, s = f * T, out = Math.sin(f * Math.PI) * (.7 + .25 * (i % 4)), a = i * 2.4; return { x: mix(arms.x, head.x, f) + Math.cos(a) * out, y: y0 + vy * s - G * .45 / 2 * s * s, z: mix(arms.z, head.z, f) + Math.sin(a) * out * .8, tip: f * Math.PI * 2 * (i % 2 ? 1 : -1), air: true };
}

// ---------------------------------------------------------------- Follum: a roll of paper gets away
export const PAPER = 46, ROLL = 1.15, LOOSE = 3, OVERTAKE = 7.2, STOP = 12.8, PEEL = 14, PUMP = 18.4, POFF = 22.4, SHOVE = 25, FAR = 32, STAND_AT = 22;
export function paper(time: number) {
  const t = wrap(time, PAPER), first = 1.6 * ss(t, 0, LOOSE), hit = 1 - ((STOP - Math.min(t, STOP)) / (STOP - LOOSE)) ** 1.6, back = cruise((t - SHOVE) / (PAPER - 1.8 - SHOVE), .1);
  // evenly at first, then on by its own weight until it meets the stack at the far end
  const z = t < LOOSE ? first : (first + (FAR - first) * hit) * (1 - back), push = { x: 0, z: z - ROLL - .42 }, race = ss(t, LOOSE, OVERTAKE), at = squashAt(), over = t >= at.t && t < PEEL;
  const puff: Keys = [[PUMP, .05], [PUMP + .5, .05], [PUMP + .8, .3], [PUMP + 1.5, .3], [PUMP + 1.8, .65], [PUMP + 2.5, .65], [PUMP + 2.8, 1.2], [PUMP + 3.4, 1.2], [POFF, 2.3], [POFF + .3, 1]];
  return { t, z, back, race, over, /** how far the roll has turned since it caught him */ turn: over ? (z - at.z) / ROLL : 0, thick: t < at.t ? 1 : t < PUMP ? .05 : keyed(puff, t), man: t < LOOSE ? push : t < at.t ? { x: 2 * Math.sin(race * Math.PI), z: mix(1.6 - ROLL - .42, STAND_AT, race) } : t < PEEL ? null : t < SHOVE - 1.6 ? { x: 0, z: FAR - 3 } : t < SHOVE ? { x: 1.9 * Math.sin(ss(t, SHOVE - 1.6, SHOVE) * Math.PI), z: mix(FAR - 3, FAR + ROLL + .42, ss(t, SHOVE - 1.6, SHOVE)) } : { x: 1.9 * Math.sin(ss(t, PAPER - 1.7, PAPER - .1) * Math.PI), z: z + (ROLL + .42) * (1 - 2 * ss(t, PAPER - 1.7, PAPER - .1)) }, pump: t > PUMP && t < POFF };
}
let squash: { t: number; z: number } | null = null;
/** The moment the roll reaches him. */
export function squashAt() { if (squash) return squash; const roll = (t: number) => 1.6 + (FAR - 1.6) * (1 - ((STOP - t) / (STOP - LOOSE)) ** 1.6); let a = LOOSE, b = STOP; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (roll(m) < STAND_AT - .25) a = m; else b = m; } return squash = { t: a, z: roll(a) }; }

// ---------------------------------------------------------------- Eggemoen: the pilot swings the propeller, and the plane goes without the pilot
export const FLY = 60, COUGH = 5, ROLLS = 6, GRAB = 13, STILL = 50.5, RADIUS = 45, TAIL = -4.9, FALLEN: [number, number] = [2.7, 3.4], CRANK: [number, number] = [.55, 3.1];
/** Metres a second at given moments, straight lines between. */
const PACE: Keys = [[ROLLS, 0], [8, 4.4], [GRAB, 5.4], [19, 32], [44.5, 32], [STILL, 0]];
const flown = (t: number) => { let s = 0; for (let i = 0; i + 1 < PACE.length; i++) { const [a, u] = PACE[i], [b, v] = PACE[i + 1]; if (t <= a) break; const q = Math.min(t, b) - a; s += u * q + (v - u) / (b - a) * q * q / 2; } return s; };
export const CIRCUIT = flown(STILL), STRAIGHT = (CIRCUIT - 2 * Math.PI * RADIUS) / 2, AHEAD = 270;
/** Point s metres round the circuit: along the runway, left, back, and left again on to it. */
export function circuit(s: number): Spot & { turning: number } {
  s = wrap(s, CIRCUIT); const h = Math.PI * RADIUS; if (s < AHEAD) return { x: 0, z: s, dx: 0, dz: 1, turning: 0 }; s -= AHEAD; if (s < h) { const a = s / RADIUS; return { x: RADIUS * (1 - Math.cos(a)), z: AHEAD + RADIUS * Math.sin(a), dx: Math.sin(a), dz: Math.cos(a), turning: Math.sin(a) }; }
  s -= h; if (s < STRAIGHT) return { x: 2 * RADIUS, z: AHEAD - s, dx: 0, dz: -1, turning: 0 }; s -= STRAIGHT; if (s < h) { const a = s / RADIUS; return { x: RADIUS * (1 + Math.cos(a)), z: AHEAD - STRAIGHT - RADIUS * Math.sin(a), dx: -Math.sin(a), dz: -Math.cos(a), turning: Math.sin(a) }; } return { x: 0, z: AHEAD - STRAIGHT + s - h, dx: 0, dz: 1, turning: 0 };
}
const height = (s: number) => 24 * ss(s, 125, 330) * (1 - ss(s, CIRCUIT - 370, CIRCUIT - 88));
export function fly(time: number) {
  const t = wrap(time, FLY), s = Math.min(CIRCUIT, flown(t)), p = t >= STILL ? circuit(0) : circuit(Math.min(s, CIRCUIT - 1e-6)), y = height(s), chase = ss(t, 8.2, GRAB), walk = ss(t, 54, FLY - .8), mid = AHEAD + Math.PI * RADIUS + STRAIGHT * .42;
  // on the way back it does a roll, just because it can
  const roll = 2 * Math.PI * ss(s, mid - 75, mid + 75), tail = flown(GRAB) + TAIL;
  return { t, s, ...p, y, pitch: Math.atan2(height(s + 4) - height(s - 4), 8), roll, held: t >= GRAB && t < 52.2, engine: t >= COUGH && t < STILL ? 1 : 0, swung: ss(t, COUGH - .1, COUGH + .5), chase, walk,
    /** on foot: before the chase ends and after the landing */ foot: t < GRAB ? { x: mix(mix(CRANK[0], FALLEN[0], ss(t, COUGH, COUGH + .5)), 0, chase), z: mix(mix(CRANK[1], FALLEN[1], ss(t, COUGH, COUGH + .5)), tail - .5, chase) } : { x: mix(0, CRANK[0], walk) + 5.6 * Math.sin(walk * Math.PI), z: mix(TAIL - .5, CRANK[1], walk) } };
}

// ---------------------------------------------------------------- The halls south of Follum: bitcoin mining, done with pickaxes
export const MINING = 44, HAMMER_A = [.8, 2.4, 4, 5.6], HAMMER_B = [1.6, 3.2, 4.8], POP = 6, CLINK = 7.1, HOIST = 10.6, SWAMPED = 17.2, CRUSHED = 17.65, CRASH = 20.2, GET_UP = 22.6, MOVED = 24.2, BILL = 27, PAID = 30.8, UNPLUG = 35.2, REPLUG = 40, RACK_Z = 1.6, COIN_Z = 7.3, SOCKET: [number, number] = [-4.6, .25];
/** The price in millions of kroner. The coin is as big as the price is high. */
const PRICE: Keys = [[0, 1], [HOIST, 1], [11.8, 1.7], [12.4, 1.45], [13.8, 2.7], [14.4, 2.4], [16.6, 5], [CRASH, 5.12], [CRASH + .9, 0], [REPLUG + .4, 0], [MINING - .3, 1]];
export const price = (t: number) => keyed(PRICE, wrap(t, MINING)), coinSize = (t: number) => Math.max(.07, .42 * price(t));
/** How far a pickaxe is swung back, 0 at the blow and 1 at the top, for the blows given. */
export const windup = (t: number, blows: number[]) => { let k = 0; for (const h of blows) k = Math.max(k, ss(t, h - .75, h - .2) * (1 - clamp((t - h + .17) / .17) ** 2)); return k; };
const along = (t: number, legs: [number, number, number][]): Spot & { going: boolean } => { let [, x, z] = legs[0], dx = 0, dz = 1, going = false; for (let i = 0; i + 1 < legs.length; i++) { const [a, X, Z] = legs[i], [b, U, W] = legs[i + 1], L = Math.hypot(U - X, W - Z); if (t < a) break; if (L < .01) continue; const k = cruise((t - a) / (b - a)); x = mix(X, U, k); z = mix(Z, W, k); dx = (U - X) / L; dz = (W - Z) / L; going = t < b; } return { x, z, dx, dz, going }; };
export function mine(time: number) {
  const t = wrap(time, MINING), r = coinSize(t), load = ss(t, 13, SWAMPED), fall = clamp((t - SWAMPED) / (CRUSHED - SWAMPED)) ** 2, hoist = ss(t, HOIST - .8, HOIST), buckle = load * .75;
  // the finder: from the rack to the coin, out into the yard with it, and back to work
  const finder = along(t, [[0, 1.72, RACK_Z], [8.4, 1.72, RACK_Z], [9.6, 0, 5], [HOIST, 0, 5], [13.4, 0, COIN_Z - .2], [37.6, 0, COIN_Z - .2], [40.8, 1.72, RACK_Z]]);
  const mate = along(t, [[0, -1.72, RACK_Z], [36.8, -1.72, RACK_Z], [38.8, -4.1, 1], [REPLUG + .4, -4.1, 1], [42.2, -1.72, RACK_Z]]);
  const collector = along(t, [[0, -15, 1.3], [22.6, -15, 1.3], [24.9, -5.4, 1.3], [26.6, -1.15, COIN_Z - .2], [32.4, -1.15, COIN_Z - .2], [34.6, -4.1, 1], [UNPLUG + .7, -4.1, 1], [38.4, -15, 1.3]]);
  // out of the rack in an arc, up over the finder's head, then backwards on top of them
  const f = clamp((t - POP) / (CLINK - POP)), hop = t < CLINK ? 1.9 * (1 - f) + 4 * 1.5 * f * (1 - f) : .32 * Math.abs(Math.sin((t - CLINK) * 6)) * Math.exp(-(t - CLINK) * 2.4), hands = 1.98 - .9 * (1 - Math.cos(buckle)), foot = t < CRUSHED ? mix(mix(hop, hands, hoist), .27, fall) : .27;
  const coin = { r, y: foot, z: t < HOIST ? mix(RACK_Z, 5, f) : t < CRUSHED ? finder.z + .06 : COIN_Z, tilt: fall * Math.PI / 2, spin: t < POP ? 0 : (1 - ss(t, POP, HOIST - .9)) * 5 * Math.PI };
  return { t, coin, finder, mate, collector, buckle, hoist, flat: t < CRUSHED ? fall : 1 - ss(t, GET_UP, GET_UP + 1.1), /** 1 while the coin is the size of a pea and between two fingers */ pea: t > MOVED - .5 && t < 38.4, power: t < UNPLUG || t >= REPLUG, bill: ss(t, BILL, BILL + 1.8) * (1 - ss(t, 31.5, 32.4)) };
}
