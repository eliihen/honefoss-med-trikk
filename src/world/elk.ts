import * as THREE from 'three';
import { frame, type P2 } from './kit';

/** A bull elk in dark bronze, after the one by Skule Waksvik on Søndre torv: the same calm stance with the head held high, but modelled freely.
 *  Built from rounded lengths. Each has rings: metres forward, height, to the side, half the width across and half the depth. Life size, before SCALE. */
type Ring = [u: number, h: number, v: number, a: number, b: number];
export const SCALE = 1.7;
const both = (r: Ring[]): Ring[][] => [1, -1].map(s => r.map(q => [q[0], q[1], q[2] * s, q[3], q[4]])), step = (r: Ring[], du: number): Ring[] => r.map(q => [q[0] + du * Math.max(0, 1 - q[1] / 1.3), q[1], q[2], q[3], q[4]]);
const FORE: Ring[] = [[.44, 1.84, .06, .01, .02], [.46, 1.7, .13, .09, .15], [.5, 1.46, .185, .125, .22], [.55, 1.12, .18, .105, .15], [.55, .88, .17, .078, .098], [.58, .72, .17, .074, .084], [.56, .45, .17, .046, .056], [.55, .17, .17, .05, .06], [.6, .08, .17, .058, .085], [.63, 0, .17, .065, .11]];
const HIND: Ring[] = [[-.72, 1.76, .08, .01, .02], [-.74, 1.64, .13, .1, .17], [-.76, 1.4, .17, .15, .28], [-.77, 1.12, .18, .12, .21], [-.86, .9, .18, .082, .125], [-1.03, .71, .18, .062, .088], [-.98, .44, .18, .046, .06], [-.93, .17, .18, .05, .06], [-.87, .08, .18, .058, .085], [-.84, 0, .18, .065, .11]];
const [foreL, foreR] = both(FORE), [hindL, hindR] = both(HIND);
/** Rounded lengths whose width lies across the animal. */
const PARTS: Ring[][] = [
  // body, with the high withers
  [[-1.16, 1.42, 0, .03, .05], [-1.1, 1.43, 0, .17, .22], [-.85, 1.44, 0, .28, .35], [-.35, 1.4, 0, .32, .37], [.1, 1.42, 0, .34, .44], [.45, 1.5, 0, .32, .52], [.75, 1.5, 0, .25, .44], [.95, 1.5, 0, .15, .28], [1.02, 1.5, 0, .04, .08]],
  // neck, head and lower jaw
  [[-.1, 1.4, 0, .02, .03], [.1, 1.46, 0, .12, .18], [.42, 1.64, 0, .2, .36], [.74, 1.83, 0, .195, .34], [1.02, 2.02, 0, .16, .24], [1.24, 2.17, 0, .14, .18], [1.36, 2.24, 0, .06, .08]],
  [[1.1, 2.26, 0, .04, .05], [1.18, 2.26, 0, .11, .12], [1.4, 2.24, 0, .14, .16], [1.6, 2.19, 0, .122, .145], [1.8, 2.15, 0, .108, .135], [1.97, 2.11, 0, .13, .165], [2.1, 2.05, 0, .125, .165], [2.19, 2, 0, .085, .11], [2.22, 1.98, 0, .02, .03]],
  [[1.45, 2.1, 0, .08, .07], [1.75, 2.01, 0, .075, .055], [1.95, 1.93, 0, .08, .05], [2.05, 1.91, 0, .025, .02]],
  // dewlap and tail
  [[1.36, 2.1, 0, .06, .1], [1.38, 1.95, 0, .05, .1], [1.39, 1.8, 0, .05, .085], [1.38, 1.7, 0, .012, .02]],
  [[-1.1, 1.62, 0, .04, .04], [-1.18, 1.52, 0, .035, .03], [-1.19, 1.42, 0, .01, .01]],
  step(foreL, .12), step(foreR, -.1), step(hindL, -.12), step(hindR, .14),
  // eyes and nostrils stand out a little
  ...both([[1.44, 2.3, .115, .01, .01], [1.49, 2.29, .12, .03, .024], [1.54, 2.28, .115, .01, .01]]), ...both([[2.08, 2.13, .085, .01, .01], [2.12, 2.11, .092, .028, .024], [2.16, 2.09, .085, .01, .01]]),
];
/** Lengths that reach out to the side: ears and antlers, with a flat palm and points. */
const REACH: Ring[][] = [
  ...both([[1.2, 2.3, .08, .04, .03], [1.14, 2.4, .17, .075, .028], [1.08, 2.5, .25, .06, .02], [1.04, 2.57, .3, .008, .008]]),
  ...both([[1.32, 2.33, .05, .045, .045], [1.3, 2.4, .2, .04, .042], [1.22, 2.44, .4, .085, .034], [1.1, 2.52, .6, .1, .03], [.98, 2.7, .77, .06, .03], [.92, 2.92, .84, .03, .024], [.9, 3.06, .85, .006, .006]]),
  ...both([[1.28, 2.41, .26, .035, .035], [1.42, 2.46, .36, .032, .03], [1.52, 2.58, .42, .024, .022], [1.55, 2.72, .43, .006, .006]]),
  ...both([[1.22, 2.45, .4, .035, .035], [1.29, 2.57, .5, .032, .03], [1.31, 2.75, .56, .022, .022], [1.3, 2.89, .57, .006, .006]]),
  ...both([[1.12, 2.52, .56, .04, .035], [1.12, 2.68, .66, .032, .03], [1.1, 2.86, .7, .022, .022], [1.08, 3, .7, .006, .006]]),
  ...both([[1.04, 2.6, .68, .035, .03], [.92, 2.66, .84, .03, .026], [.84, 2.78, .95, .018, .018], [.81, 2.88, .98, .005, .005]]),
];
/** at, d: middle and direction it faces; y: height the hooves stand on. */
export function elk(at: P2, d: P2, y: number, night: { value: number }) {
  const F = frame(at, d), pos: number[] = [], color: number[] = [], ix: number[] = [], N = 18, dark = new THREE.Color('#3b322a'), light = new THREE.Color('#77644c'), c = new THREE.Color();
  const loft = (r: Ring[], ref: THREE.Vector3) => {
    const q: number[][] = []; for (let i = 0; i + 1 < r.length; i++) { const p0 = r[i - 1] ?? r[i], p1 = r[i], p2 = r[i + 1], p3 = r[i + 2] ?? p2; for (let j = i ? 1 : 0; j <= 6; j++) { const t = j / 6; q.push(p1.map((_, k) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t))); } }
    // the third axis points to the left, which mirrors the rings: the faces below are wound to look outwards all the same
    const base = pos.length / 3, put = (u: number, h: number, v: number, up: number) => { const p = F((u - .35) * SCALE, v * SCALE, y + h * SCALE); pos.push(p[0], p[2], -p[1]); c.copy(dark).lerp(light, Math.max(0, up) * .55 + .04 * Math.sin(u * 23 + h * 17) * Math.sin(v * 31 + h * 11) + .12); color.push(c.r, c.g, c.b); };
    q.forEach((o, i) => {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), A = ref.clone().addScaledVector(T, -ref.dot(T)).normalize(), B = T.clone().cross(A);
      for (let k = 0; k < N; k++) { const f = k / N * 2 * Math.PI, x = Math.cos(f) * Math.max(o[3], .004), z = Math.sin(f) * Math.max(o[4], .004), e = 1 + .022 * Math.sin(o[0] * 19 + f * 3) * Math.sin(o[1] * 23 + f * 2); put(o[0] + (A.x * x + B.x * z) * e, o[1] + (A.y * x + B.y * z) * e, o[2] + (A.z * x + B.z * z) * e, A.y * Math.cos(f) + B.y * Math.sin(f)); }
      if (i) for (let k = 0; k < N; k++) { const m = base + (i - 1) * N + k, n = base + (i - 1) * N + (k + 1) % N; ix.push(m, m + N, n, n, m + N, n + N); }
    });
    for (const [i, flip] of [[0, true], [q.length - 1, false]] as const) { const o = q[i], m = pos.length / 3, s = base + i * N; put(o[0], o[1], o[2], 0); for (let k = 0; k < N; k++) { const n = (k + 1) % N; flip ? ix.push(m, s + k, s + n) : ix.push(m, s + n, s + k); } }
  };
  for (const r of PARTS) loft(r, new THREE.Vector3(0, 0, 1)); for (const r of REACH) loft(r, new THREE.Vector3(1, 0, 0));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: '#6b6252' });
  // floodlit from the pool at night: strongest at the feet and on what faces down
  m.onBeforeCompile = s => { s.uniforms.uNight = night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp,vLow;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvUp=position.y-${y.toFixed(2)}; vLow=.62-.38*normal.y;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp,vLow; uniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.62)*uNight*vLow*mix(1.25,.6,clamp(vUp/5.,0.,1.));'); };
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
