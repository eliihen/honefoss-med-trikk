import { expect, test } from 'vitest'; import * as THREE from 'three'; import { net } from './load'; import { Sim } from '../src/sim/sim'; import { defaultPlan, type Plan } from '../src/sim/timetable'; import { TRAM_LEN } from '../src/sim/network';
import { OPENING, openingS, toCrossing } from '../src/sim/opening'; import { HOUSES, rise, TIPPEN_LATER, TIPPEN_TURN, within } from '../src/sim/tippen';

/** The camera as the rig sets it for the opening, for a window of the given shape (16:9 framing kept, the rest cropped). */
function camera(aspect: number, turn = 0) {
  const O = { ...OPENING, bearing: OPENING.bearing + turn }, [x, y, z] = O.at, d = (y - O.ground) / Math.sin(O.down), t = Math.tan(O.hfov / 2);
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.min(t * 9 / 16, t / aspect)) * 180 / Math.PI, aspect, .3, 16000); cam.position.set(x, y, z);
  cam.lookAt(x + Math.sin(O.bearing) * Math.cos(O.down) * d, O.ground, z - Math.cos(O.bearing) * Math.cos(O.down) * d); cam.updateMatrixWorld(); return cam;
}

const inShot = (s: Sim, aspect: number, free = (_x: number, _y: number, _z: number) => true, turn = 0) => { const cam = camera(aspect, turn), o = { x: 0, y: 0, z: 0 }; let seen = 0;
  for (const t of s.trams) for (let u = 0; u <= TRAM_LEN; u += TRAM_LEN / 8) { t.path.at(t.s - u, o); const v = new THREE.Vector3(o.x, o.y + 1.8, o.z).project(cam); if (Math.abs(v.x) < .95 && Math.abs(v.y) < .9 && v.z < 1 && free(o.x, o.y + 1.8, o.z)) seen++; } return seen; };
const opened = (phase: number, plan: Plan, match = false) => { const s = new Sim(net(), plan); s.matchDay = match; s.reset(OPENING.hour * 3600, phase); const it = toCrossing(s, openingS(s.net)); let r = it.next(); while (!r.done) r = it.next(); expect(r.value, 'a tram is on the bridge').toBe(true); return s; };
const check = (s: Sim) => { for (let k = 0; k < 2; k++, s.step(1), s.step(1), s.step(1)) for (const aspect of [16 / 9, 4 / 3, 375 / 812])   // the first frame, and three seconds on
  expect(inShot(s, aspect), `tram body in frame at aspect ${aspect.toFixed(2)}, ${k * 3} s in`).toBeGreaterThanOrEqual(4); };

// A must: whoever opens the site sees a tram in the first picture, on a wide screen and on a phone held upright
for (const phase of [1, 2, 3, 4]) {
  for (const match of [false, true]) test(`phase ${phase}${match ? ' on match day' : ''}: a tram is in the opening shot`, () => check(opened(phase, defaultPlan(), match)), 60000);
  // the timetable is the visitor's own and is remembered, so the blue line may be rare or gone the next time
  for (const every of [30, 45, 60, 0]) test(`phase ${phase}, own timetable, blue ${every ? `every ${every} min` : 'off'}: a tram is in the opening shot`, () => { const p = defaultPlan(); p.B = { on: every > 0, every: [every || 7.5, every || 15] }; check(opened(phase, p)); }, 60000);
  test(`phase ${phase}: the extra tram drives to the end of the line and leaves`, () => {
    const p = defaultPlan(); p.B.on = false; const s = opened(phase, p), x = s.trams.find(t => t.path.id === 'BN')!; let end = false;
    for (let i = 0; i < 3600 && s.trams.includes(x); i++) { s.step(.5); end ||= x.idleAt === 'alme' && x.state === 'idle'; } expect(end).toBe(true); expect(s.trams.includes(x)).toBe(false);
  }, 60000);
}

// The proposal for Tippen (its own checkbox) puts houses in front of the near end of the bridge, so the tram must have come further when it is shown
for (const phase of [1, 2, 3, 4]) for (const every of [7.5, 60, 0]) for (const match of every === 7.5 ? [false, true] : [false]) test(`phase ${phase} with Tippen, blue ${every ? `every ${every} min` : 'off'}${match ? ', match day' : ''}: the houses do not hide the tram`, () => {
  const plan = defaultPlan(); if (every !== 7.5) plan.B = { on: every > 0, every: [every || 7.5, every || 15] };
  const s = new Sim(net(), plan); s.matchDay = match; s.reset(OPENING.hour * 3600, phase); const it = toCrossing(s, openingS(s.net) + TIPPEN_LATER); let r = it.next(); while (!r.done) r = it.next(); expect(r.value).toBe(true);
  const free = (x: number, y: number, z: number) => { const [a, b, c] = OPENING.at; for (let k = 0; k < 600; k++) { const t = k / 600, e = a + (x - a) * t, n = -(c + (z - c) * t), h = b + (y - b) * t; if (HOUSES.some(o => h < o.z + o.eave + rise(o) && within(o.ring, e, n))) return false; } return true; };
  for (let k = 0; k < 2; k++, s.step(1), s.step(1), s.step(1)) for (const aspect of [16 / 9, 4 / 3, 375 / 812]) expect(inShot(s, aspect, free, TIPPEN_TURN), `tram body in sight at aspect ${aspect.toFixed(2)}, ${k * 3} s in`).toBeGreaterThanOrEqual(4);
}, 60000);
