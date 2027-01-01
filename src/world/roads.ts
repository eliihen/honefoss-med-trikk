import * as THREE from 'three';
import type { Bridge, Lines } from '../data'; import type { Ground } from './terrain'; import type { Levels } from './water'; import { cell, col, Mesher, RPoint } from './ribbon'; import { baked } from './still'; import { lanesOf, Markings, type MPoint } from './markings'; import { cut } from './cut'; import { pack, type Packed, unpack } from '../load/pack'; import { yardGone } from './stationplan';
import { goneBridge } from '../sim/styggdalen'; import { C, OLD, OLD_REACH, R, replacedRoad } from '../sim/roundabout'; import { walkGone } from '../sim/haug';
const T = 512, key = (x: number, z: number) => `${Math.floor(x / T)},${Math.floor(z / T)}`;
export const plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
/** Pulls a surface towards the camera in depth only, so that ground drawn with coarser triangles never cuts through it. */
export const LIFT = (m: string) => `#include <project_vertex>\n{ float L=length(mvPosition.xyz); gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.4,(${m}+L*.005)/L)),1.); }`;
export const flat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
flat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', LIFT('.5')); };
/** 1 while the new roundabout shows: today's roads and tram paving are then left out inside it. */
export const hole = { value: 0 };
const HOLE = [[C, R.foot1], [OLD.c, OLD.r]].map(([o, r]) => `distance(vHole,vec2(${((o as number[])[0]).toFixed(2)},${(-(o as number[])[1]).toFixed(2)}))<${(r as number).toFixed(2)}`).join('||');
function punch<M extends THREE.Material>(m: M): M {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${key}|hole`; // the shader is told apart by what it was before
  m.onBeforeCompile = (s, r) => { first.call(m, s, r); s.uniforms.uHole = hole; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHole;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHole=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHole; uniform float uHole;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uHole>.5&&(${HOLE})) discard;`); };
  return m;
}
punch(flat);
/** Tiles that only show within a certain distance. */
export class Tiles { group = baked(new THREE.Group()); private m = new Map<string, Mesher>(); constructor(private range: number, private mat: THREE.Material, private extra = false, private shadow = false, private receive = true) {}
  at(x: number, z: number) { const k = key(x, z); if (!this.m.has(k)) this.m.set(k, new Mesher(this.extra)); return this.m.get(k)!; }
  finish() { for (const m of this.m.values()) if (m.n) this.show(m.geometry()); this.m.clear(); return this; }
  /** The finished tiles, for sending from a worker, and the way back. */
  pack() { return (this.group.children as THREE.Mesh[]).map(o => pack(o.geometry)); }
  put(all: Packed[]) { for (const p of all) this.show(unpack(p)); return this; }
  private show(g: THREE.BufferGeometry) { const o = new THREE.Mesh(g, this.mat); o.castShadow = this.shadow; o.receiveShadow = this.receive; o.matrixAutoUpdate = false; this.group.add(o); }
  update(c: THREE.Vector3, f: number) { for (const o of this.group.children as THREE.Mesh[]) { const s = o.geometry.boundingSphere!; o.visible = s.center.distanceTo(c) - s.radius < this.range * f; } } }
export function dense(p: RPoint[], st: number) { const o: RPoint[] = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / st)); for (let k = 1; k <= n; k++) { const t = k / n; o.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }); } } return o; }
/** A track as the stretches it is drawn in, one after the other without gaps: every piece of up to 6 m goes to the group its middle is in. */
export function stretches(q: RPoint[], group: (x: number, z: number) => number) { const o: [number, RPoint[]][] = [], d = dense(q, 6); for (let i = 1; i < d.length; i++) { const a = d[i - 1], b = d[i], g = group((a.x + b.x) / 2, (a.z + b.z) / 2), last = o[o.length - 1]; if (last && last[0] === g) last[1].push(b); else o.push([g, [{ ...a }, b]]); } return o; }
/** Is a point within 3 m of the middle of a railway track, where nothing can grow? The height scan takes some overhead line masts for trees. */
export function onTrack(rails: Lines['rails']) { const C = 8, spots = new Map<number, RPoint[]>(); for (const [k, p] of rails) { if (k) continue; const q: RPoint[] = []; for (let i = 0; i < p.length; i += 2) q.push({ x: p[i] / 10, y: 0, z: -p[i + 1] / 10 }); for (const o of dense(q, 1)) { const c = cell(Math.floor(o.x / C), Math.floor(o.z / C)); if (!spots.has(c)) spots.set(c, []); spots.get(c)!.push(o); } }
  return (x: number, z: number) => { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (spots.get(cell(a, b))?.some(o => Math.hypot(o.x - x, o.z - z) < 3)) return true; return false; }; }
