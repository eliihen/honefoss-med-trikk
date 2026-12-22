import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { At, BALL_R, ballAt, KICK, PILE, queue, ROUND, Shot, shot, SQUAD } from '../sim/football';
/** Football practice at Aka Arena: shooting at both goals, a passing triangle in the centre circle and someone juggling. Local axes: x along the pitch, z across it, y up from the turf. */
const cl = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
/** Joint angles in radians: legs and arms positive forwards, knees and elbows positive bent, arms out to the side with `side`. */
interface Pose { y: number; lean: number; roll: number; leg: [number, number]; knee: [number, number]; arm: [number, number]; side: [number, number]; elbow: [number, number] }
interface Look { shirt: string; shorts: string; socks: string; skin: string; hair: string; hands?: string }
interface Player { x: number; z: number; face: number; stride: number; speed: number; pose: Pose }
const HOME = { shirt: '#1f9a58', shorts: '#f3f3ee', socks: '#1f9a58' }, AWAY = { shirt: '#f4f4f0', shorts: '#1b2430', socks: '#f4f4f0' }, KEEPER = [{ shirt: '#f08a1d', shorts: '#23262b', socks: '#f08a1d', hands: '#f5f5f5' }, { shirt: '#e8d92c', shorts: '#23262b', socks: '#e8d92c', hands: '#f5f5f5' }], COACH = { shirt: '#20242b', shorts: '#20242b', socks: '#20242b' };
const SKIN = ['#f0cdb3', '#e6b896', '#a8714d', '#f3d6c2', '#7a4c33', '#ecc3a5'], HAIR = ['#3a2a20', '#d6b57c', '#1d1a19', '#b08a55', '#6b4a2e', '#a4492a'];
const PER_GOAL = SQUAD + 2, PLAYERS = PER_GOAL * 2 + 4, BALLS = 2 * 2 + 2 * 5 + 2;
const tone = (g: THREE.BufferGeometry, c = '#ffffff') => { const n = g.index ? g.toNonIndexed() : g, C = new THREE.Color(c), a = new Float32Array(n.getAttribute('position').count * 3); n.deleteAttribute('uv'); for (let i = 0; i < a.length; i += 3) a.set([C.r, C.g, C.b], i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
const cyl = (r1: number, r2: number, h: number, y: number, z = 1, n = 8) => tone(new THREE.CylinderGeometry(r1, r2, h, n).scale(1, 1, z).translate(0, y, 0));
/** White ball with black patches at the twelve corners of an icosahedron. */
function ballGeometry() {
  const g = new THREE.IcosahedronGeometry(BALL_R, 4), p = g.getAttribute('position'), c = new Float32Array(p.count * 3), k = new THREE.IcosahedronGeometry(1, 0).getAttribute('position'), v = new THREE.Vector3(), m = new THREE.Vector3(), u = new THREE.Vector3(); g.deleteAttribute('uv');
  for (let i = 0; i < p.count; i += 3) { m.set(0, 0, 0); for (let j = 0; j < 3; j++) m.add(v.fromBufferAttribute(p, i + j)); m.normalize(); let near = -1; for (let j = 0; j < k.count; j++) near = Math.max(near, u.fromBufferAttribute(k, j).dot(m)); const t = near > .93 ? .03 : .95; c.fill(t, i * 3, i * 3 + 9); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export class Football {
  group = new THREE.Group(); flood = { value: 0 }; score = { goals: 0, saves: 0 }; onScore = () => {};
  private time = 40; private players: Player[] = []; private parts: Record<string, THREE.InstancedMesh> = {}; private balls: THREE.InstancedMesh; private ballPos: THREE.Vector3[] = []; private spin: THREE.Quaternion[] = []; private seen = [-1, -1];
  private M = new THREE.Matrix4(); private A = new THREE.Matrix4(); private B = new THREE.Matrix4(); private J = new THREE.Matrix4(); private v = new THREE.Vector3(); private q = new THREE.Quaternion();
  constructor() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.uniforms.uFlood = this.flood; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlood;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uFlood;'); };
    const make = (name: string, geo: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(m); return (this.parts[name] = m); }, N = PLAYERS;
    // each part has its joint at the origin
    make('torso', mergeGeometries([cyl(.2, .16, .34, .38, .62), cyl(.16, .165, .24, .1, .66), tone(new THREE.SphereGeometry(.195, 8, 3, 0, 6.3, 0, 1.57).scale(1, .35, .62).translate(0, .55, 0))]), N);
    make('hips', cyl(.17, .185, .2, -.02, .7), N);
    make('head', mergeGeometries([cyl(.05, .055, .12, .62), tone(new THREE.SphereGeometry(.105, 10, 7).scale(.92, 1.18, 1).translate(0, .755, .01)), tone(new THREE.SphereGeometry(.02, 5, 4).translate(0, .745, .115))]), N);
    make('hair', tone(new THREE.SphereGeometry(.116, 10, 5, 0, 6.3, 0, 1.5).scale(.97, 1.12, 1.07).rotateX(-.55).translate(0, .775, -.012)), N);
    make('shorts', cyl(.1, .115, .27, -.13), N * 2); make('thigh', cyl(.075, .058, .24, -.31), N * 2);
    make('shin', mergeGeometries([cyl(.06, .044, .38, -.2), tone(new THREE.BoxGeometry(.09, .08, .25).translate(0, -.44, .045), '#15161a')]), N * 2);
    make('sleeve', cyl(.058, .056, .24, -.1), N * 2); make('fore', mergeGeometries([cyl(.04, .032, .3, -.13), tone(new THREE.SphereGeometry(.05, 6, 5).translate(0, -.31, 0))]), N * 2);
    this.balls = make('ball', ballGeometry(), BALLS); for (let i = 0; i < BALLS; i++) { this.balls.setColorAt(i, new THREE.Color('#fff')); this.ballPos.push(new THREE.Vector3()); this.spin.push(new THREE.Quaternion()); }
    for (let i = 0; i < PLAYERS; i++) { const goal = Math.floor(i / PER_GOAL), k = i % PER_GOAL, kit = goal > 1 ? (k % 2 ? AWAY : HOME) : k === SQUAD ? KEEPER[goal] : k > SQUAD ? COACH : goal ? AWAY : HOME; this.dress(i, { ...kit, skin: SKIN[(i * 5 + 1) % 6], hair: HAIR[(i * 7 + goal) % 6] }); this.players.push({ x: NaN, z: 0, face: 0, stride: i, speed: 0, pose: this.stand() }); }
    this.advance(0);
  }
  private dress(i: number, l: Look) { const set = (p: string, c: string) => { const m = this.parts[p], C = new THREE.Color(c); if (m.count === PLAYERS) m.setColorAt(i, C); else for (const s of [0, 1]) m.setColorAt(i * 2 + s, C); }; set('torso', l.shirt); set('sleeve', l.shirt); set('hips', l.shorts); set('shorts', l.shorts); set('thigh', l.shirt === COACH.shirt ? COACH.shorts : l.skin); set('shin', l.socks); set('head', l.skin); set('hair', l.hair); set('fore', l.hands ?? (l.shirt === COACH.shirt ? COACH.shirt : l.skin)); }
  private stand(): Pose { return { y: 0, lean: 0, roll: 0, leg: [0, 0], knee: [.06, .06], arm: [.05, .05], side: [.14, .14], elbow: [.25, .25] }; }
  /** Moves player i to a place; the running legs and the direction follow from the movement. look: point to face when standing still. */
  private go(i: number, x: number, z: number, dt: number, look: [number, number], glide = false): Pose {
    const p = this.players[i], first = Number.isNaN(p.x), dx = first ? 0 : x - p.x, dz = first ? 0 : z - p.z, d = Math.hypot(dx, dz); p.x = x; p.z = z;
    if (dt > 0) { p.speed += ((glide ? 0 : Math.min(8, d / dt)) - p.speed) * Math.min(1, dt * 12); if (!glide) p.stride += d * 2.3; } const run = p.speed > .7 && !glide, want = run ? Math.atan2(dx, dz) : Math.atan2(look[0] - x, look[1] - z);
    if (!glide || first) { let turn = want - p.face; turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI; if (dt > 0 || first) p.face += first ? turn : turn * Math.min(1, dt * 9); }
    const o = p.pose = this.stand(), a = cl(p.speed / 6, 0, 1.1), s = Math.sin(p.stride), c = Math.cos(p.stride); o.leg = [s * .95 * a, -s * .95 * a]; o.knee = [.06 + Math.max(0, c) * 1.5 * a, .06 + Math.max(0, -c) * 1.5 * a]; o.arm = [-s * .9 * a, s * .9 * a]; o.elbow = [.25 + 1.2 * Math.min(1, a * 1.6), .25 + 1.2 * Math.min(1, a * 1.6)]; o.lean = .2 * a; o.y = Math.abs(c) * .06 * a;
    if (!run) o.y += Math.max(0, Math.sin(this.time * 2.1 + i * 1.7)) * .012; return o;
  }
  /** Kicking leg (the right one, index 1) t seconds after the ball is struck. */
  private kick(o: Pose, t: number, force = 1) { if (t < -.32 || t > .55) return; const back = ss(t, -.32, -.12), through = ss(t, -.12, .1), home = ss(t, .22, .55), w = Math.min(back, 1 - home), leg = THREE.MathUtils.lerp(-.95, 1.25, through) * force, knee = THREE.MathUtils.lerp(1.5, .12, ss(t, -.1, .02)) * force; o.leg = [THREE.MathUtils.lerp(o.leg[0], .12, w), THREE.MathUtils.lerp(o.leg[1], leg, w)]; o.knee = [THREE.MathUtils.lerp(o.knee[0], .25, w), THREE.MathUtils.lerp(o.knee[1], knee, w)]; o.side = [.14 + .9 * w * force, .14 + .5 * w * force]; o.lean = THREE.MathUtils.lerp(o.lean, -.12 * force, w); }
  private jump(o: Pose, t: number, rate = 1.7) { const f = (t * rate) % 1, up = 4 * f * (1 - f); o.y += .42 * up; o.arm = [2.7, 2.7]; o.side = [.35, .35]; o.elbow = [.3 + .5 * (1 - up), .3 + .5 * (1 - up)]; o.knee = [.2 + .7 * up, .2 + .7 * up]; o.leg = [.1 + .3 * up, .1 + .3 * up]; }
  private ball(i: number, x: number, y: number, z: number) { const p = this.ballPos[i], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > 1e-5 && d < 3) { this.v.set(dz / d, 0, -dx / d); this.spin[i].premultiply(this.q.setFromAxisAngle(this.v, d / BALL_R * .6)); } p.set(x, y, z); this.J.makeRotationFromQuaternion(this.spin[i]).setPosition(x, y, z); this.balls.setMatrixAt(i, this.J); }
  private drill(goal: number, dt: number) {
    const s = goal ? 1 : -1, time = this.time + goal * 4.1, n = Math.floor(time / ROUND), t = time - n * ROUND, now = shot(n, goal), old = shot(n - 1, goal), next = shot(n + 1, goal), at = ([q, w]: number[]): [number, number] => [s * (52.5 - q), s * w], base = goal * PER_GOAL, after = t - KICK - now.flight, won = now.end === 'goal';
    if (this.seen[goal] !== n && after > 0) { this.seen[goal] = n; if (won) this.score.goals++; else if (now.end === 'save') this.score.saves++; this.onScore(); }
    // two balls take turns: the one in play, and the one from the last round on its way back or being rolled out for the next
    const B = goal * 2, put = (i: number, [q, w, h]: At) => { const [x, z] = at([q, w]); this.ball(i, x, h, z); }, own = n & 1; put(B + own, ballAt(now, t)); put(B + 1 - own, t > ROUND - 1.4 ? ballAt(next, t - ROUND) : ballAt(old, t + ROUND));
    for (let k = 0; k < 5; k++) put(4 + goal * 5 + k, [PILE[0] + [0, .25, .5, .12, .37][k] - .2, PILE[1] + .5 + [0, 0, 0, .22, .22][k], BALL_R]);
    const ballNow = at(ballAt(now, t));
    for (let k = 0; k < SQUAD; k++) { const rank = ((k - n) % SQUAD + SQUAD) % SQUAD; if (!rank) { this.shooter(base + k, now, t, dt, at, won); continue; } const a = queue(rank), b = queue(rank - 1), f = ss(t, 1.6 + rank * .15, 2.7 + rank * .15), o = this.go(base + k, ...at([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]), dt, ballNow); if (won && after > .1 && after < 1.9 && (rank + n) % 3) this.jump(o, after + rank * .13); }
    this.keeper(base + SQUAD, now, t, dt, at, ballNow);
    const coach = this.go(base + SQUAD + 1, ...at([PILE[0] + .7, PILE[1] + .1]), dt, ballNow); coach.arm = [.55, .55]; coach.elbow = [1.95, 1.75]; coach.side = [-.25, -.25]; this.kick(coach, t - (ROUND - 1.4), .45); if (won && after > .2 && after < 1.6) { coach.arm = [1.5, 1.5]; coach.elbow = [.9 + .5 * Math.sin(after * 22), .9 - .5 * Math.sin(after * 22)]; coach.side = [-.2, -.2]; }
  }
  private shooter(i: number, s: Shot, t: number, dt: number, at: (p: number[]) => [number, number], won: boolean) {
    const from = queue(0), home = queue(SQUAD - 1), [bq, bw] = s.spot, L = Math.hypot(bq, bw - s.aim[0]), hit = [bq + bq / L * .38, bw + (bw - s.aim[0]) / L * .38], free = KICK + s.flight + .15, u = t - free, side = Math.sign(s.aim[0]) || 1; let o: Pose;
    if (t < free) { const f = cl((t - .55) / (KICK - .55), 0, 1), e = f * f * (1.6 - .6 * f), g = Math.max(0, t - KICK), run = Math.min(1.1, g * 1.6); o = this.go(i, ...at([from[0] + (hit[0] - from[0]) * e - run, from[1] + (hit[1] - from[1]) * e]), dt, at([0, s.aim[0]])); this.kick(o, t - KICK); return; }
    const p0 = [hit[0] - Math.min(1.1, (free - KICK) * 1.6), hit[1]], span = 2.6; let end = p0;
    const party = won ? s.party : 9, ride = cl(u / span, 0, 1);
    if (party === 0) { const a = (v: number) => [p0[0] + Math.sin(v * 3.6) * 4.2, p0[1] + side * (1 - Math.cos(v * 3.6)) * 3.4]; end = a(1); if (u < span) { o = this.go(i, ...at(a(ride)), dt, at([0, 0])); o.side = [1.45, 1.45]; o.arm = [0, 0]; o.elbow = [.05, .05]; o.roll = Math.sin(u * 5) * .22; return; } }   // aeroplane
    if (party === 1) { const a = (v: number) => [p0[0] - (1 - (1 - v) ** 2) * 5, p0[1] + side * (1 - (1 - v) ** 2) * 3]; end = a(1); if (u < span) { const run = u < .45; o = this.go(i, ...at(a(cl(u / 1.7, 0, 1))), dt, at([0, 0]), !run); if (!run) { const k = ss(u, .45, .7) * (1 - ss(u, 2.2, span)); o.y = -.43 * k; o.leg = [.15 * k, .15 * k]; o.knee = [1.95 * k, 1.95 * k]; o.lean = -.22 * k; o.side = [.14 + 2 * k, .14 + 2 * k]; o.elbow = [.2, .2]; } return; } }   // knee slide
    if (party === 2 && u < span) { o = this.go(i, ...at(p0), dt, at([p0[0] + 5, p0[1]])); const f = cl((u - .5) / .85, 0, 1), up = 4 * f * (1 - f), tuck = Math.sin(Math.PI * f); o.y = -.18 * ss(u, .25, .45) * (1 - ss(u, .45, .6)) + 1.05 * up; o.lean = -2 * Math.PI * ss(f, 0, 1); o.leg = [1.3 * tuck, 1.3 * tuck]; o.knee = [1.7 * tuck, 1.7 * tuck]; const land = ss(u, 1.4, 1.6); o.arm = [2.6 * Math.max(tuck, land), 2.6 * Math.max(tuck, land)]; o.side = [.14 + .5 * land, .14 + .5 * land]; return; }   // backflip
    if (party === 3 && u < span) { o = this.go(i, ...at(p0), dt, at([p0[0] + 5, p0[1] - 2])); this.jump(o, u, 1.5); o.arm = [2.8, .4]; o.elbow = [.4, 1.6]; return; }
    if (party === 9 && u < 1.3) { o = this.go(i, ...at(p0), dt, at([0, 0])); const k = ss(u, .1, .4); o.arm = [2.1 * k, 2.1 * k]; o.elbow = [.25 + 2 * k, .25 + 2 * k]; o.side = [.14 + .35 * k, .14 + .35 * k]; o.lean = .3 * k; return; }   // hands on the head
    // jog back round the outside of the line
    const t0 = free + (won ? span : 1.3), f = cl((t - t0) / (ROUND - .1 - t0), 0, 1), m = [(end[0] + home[0]) / 2, -9]; this.go(i, ...at([0, 1].map(k => (1 - f) ** 2 * end[k] + 2 * f * (1 - f) * m[k] + f * f * home[k])), dt, at([0, 0]));
  }
  private keeper(i: number, s: Shot, t: number, dt: number, at: (p: number[]) => [number, number], ball: [number, number]) {
    const save = s.end === 'save', reach = 1.25, sway = Math.sin(this.time * 1.9) * .5, react = KICK + s.flight * .32, land = KICK + s.flight, aim = s.aim[0], far = save ? Math.max(0, Math.abs(aim) - reach) : 1.7, tall = save && Math.abs(aim) < 1.1, go = ss(t, react, land), back = ss(t, land + 1.3, land + 3), w = THREE.MathUtils.lerp(THREE.MathUtils.lerp(sway, tall ? aim : s.dive * far, go), sway, back), busy = t > react && t < land + 1.4, o = this.go(i, ...at([.75, w]), dt, busy ? at([20, w]) : ball, busy);
    if (!busy) { const ready = ss(t, .4, 1.2) * (1 - ss(t, land, land + 1)); o.y -= .1 * ready; o.leg = [o.leg[0] + .4 * ready, o.leg[1] + .4 * ready]; o.knee = [o.knee[0] + .75 * ready, o.knee[1] + .75 * ready]; o.lean += .25 * ready; o.side = [.14 + .75 * ready, .14 + .75 * ready]; o.arm = [.05 + .5 * ready, .05 + .5 * ready]; if (t > land + 1.4) o.lean += .2 * (1 - ss(t, land + 1.4, land + 2)); return; }
    const up = 1 - ss(t, land + .85, land + 1.4), h = s.aim[1]; if (tall) { o.arm = [2.7 * go * up, 2.7 * go * up]; o.elbow = [.15, .15]; o.y = Math.max(0, h - 1.9) * go * (1 - ss(t, land, land + .3)); if (h < 1.3) { o.arm = [1.1 * go * up, 1.1 * go * up]; o.y = -.35 * go * up; o.leg = [.9 * go * up, .9 * go * up]; o.knee = [1.6 * go * up, 1.6 * go * up]; } return; }
    // body level with the ball in the air, then flat on the turf
    const face = this.players[i].face, end = at([.75, s.dive]), mid = at([.75, 0]), local = Math.sign((end[0] - mid[0]) * Math.cos(face) - (end[1] - mid[1]) * Math.sin(face)) || 1, fall = ss(t, land, land + .32), high = (save ? h : 1.1) - .9; o.roll = -local * 1.5 * go * up; o.y = THREE.MathUtils.lerp(high * go, -.7, fall) * (fall > 0 ? up : 1); o.arm = [2.95 * go * up, 2.95 * go * up]; o.elbow = [.1, .1]; o.side = [.08, .08]; o.leg = [.25 * go * up, -.15 * go * up]; o.knee = [.7 * go * up, .15];
  }
  /** Three players keep the ball going in the centre circle while the triangle slowly turns. */
  private triangle(dt: number) {
    const T = 1.7, n = Math.floor(this.time / T), t = this.time - n * T, spot = (k: number): [number, number] => { const a = k * 2.0944 + this.time * .05; return [Math.cos(a) * 7, Math.sin(a) * 7]; }, a = n % 3, b = (n + 1) % 3, A = spot(a), C = spot(b), f = cl(t / 1.15, 0, 1), e = 1 - (1 - f) ** 1.6, foot = (p: [number, number]): [number, number] => [p[0] * .93, p[1] * .93], p = foot(A), q = foot(C), x = p[0] + (q[0] - p[0]) * e, z = p[1] + (q[1] - p[1]) * e, lob = n % 4 === 3 ? 1.9 * 4 * f * (1 - f) : 0;
    this.ball(14, x, BALL_R + lob, z); for (let k = 0; k < 3; k++) { const o = this.go(PER_GOAL * 2 + k, ...spot(k), dt, k === a && t < .5 ? C : [x, z]); if (k === a) this.kick(o, t, .7); if (k === b) this.kick(o, t - T, .7); }
  }
  /** Keepy-uppy: foot, foot, knee, head. */
  private juggle(dt: number) {
    const i = PER_GOAL * 2 + 3, T = .72, n = Math.floor(this.time / T), t = this.time - n * T, f = t / T, x = 4, z = 25, o = this.go(i, x, z, dt, [x - 5, z - 12]), F = this.players[i].face, H = [.35, .35, .8, 1.95], h0 = H[n % 4], h1 = H[(n + 1) % 4], out = [.42, .42, .34, .16], R = THREE.MathUtils.lerp(out[n % 4], out[(n + 1) % 4], f); this.ball(15, x + Math.sin(F) * R, h0 + (h1 - h0) * f + 4.905 * T * T * f * (1 - f), z + Math.cos(F) * R);
    const hit = (k: number, d: number) => { const w = Math.exp(-((d / .13) ** 2)); if (k === 3) { o.lean += .12 * w; o.y += .05 * w; } else { const l = k === 1 ? 0 : 1; o.leg[l] = k === 2 ? 1.35 * w : .65 * w; o.knee[l] = .06 + (k === 2 ? 1.5 : .25) * w; } }; hit(n % 4, t); if (t > T / 2) hit((n + 1) % 4, t - T); o.side = [.7, .7]; o.elbow = [.5, .5];
  }
  private advance(dt: number) { this.time += dt; this.drill(0, dt); this.drill(1, dt); this.triangle(dt); this.juggle(dt); this.players.forEach((p, i) => this.place(i, p)); for (const m of Object.values(this.parts)) m.instanceMatrix.needsUpdate = true; }
  private place(i: number, p: Player) {
    const o = p.pose, { M, A, B, J, parts } = this; M.makeTranslation(p.x, .92 + o.y, p.z).multiply(J.makeRotationY(p.face)).multiply(J.makeRotationZ(o.roll)).multiply(J.makeRotationX(o.lean)); for (const k of ['torso', 'hips', 'head', 'hair']) parts[k].setMatrixAt(i, M);
    for (const s of [0, 1]) { const k = i * 2 + s, d = s ? -1 : 1; A.copy(M).multiply(J.makeTranslation(d * .095, -.02, 0)).multiply(J.makeRotationAxis(X, -o.leg[s] - o.lean * .6 * (Math.abs(o.lean) < .6 ? 1 : 0))); parts.shorts.setMatrixAt(k, A); parts.thigh.setMatrixAt(k, A); B.copy(A).multiply(J.makeTranslation(0, -.42, 0)).multiply(J.makeRotationAxis(X, o.knee[s])); parts.shin.setMatrixAt(k, B);
      A.copy(M).multiply(J.makeTranslation(d * .225, .5, 0)).multiply(J.makeRotationAxis(Z, d * o.side[s])).multiply(J.makeRotationAxis(X, -o.arm[s])); parts.sleeve.setMatrixAt(k, A); B.copy(A).multiply(J.makeTranslation(0, -.25, 0)).multiply(J.makeRotationAxis(X, -o.elbow[s])); parts.fore.setMatrixAt(k, B); }
  }
  /** near: whether anyone is close enough to see them; open: whether the arena is in use at this hour. */
  update(dt: number, near: boolean, open: boolean) { this.group.visible = near && open; if (this.group.visible && dt > 0) this.advance(dt); }
}

