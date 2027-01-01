import * as THREE from 'three'; import { CROSS, DECK, DOUBT, ENOUGH, GRIP, HALT, HOME, LOOP, OVER, PART, PARTS, PUDDLE, puddle, RAMP, READY, rest, SERGEANT, SPLASHES, STOMP, THROUGH, WIDE } from '../sim/puddle';
import { Bodies, type Pose, stand } from './figure'; import { box, rod, solid, stride, track, wear } from './gags'; import { ball, facing, Stage } from './pranks'; import { skyEnv } from '../world/kit'; import type { Ground } from '../world/terrain'; import type { EN } from '../sim/gags';
/** The general who will not get wet boots, the engineers who lay a bridge over a puddle and salute, and the child who does not need one. What happens when is in sim/puddle.ts. */
const ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PI = Math.PI, OLIVE = '#66734a', DARK = '#4a5436', STEEL = '#5d6650', SKIN = ['#ecc3a5', '#a56c48', '#f3d2b8', '#8a5636', '#e7b594', '#f0caa8'], SMALL = .66, CREW = PARTS * 2, G = CREW, S = CREW + 1, WATER = .05, DROPS = 26, LIVE = 4, SPRAY = 1.1;
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** Both hands at a point straight ahead: up from the feet and forward, as far as the arms go. */
const hold = (p: Pose, up: number, ahead: number, k: number) => { const y = up - 1.42 - p.y, D = Math.min(.55, Math.hypot(y, ahead)), e = Math.acos((D * D - .25 ** 2 - .31 ** 2) / (2 * .25 * .31)), a = Math.atan2(ahead, -y) - Math.atan2(.31 * Math.sin(e), .25 + .31 * Math.cos(e)); p.arm = [mix(p.arm[0], a, k), mix(p.arm[1], a, k)]; p.elbow = [mix(p.elbow[0], e, k), mix(p.elbow[1], e, k)]; };
const salute = (o: Pose, k: number) => { o.arm[1] = mix(o.arm[1], 1.75, k); o.side[1] = mix(o.side[1], .95, k); o.elbow[1] = mix(o.elbow[1], 2.3, k); };
/** One part of the bridge: planks between two trusses, on four feet, with a ramp on the parts at the ends. */
const piece = (k: number) => {
  const g: THREE.BufferGeometry[] = [], w = WIDE / 2, l = PART / 2 - .01, H = .45, bar = (x: number, a: [number, number], b: [number, number], r = .022) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); g.push(rod(r, r, L, 0, 0, 0, STEEL, 6).rotateX(Math.atan2(b[0] - a[0], b[1] - a[1])).translate(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)); };
  for (let i = 0; i < 9; i++) g.push(box(WIDE - .1, .05, .2, 0, DECK - .025, -l + .11 + i * (2 * l - .22) / 8, i % 2 ? '#a58a63' : '#98805b'));
  for (const s of [-1, 1]) { const x = s * w, lo = DECK - .08, hi = DECK + H; g.push(box(.07, .07, 2 * l, x, lo, 0, STEEL), box(.07, .07, 2 * l, x, hi, 0, STEEL)); for (const z of [-l + .035, 0, l - .035]) g.push(box(.06, H + .08, .06, x, (lo + hi) / 2, z, STEEL)); for (const m of [-l / 2, l / 2]) { const q = l / 2 - .03; bar(x, [m - q, (lo + hi) / 2], [m, hi]); bar(x, [m, hi], [m + q, (lo + hi) / 2]); bar(x, [m + q, (lo + hi) / 2], [m, lo]); bar(x, [m, lo], [m - q, (lo + hi) / 2]); } for (const z of [-l + .2, l - .2]) g.push(box(.14, lo, .2, x, lo / 2, z, '#3e4436')); }
  const e = k === 0 ? -1 : k === PARTS - 1 ? 1 : 0; if (e) g.push(box(WIDE - .1, .05, Math.hypot(RAMP, DECK), 0, 0, 0, '#8a7350').rotateX(e * Math.atan2(DECK, RAMP)).translate(0, DECK / 2, e * (PART / 2 + RAMP / 2)));
  return g;
};
export class Puddle extends Stage {
  private men: Bodies; private kid: Bodies; private parts: THREE.Mesh[]; private helmets: THREE.Mesh[] = []; private cap: THREE.Mesh; private coat: THREE.Mesh; private beret: THREE.Mesh; private hat: THREE.Mesh; private skirt: THREE.Mesh; private drops: THREE.InstancedMesh; private rings: THREE.Mesh[]; private M = new THREE.Matrix4(); private line: ReturnType<typeof rest>;
  constructor(Gr: Ground, spot: EN, ahead: EN) {
    super(Gr, spot, ahead); const { mat, stage } = this; this.line = rest(z => this.gy(0, z)); this.men = new Bodies(mat, CREW + 2); this.kid = new Bodies(mat, 1); this.kid.group.scale.setScalar(SMALL);
    for (let i = 0; i < CREW; i++) { this.men.dress(i, { ...track(OLIVE, DARK, SKIN[i]), socks: '#26271f' }); this.helmets.push(solid([ball(.15, 0, .82, -.005, '#56623c', 1, .78, 1.12), rod(.155, .165, .025, 0, .8, -.005, '#47522f', 14), box(.3, .05, .2, 0, .02, 0, '#35382a')], stage, mat)); }
    this.men.dress(G, { ...track('#3f4a34', '#39432f', '#efbfa4', '#e8e4da'), socks: '#121212' }); this.men.dress(S, { ...track('#6f7a4b', '#56613a', '#e7b594', '#7a4a26'), socks: '#1d1d1b' });
    this.kid.dress(0, { ...track('#f2c12e', '#3b62a8', '#f3d2b8', '#d9a44a'), socks: '#d3322d' });
    // a peaked cap with a red band, a big white moustache, gold on the shoulders, and more medals than there is room for
    this.cap = solid([rod(.19, .125, .075, 0, .915, -.01, '#3f4a34', 16), rod(.127, .127, .055, 0, .855, -.01, '#b8292f', 16), box(.19, .018, .1, 0, .83, .13, '#15161a'), ball(.024, 0, .9, .135, '#e5bd4a'), ...[-1, 1].map(s => ball(.055, s * .05, .712, .115, '#f4f1e8', 1.2, .5, .6))], stage, mat);
    this.coat = solid([...[-1, 1].map(s => box(.13, .03, .13, s * .2, .565, 0, '#e5bd4a')), ...[0, 1, 2].flatMap(r => [0, 1, 2, 3].map(i => box(.03, .045, .015, .045 + i * .038, .46 - r * .065, .135, ['#d9b23c', '#c9ccd0', '#c0392f', '#3b62a8'][(i + r) % 4]))), box(.34, .045, .25, 0, .04, 0, '#2a2018'), box(.05, .05, .02, 0, .04, .13, '#e5bd4a')], stage, mat);
    this.beret = solid([ball(.15, -.025, .865, -.01, '#7a2530', 1.05, .42, 1.1), rod(.122, .122, .04, 0, .825, -.005, '#1f1f1f', 14), box(.13, .03, .035, 0, .715, .115, '#6a3d1e'), rod(.19, .19, .055, 0, .02, 0, '#2b2a22', 14).scale(1, 1, .72)], stage, mat);
    this.hat = solid([ball(.15, 0, .82, -.01, '#f2c12e', 1, .85, 1.05), rod(.15, .22, .05, 0, .8, -.02, '#e6b122', 16)], stage, mat); this.skirt = solid([rod(.19, .27, .3, 0, -.05, 0, '#f2c12e', 14).scale(1, 1, .75)], stage, mat);
    this.parts = Array.from({ length: PARTS }, (_, k) => solid(piece(k), stage, mat));
    // the water, still and blue as the sky, with a ragged edge and a wet rim on the asphalt
    const shape = (k: number, lift: number) => { const N = 56, R = 7, p: number[] = [0, this.gy(0, 0) + lift, 0], f: number[] = []; for (let j = 1; j <= R; j++) for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, r = k * j / R * (1 + .05 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 5) + .02 * Math.sin(a * 9 + 2)), x = Math.cos(a) * PUDDLE.rx * r, z = Math.sin(a) * PUDDLE.rz * r; p.push(x, this.gy(x, z) + lift, z); const q = (i + 1) % N, o = 1 + (j - 1) * N; if (j === 1) f.push(0, o + q, o + i); else f.push(o + i, o - N + i, o - N + q, o + i, o - N + q, o + q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); g.computeVertexNormals(); return g; };
    const rim = new THREE.Mesh(shape(1.07, WATER - .015), new THREE.MeshLambertMaterial({ color: '#3b3d3f', transparent: true, opacity: .75, depthWrite: false })), water = new THREE.Mesh(shape(1, WATER), new THREE.MeshStandardMaterial({ color: '#7f9bb0', metalness: .75, roughness: .1, envMap: skyEnv(), envMapIntensity: .8 })); rim.receiveShadow = water.receiveShadow = true;
    this.rings = SPLASHES.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#eef6fb', transparent: true, depthWrite: false })); m.visible = false; return m; });
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshLambertMaterial({ color: '#d5e8f4', emissive: '#4c6878' }), DROPS * LIVE); this.drops.frustumCulled = false;
    this.put(this.men, this.kid, rim, water, ...this.rings, this.drops); this.draw();
  }
  protected draw() {
    const d = puddle(this.time), { t, general: g, child: c } = d, { men } = this, beat = this.time, at = (x: number, z: number) => this.gy(x, z);
    this.parts.forEach((m, k) => { const p = d.parts[k]; m.position.set(p.x, mix(this.line.at(p.z), at(p.x, p.z), ss(-p.x, 0, 2)) + p.y, p.z); m.rotation.x = -Math.atan(this.line.slope); });
    const watch = (x: number, z: number, face: number) => turn(turn(face, facing(c.x - x, c.z - z), d.gape), facing(g.x - x, g.z - z), d.stare);
    d.crew.forEach((m, i) => {
      const o = stand(), near = m.side > 0 ? d.flinch : 0; let face = m.side > 0 ? -PI / 2 : PI / 2; if (m.moving) stride(o, beat * 9 + i, .42, false); hold(o, DECK + .45 + .14 * m.held, GRIP - WIDE / 2, m.held); o.lean = .12 * m.held;
      if (m.held < .01) { face = watch(m.x, m.z, face); salute(o, d.salute); } if (near) { face = turn(face, -PI / 2, near); o.arm = [2.4 * near, 2.4 * near]; o.elbow = [1.6 * near, 1.6 * near]; o.lean = .3 * near; }
      men.place(i, m.x, at(m.x, m.z), m.z, face, o); wear(this.helmets[i], men, i);
    });
    { // the general: straight as a flagpole until the water calls
      const o = stand(), still = g.speed < .15; let face = g.way; o.lean = -.09;
      if (!still) { const proud = t > CROSS && t < OVER; stride(o, beat * (proud ? 6.2 : 8.5), Math.min(.75, .25 + g.speed * .22)); if (proud) { o.arm = [-.55, -.55]; o.elbow = [1.1, 1.1]; o.side = [-.2, -.2]; } }
      else if (t < 1 || t > HOME) face = turn(PI, 2 * PI, t < 1 ? 1 : ss(t, HOME, LOOP - .5)); else if (t < CROSS) { face = turn(0, facing(SERGEANT[0] - g.x, SERGEANT[1] - g.z), ss(t, HALT + .2, HALT + .6) * (1 - ss(t, READY - .8, READY - .2))); o.arm[0] = -.5; o.elbow[0] = 1.1; o.side[0] = -.2; }
      else if (t < ENOUGH + 2) face = t < DOUBT + 3 ? turn(0, PI, ss(t, OVER - .1, OVER + .7)) : PI;
      if (d.point) { o.arm[1] = .95 * d.point; o.elbow[1] = .1; o.side[1] = .5 * d.point; o.lean = .12 * d.point + .04 * Math.sin(beat * 12) * d.point; } if (t < CROSS) salute(o, ss(t, READY + .3, READY + .6) * (1 - ss(t, CROSS - .7, CROSS - .3)));
      if (still && d.gape > 0 && t > OVER + .7) face = turn(face, facing(c.x - g.x, c.z - g.z), d.gape); if (d.doubt) { const q = t - DOUBT; o.lean = .42 * d.doubt * (1 - ss(q, -.1, .2)); o.arm = [.05, .05]; face = PI + .85 * Math.sin(ss(q, .1, .9) * 2 * PI) * (q > 0 ? 1 : 0); }
      if (g.leap) { o.leg = [1.5, 1.5]; o.knee = [1.5, 1.5]; o.arm = [2.6, 2.6]; o.side = [.5, .5]; o.elbow = [.1, .1]; face = PI; } else if (t > OVER + 14 && t < ENOUGH) { const k = Math.min(1, g.y * 5); o.leg = [.7 * k, .7 * k]; o.knee = [1.3 * k + .2, 1.3 * k + .2]; o.arm = [2.3 + .5 * Math.sin(beat * 9), 2.3 - .5 * Math.sin(beat * 9)]; o.side = [.6, .6]; o.lean = 0; face = turn(PI, facing(c.x - g.x, c.z - g.z), .7); }
      if (t >= ENOUGH && t < ENOUGH + 1.3) { salute(o, ss(t, ENOUGH + .1, ENOUGH + .35) * (1 - ss(t, ENOUGH + .9, ENOUGH + 1.2))); face = PI; }
      men.place(G, g.x, mix(at(g.x, g.z), this.line.at(g.z), g.on) + g.y, g.z, face, o); wear(this.cap, men, G); wear(this.coat, men, G);
    }
    { // the sergeant directs the work, and has to hold on to the beret when it splashes
      const o = stand(), [x, z] = SERGEANT, work = ss(t, 6, 6.4) * (1 - ss(t, READY - .5, READY - .1)), back = ss(t, ENOUGH + 1.5, ENOUGH + 2) * (1 - ss(t, HOME, HOME + .6)), despair = ss(t, STOMP + 5.6, STOMP + 6) * (1 - ss(t, ENOUGH - .2, ENOUGH + .2)); let face = facing(g.x - x, g.z - z);
      if (t > HALT + 2) face = turn(face, facing(3 - x, 0 - z), ss(t, HALT + 2, HALT + 2.5) * (1 - ss(t, READY, READY + .4)) * (1 - back)); face = watch(x, z, turn(face, facing(-3 - x, 0 - z), back));
      const w = Math.max(work, back); o.arm = [mix(o.arm[0], 1.5 + .5 * Math.sin(beat * 5), w), mix(o.arm[1], 1.5 - .5 * Math.sin(beat * 5), w)]; o.elbow = [mix(o.elbow[0], .5, w), mix(o.elbow[1], .5, w)]; salute(o, Math.max(ss(t, 2.4, 2.8) * (1 - ss(t, HALT + .5, HALT + .9)), d.salute, ss(t, ENOUGH + .2, ENOUGH + .5) * (1 - ss(t, ENOUGH + 1.1, ENOUGH + 1.5)))); if (despair) { o.arm = [2.5 * despair, 2.5 * despair]; o.elbow = [2.1 * despair, 2.1 * despair]; o.side = [.3, .3]; o.lean = .18 * despair; }
      men.place(S, x, at(x, z), z, face, o); wear(this.beret, men, S);
    }
    men.touch();
    { // the child, in sou'wester and red boots
      const o = stand(), still = c.speed < .2, up = Math.min(1, c.y * 6); let face = still ? facing(g.x - c.x, g.z - c.z) : c.way; if (!still && !up) stride(o, beat * 12, .6); if (t > THROUGH - .2 && t < THROUGH + .7) face = turn(PI, 0, ss(t, THROUGH, THROUGH + .5)); if (t > DOUBT - 3 && t < ENOUGH && c.y > 0) face = facing(g.x - c.x, g.z - c.z);
      if (up) { o.leg = [.8 * up, .8 * up]; o.knee = [1.3 * up, 1.3 * up]; o.arm = [1.2 * up, 1.2 * up]; o.side = [1.1 * up + .14, 1.1 * up + .14]; } else if (still && (t < 20 || t > HOME)) o.y = .02 * Math.abs(Math.sin(beat * 3)); if (t > DOUBT - 1 && t < STOMP + 4) { const k = ss(t, DOUBT, DOUBT + .3); o.arm[1] = 2.7 * k; o.elbow[1] = .5 + .5 * Math.sin(beat * 11); o.side[1] = .4; }  // waves the general in
      this.kid.place(0, c.x / SMALL, (at(c.x, c.z) + c.y) / SMALL, c.z / SMALL, face, o); this.kid.touch(); for (const m of [this.hat, this.skirt]) { wear(m, this.kid, 0); m.matrix.premultiply(this.M.makeScale(SMALL, SMALL, SMALL)); }
    }
    // rings on the water and the spray, from the last few times boots came down
    const live = SPLASHES.filter(s => t >= s.t && t < s.t + SPRAY).slice(-LIVE); this.rings.forEach((m, i) => { const s = SPLASHES[i], a = (t - s.t) / SPRAY; m.visible = a > 0 && a < 1; if (!m.visible) return; const r = Math.min(.25 + 1.5 * s.k * a, PUDDLE.rz - Math.abs(s.z)); m.position.set(s.x, at(s.x, s.z) + WATER + .02, s.z); m.scale.set(r, 1, r); (m.material as THREE.MeshBasicMaterial).opacity = .7 * (1 - a); });
    for (let j = 0; j < LIVE; j++) for (let i = 0; i < DROPS; i++) { const s = live[j]; let r = 0, x = 0, y = 0, z = 0; if (s) { const a = t - s.t, q = i * 2.399 + s.t * 7, f = .5 + .5 * ((i * 37 + 11) % 17) / 17, v = (1.1 + 1.3 * f) * Math.sqrt(s.k); x = s.x + Math.cos(q) * v * a; z = s.z + Math.sin(q) * v * a; y = at(s.x, s.z) + WATER + (2.4 + 2 * (1 - f)) * Math.sqrt(s.k) * a - 4.9 * a * a; r = y > at(s.x, s.z) + WATER ? .045 * (.6 + .7 * f) * Math.sqrt(s.k) : 0; } this.drops.setMatrixAt(j * DROPS + i, this.M.makeScale(r, r, r).setPosition(x, y, z)); } this.drops.instanceMatrix.needsUpdate = true;
  }
}
