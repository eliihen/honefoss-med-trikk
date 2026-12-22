import { expect, test } from 'vitest'; import * as THREE from 'three'; import { net } from './load'; import { Sim } from '../src/sim/sim'; import { TRAM_LEN } from '../src/sim/network';
import { OPENING, openingS, toCrossing } from '../src/sim/opening';

/** The camera as the rig sets it for the opening, for a window of the given shape (16:9 framing kept, the rest cropped). */
function camera(aspect: number) {
  const O = OPENING, [x, y, z] = O.at, d = (y - O.ground) / Math.sin(O.down), t = Math.tan(O.hfov / 2);
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.min(t * 9 / 16, t / aspect)) * 180 / Math.PI, aspect, .3, 16000); cam.position.set(x, y, z);
  cam.lookAt(x + Math.sin(O.bearing) * Math.cos(O.down) * d, O.ground, z - Math.cos(O.bearing) * Math.cos(O.down) * d); cam.updateMatrixWorld(); return cam;
}

// A must: whoever opens the site sees a tram in the first picture, on a wide screen and on a phone held upright
for (const phase of [1, 2, 3, 4]) for (const match of [false, true]) test(`phase ${phase}${match ? ' on match day' : ''}: a tram is in the opening shot`, () => {
  const s = new Sim(net()); s.matchDay = match; s.reset(OPENING.hour * 3600, phase); const sb = openingS(s.net);
  const it = toCrossing(s, sb); let r = it.next(); while (!r.done) r = it.next(); expect(r.value, 'a blue tram reaches the bridge within half an hour').toBe(true);
  for (let k = 0; k < 2; k++, s.step(1), s.step(1), s.step(1)) for (const aspect of [16 / 9, 4 / 3, 375 / 812]) {   // the first frame, and three seconds on
    const cam = camera(aspect), o = { x: 0, y: 0, z: 0 }; let seen = 0;
    for (const t of s.trams) for (let u = 0; u <= TRAM_LEN; u += TRAM_LEN / 8) { t.path.at(t.s - u, o); const v = new THREE.Vector3(o.x, o.y + 1.8, o.z).project(cam); if (Math.abs(v.x) < .95 && Math.abs(v.y) < .9 && v.z < 1) seen++; }
    expect(seen, `tram body in frame at aspect ${aspect.toFixed(2)}, ${k * 3} s in`).toBeGreaterThanOrEqual(4);
  }
});
