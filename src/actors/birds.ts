import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Ground } from '../world/terrain'; import type { Water } from '../world/water';
/** Mallards and mute swans paddling about on the calm river below Gledeshuset. Ducks keep in pairs and small groups behind a leader,
 *  now and then tip up to feed; swans glide slowly on their own. Models face +x and sit on y = 0 (the water line). */
type Bird = { kind: 0 | 1 | 2; x: number; z: number; a: number; v: number; tx: number; tz: number; lead: number; ox: number; oz: number; ph: number; wait: number; tip: number; next: number };
const part = (g: THREE.BufferGeometry, c: string, m: THREE.Matrix4) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(m); const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const M = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rz = 0, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(sx, sy, sz));
const ball = () => new THREE.SphereGeometry(1, 10, 7);
export function duck(drake: boolean) {
  const body = drake ? '#a39d92' : '#8b6b4a', head = drake ? '#1d5a35' : '#7d5d3f';
  return mergeGeometries([
    part(ball(), body, M(0, .05, 0, .27, .12, .14)), part(ball(), drake ? '#6a3a28' : '#7f6043', M(.16, .07, 0, .1, .09, .1)),
    part(ball(), drake ? '#2a2a2a' : '#6e5238', M(-.22, .1, 0, .09, .05, .08, .5)), part(new THREE.ConeGeometry(.05, .14, 6), drake ? '#e9e6de' : '#7a5c40', M(-.28, .12, 0, 1, 1, .6, 1.2)),
    part(new THREE.CylinderGeometry(.035, .045, .14, 7), drake ? '#e9e9e4' : head, M(.21, .17, 0, 1, 1, 1, -.35)), part(new THREE.CylinderGeometry(.036, .036, .1, 7), head, M(.235, .22, 0, 1, 1, 1, -.35)),
    part(ball(), head, M(.25, .27, 0, .065, .058, .052)), part(new THREE.BoxGeometry(.075, .018, .036), drake ? '#d9b13b' : '#c9772d', M(.32, .255, 0, 1, 1, 1, -.25)),
    part(ball(), drake ? '#8c877c' : '#7c5d3f', M(-.04, .11, .075, .17, .05, .05, .12)), part(ball(), drake ? '#8c877c' : '#7c5d3f', M(-.04, .11, -.075, .17, .05, .05, .12)),
  ])!;
}
function swan() {
  const W = '#f3f2ed', parts = [part(ball(), W, M(0, .12, 0, .62, .25, .32)), part(ball(), W, M(-.12, .26, .13, .42, .13, .15, .25)), part(ball(), W, M(-.12, .26, -.13, .42, .13, .15, .25)), part(new THREE.ConeGeometry(.12, .3, 7), W, M(-.62, .22, 0, 1, 1, 1, 1.25))];
  // the S of the neck: a chain of balls up from the breast, curving back and forward again to the head
  for (let i = 0; i <= 12; i++) { const t = i / 12, x = .42 + .16 * Math.sin(t * Math.PI * 1.1) - .1 * t, y = .2 + .78 * t, r = .085 - .035 * t; parts.push(part(ball(), W, M(x, y, 0, r, r * 1.15, r))); }
  parts.push(part(ball(), W, M(.38, 1.0, 0, .1, .075, .07)), part(new THREE.ConeGeometry(.04, .17, 7), '#e0702a', M(.51, .97, 0, 1, 1, 1, -1.85)), part(ball(), '#1b1b1b', M(.43, 1.02, 0, .04, .045, .045)));
  return mergeGeometries(parts)!;
}
export class Birds {
  group = new THREE.Group(); private b: Bird[] = []; private mesh: THREE.InstancedMesh[]; private s = 11; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1);
  /** groups: each a list of kinds (0 drake, 1 hen, 2 swan); the first leads, the rest follow in a loose line behind it. */
  constructor(private G: Ground, private W: Water, private home: [number, number], private r: number, groups: (0 | 1 | 2)[][], seed = 11) {
    this.s = seed; const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), count = [0, 1, 2].map(k => Math.max(1, groups.flat().filter(q => q === k).length));
    this.mesh = [duck(true), duck(false), swan()].map((g, i) => { const m = new THREE.InstancedMesh(g, mat, count[i]); m.count = groups.flat().filter(q => q === i).length; m.frustumCulled = false; m.castShadow = true; return m; }); this.group.add(...this.mesh);
    const add = (kind: 0 | 1 | 2, lead: number, ox: number, oz: number) => { const p = lead >= 0 ? this.b[lead] : this.spot(); this.b.push({ kind, x: p.x + ox, z: p.z + oz, a: this.r1() * 6.3, v: 0, tx: 0, tz: 0, lead, ox, oz, ph: this.r1() * 6, wait: this.r1() * 6, tip: 0, next: 8 + this.r1() * 40 }); return this.b.length - 1; };
    for (const g of groups) { const l = add(g[0], -1, 0, 0), big = g[0] === 2; g.slice(1).forEach((k, i) => add(k, l, (big ? -1.7 : -.9) - i * (big ? 1.2 : .7), (i % 2 ? 1 : -1) * ((big ? 1 : .5) + .2 * i))); }
    for (const b of this.b) if (b.lead < 0) this.aim(b);
  }
  private r1() { return (this.s = (this.s * 16807) % 2147483647) / 2147483647; }
  /** Open water: the river surface here, with at least 0.35 m of depth under the bird. */
  private wet(x: number, z: number) { const L = this.W.level(x, z); return L !== null && this.G.h(x, z) < L - .35 && Math.abs(L - 66.2) < 1; }
  private spot() { for (let k = 0; k < 200; k++) { const a = this.r1() * 6.28, d = Math.sqrt(this.r1()) * this.r, x = this.home[0] + Math.cos(a) * d, z = this.home[1] + Math.sin(a) * d; if (this.wet(x, z)) return { x, z }; } return { x: this.home[0], z: this.home[1] }; }
  private aim(b: Bird) { for (let k = 0; k < 30; k++) { const p = this.spot(); let ok = true; for (let i = 1; i <= 6 && ok; i++) ok = this.wet(b.x + (p.x - b.x) * i / 6, b.z + (p.z - b.z) * i / 6); if (ok) { b.tx = p.x; b.tz = p.z; return; } } b.tx = b.x; b.tz = b.z; }
  step(dt: number, cam: THREE.Vector3) {
    const near = Math.hypot(cam.x - this.home[0], cam.z - this.home[1]) < 900 + cam.y; this.group.visible = near; if (!near || dt <= 0) { if (near) this.draw(); return; }
    for (const b of this.b) {
      const swan = b.kind === 2, top = swan ? .32 : .38; b.ph += dt * (swan ? 1.1 : 2.2);
      let tx = b.tx, tz = b.tz, want = top;
      if (b.lead >= 0) { const l = this.b[b.lead], c = Math.cos(l.a), s = Math.sin(l.a); tx = l.x + c * b.ox - s * b.oz; tz = l.z + s * b.ox + c * b.oz; const d = Math.hypot(tx - b.x, tz - b.z); want = d < .4 ? 0 : Math.min(.7, l.v + d * .35); }
      else { const d = Math.hypot(tx - b.x, tz - b.z); if (d < 1.2) { b.wait -= dt; want = 0; if (b.wait < 0) { b.wait = 4 + this.r1() * (swan ? 30 : 16); this.aim(b); } } }
      const d = Math.hypot(tx - b.x, tz - b.z); if (d > .05 && want > 0) { let da = Math.atan2(tz - b.z, tx - b.x) - b.a; da = Math.atan2(Math.sin(da), Math.cos(da)); b.a += Math.max(-dt * .9, Math.min(dt * .9, da)); }
      b.v += (want - b.v) * Math.min(1, dt * .8); const nx = b.x + Math.cos(b.a) * b.v * dt, nz = b.z + Math.sin(b.a) * b.v * dt;
      if (this.wet(nx + Math.cos(b.a) * 1.2, nz + Math.sin(b.a) * 1.2)) { b.x = nx; b.z = nz; } else { b.a += dt * 1.5; b.v *= .9; if (b.lead < 0) this.aim(b); }
      if (!swan) { b.next -= dt; if (b.next < 0) { b.tip = 3 + this.r1() * 3; b.next = 20 + this.r1() * 60; } if (b.tip > 0) b.tip -= dt; }
    }
    this.draw();
  }
  private draw() {
    const n = [0, 0, 0], y0 = 66.2;
    for (const b of this.b) { const L = this.W.level(b.x, b.z) ?? y0, t = b.tip > 0 ? Math.min(1, b.tip, (6 - b.tip) * 2) : 0, swan = b.kind === 2;
      this.e.set(Math.sin(b.ph * .7) * .03, -b.a, -1.15 * t + Math.sin(b.ph) * (swan ? .015 : .04)); this.q.setFromEuler(this.e); this.v.set(b.x, L + (swan ? -.07 : -.04) + Math.sin(b.ph * 1.3) * .012 - .05 * t, b.z);
      this.m.compose(this.v, this.q, this.one); this.mesh[b.kind].setMatrixAt(n[b.kind]++, this.m); }
    for (const m of this.mesh) m.instanceMatrix.needsUpdate = true;
  }
}
