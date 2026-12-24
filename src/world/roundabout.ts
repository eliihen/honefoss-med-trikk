import * as THREE from 'three';
import type { Track } from '../sim/byplan';
import { arc, C, cross, CYCLE_W, LANES, OLD, polar, R, smooth, within, type Lane } from '../sim/roundabout';
import { elk } from './elk';
import { frame, Kit, type P2, type P3 } from './kit';
import { Foliage, leafMaterial } from './plants';
import { col, Mesher } from './ribbon';
import { hole, LIFT, plain } from './roads';
import type { Ground } from './terrain';

/** The Dutch roundabout by Kvernbergsund bru: see sim/roundabout.ts for the lines. In the middle an elk
 *  after the one on Søndre torv (elk.ts) stands in a pool. While it shows, today's roads and tram paving inside it are cut out (`hole` in roads.ts). */
const ASPHALT = col('#737477'), KERB = col('#b9b4a8'), LAWN = col('#5d6e43'), PAVE = col('#aaa398'), RED = col('#a4553c'), WHITE = col('#ece8de'), APRON = col('#93705f'), GROOVE = col('#47484b'), STEEL = col('#c3c6c8');
/** Height of the paving above the ground. */
const UP = .16;
/** Layers of paint lie in one plane and are drawn in order, so they never flicker against each other. */
const layers = (order: number) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', LIFT('.1-min(L,160.)*.0045')); }; return (g: Mesher) => { const o = new THREE.Mesh(g.geometry(), m); o.receiveShadow = true; o.renderOrder = order; o.matrixAutoUpdate = false; return o; }; };

export class Roundabout {
  group = new THREE.Group(); private K = new Kit(); private leaf = new Foliage(); private g = new Mesher(); private red: THREE.Object3D[]; private night = { value: 0 }; private up = UP;
  /** rails: tram tracks by name, those of the blue line first shown in phase 1 and the red ones in phase 2. */
  constructor(private G: Ground, private rails: Record<string, { xyz: ArrayLike<number> }>, tracks: Track[], u: { uTime: { value: number }; uAmb: { value: number }; uNoise: { value: THREE.Texture | null } }, old: { p: [number, number][]; w: number; kind: number }[]) {
    // grass where the old streets were: they are painted on the ground too. Low, so that the footpaths that stay lie on top
    this.up = .06; for (const o of old) this.band(this.g, o.p, -o.w / 2 - 1.3, o.w / 2 + 1.3, LAWN); this.up = UP;
    this.ground(); this.arms(); this.island(); this.cycle(tracks); this.crossings(); this.track(this.g, ['BN', 'BS']); this.group.add(layers(1)(this.g));
    const red = new Mesher(); this.track(red, ['RU', 'RD']); this.red = [layers(2)(red), this.masts(['RU', 'RD'])]; this.group.add(...this.red, this.masts(['BN', 'BS']));
    this.planting(); this.signs(); this.fountain(u); this.K.finish(); this.group.add(this.K.group);
    const l = new THREE.Mesh(this.leaf.geometry(), leafMaterial()); l.castShadow = l.receiveShadow = true; this.group.add(l);
  }
  setPhase(phase: number) { for (const o of this.red) o.visible = phase > 1; }
  show(on: boolean) { hole.value = on ? 1 : 0; }
  update(night: number, amb: number) { this.night.value = night; this.K.light(night, amb); }

