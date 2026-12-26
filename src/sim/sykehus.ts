import { cruise, type Spot } from './pranks';
/** The helipad at Ringerike sykehus: the wind from the rotor, a hospital bed on wheels, and a very sore finger. Timing only, no rendering here.
 *  The stage has its origin in the middle of the pad, x to the east and z to the south, towards the ambulance bay. */
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ss = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = (t: number, T: number) => t - Math.floor(t / T) * T, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** One round, and what happens in it: crew at the pad, touchdown, patient out, plaster on, up on the bed, take-off, the bed runs, the bed stops, the porter is there, falls over the bed, off to the hospital, in through the door. */
export const VISIT = 65, READY = 9.5, TOUCH = 13, OUT = 17.5, MEET = 21, PLASTER = 24, UPON = 26.8, TAKEOFF = 28.5, RUNAWAY = 30, BRAKES = 44, DOWN_AGAIN = 46, PUFFED = 47, FLAT = 48.3, NEXT = 49.4, HOME = 52.5, INSIDE = 63;
/** Radius of the pad, of the bed's run, and the height the helicopter hovers at. */
export const PAD = 13, LAP = 11, LAPS = 2, HOVER = 7.5;
/** Middle of the open door of the ambulance bay and the way out of it, on the stage. */
export const DOOR: [number, number] = [-.27, 42.26], OUTWARD: [number, number] = [-.799, -.601], DEPTH = 5.5;
const BEND: [number, number] = [DOOR[0] + 14 * OUTWARD[0], DOOR[1] + 14 * OUTWARD[1]], N = 60;
/** From where the crew waits at the pad to the back of the ambulance bay. */
export const WAY = (() => {
  const p: [number, number][] = []; for (let i = 0; i <= N; i++) { const k = i / N, a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k; p.push([b * BEND[0] + c * DOOR[0], a * LAP + b * BEND[1] + c * DOOR[1]]); } p.push([DOOR[0] - DEPTH * OUTWARD[0], DOOR[1] - DEPTH * OUTWARD[1]]);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = s[s.length - 1];
  /** s below 0 runs straight on from the start, so that somebody may walk behind. */
  return { L, at(d: number): Spot { let i = 1; while (i < s.length - 1 && s[i] < d) i++; const k = (d - s[i - 1]) / (s[i] - s[i - 1]), l = s[i] - s[i - 1], dx = (p[i][0] - p[i - 1][0]) / l, dz = (p[i][1] - p[i - 1][1]) / l; return { x: p[i - 1][0] + dx * l * k, z: p[i - 1][1] + dz * l * k, dx, dz }; } };
})();
const ring = (a: number) => ({ x: LAP * Math.sin(a), z: LAP * Math.cos(a) }), angle = (x: number, z: number) => Math.atan2(x, z);
/** The helicopter: x, height, the way the nose points (0 east, pi west), how much it dips, the speed of the rotor. */
export function chopper(time: number) {
  const t = wrap(time, VISIT), away = ss(t, 40, 49), x = -170 * (1 - ss(t, 0, 9.5)) - 190 * away, y = t < 20 ? mix(52, HOVER, ss(t, 0, 9)) - HOVER * ss(t, 9.5, TOUCH) : HOVER * ss(t, TAKEOFF, 31.5) + 55 * away;
  return { t, x, y, yaw: Math.PI * ss(t, 36.5, 40), dip: -.2 * ss(t, 6, 7.5) * (1 - ss(t, 8.6, 9.8)) + .24 * ss(t, 40, 41) * (1 - ss(t, 44, 48)), rotor: 1 - .82 * ss(t, 14, 17) * (1 - ss(t, 26, 28)), seen: t < 49, open: ss(t, 16.4, 17.2) * (1 - ss(t, 26, 27)) };
}
/** The wind on the ground, 0 to 1. */
export const wind = (time: number) => { const t = wrap(time, VISIT); return ss(t, 8.6, 10.4) * (1 - ss(t, TOUCH + .6, 15.4)) + ss(t, TAKEOFF - .3, RUNAWAY) * (1 - ss(t, 41, 43.5)); };
export function rescue(time: number) {
  const t = wrap(time, VISIT), w = wind(t), out = cruise((t - .5) / (READY - .5)), home = cruise((t - HOME) / (INSIDE - HOME)), s = t < READY ? WAY.L * (1 - out) : t > HOME ? WAY.L * home : 0, on = WAY.at(s);
  // the bed: out to the pad, twice round it, and home again; it stands across the wind while it waits
  const first = Math.atan2(-WAY.at(0).dx, -WAY.at(0).dz), last = Math.atan2(WAY.at(0).dx, WAY.at(0).dz), lap = 2 * Math.PI * LAPS, a = lap * cruise((t - RUNAWAY) / (BRAKES - RUNAWAY)), run = t > RUNAWAY && t < BRAKES;
  const bed = t < READY ? { ...on, yaw: Math.atan2(-on.dx, -on.dz) } : run ? { ...ring(a), yaw: Math.PI / 2 + a } : t <= HOME ? { ...ring(0), yaw: t < 20 ? mix(first, Math.PI / 2, ss(t, READY, READY + .6)) : mix(Math.PI / 2, last, ss(t, HOME - 1.4, HOME)) } : { ...on, yaw: Math.atan2(on.dx, on.dz) };
  // the porter: behind the bed, blown out like a flag from it, after it all the way round, and at last on top of it
  const flag = t < 20 ? ss(t, 9.9, 10.8) * (1 - ss(t, 14, 14.5)) : 0, b = lap * cruise((t - RUNAWAY - .9) / (PUFFED - RUNAWAY - .9)), side = { x: 0, z: LAP + 1.15 }, behind = WAY.at(s + 1.55), chase = t > RUNAWAY && t < PUFFED, flat = t < 20 ? 0 : ss(t, FLAT - .45, FLAT);
  const go = t < READY ? 1 : 0, step = ss(t, READY - .1, READY + .5), p = go ? behind : chase ? (() => { const r = ring(b), k = 1 + 1.15 / LAP; return { x: r.x * k, z: r.z * k }; })() : side, beside = { x: mix(WAY.at(1.55).x, side.x, step), z: mix(WAY.at(1.55).z, side.z, step) };
  const feet = t >= READY && t < READY + .6 ? beside : p, porter = { x: mix(feet.x, bed.x, flat), z: mix(feet.z, bed.z, flat), flag, chase, flat, going: t < READY && out > 0, yaw: go ? Math.atan2(-behind.dx, -behind.dz) : chase ? Math.PI / 2 + b : Math.PI };
  // the doctor walks alongside, both ways
  const abreast = (d: number) => { const o = WAY.at(d); return { x: o.x + o.dz * 1.25, z: o.z - o.dx * 1.25 }; }, post = { x: 1.9, z: LAP + .5 }, close = { x: 1.15, z: LAP - 1.35 }, near = ss(t, MEET - .4, MEET + .4) * (1 - ss(t, UPON - .6, UPON + .6)), join = abreast(WAY.L * home);
  const start = abreast(s + .6), k = ss(t, READY - 1.4, READY), leave = ss(t, HOME - .8, HOME + 1), doctor = t < READY ? { x: mix(start.x, post.x, k), z: mix(start.z, post.z, k) } : t < HOME - .8 ? { x: mix(post.x, close.x, near), z: mix(post.z, close.z, near) } : { x: mix(post.x, join.x, leave), z: mix(post.z, join.z, leave) };
  // the patient: out of the helicopter, on to the bed, round with it, and home pushing it
  const walk = cruise((t - OUT) / (MEET - OUT)), up = t < 40 ? ss(t, UPON - 1, UPON) : 1 - ss(t, DOWN_AGAIN - .8, DOWN_AGAIN), stand = { x: 0, z: mix(1.7, LAP - 1.35, walk) }, grip = WAY.at(s - 1.5), turn = ss(t, HOME - 2, HOME - .2);
  const ground = t > HOME ? { x: grip.x, z: grip.z } : t > 40 ? { x: mix(0, WAY.at(-1.5).x, turn), z: mix(LAP - 1.35, WAY.at(-1.5).z, turn) } : stand, patient = { x: mix(ground.x, bed.x, up), z: mix(ground.z, bed.z, up), up, walking: (t > OUT && t < MEET) || (t > HOME && t < INSIDE), pushes: ss(t, HOME - .7, HOME), here: t >= OUT && t < VISIT - .8, yaw: t > HOME - 2 ? mix(0, bed.yaw, turn) : 0 };
  return { t, wind: w, s, bed, porter, doctor, patient, running: run, inside: s > WAY.L - .4, plaster: t >= PLASTER && t < VISIT - .8, laps: a / 2 / Math.PI, lies: up, angle: angle(bed.x, bed.z) };
}