/** Cut a line into pieces that stay inside one tile. */
function pieces<P extends RPoint>(q: P[], f: (part: P[]) => void) { let part = [q[0]], k = key(q[0].x, q[0].z); for (let i = 1; i < q.length; i++) { part.push(q[i]); const n = key(q[i].x, q[i].z); if (n !== k || i === q.length - 1) { if (part.length > 1) f(part); part = [q[i]]; k = n; } } }
export class Decks { // height of bridge decks, for cars and people
  pack() { return Float64Array.from([...this.g.values()].flat(2)); }
  put(a: Float64Array) { for (let i = 0; i < a.length; i += 4) this.add(a[i], a[i + 1], a[i + 2], a[i + 3]); }
  private g = new Map<number, [number, number, number, number][]>(); add(x: number, y: number, z: number, w: number) { const k = cell(Math.round(x / 12), Math.round(z / 12)); if (!this.g.has(k)) this.g.set(k, []); this.g.get(k)!.push([x, y, z, w]); }
  at(x: number, z: number, near = 1e9) { let best: number | null = null, bd = 1e9; const i = Math.round(x / 12), j = Math.round(z / 12); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = this.g.get(cell(i + a, j + b)); if (l) for (const [X, Y, Z, w] of l) { const d = Math.hypot(X - x, Z - z); if (d < w / 2 + 1.5 && d < bd && Math.abs(Y - near) < 1e8) { bd = d; best = Y; } } } return best; } }
