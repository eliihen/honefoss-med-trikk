import * as THREE from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLACES, SEATS, Sim, Tram } from '../sim/sim'; import type { Kit } from '../trams/kit'; import { leaves } from '../trams/kit'; import { boardTexture, halfAt, profile } from '../trams/build'; import { P3, SEC } from '../sim/network'; import { lie } from '../sim/cars'; import { BLUE, GREEN_LINE, RED } from '../world/tramway';
const HW = 1.325, DX = [-1.5, 0], MAX = 48;
export type V3 = [number, number, number]; type V = V3;
export class B { p: number[] = []; c: number[] = [];
  quad(a: V, b: V, c: V, d: V, col: THREE.Color) { for (const v of [a, b, c, a, c, d]) { this.p.push(...v); this.c.push(col.r, col.g, col.b); } }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, h: string | THREE.Color) { const c = typeof h === 'string' ? new THREE.Color(h) : h; this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c); this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c); this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c); this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.computeVertexNormals(); return g; } }
/** The proposal's tram keeps the sim's original doors and seats, whatever model is chosen later. */
const DOORS = [5.5, 12, 20, 26.5], LP = PLACES.slice(), LS = SEATS;
const white = '#f4f4f1', dark = '#1b2026', grey = '#8d9498';
/** One 8 m section, x forward, z to the right. nose: closed front end; otherwise a middle section. */
function section(nose: boolean) {
  const body = new B(), glass = new B(), inner = new B(), acc = new B(), x0 = -3.82, x1 = nose ? 2.55 : 3.82, door = nose ? DX[0] : DX[1], W = new THREE.Color(white), D = new THREE.Color(dark), G = new THREE.Color('#10161c');
  for (const s of [-1, 1]) {
    const q = (o: B, a: number, b: number, y0: number, y1: number, z0: number, z1: number, c: THREE.Color) => s > 0 ? o.quad([a, y0, z0 * s], [b, y0, z0 * s], [b, y1, z1 * s], [a, y1, z1 * s], c) : o.quad([b, y0, z0 * s], [a, y0, z0 * s], [a, y1, z1 * s], [b, y1, z1 * s], c);
    for (const [a, b] of [[x0, door - .66], [door + .66, x1]]) { q(body, a, b, .16, .34, HW - .05, HW, new THREE.Color('#5c6469')); q(body, a, b, .34, .98, HW, HW, W); q(acc, a, b, .40, .47, HW + .006, HW + .006, W); q(body, a, b, .98, 1.04, HW, HW - .01, D); q(glass, a, b, 1.04, 2.34, HW - .012, HW - .03, G); const n = Math.max(1, Math.round((b - a) / 1.35)); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; q(body, Math.max(a, x - .045), Math.min(b, x + .045), 1.04, 2.34, HW - .004, HW - .022, D); } inner.box(a, b, .36, .95, s > 0 ? HW - .07 : -HW + .02, s > 0 ? HW - .02 : -HW + .07, '#c9ccca'); }
    q(body, x0, x1, 2.34, 2.52, HW - .03, HW - .05, D); q(body, x0, x1, 2.52, 2.92, HW - .05, 1.12, W); q(body, x0, x1, 2.92, 3.2, 1.12, .72, W); q(body, x0, x1, 3.2, 3.26, .72, 0, new THREE.Color('#d9dad7')); q(body, door - .66, door + .66, .16, .33, HW - .05, HW - .01, new THREE.Color('#5c6469'));
  }
  inner.box(x0, x1 + (nose ? .5 : 0), .28, .355, -HW + .06, HW - .06, '#6f767b'); inner.box(x0, x1, 2.5, 2.56, -1.2, 1.2, '#e8e8e2'); inner.box(x0 + .2, x1 - .2, 2.47, 2.5, -.12, .12, '#fffbe8');
  for (const s of [-1, 1]) inner.box(door - .05, door + .05, .36, 2.5, s * .55 - .02, s * .55 + .02, '#e3b820');
  const lo = nose ? 0 : 8; for (let i = 0; i < LS; i++) { const [u, l, , f] = LP[i]; if (u < lo || u >= lo + 8) continue; const x = lo + 4 - u, bx = x - f * .2; inner.box(x - .2, x + .2, .36, .80, l - .2, l + .2, '#31415f'); inner.box(bx - .04, bx + .04, .7, 1.32, l - .21, l + .21, '#25345a'); }
  body.box(-2.9, nose ? .4 : 2.9, 3.24, 3.5, -.8, .8, '#cfd1cf'); body.box(-2.4, nose ? -.4 : 2.2, 3.5, 3.6, -.55, .55, grey);
  for (const x of nose ? [-.1 - .3 + 1.9] : [-2.2, 2.2]) for (const s of [-1, 1]) body.box(x - .9, x + .9, .08, .3, s * .75 - .1, s * .75 + .1, '#25282b');
  if (nose) {
    inner.box(3, 3.55, .36, 1.02, -.95, .95, '#2a2f34'); inner.box(2.95, 3.3, 1.02, 1.08, -.8, .8, '#1c2024');
    const ys = [.16, .34, .62, .72, .98, 1.2, 1.7, 2.2, 2.5, 2.86, 3.08, 3.2, 3.26], N = 14, depth = [1.25, 1.36, 1.42, 1.42, 1.38, 1.3, 1.07, .8, .62, .38, .2, .05, -.2], wid = [1.28, 1.32, HW, HW, HW, HW, 1.31, 1.3, 1.28, 1.16, .98, .72, .4];
    const P = (r: number, k: number): V => { const a = (k / N - .5) * Math.PI, sx = Math.sin(a), cx = Math.cos(a), z = Math.sign(sx) * Math.pow(Math.abs(sx), .62) * wid[r]; return [x1 + depth[r] * Math.pow(Math.max(0, cx), .62), ys[r], z]; };
    for (let r = 0; r + 1 < ys.length; r++) for (let k = 0; k < N; k++) { const y = (ys[r] + ys[r + 1]) / 2, front = k > 1 && k < N - 2, c = y < .3 ? new THREE.Color('#5c6469') : y > .62 && y < .72 ? W : y < .98 ? W : y < 2.5 ? G : y < 2.86 ? (front ? D : W) : W; (y > .62 && y < .72 ? acc : y > .98 && y < 2.5 && k > 0 && k < N - 1 ? glass : body).quad(P(r, k), P(r + 1, k), P(r + 1, k + 1), P(r, k + 1), c); }
  }
  return { body: body.geo(), glass: glass.geo(), inner: inner.geo(), acc: acc.geo() };
}
const GEOS: Record<string, THREE.BufferGeometry> = {};
/** The proposal's tram standing on straight track, front towards +x, centred on x = 0: [geometry, kind, matrix] for the tram picker. */
export function legacyTram(): [THREE.BufferGeometry, 'body' | 'inner' | 'glass' | 'acc' | 'lamp' | 'lampr', THREE.Matrix4][] {
  if (!GEOS.nb) new TramView({});
  const T = (x: number, z = 0) => new THREE.Matrix4().makeTranslation(x, 0, z), back = T(-12).multiply(new THREE.Matrix4().makeRotationY(Math.PI)), o: ReturnType<typeof legacyTram> = [];
  for (const m of [T(12), back]) o.push([GEOS.nb, 'body', m], [GEOS.ni, 'inner', m], [GEOS.ng, 'glass', m], [GEOS.na, 'acc', m]);
  o.push([GEOS.la, 'lamp', T(12)], [GEOS.la, 'lampr', back]);
  for (const x of [4, -4]) o.push([GEOS.mb, 'body', T(x)], [GEOS.mi, 'inner', T(x)], [GEOS.mg, 'glass', T(x)], [GEOS.ma, 'acc', T(x)]);
  for (const x of [8, 0, -8]) o.push([GEOS.be, 'body', T(x)]); o.push([GEOS.pn, 'body', T(4)]);
  for (const u of DOORS) for (const s of [-1, 1]) for (const e of [-1, 1]) { o.push([GEOS.dl, 'body', T(16 - u + e * .325, s * (HW - .035))], [GEOS.dg, 'glass', T(16 - u + e * .325, s * (HW - .035))]); }
  return o;
}
const nextFrame = { a: { x: 0, y: 0, z: 0 } as P3, b: { x: 0, y: 0, z: 0 } as P3 };
const DEST = ['hverv', 'alme', 'stas', 'oppen', 'jevn', 'haug', 'eggem'];
export class TramView {
  group = new THREE.Group(); lit = { value: 0 }; private m: Record<string, THREE.InstancedMesh> = {}; private rows: THREE.InstancedBufferAttribute; private cnt: Record<string, number> = {}; markers: THREE.Points; private tmp = new THREE.Matrix4(); private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private Z = new THREE.Vector3();
  colours = { blue: new THREE.Color(BLUE), red: new THREE.Color(RED), green: new THREE.Color(GREEN_LINE) }; private uFade = { value: 0 }; frames: { t: Tram; m: THREE.Matrix4[] }[] = [];
  private mat!: { opaque: THREE.Material; glass: THREE.Material; inn: THREE.Material }; private dm!: THREE.MeshBasicMaterial; private gen = new THREE.Group(); private gm: Record<string, THREE.InstancedMesh> = {}; private grow: Record<string, THREE.InstancedBufferAttribute> = {}; kit: Kit | null = null; private doorZ = 0; private lampMat = new THREE.MeshBasicMaterial(); private boardMat: THREE.MeshLambertMaterial | null = null;
  constructor(names: Record<string, string>) {
    const opaque = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 60, specular: '#333333' }), glass = new THREE.MeshPhongMaterial({ color: '#141b22', transparent: true, opacity: .4, shininess: 120, specular: '#8899aa', depthWrite: false }), inn = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lit = this.lit;
    inn.onBeforeCompile = s => { s.uniforms.uLit = lit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uLit*vec3(1.,.9,.72);'); };
    this.mat = { opaque, glass, inn };
    const accent = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N = section(true), M = section(false), strip = (g: THREE.BufferGeometry) => { g.deleteAttribute('color'); return g; };
    const add = (k: string, g: THREE.BufferGeometry, mt: THREE.Material, per: number, shadow = false, order = 0) => { const o = new THREE.InstancedMesh(g, mt, MAX * per); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = shadow; o.renderOrder = order; o.count = 0; this.m[k] = o; this.group.add(o); GEOS[k] = g; return o; };
    add('nb', N.body, opaque, 2, true); add('mb', M.body, opaque, 2, true); add('ni', N.inner, inn, 2); add('mi', M.inner, inn, 2); add('ng', N.glass, glass, 2, false, 4); add('mg', M.glass, glass, 2, false, 4); add('na', strip(N.acc), accent, 2); add('ma', strip(M.acc), accent, 2);
    const bel = new B(); for (let i = -2; i <= 2; i++) bel.box(i * .11 - .035, i * .11 + .035, .3, 3.05, -1.24, 1.24, i % 2 ? '#3a3f44' : '#24282c'); const bg = bel.geo(); { const keep = new B(), dk = new THREE.Color('#2c3035'); for (const s of [-1, 1]) for (let i = -3; i < 3; i++) { const o = i % 2 ? 1.27 : 1.2, n = i % 2 ? 1.2 : 1.27; keep.quad([i * .09, .3, s * o], [i * .09 + .09, .3, s * n], [i * .09 + .09, 2.95, s * n], [i * .09, 2.95, s * o], dk); } keep.quad([-.27, 2.95, -1.2], [.27, 2.95, -1.2], [.27, 2.95, 1.2], [-.27, 2.95, 1.2], dk); keep.quad([-.27, .34, -1.2], [.27, .34, -1.2], [.27, .34, 1.2], [-.27, .34, 1.2], new THREE.Color('#5b6166')); bg.copy(keep.geo()); } add('be', bg, opaque, 3, true);
    const dl = new B(); dl.box(-.32, .32, .36, .5, -.02, .02, dark); dl.box(-.32, -.26, .5, 2.34, -.02, .02, dark); dl.box(.26, .32, .5, 2.34, -.02, .02, dark); dl.box(-.32, .32, 2.26, 2.34, -.02, .02, dark); add('dl', dl.geo(), opaque, 16); const dg = new B(); dg.box(-.26, .26, .5, 2.26, -.008, .008, '#10161c'); add('dg', strip(dg.geo()), glass, 16, false, 4);
    const pn = new B(); pn.box(-.5, .5, 3.55, 3.68, -.5, .5, '#4c5256'); const bar = (a: V, b: V, r: number) => { const g = new THREE.CylinderGeometry(r, r, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); const n = g.toNonIndexed(); n.deleteAttribute('uv'); n.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.getAttribute('position').count * 3).fill(.09), 3)); return n; };
    add('pn', mergeGeometries([pn.geo(), bar([.4, 3.65, 0], [-.75, 4.5, 0], .05), bar([-.75, 4.5, 0], [.35, 5.5, 0], .035), bar([.35, 5.52, -.75], [.35, 5.52, .75], .035), bar([.2, 5.52, -.6], [.2, 5.52, .6], .02)]), opaque, 1, true);
    const lampG = new B(); for (const s of [-1, 1]) lampG.box(3.80, 3.88, .8, .92, s * .82 - .16, s * .82 + .16, white); add('la', strip(lampG.geo()), new THREE.MeshBasicMaterial(), 2);
    // destination displays share one picture with a row per destination
    const c = document.createElement('canvas'); c.width = 512; c.height = 64 * 8; const x = c.getContext('2d')!; x.fillStyle = '#07090c'; x.fillRect(0, 0, 512, 512); x.font = '700 44px "PT Sans","Source Sans 3",sans-serif'; x.textBaseline = 'middle'; const label: Record<string, string> = { hverv: names.hverv, alme: names.alme, stas: names.stas, oppen: 'Heradsbygda', jevn: names.jevn, haug: 'Haugsbygd', eggem: names.eggem }; DEST.forEach((d, i) => { x.fillStyle = '#ffb43a'; x.fillText(label[d], 74, i * 64 + 34, 430); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const pg = new THREE.PlaneGeometry(1.5, .3).rotateY(Math.PI / 2).rotateZ(.5).translate(3.4, 2.67, 0), sg = [-1, 1].map(s => new THREE.PlaneGeometry(1.3, .17).rotateY(s > 0 ? 0 : Math.PI).translate(.9, 2.43, s * (HW - .02))), dgeo = mergeGeometries([pg, ...sg]); this.rows = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2 * 4), 4); dgeo.setAttribute('aRow', this.rows);
    const dm = this.dm = new THREE.MeshBasicMaterial({ map: t }); dm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRow; varying vec4 vR; varying vec2 vQ;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvR=aRow; vQ=uv; vMapUv=vec2(uv.x,1.-(aRow.x+1.-uv.y)/8.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR; varying vec2 vQ;').replace('#include <map_fragment>', '#include <map_fragment>\nif(vQ.x<.115) diffuseColor.rgb=vR.yzw;'); }; add('di', dgeo, dm, 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3));
    this.markers = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexColors: true, uniforms: { uR: { value: 1 }, uFade: this.uFade }, vertexShader: `uniform float uR; varying vec3 vC; varying float vA; void main(){ vC=color; vec4 m=modelViewMatrix*vec4(position,1.); float d=-m.z; vA=smoothstep(380.,900.,d); gl_Position=projectionMatrix*m; gl_PointSize=uR*mix(10.,15.,vA); }`, fragmentShader: `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.86,r); vec3 c=mix(vC,vec3(1.),smoothstep(.62,.74,r)); gl_FragColor=vec4(c,a*vA); 
      #include <colorspace_fragment>
    }` })); this.markers.frustumCulled = false; this.markers.renderOrder = 20; this.group.add(this.gen);
  }
  private put(k: string, m: THREE.Matrix4) { const i = this.cnt[k] = (this.cnt[k] ?? -1) + 1; (this.m[k] ?? this.gm[k]).setMatrixAt(i, m); return i; }
  /** Draws every tram as the chosen model, or as the proposal's tram when kit is null. */
  setModel(kit: Kit | null) {
    for (const o of Object.values(this.gm)) { this.gen.remove(o); o.dispose(); } this.gm = {}; this.grow = {};
    if (this.kit) { const seen = new Set<THREE.BufferGeometry>(); for (const d of this.kit.mods) for (const g of [d.geo.body, d.geo.glass, d.geo.inner, d.geo.sign, d.geo.board]) if (g) seen.add(g); for (const b of this.kit.bogies) seen.add(b.geo); for (const j of this.kit.joints) seen.add(j.geo); for (const p of this.kit.panto) seen.add(p.geo); seen.add(this.kit.leaf.frame); seen.add(this.kit.leaf.glass); seen.forEach(g => g.dispose()); if (this.boardMat) { this.boardMat.map?.dispose(); this.boardMat.dispose(); this.boardMat = null; } }
    this.kit = kit; for (const o of Object.values(this.m)) { o.visible = !kit; o.count = 0; } if (!kit) return;
    const { opaque, glass, inn } = this.mat, add = (k: string, g: THREE.BufferGeometry, mt: THREE.Material, n: number, shadow = false, order = 0) => { const o = new THREE.InstancedMesh(g, mt, MAX * n); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = shadow; o.renderOrder = order; o.count = 0; this.gm[k] = o; this.gen.add(o); return o; };
    if (kit.m.board && kit.mods.some(d => d.geo.board)) this.boardMat = new THREE.MeshLambertMaterial({ map: boardTexture(kit.m.board) });
    kit.mods.forEach((d, i) => { add(`b${i}`, d.geo.body, opaque, 1, true); if (d.geo.board && this.boardMat) add(`r${i}`, d.geo.board, this.boardMat, 1); add(`g${i}`, d.geo.glass, glass, 1, false, 4); add(`i${i}`, d.geo.inner, inn, 1);
      if (d.geo.sign) { const r = this.grow[`s${i}`] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); d.geo.sign.setAttribute('aRow', r); add(`s${i}`, d.geo.sign, this.dm, 1); }
      if (d.geo.lamps.length) { const lb = new B(); for (const l of d.geo.lamps) lb.box(l.pos[0] - .02, l.pos[0] + .02, l.pos[1] - .06, l.pos[1] + .06, l.pos[2] - .13, l.pos[2] + .13, '#ffffff'); const g = lb.geo(); g.deleteAttribute('color'); add(`l${i}`, g, this.lampMat, 1); } });
    const bg = [...new Set(kit.bogies.map(b => b.geo))]; bg.forEach((g, i) => add(`q${i}`, g, opaque, kit.bogies.filter(b => b.geo === g).length, true));
    const jg = [...new Set(kit.joints.map(b => b.geo))]; jg.forEach((g, i) => add(`j${i}`, g, opaque, kit.joints.filter(b => b.geo === g).length, true));
    if (kit.panto.length) add('pa', kit.panto[0].geo, opaque, kit.panto.length, true);
    const nl = kit.doors.reduce((a, d) => a + (d.two ? 2 : 1), 0); add('lf', kit.leaf.frame, opaque, nl); add('lg', kit.leaf.glass, glass, nl, false, 4);
    this.doorZ = halfAt(profile(kit.m.look!), 1.2) - .03;
  }
  private drawKit(k: Kit, t: Tram, c: THREE.Color, row: number, dist: number) {
    const { a, b } = nextFrame, X = this.X, Y = this.Y, Z = this.Z, rot = new THREE.Matrix4().makeRotationY(Math.PI), off = k.off;
    // the bodies stand on their bogies, and the joints sit between the ends of the bodies (see sim/cars.ts)
    const cars = lie(k.cars, t.path, t.s), span = (a: P3, b: P3) => { X.set(a.x - b.x, a.y - b.y, a.z - b.z).normalize(); Z.set(-X.z, 0, X.x).normalize(); Y.crossVectors(Z, X); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2 + .02, (a.z + b.z) / 2); };
    const mm = k.mods.map((d, i) => { const m = span(cars[i].f, cars[i].r); if (d.flip) m.multiply(rot);
      this.put(`b${i}`, m); this.put(`g${i}`, m); if (d.geo.board && this.gm[`r${i}`]) this.put(`r${i}`, m); if (dist < 900) this.put(`i${i}`, m);
      if (d.geo.sign) { const j = this.put(`s${i}`, m); this.grow[`s${i}`].setXYZW(j, row, c.r, c.g, c.b); }
      if (d.geo.lamps.length) this.gm[`l${i}`].setColorAt(this.put(`l${i}`, m), new THREE.Color(d.flip ? '#d01818' : '#fff6da'));
      return m; });
    const at = (u: number) => span(t.path.at(t.s - u - off + 1, a), t.path.at(t.s - u - off - 1, b));
    const bg = [...new Set(k.bogies.map(b => b.geo))]; for (const q of k.bogies) this.put(`q${bg.indexOf(q.geo)}`, at(q.u));
    const jg = [...new Set(k.joints.map(b => b.geo))]; k.joints.forEach((j, i) => { const p = cars[i], q = cars[i + 1], mx = (p.r.x + q.f.x) / 2, my = (p.r.y + q.f.y) / 2, mz = (p.r.z + q.f.z) / 2, to = (e: P3, f: P3, o: P3) => { const L = Math.hypot(e.x - f.x, e.y - f.y, e.z - f.z); o.x += (e.x - f.x) / L; o.y += (e.y - f.y) / L; o.z += (e.z - f.z) / L; }; a.x = b.x = mx; a.y = b.y = my; a.z = b.z = mz; to(p.f, p.r, a); to(q.f, q.r, a); to(p.r, p.f, b); to(q.r, q.f, b); this.put(`j${jg.indexOf(j.geo)}`, span(a, b)); });
    for (const p of k.panto) this.put('pa', mm[p.mod].clone().multiply(new THREE.Matrix4().makeTranslation(p.x, 0, 0)));
    if (dist < 700) { const o = THREE.MathUtils.smoothstep(t.doors, 0, 1), tmp: THREE.Matrix4[] = []; for (const d of k.doors) { tmp.length = 0; for (const l of leaves(d, this.doorZ, d.side === t.side ? o : 0, tmp)) { const m = mm[d.mod].clone().multiply(l); this.put('lf', m); this.put('lg', m); } } }
  }
  update(sim: Sim, cam: THREE.Vector3, dpr: number) {
    this.cnt = {}; this.frames.length = 0; const rot = new THREE.Matrix4().makeRotationY(Math.PI), S = new THREE.Matrix4(), { a, b } = nextFrame, mp = this.markers.geometry.getAttribute('position') as THREE.BufferAttribute, mc = this.markers.geometry.getAttribute('color') as THREE.BufferAttribute; let n = 0; (this.markers.material as THREE.ShaderMaterial).uniforms.uR.value = dpr;
    for (const t of sim.trams.slice(0, MAX)) {
      const c = this.colours[t.line], mats: THREE.Matrix4[] = []; t.path.at(t.s - 16, a); mp.setXYZ(n, a.x, a.y + 3, a.z); mc.setXYZ(n, c.r, c.g, c.b); n++; const dist = Math.hypot(a.x - cam.x, a.y - cam.y, a.z - cam.z);
      for (let k = 0; k < 4; k++) { t.path.at(t.s - k * SEC, a); t.path.at(t.s - (k + 1) * SEC, b); this.X.set(a.x - b.x, a.y - b.y, a.z - b.z).normalize(); this.Z.set(-this.X.z, 0, this.X.x).normalize(); this.Y.crossVectors(this.Z, this.X); mats.push(new THREE.Matrix4().makeBasis(this.X, this.Y, this.Z).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2 + .02, (a.z + b.z) / 2)); }
      this.frames.push({ t, m: mats }); if (dist > 3500) continue;
      if (this.kit) { this.drawKit(this.kit, t, c, Math.max(0, DEST.indexOf(sim.destOf(t.svc, t.call))), dist); continue; }
      const row = DEST.indexOf(sim.destOf(t.svc, t.call)), front = mats[0], back = mats[3].clone().multiply(rot);
      for (const [q, end] of [[front, 0], [back, 1]] as const) { this.put('nb', q); this.m.na.setColorAt(this.put('na', q), c); if (dist < 900) { this.put('ni', q); } this.put('ng', q); this.m.la.setColorAt(this.put('la', q), new THREE.Color(end ? '#d01818' : '#fff6da')); const i = this.put('di', q); this.rows.setXYZW(i, Math.max(0, row), c.r, c.g, c.b); }
      for (const k of [1, 2]) { this.put('mb', mats[k]); this.put('mg', mats[k]); if (dist < 900) this.put('mi', mats[k]); this.m.ma.setColorAt(this.put('ma', mats[k]), c); }
      this.put('pn', mats[1]); for (let k = 1; k < 4; k++) { t.path.at(t.s - k * SEC, a); this.X.setFromMatrixColumn(mats[k - 1], 0).add(this.Y.setFromMatrixColumn(mats[k], 0)).normalize(); this.Z.set(-this.X.z, 0, this.X.x).normalize(); this.Y.crossVectors(this.Z, this.X); this.put('be', this.tmp.makeBasis(this.X, this.Y, this.Z).setPosition(a.x, a.y + .02, a.z)); }
      if (dist < 700) DOORS.forEach((u, d) => { const k = Math.floor(u / SEC), x = 4 - (u - k * SEC); for (const s of [-1, 1]) { const o = s === t.side ? THREE.MathUtils.smoothstep(t.doors, 0, 1) : 0; for (const e of [-1, 1]) { S.makeTranslation(x + e * (.325 + .6 * o), 0, s * (HW - .035 + .075 * Math.min(1, o * 6))); S.premultiply(mats[k]); this.put('dl', S); this.put('dg', S); } } void d; });
    }
    for (const [k, m] of [...Object.entries(this.m), ...Object.entries(this.gm)]) { m.count = (this.cnt[k] ?? -1) + 1; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.rows.needsUpdate = true; for (const r of Object.values(this.grow)) r.needsUpdate = true; this.markers.geometry.setDrawRange(0, n); mp.needsUpdate = mc.needsUpdate = true;
  }
}
