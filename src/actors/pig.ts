import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chase, CHASE, DIVE, DOWN, manAt, pigAt, UP } from '../sim/pig'; import { Bodies, cyl, stand, tone } from './figure';
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PINK = '#eba9a0', SNOUT = '#d98880', HOOF = '#6b4a42';
const ball = (r: number, c: string, sx: number, sy: number, sz: number, x: number, y: number, z: number) => tone(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), c);
/** The escaped pig and the man from the factory, in the scene's own coordinates. */
export class PigChase {
  group = new THREE.Group(); private time = 3; private stride = 0; private trot = 0; private face = [0, 0]; private men: Bodies; private pig = new THREE.Group(); private legs: THREE.Mesh[] = []; private head: THREE.Mesh; private hat: THREE.Mesh; private pos = [new THREE.Vector3(), new THREE.Vector3()]; private old = [new THREE.Vector3(NaN), new THREE.Vector3(NaN)];
  /** place: from the factory's frame to the scene, standing on the ground. */
  constructor(private place: (u: number, v: number, out: THREE.Vector3) => THREE.Vector3) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = (g: THREE.BufferGeometry, to: THREE.Object3D) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
    // z is forwards; the trunk hangs between legs hinged .34 m above the ground
    const tail = Array.from({ length: 9 }, (_, i) => ball(.018, PINK, 1, 1, 1, Math.cos(i * 1.1) * .035, .56 + Math.sin(i * 1.1) * .035, -.6 - i * .013));
    mesh(mergeGeometries([ball(.25, PINK, .92, .96, 1.75, 0, .47, -.12), ball(.23, PINK, .95, 1, 1.1, 0, .49, .22), ball(.235, PINK, 1, 1, 1, 0, .48, -.36), ...tail]), this.pig);
    this.head = mesh(mergeGeometries([ball(.17, PINK, .95, 1, 1.15, 0, 0, .08), tone(new THREE.CylinderGeometry(.07, .095, .17, 12).rotateX(Math.PI / 2).translate(0, -.04, .29), PINK), tone(new THREE.CylinderGeometry(.074, .074, .025, 12).rotateX(Math.PI / 2).translate(0, -.04, .38), SNOUT), ...[-1, 1].flatMap(s => [ball(.014, '#5a2f2b', 1, 1.3, .6, s * .028, -.04, .39), ball(.02, '#1a1414', 1, 1, 1, s * .1, .06, .215), tone(new THREE.ConeGeometry(.075, .17, 6).scale(1, 1, .35).rotateX(.75).rotateZ(-s * .45).translate(s * .1, .17, .06), SNOUT)])]), this.pig); this.head.position.set(0, .56, .46);
    for (const [x, z] of [[-.13, .27], [.13, .27], [-.13, -.38], [.13, -.38]]) { const m = mesh(mergeGeometries([tone(new THREE.CylinderGeometry(.075, .045, .28, 8).translate(0, -.13, 0), PINK), tone(new THREE.CylinderGeometry(.045, .05, .07, 8).translate(0, -.3, 0), HOOF)]), this.pig); m.position.set(x, .335, z); this.legs.push(m); }
    this.men = new Bodies(mat, 1); this.men.dress(0, { shirt: '#f4f5f3', shorts: '#eef0ee', socks: '#eef0ee', skin: '#ecc3a5', hair: '#6b4a2e', track: true });
    // white apron, and a cap in the factory's green
    const apron = mergeGeometries([tone(new THREE.CylinderGeometry(.215, .25, .72, 10, 1, true, -1.15, 2.3).scale(1, 1, .74).translate(0, .02, 0), '#dfe5e2'), cyl(.207, .207, .035, .12, .74, 12)]); this.hat = mesh(mergeGeometries([apron, tone(new THREE.CylinderGeometry(.118, .122, .09, 12).translate(0, .87, -.005), '#17693a'), tone(new THREE.BoxGeometry(.17, .015, .12).translate(0, .832, .145), '#17693a')]), this.group); this.hat.matrixAutoUpdate = false;
    this.group.add(this.pig, this.men.group); this.advance(0);
  }
  private turn(k: number, dt: number, extra = 0) { const p = this.pos[k], o = this.old[k], dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), first = Number.isNaN(o.x); if (d > .004) { let a = Math.atan2(dx, dz) + extra - this.face[k]; a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI; this.face[k] += a * (first ? 1 : Math.min(1, dt * 11)); } o.copy(p); return first ? 0 : d; }
  private advance(dt: number) {
    this.time += dt; const { t } = chase(this.time), [m, p] = this.pos; this.place(...manAt(this.time), m); this.place(...pigAt(this.time), p); const dm = this.turn(0, dt), dp = this.turn(1, dt), vm = dt > 0 ? Math.min(6, dm / dt) : 0, vp = dt > 0 ? Math.min(8, dp / dt) : 0;
    // the man: arms stretched out as he closes in, a dive, flat on his front, and up again shaking his fist
    this.stride += dm * 2.2; const o = stand(), a = Math.min(1.1, vm / 5), s = Math.sin(this.stride), c = Math.cos(this.stride), near = ss(t, 6.5, 9), fly = ss(t, DIVE, DIVE + .45), lie = 1 - ss(t, UP, CHASE), down = fly * lie, w = 1 - down;
    o.leg = [s * a * w, -s * a * w]; o.knee = [(.06 + Math.max(0, c) * 1.5 * a) * w, (.06 + Math.max(0, -c) * 1.5 * a) * w]; o.arm = [mix(-s * .9 * a, 1.25 + .15 * s, near), mix(s * .9 * a, 1.25 - .15 * s, near)]; o.elbow = [mix(.3 + a, .25, near), mix(.3 + a, .25, near)]; o.lean = .2 * a + .3 * near * w; o.y = Math.abs(c) * .06 * a * w;
    if (down > 0) { const land = ss(t, DIVE + .25, DIVE + .7), rise = ss(t, UP, CHASE); o.lean = mix(o.lean, 1.5, down); o.y = mix(.18 * fly, -.72, land) * (1 - rise); o.arm = [mix(o.arm[0], 2.95, down), mix(o.arm[1], 2.95, down)]; o.elbow = [.12, .12]; const kick = land * w === 0 && t > DOWN && t < UP ? Math.max(0, Math.sin(t * 9)) : 0; o.knee = [.1 + kick * .9, .1 + (land && !w ? .9 * Math.max(0, -Math.sin(t * 9)) : 0)]; }
    if (t < 1.1) { const f = ss(t, .05, .25) * (1 - ss(t, .85, 1.1)); o.arm[1] = mix(o.arm[1], 2.4, f); o.elbow[1] = mix(o.elbow[1], 1 + .5 * Math.sin(t * 26), f); }
    this.men.place(0, m.x, m.y, m.z, this.face[0], o); this.men.touch(); this.men.parts.torso.getMatrixAt(0, this.hat.matrix); this.hat.matrixWorldNeedsUpdate = true;
    // the pig gallops, then stops, turns round and hops until he is on his feet again
    this.trot += dp * 5.2; const g = Math.min(1, vp / 4), idle = t > 12.4 || t < 1.6, tease = ss(t, 12.4, 12.9) + (t < 1.6 ? 1 - ss(t, 1.2, 1.6) : 0), hop = idle ? Math.max(0, Math.sin(this.time * 9)) * .1 * tease : 0;
    this.pig.position.set(p.x, p.y + Math.abs(Math.sin(this.trot * .5)) * .07 * g + hop, p.z); this.pig.rotation.set(Math.sin(this.trot) * .09 * g, this.face[1] + Math.PI * .85 * tease, 0, 'YXZ'); this.legs.forEach((l, i) => l.rotation.x = Math.sin(this.trot + (i < 2 ? 0 : 2.4) + (i % 2) * .5) * .85 * g); this.head.rotation.set(-.1 * g + .12 * Math.sin(this.time * 7), .3 * Math.sin(this.time * 2.3) * tease, 0);
  }
  update(dt: number, near: boolean) { this.group.visible = near; if (near && dt > 0) this.advance(Math.min(dt, .1)); }
}