/** Cuts a road where `far` changes; the pieces share the point between them. True for the near ones. */
function split(q: MPoint[], far: (o: MPoint) => boolean) { const o: [MPoint[], boolean][] = [[[q[0]], !far(q[0])]]; for (let i = 1; i < q.length; i++) { const l = o[o.length - 1]; l[0].push(q[i]); if (!far(q[i]) !== l[1]) o.push([[q[i]], !far(q[i])]); } return o.filter(e => e[0].length > 1); }
type Box = (x: number, z: number) => boolean;
/** Asphalt, gravel and their markings and street light, for a Mesher with the road numbers in it. */
export function asphalt(night: { value: number }) {
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    mat.onBeforeCompile = s => { s.uniforms.uNight = night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aR; attribute vec4 aM; varying vec3 vR; varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR; vM=aM;').replace('#include <project_vertex>', LIFT('.22+.035*(5.-floor(aR.z/100.))'));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; varying vec4 vM; uniform float uNight;').replace('#include <emissivemap_fragment>', `if(vR.z<300.){ vec2 q=vec2((fract(vR.y/34.)-.5)*34.,vR.x-(vR.z-floor(vR.z/100.)*100.)*.4); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*uNight*(.05+.95*exp(-dot(q,q)/42.)); }`).replace('#include <map_fragment>', `float c=floor(vR.z/100.), hw=(vR.z-c*100.)*.5; float f=max(fwidth(vR.x),.01); vec3 a=vec3(.155,.157,.165); if(c>1.5)a=vec3(.2,.2,.205); if(c>2.5)a=vec3(.46,.42,.37); if(c>3.5)a=vec3(.26,.255,.25); if(c>4.5)a=vec3(.40,.35,.27);
        float m=0., lanes=floor(vM.w+.5), full=vM.x+hw;
        if(lanes>1.5){ float u=(vR.x+vM.x)/full*lanes, k=clamp(floor(u+.5),1.,lanes-1.); m=(1.-smoothstep(.06,.06+f,abs(u-k)*full/lanes))*step(fract(vR.y/9.),c<.5?.36:.2); }
        if(c<.5&&lanes>.5) m=max(m,1.-smoothstep(.06,.06+f,min(abs(vR.x+vM.x-vM.y),abs(hw-vM.z-vR.x)))); if(c<2.5&&c>.5) a=mix(a,vec3(.42,.41,.39),smoothstep(-f,f,abs(vR.x)-hw+.16)); diffuseColor.rgb=mix(a,vec3(.72),m*.8);`); };
  return mat;
}
/** All that a worker lays out for the page. */
export interface RoadsData { roads: Packed[]; old: Packed[]; rails: Packed[]; sidings: Packed[]; yard: Packed[]; path: Packed[]; bridges: Packed[]; spans: Packed[]; decks: Float64Array; oldLines: Roads['oldLines'] }
export class Roads {
  night = { value: 0 }; roads: Tiles; rails: Tiles; /** Stretches of siding that make way for the platforms of the green line in phase 4. */ sidings: Tiles; /** Sidings that make way for the new station when Ringeriksbanen is on. */ yard: Tiles; /** The path by Haugsbygd ungdomsskole, where the tram stop comes in phase 3. */ path: Tiles; bridges: Tiles; /** Bridges that make way for the new E16 junction when Ringeriksbanen is on. */ spans: Tiles; decks = new Decks();
  /** Streets that make way for the new roundabout, and their lines: east, north, and the width. */ old: Tiles; oldLines: { p: [number, number][]; w: number; kind: number }[] = [];
  constructor() {
    const mat = cut(punch(asphalt(this.night)), true); this.roads = new Tiles(1100, mat, true); this.old = new Tiles(1100, mat, true); this.path = new Tiles(1100, mat, true);
    this.rails = new Tiles(1500, flat); this.sidings = new Tiles(1500, flat); this.yard = new Tiles(1500, flat); this.bridges = new Tiles(5000, plain, false, true); this.spans = new Tiles(5000, plain, false, true);
  }
  pack(): RoadsData { return { roads: this.roads.pack(), old: this.old.pack(), rails: this.rails.pack(), sidings: this.sidings.pack(), yard: this.yard.pack(), path: this.path.pack(), bridges: this.bridges.pack(), spans: this.spans.pack(), decks: this.decks.pack(), oldLines: this.oldLines }; }
  put(d: RoadsData) { for (const k of ['roads', 'old', 'rails', 'sidings', 'yard', 'path', 'bridges', 'spans'] as const) this[k].put(d[k]); this.decks.put(d.decks); this.oldLines = d.oldLines; return this; }
  /** Works out every road, railway and bridge. Takes about half a second, so it runs in a worker. */
  lay(lines: Lines, G: Ground, water: Levels, railSkip: Box, painted: Box = () => false, own: (b: Bridge) => boolean = () => false, platform: Box = () => false, station: (way: { x: number; z: number }[]) => Box = yardGone) {
    const W = col('#fff'), marks = new Markings(lines.roads);
    lines.roads.forEach(([c, w, p, one], id) => { if (c === 5) return; const q: RPoint[] = []; for (let i = 0; i < p.length; i += 2) q.push({ x: p[i] / 10, y: 0, z: -p[i + 1] / 10 });
      const gone = replacedRoad(c, q.map(o => [o.x, -o.z])), far = (o: RPoint) => Math.hypot(o.x - OLD.c[0], -o.z - OLD.c[1]) > OLD_REACH;
      const runs: MPoint[][] = [[]]; for (const o of marks.along(dense(q, 2.2), id, c, w, one)) painted(o.x, o.z) ? runs[runs.length - 1].length && runs.push([]) : runs[runs.length - 1].push(o);
      const cols = w > 45 ? [0, 1 / 3, 2 / 3, 1] : [0, .5, 1], lanes = lanesOf(c, w, one);
      for (const run of runs) if (run.length > 1) for (const [part, tiles] of gone ? split(run, far) : [[run, false] as const]) for (const [bit, moved] of c === 4 && !tiles ? split(part as MPoint[], o => !walkGone(o.x, o.z)) : [[part as MPoint[], false] as const]) { if (tiles) this.oldLines.push({ p: part.map(o => [o.x, -o.z]), w: w / 10, kind: c }); pieces(bit, s => this.surface((moved ? this.path : tiles ? this.old : this.roads).at(s[0].x, s[0].z), s, cols, w / 20, .08 + (5 - c) * .012, c * 100 + w / 10, lanes, W, G)); } }); this.roads.finish(); this.old.finish(); this.path.finish();
    // existing railway: ballast, sleepers as a darker band, two rails
    const sets = [this.rails, this.sidings, this.yard]; const bal = col('#8b8178'), sl = col('#5c524a'), st = col('#a7a29c');
    for (const [k, p] of lines.rails) { if (k) continue; const q: RPoint[] = []; for (let i = 0; i < p.length; i += 2) q.push({ x: p[i] / 10, y: 0, z: -p[i + 1] / 10 }); const taken = station(q);
      for (const [g, part] of stretches(q, (x, z) => railSkip(x, z) ? -1 : platform(x, z) ? 1 : taken(x, z) ? 2 : 0)) { if (g < 0) continue; for (const o of part) o.y = G.h(o.x, o.z); pieces(part, s => { const m = sets[g].at(s[0].x, s[0].z); m.strip(s, -1.9, 1.9, bal, .10); m.strip(s, -1.2, 1.2, sl, .14); for (const r of [-.7175, .7175]) m.beam(s, r - .035, r + .035, .1, .3, st, false); }); } } for (const t of sets) t.finish();
    for (const b of lines.bridges) if (own(b)) for (let i = 0; i < b.p.length; i += 3) this.decks.add(b.p[i], b.p[i + 2], -b.p[i + 1], b.w); else this.bridge(b, G, water); this.bridges.finish(); this.spans.finish(); return this;
  }
  /** Asphalt from the left edge, which may vary along the road, to hw on the right. Columns run from left (0) to right (1). */
  private surface(M: Mesher, q: MPoint[], cols: number[], hw: number, dy: number, cls: number, lanes: number, c: THREE.Color, G: Ground) {
    let s = 0; const N = cols.length; q.forEach((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, hx = (b.x - a.x) / L, hz = (b.z - a.z) / L; if (i) s += Math.hypot(o.x - a.x, o.z - a.z);
      for (let k = 0; k < N; k++) { const l = -o.left + (o.left + hw) * cols[k], x = o.x - hz * l, z = o.z + hx * l, n = M.v(x, G.h(x, z) + dy, z, c, l, s, cls); M.m.push(o.left, o.inL, o.inR, lanes); if (i && k) M.ix.push(n - N - 1, n - 1, n - N, n - N, n - 1, n); } });
  }
  private bridge(b: Bridge, G: Ground, water: Levels) {
    const q: RPoint[] = []; for (let i = 0; i < b.p.length; i += 3) q.push({ x: b.p[i], y: b.p[i + 1 + 1], z: -b.p[i + 1] }); const M = (goneBridge(b) ? this.spans : this.bridges).at(q[0].x, q[0].z), w = b.w / 2 + (b.k === 'road' ? .9 : .2), conc = col(b.k === 'rail' ? '#6f7274' : '#b3ada2'), big = /Hønefoss bru|Kvernbergsund/.test(b.name), th = big ? 1.5 : b.k === 'path' ? .5 : 1;
    M.beam(q, -w, w, -th, 0, conc); if (b.k !== 'rail') M.strip(q, -b.w / 2, b.w / 2, col(b.k === 'path' ? '#8a8680' : '#4a4b4f'), .02); if (b.k === 'road') { M.beam(q, -w, -b.w / 2, 0, .14, col('#a9a59b')); M.beam(q, b.w / 2, w, 0, .14, col('#a9a59b')); }
    if (b.k === 'rail') { M.strip(q, -1.3, 1.3, col('#5c524a'), .35); for (const r of [-.7175, .7175]) M.beam(q, r - .035, r + .035, .5, .74, col('#a7a29c'), false); for (const s of [-w, w]) M.beam(q, s - .15, s + .15, -1.6, .9, col('#59625f')); }
    let run = 0; const rail = col('#5d6265'), span = big ? 24 : 26; let total = 0; for (let i = 1; i < q.length; i++) total += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z); const n = Math.max(1, Math.round(total / span)), gap = total / n; let next = gap;
    q.forEach((o, i) => { if (i) run += Math.hypot(o.x - q[i - 1].x, o.z - q[i - 1].z); this.decks.add(o.x, o.y, o.z, b.w);
      if (run >= next - 2 && run < total - 6) { next += gap; const g = Math.min(G.h(o.x, o.z), water.level(o.x, o.z) ?? 1e9) - 2, a = q[Math.max(0, i - 1)], e = q[Math.min(q.length - 1, i + 1)], ang = Math.atan2(-(e.z - a.z), e.x - a.x); if (o.y - g > 3.5 && G.h(o.x, o.z) < o.y - 2) { M.box(o.x, g, o.z, big ? 2 : 1.1, o.y - th - g, w * 1.7, ang, conc); if (big) M.box(o.x, g, o.z, 3.4, 3.2, w * 2, ang, col('#9b958a')); } } });
    if (b.k !== 'rail') for (const s of [-w + .1, w - .1]) { M.beam(q, s - .04, s + .04, 1.05, 1.13, rail); M.beam(q, s - .02, s + .02, .55, .59, rail); this.posts(M, q, s, rail); }
  }
  private posts(M: Mesher, q: RPoint[], s: number, c: THREE.Color) { const d = dense(q, 2.2); d.forEach((o, i) => { const a = d[Math.max(0, i - 1)], e = d[Math.min(d.length - 1, i + 1)], L = Math.hypot(e.x - a.x, e.z - a.z) || 1, hx = (e.x - a.x) / L, hz = (e.z - a.z) / L; const x = o.x - hz * s, z = o.z + hx * s; M.beam([{ x: x - hx * .035, y: o.y, z: z - hz * .035 }, { x: x + hx * .035, y: o.y, z: z + hz * .035 }], -.035, .035, 0, 1.1, c, false); }); }
}
