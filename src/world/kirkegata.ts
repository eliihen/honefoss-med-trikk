import * as THREE from 'three';
import * as S from '../sim/kirkegata';
import { frame, type Kit, type P2, type P3 } from './kit';
import { Foliage, leafMaterial } from './plants';
import { bench, lamp, pave } from './torv';

const KERB = '#a9a59b', RIM = '#9b9993';
/** Kirkegata torg, from phase 1, after the municipality's sketch. Paving, materials, plants and lamps are ours. Returns where lamps shine. */
export function buildKirkegata(K: Kit, h: (x: number, n: number) => number, time: { value: number }, amb: { value: number }, noise: THREE.Texture): P3[] {
  const at = (up: number) => (x: number, n: number) => h(x, n) + S.LIFT + up, y = (p: P2, up = 0) => at(up)(...p), leaf = new Foliage(), lamps: P3[] = [], top = S.rim(h);
  pave(K, S.TORG, S.RIM, at(0), '#bcb6aa', 'cobbles'); skirt(K, S.TORG, at(0), .5, KERB);
  // gravel, beds and the strip of grasses, each inside a low edge of stone
  for (const p of S.GRAVEL) pave(K, p, null, at(.02), '#b9b09c');
  for (const p of S.BEDS) { bed(K, p, at(S.BED), '#4b4a30'); fill(p, .62, (x, n, i) => leaf.bush(x, y([x, n], S.BED), -n, .36, .5 + .12 * Math.sin(i * 2.3), i % 7 === 0 ? '#b98bb8' : i % 5 === 0 ? '#e5dfe0' : ['#4f7440', '#5d8148', '#456a3d'][i % 3], .9)); }
  for (const p of S.STRIPS) { bed(K, p, at(S.BED), '#55512f'); fill(p, .6, (x, n, i) => leaf.bush(x, y([x, n], S.BED), -n, .32, .42 + .14 * Math.sin(i * 1.7), ['#a3ab58', '#8f9d4c', '#b6b26a'][i % 3], .8)); }
  S.NEW_TREES.forEach((p, i) => leaf.tree(p[0], y(p), -p[1], 5.9 + .5 * Math.sin(i * 2.7), 1.8, 620, { leaf: i % 2 ? '#8fa84e' : '#84a04a', low: .36, card: .34 }));
  S.OLD_TREES.forEach((p, i) => leaf.tree(p[0], y(p), -p[1], 6.6 + .5 * Math.sin(i * 1.9), 1.7, 700, { leaf: i % 2 ? '#54703a' : '#5c7a3e', low: .36, card: .36 }));
  for (const p of [...S.NEW_TREES, ...S.OLD_TREES]) if (![...S.STRIPS, ...S.GRAVEL].some(o => S.inside(...p, o))) K.bx(frame(p, S.NORTH), -.6, .6, -.6, .6, y(p) - .2, y(p) + .03, 'plain', '#6d6961');

  // the basin: a level rim of granite round water and stone
  S.RIM.forEach((a, i) => {
    const j = (i + 1) % 4, b = S.RIM[j], c = S.BASIN[i], d = S.BASIN[j], foot = Math.min(y(a), y(b)) - .6;
    K.quad('concrete', [...a, foot], [...b, foot], [...b, top], [...a, top], RIM); K.quad('concrete', [...a, top], [...b, top], [...d, top], [...c, top], '#b5b2aa'); K.quad('concrete', [...d, top - .2], [...c, top - .2], [...c, top], [...d, top], '#85837d');
  });
  const stone = top - .03, wet = top - .06; K.flat('concrete', S.STONE, stone, '#c9c6be'); { const [a, b] = S.STONE; K.quad('concrete', [...a, wet - .1], [...b, wet - .1], [...b, stone], [...a, stone], '#9b9890'); }
  for (const w of S.WAVES) { const q = new THREE.CatmullRomCurve3(w.map(p => new THREE.Vector3(p[0], p[1], stone))).getPoints(36).map(p => [p.x, p.y, p.z] as P3); K.beam(q, -.05, .05, -.02, .006, '#77746d'); }
  K.group.add(mirror(S.WATER, wet, time, amb, noise));

  for (const { at: p, d } of S.BENCHES) bench(K, frame(p, [-d[0], -d[1]]), y(p, .02), 2, '#a9683f', '#3a3c3d');
  for (const p of S.RACKS) { const F = frame(p, S.RACK_WAY), b = y(p, .02); for (const u of [-.4, .4]) K.tube(F(u, 0, b - .1), F(u, 0, b + .78), .025, '#8b9094'); K.tube(F(-.4, 0, b + .78), F(.4, 0, b + .78), .025, '#8b9094'); }
  { const { at: p, d } = S.PLINTH, F = frame(p, d), b = y(p), ring = (r: number): P2[] => Array.from({ length: 20 }, (_, i) => [p[0] + r * Math.cos(i * Math.PI / 10), p[1] + r * Math.sin(i * Math.PI / 10)]); K.bx(F, -.6, .6, -.6, .6, b - .2, b + .12, 'concrete', '#8f8d88'); K.block(ring(.5), b + .1, b + .62, 'concrete', '#c3c0b8', 'plain', '#4a3c2e'); for (let i = 0; i < 6; i++) leaf.bush(p[0] + .26 * Math.cos(i * 1.05), b + .58, -(p[1] + .26 * Math.sin(i * 1.05)), .24, .4, ['#c4568a', '#eee6ee', '#7a9048'][i % 3], 1); }

  // the accessible spaces, and the corners of the place kept free for the fire engine
  const line = (a: P2, b: P2, c = '#eceae4', w = .05) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2); K.beam(Array.from({ length: n + 1 }, (_, i) => { const p: P2 = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; return [...p, y(p)] as P3; }), -w, w, -.02, .015, c); };
  for (const p of S.SPACES) { line(p[0], p[3]); line(p[1], p[2]); line(p[0], p[1]); sign(K, p, y); }
  for (let i = 0; i < 4; i++) { const a = S.FIRE[i], b = S.FIRE[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2), k = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let j = 0; j < n; j++) line(k((j + .2) / n), k((j + .8) / n), '#d8c26a', .04); }
  for (const p of S.LAMPS) lamp(K, p, y(p), lamps);
  const m = new THREE.Mesh(leaf.geometry(), leafMaterial()); m.castShadow = m.receiveShadow = true; K.group.add(m); return lamps;
}
/** The side of a raised surface, down into the ground. */
function skirt(K: Kit, p: P2[], h: (x: number, n: number) => number, down: number, c: string) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5), q = (k: number): P2 => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; for (let k = 0; k < n; k++) { const s = q(k), e = q(k + 1); K.quad('plain', [...s, h(...s) - down], [...e, h(...e) - down], [...e, h(...e)], [...s, h(...s)], c); } });
}
function bed(K: Kit, p: P2[], h: (x: number, n: number) => number, earth: string) { pave(K, p, null, h, earth, 'plain', 1.6); skirt(K, p, h, .25, KERB); }
/** Something every few decimetres inside an outline, a little out of line. */
function fill(p: P2[], step: number, put: (x: number, n: number, i: number) => void) {
  let i = 0; const x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), n0 = Math.min(...p.map(q => q[1])), n1 = Math.max(...p.map(q => q[1]));
  for (let x = x0; x < x1; x += step) for (let n = n0; n < n1; n += step) { const a = x + .2 * Math.sin(i * 12.9), b = n + .2 * Math.sin(i * 7.3); i++; if ([[.25, 0], [-.25, 0], [0, .25], [0, -.25]].every(([u, v]) => S.inside(a + u, b + v, p))) put(a, b, i); }
}
/** The wheelchair on a blue field, painted on the ground in the middle of a space. */
function sign(K: Kit, p: P2[], y: (p: P2, up?: number) => number) {
  const c: P2 = [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / 4) as P2, d: P2 = [p[1][0] - p[0][0], p[1][1] - p[0][1]], F = frame(c, d), P = (u: number, v: number): P3 => { const q = F(u, v, 0); return [q[0], q[1], y([q[0], q[1]], .03)]; };
  K.quad('plain', P(-.7, -.7), P(.7, -.7), P(.7, .7), P(-.7, .7), '#2c5f9e'); const l = (...q: P2[]) => K.beam(q.map(a => P(...a)), -.05, .05, 0, .012, '#f2f2ee');
  l(...Array.from({ length: 12 }, (_, i): P2 => [-.05 + .33 * Math.cos(1.9 + i * .4), -.17 + .33 * Math.sin(1.9 + i * .4)])); l([-.1, .33], [-.06, -.02], [.25, -.02], [.38, -.38], [.5, -.34]); l([-.08, .16], [.18, .16]); K.tube(P(-.11, .48), [P(-.11, .48)[0], P(-.11, .48)[1], P(-.11, .48)[2] + .012], .09, '#f2f2ee');
}
/** Still water a few centimetres deep: the sky in it, stronger the lower one looks, with a faint breath of wind. */
function mirror(p: P2[], h: number, time: { value: number }, amb: { value: number }, noise: THREE.Texture) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap(q => [q[0], h, -q[1]]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: time, uAmb: amb, uN: { value: noise } }, side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec3 w; uniform float uTime,uAmb; uniform sampler2D uN; void main(){ vec2 u=w.xz; float n=texture2D(uN,u/5.3+uTime*vec2(.012,.008)).r+texture2D(uN,u.yx/2.1-uTime*.015).r-1.; vec3 v=normalize(cameraPosition-w); float f=.22+.78*pow(1.-clamp(v.y+n*.12,0.,1.),3.); vec3 c=mix(vec3(.17,.25,.27),vec3(.50,.66,.78),clamp(f+n*.10,0.,1.)); gl_FragColor=vec4(c*mix(vec3(.16,.22,.34),vec3(1.),smoothstep(.3,1.,uAmb))*uAmb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); m.name = 'vannspeil'; return m;
}