  private h(x: number, n: number) { return this.G.h(x, -n); }
  private v(M: Mesher, x: number, n: number, c: THREE.Color) { return M.v(x, this.h(x, n) + this.up, -n, c); }
  /** Part of a ring around a middle, in pieces small enough to follow the ground. */
  private ring(r0: number, r1: number, c: THREE.Color, a0 = 0, a1 = 360, o: P2 = C, /** Leaves out what lies this close to the middle of the roundabout. */ skip = 0) {
    const M = this.g, m = Math.max(1, Math.ceil((r1 - r0) / 2)), n = Math.max(1, Math.ceil((a1 - a0) / 4)), k0 = M.n;
    for (let i = 0; i <= n; i++) { const f = (a0 + (a1 - a0) * i / n) * Math.PI / 180; for (let k = 0; k <= m; k++) { const r = r0 + (r1 - r0) * k / m; this.v(M, o[0] + r * Math.cos(f), o[1] + r * Math.sin(f), c); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = k0 + i * (m + 1) + k, b = a + m + 1; if (skip && [a, a + 1, b, b + 1].every(j => Math.hypot(M.p[j * 3] - C[0], M.p[j * 3 + 2] + C[1]) < skip)) continue; M.ix.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  /** A band along a line, from l to r metres to the right of it. */
  private band(M: Mesher, p: readonly (readonly number[])[], l: number, r: number, c: THREE.Color) {
    const m = Math.max(1, Math.ceil((r - l) / 1.5)), k0 = M.n; p.forEach((o, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / L, n = -(b[0] - a[0]) / L; for (let k = 0; k <= m; k++) { const v = l + (r - l) * k / m; this.v(M, o[0] + x * v, o[1] + n * v, c); } if (i) for (let k = 0; k < m; k++) { const e = k0 + (i - 1) * (m + 1) + k, f = e + m + 1; M.ix.push(e, e + 1, f, e + 1, f + 1, f); } });
  }
  private poly(p: P2[], c: THREE.Color) { const M = this.g, k = M.n; for (const q of p) this.v(M, q[0], q[1], c); for (let i = 2; i < p.length; i++) M.ix.push(k, k + i - 1, k + i); }

  // ---------------------------------------------------------------- paving
  private ground() { this.ring(0, OLD.r + .1, LAWN, 0, 360, OLD.c, R.out); this.ring(R.out, R.foot0, LAWN); this.ring(R.foot0, R.foot1 + .1, PAVE); }
  private arms() {
    // links from the footpath around the ring to the paths of today
    for (const p of [[polar(R.foot1 - .5, -57), [36.6, -721.6]], [polar(R.foot1 - .5, 0), [47, -693.6], [53.6, -693.4]]] as P2[][]) this.band(this.g, smooth(p), -1.1, 1.1, PAVE);
    for (const l of LANES) this.band(this.g, l.p, -2.2, 2.2, KERB); this.ring(R.in - .2, R.out + .2, KERB); for (const l of LANES) this.band(this.g, l.p, -2, 2, ASPHALT); this.ring(R.in, R.out, ASPHALT);
  }
  private island() { this.ring(R.apron, R.in - .2, APRON); this.ring(R.apron - .15, R.apron, KERB); this.ring(R.pool - .2, R.apron - .15, LAWN); this.ring(R.pool - .2, R.pool + 1.4, PAVE); /* nothing under the pool */ }
  private cycle(tracks: Track[]) {
    // the ends of the two tracks that meet the ring lie inside the hole as well
    for (const t of tracks) if (t.id === 'kongens' || t.id === 'osloveien') { const q = t.q.filter(o => within(o.x, o.n, 2.5)).map(o => [o.x, o.n]); this.band(this.g, q, -1.16, 1.16, WHITE); this.band(this.g, q, -1.04, 1.04, RED); }
    this.ring(R.cycle - CYCLE_W - .06, R.cycle + CYCLE_W + .06, WHITE); this.ring(R.cycle - CYCLE_W + .06, R.cycle + CYCLE_W - .06, RED);
    for (const a of [75, 165, 200, 224, 308, 20]) this.arrow(a);
  }
  /** Arrow painted on the cycle track, in the one direction it is ridden. */
  private arrow(deg: number) { const [x, n] = polar(R.cycle, deg), f = deg * Math.PI / 180, F = frame([x, n], [-Math.sin(f), Math.cos(f)]), q = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }; this.poly([q(-.8, -.07), q(.2, -.07), q(.2, .07), q(-.8, .07)], WHITE); this.poly([q(.2, -.32), q(.9, 0), q(.2, .32)], WHITE); }
  private local(l: Lane, r: number) { const c = cross(l, r)!; const F = frame([c.x, c.n], c.d); return (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }; }
  /** Across each lane: white blocks beside the red cycle track, a zebra crossing outside it, and the triangles where drivers have to give way. */
  private crossings() {
    for (const l of LANES) {
      const c = cross(l, R.cycle)!; for (const s of [-1, 1]) for (let d = -2; d <= 2; d += 1) { const a = c.deg + d * 180 / Math.PI / R.cycle, w = .5 * 90 / Math.PI / R.cycle, r = R.cycle + s * (CYCLE_W + .22); this.poly([polar(r - .22, a - w), polar(r + .22, a - w), polar(r + .22, a + w), polar(r - .22, a + w)], WHITE); }
      const z = this.local(l, (R.foot0 + R.foot1) / 2 + .15); for (let v = -1.75; v < 1.8; v += .9) this.poly([z(-.75, v - .22), z(.75, v - .22), z(.75, v + .22), z(-.75, v + .22)], WHITE);
      for (const r of l.way === 'in' ? [R.foot1 + 1.1, R.out + .35] : [R.out + .55]) { const t = this.local(l, r); for (let v = -1.6; v <= 1.61; v += .64) this.poly([t(.25, v - .24), t(.25, v + .24), t(-.45, v)], WHITE); }
    }
  }
  /** Rails, let into whatever they cross: grass on the island, asphalt in the lane and red asphalt on the cycle track. */
  private track(M: Mesher, ids: string[]) {
    for (const id of ids) { const a = this.rails[id].xyz; let p: number[][] = []; const put = () => { if (p.length > 1) for (const r of [-.7175, .7175]) { this.band(M, p, r - .13, r + .13, GROOVE); this.band(M, p, r - .04, r + .04, STEEL); } p = []; }; for (let i = 0; i < a.length; i += 3) { if (within(a[i], -a[i + 2], 2.2)) p.push([a[i], -a[i + 2]]); else put(); } put(); }
  }

  /** One mast for each track on the island, instead of those of tramway.ts, which would stand in the lane and on the cycle track. */
  private masts(ids: string[]) {
    const M = new Mesher(), pole = col('#6d7478'); for (const id of ids) {
      const a = this.rails[id].xyz; let best = 1e9, at: number[] | null = null;
      for (let i = 3; i + 3 < a.length; i += 3) for (const s of [-1, 1]) { const hx = a[i + 3] - a[i - 3], hz = a[i + 5] - a[i - 1], L = Math.hypot(hx, hz) || 1, x = a[i] - hz / L * 2.75 * s, z = a[i + 2] + hx / L * 2.75 * s, r = Math.hypot(x - C[0], -z - C[1]); if (r > R.apron - .4 || r < R.pool + 1.6 || !this.free(x, -z, 0, 1.9)) continue; const d = Math.hypot(a[i] - C[0], -a[i + 2] - C[1]); if (d < best) { best = d; at = [x, z, a[i], a[i + 1], a[i + 2]]; } }
      if (!at) continue; const [x, z, tx, y, tz] = at, e = { x: tx + (tx - x) * .1, y: y + 6.2, z: tz + (tz - z) * .1 };
      M.tube({ x, y: this.G.h(x, z) - .2, z }, { x, y: y + 6.7, z }, .11, pole, .075); M.tube({ x, y: y + 6.35, z }, e, .035, pole); M.tube({ x, y: y + 5.75, z }, { x: tx, y: y + 5.72, z: tz }, .025, pole);
    }
    const o = new THREE.Mesh(M.geometry(), plain); o.castShadow = true; return o;
  }

  // ---------------------------------------------------------------- green and furniture
  private free(x: number, n: number, lane: number, rail: number) {
    for (const l of LANES) for (const q of l.p) if (Math.hypot(q[0] - x, q[1] - n) < lane) return false;
    for (const id of ['BN', 'BS', 'RU', 'RD']) { const a = this.rails[id].xyz; for (let i = 0; i < a.length; i += 3) if (Math.hypot(a[i] - x, -a[i + 2] - n) < rail) return false; } return true;
  }
  private planting() {
    const L = this.leaf, FLOWERS = ['#8a62a8', '#b8a13e', '#7d9450', '#a8577c', '#91a566'];
    // low planting only, so that drivers see the bikes and the trams
    for (let a = 0, k = 0; a < 360; a += 5.5, k++) { const [x, n] = polar((R.out + R.cycle - CYCLE_W) / 2 + .1, a); if (this.free(x, n, 3.2, 2.2)) L.bush(x, this.h(x, n) + UP, -n, .55, .5, FLOWERS[k % 5]); }
    for (let r = 6.9, k = 0; r < 11.4; r += 1.15) for (let a = r * 40; a < r * 40 + 360; a += 78 / r, k++) { const [x, n] = polar(r, a); if (this.free(x, n, 0, 2.15)) L.bush(x, this.h(x, n) + UP - .05, -n, .6, .42 + .3 * ((k * 7) % 5) / 5, FLOWERS[(k * 3 + (k >> 3)) % 5]); }
    for (let i = -4, k = 0; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = OLD.c[0] + i * 4.6 + (j & 1) * 2, n = OLD.c[1] + j * 4.2; if (Math.hypot(x - C[0], n - C[1]) < R.foot1 + 1.4 || Math.hypot(x - OLD.c[0], n - OLD.c[1]) > OLD.r - 1.2 || !this.free(x, n, 3.6, 3.4)) continue; if (k++ % 2) L.bush(x, this.h(x, n), -n, 1, .9, '#7c8d50'); else L.tree(x, this.h(x, n), -n, 5.6, 1.7, 420, { leaf: '#7f9455', clusters: 13, card: .42, low: .36 }); }
    // lamps along the footpath
    for (let a = 12; a < 372; a += 30) { const [x, n] = polar(R.foot1 - .2, a); if (!this.free(x, n, 2.9, 2.4)) continue; const y = this.h(x, n); this.K.tube([x, n, y], [x, n, y + 4.2], .05, '#4a5354'); this.K.tube([x, n, y + 4.15], [x, n, y + 4.4], .16, '#efe6c8', .1); }
  }
  /** Give way and roundabout signs to the right of each lane into the ring. */
  private signs() {
    const K = this.K; for (const l of LANES) { if (l.way !== 'in') continue; const c = cross(l, R.foot1 + 1.3)!, F = frame([c.x, c.n], c.d), o = F(0, -2.75, 0); if (!this.free(o[0], o[1], 2.3, 1.7)) continue; const y = this.h(o[0], o[1]); K.tube([o[0], o[1], y], [o[0], o[1], y + 3], .035, '#8d9698');
      // the wall is seen by whoever drives towards the ring
      const w = F(-.05, -2.75 + .4, 0); K.wall([w[0], w[1]], [c.d[1], -c.d[0]], [[.4, y + 2.25], [.8, y + 2.95], [0, y + 2.95]], (g, h) => { g.poly([[.4, 0], [.8, .7], [0, .7]], '#c22a2a'); g.poly([[.4, .18], [.65, .61], [.15, .61]], '#f2f1ec'); void h; }, 90);
      K.wall([w[0], w[1]], [c.d[1], -c.d[0]], Array.from({ length: 20 }, (_, i) => [.4 + .32 * Math.cos(i * .31416), y + 1.85 + .32 * Math.sin(i * .31416)] as P2), g => { g.circle(.4, .32, .33, '#1f5aa6'); for (let k = 0; k < 3; k++) { const p: P2[] = []; for (let i = 0; i <= 6; i++) { const f = k * 2.0944 + i * .23; p.push([.4 + .18 * Math.cos(f), .32 + .18 * Math.sin(f)]); } g.stroke(p, .05, '#f1f1ec'); } }, 90); }
  }

  // ---------------------------------------------------------------- the pool and the elk
  private fountain(u: { uTime: { value: number }; uAmb: { value: number }; uNoise: { value: THREE.Texture | null } }) {
    const K = this.K, y0 = Math.max(...arc(R.pool, 0, 360, 15).map(p => this.h(p[0], p[1]))) + UP, top = y0 + .45, wet = y0 + .3, N = 48, GR = '#a7a39b';
    const at = (r: number, i: number, h: number): P3 => { const p = polar(r, i * 360 / N); return [p[0], p[1], h]; };
    for (let i = 0; i < N; i++) { K.quad('concrete', at(R.pool, i, y0 - .9), at(R.pool, i + 1, y0 - .9), at(R.pool, i + 1, top), at(R.pool, i, top), GR); K.quad('concrete', at(R.pool, i, top), at(R.pool, i + 1, top), at(R.pool - .5, i + 1, top), at(R.pool - .5, i, top), '#bcb8af'); K.quad('concrete', at(R.pool - .5, i + 1, y0), at(R.pool - .5, i, y0), at(R.pool - .5, i, top), at(R.pool - .5, i + 1, top), GR); }
    // it stands broadside to the view from the bridge, on a low slab of granite
    const D: P2 = [.95, .31], F = frame(C, D), foot = wet + .16; K.bx(F, -2.75, 1.35, -.72, .72, y0 - .5, foot, 'concrete', '#8b8a86', 'concrete', '#9d9b95'); this.group.add(elk(C, D, foot - .02, this.night));
    const GLOW = 'uniform float uNight;', END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', uni = { uTime: u.uTime, uAmb: u.uAmb, uN: u.uNoise, uNight: this.night };
    // the pool, with rings running out from the middle
    { const pos: number[] = [], uv: number[] = [], ix: number[] = []; pos.push(C[0], wet, -C[1]); uv.push(0, 0); for (let i = 0; i <= N; i++) { const q = at(R.pool - .45, i, wet), d = D; pos.push(q[0], wet, -q[1]); const x = q[0] - C[0], n = q[1] - C[1]; uv.push(x * d[0] + n * d[1], n * d[0] - x * d[1]); if (i) ix.push(0, i, i + 1); }
      this.sheet(pos, uv, ix, new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 u; uniform float uTime,uAmb; ${GLOW} uniform sampler2D uN; void main(){ float d=length(u); float n=texture2D(uN,u/3.1+uTime*vec2(.03,.02)).r+texture2D(uN,u.yx/1.3-uTime*.05).r-1.; float w=sin(d*7.-uTime*6.+n*5.)*exp(-d*.4); vec3 c=mix(vec3(.10,.22,.25),vec3(.42,.60,.68),clamp(.38+w*.35+n*.5,0.,1.)); gl_FragColor=vec4(c*(uAmb+uNight*vec3(.25,.5,.6)),1.);${END}` }), 0); }
    // drops: low jets along the rim that lean inwards. Each drop has a start, a speed, a place in the stream and the time it takes to land
    { const pos: number[] = [], vel: number[] = [], when: number[] = [], g = new THREE.BufferGeometry(); 
      const drop = (p: P3, v: P3, phase: number, fall: number, size: number) => { pos.push(p[0], p[2], -p[1]); vel.push(v[0], v[2], -v[1]); when.push(phase, fall, size); };
      const J = 16, N2 = 34; for (let j = 0; j < J; j++) { const q = polar(R.pool - .8, j * 360 / J), f = j * 2 * Math.PI / J; for (let k = 0; k < N2; k++) drop([q[0], q[1], wet], [-Math.cos(f) * .45, -Math.sin(f) * .45, 4.5], k / N2, 4.5 / 4.905, 44); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(vel, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(when, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(C[0], wet + 2, -C[1]), 8);
      const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 aV,aT; uniform float uTime; varying float vA; void main(){ float t=fract(aT.x+uTime/aT.y)*aT.y; vec3 p=position+aV*t-vec3(0.,4.905*t*t,0.); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(projectionMatrix[1][1]*aT.z/-m.z,1.,26.); vA=smoothstep(200.,60.,-m.z); }',
        fragmentShader: `varying float vA; uniform float uAmb; ${GLOW} void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(vec3(.95,1.,1.)*(uAmb+uNight*vec3(.45,.62,.75)),(1.-d*1.6)*.6*vA);${END}` })); o.renderOrder = 5; this.group.add(o); }
  }
  private sheet(pos: number[], uv: number[], ix: number[], m: THREE.Material, order: number) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const o = new THREE.Mesh(g, m); o.renderOrder = order; this.group.add(o); }
}
