import * as THREE from 'three'; import type { Ground, Patch } from './terrain'; import { frame, Kit, P2, P3, type Paint } from './kit'; import { Foliage, leafMaterial } from './plants'; import { carGeometry } from './nature';
import { buildDevelopments, developmentClear } from './developments'; import { tippenSite } from '../sim/tippen';
import { handlingensMenn } from './banner';
import { buildKuben } from './kuben';
import type { AdScreen } from './adscreen'; import { Alles, ALLES_BUILDINGS, allesClear } from './alles';
import { BRUTORGET_BUILDINGS, brutorgetClear, buildBrutorget } from './brutorget';
import { buildSentrum, SENTRUM_BUILDINGS, sentrumClear } from './sentrum';
import { buildK13, k13Clear } from './k13';
import { buildTorv, TORV_BUILDINGS, torvClear } from './torv';
import { ARENA_BUILDINGS, arenaClear } from './arena';
import { KARTVERKET_BUILDINGS, kartverketClear } from './kartverket';
import { FACTORY_BUILDINGS, factoryClear } from './leivvidar';
import { TWIST_BUILDINGS, twistClear } from './twist'; import { RINGKOLLEN_BUILDINGS, ringkollenClear } from './ringkollen';
import { pierClear } from './verkevika';
import { GLASS_BUILDINGS, glassClear } from './glassverk';
import { PRISON_BUILDINGS, prisonClear } from './fengselet';
import { Memorial } from './memorial';
import { PLACES_BUILDINGS, placesClear } from './places'; import { buildKvartalet, KVARTALET_BUILDINGS } from './kvartalet';
import { buildNordretorv } from './nordretorv'; import { NORDRETORV_BUILDINGS, nordretorvClear } from './nordretorvplan';
import { buildStation, STATION_BUILDINGS, stationClear } from './station';
/** Buildings modelled by hand here instead of from the general footprint code. */
export const HERO = new Set([...PLACES_BUILDINGS, ...TWIST_BUILDINGS, ...RINGKOLLEN_BUILDINGS, ...GLASS_BUILDINGS, ...PRISON_BUILDINGS, ...KARTVERKET_BUILDINGS, ...FACTORY_BUILDINGS, ...KVARTALET_BUILDINGS, ...ARENA_BUILDINGS, ...TORV_BUILDINGS, ...SENTRUM_BUILDINGS, ...STATION_BUILDINGS, ...NORDRETORV_BUILDINGS, 300732964, 206371586, 681415635, 188693681, 188693683, 188693684, 188693685, 540256987, ...ALLES_BUILDINGS, ...BRUTORGET_BUILDINGS, 690055737, 706934034, 706934041, 706934048, 708180093, 1041658692, 690055736, 707085373, 707085374]);
/** Bridges drawn here; the general code only keeps their deck heights. */
export const heroBridge = (b: { name: string; k: string; p: number[] }) => /Hønefoss bru|Begna bru/.test(b.name) || (b.k === 'path' && Math.hypot(b.p[0] - 6.9, b.p[1] - 69.6) < 2);
/** Ground that is planted and parked by hand: no automatic trees or cars. */
const inside = (x: number, n: number, p: P2[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const CLEAR: P2[] = [[-66, -48], [-14, -100], [6, -100], [40, -72], [92, -52], [90, -20], [60, 0], [56, 20], [26, 70], [6, 76], [-2, 100], [-40, 100], [-50, 98], [-114, 100], [-114, -48]];
export const heroClear = (x: number, z: number) => placesClear(x, z) || nordretorvClear(x, z) || twistClear(x, z) || ringkollenClear(x, z) || glassClear(x, z) || pierClear(x, z) || prisonClear(x, z) || arenaClear(x, z) || factoryClear(x, z) || kartverketClear(x, z) || torvClear(x, z) || stationClear(x, z) || k13Clear(x, z) || sentrumClear(x, z) || developmentClear(x, z) || allesClear(x, z) || brutorgetClear(x, z) || inside(x, -z, CLEAR) || (x > -100 && x < -40 && -z > 122 && -z < 156) || (x > -240 && x < -110 && -z > 100 && -z < 160);
/** The street runs level up to the bridge deck; the scan has the bank of the tailrace here instead. */
export const fillBridgehead = (p: Patch) => p.fill([[-66.5, -18], [-61.6, -12.5], [-60.7, -7.6], [-55, -6.6], [-45.5, -9.6], [-45.5, -16]], e => 74.68 + .65 * Math.min(1, Math.max(0, (-54 - e) / 6)));
const BRICK = '#d68e79', WHITE = '#e4e0d6';
export class Centre {
  private planned = new Kit(); private existing = new Kit(); private lloydsNew = new Kit(); private lloydsNow = new Kit(); private phase = 3; private tippen = false; private lloyds = true;
  setPhase(phase: number) { this.phase = phase; this.planned.group.visible = phase > 0; this.existing.group.visible = phase === 0; this.lloydsNew.group.visible = phase > 0 && this.lloyds; this.lloydsNow.group.visible = !this.lloydsNew.group.visible; this.lot.group.visible = !this.tippen; }
  /** Today's Tippen makes way while the proposal for it is shown (world/tippen.ts). */
  setTippen(on: boolean) { this.tippen = on; this.setPhase(this.phase); }
  /** With the tram: the planned Lloyds development (on), or the Lloyds buildings as they stand today (off). */
  setLloyds(on: boolean) { this.lloyds = on; this.setPhase(this.phase); }
  kit = new Kit(); group = this.kit.group;
  /** What stands on Tippen today. A kit of its own, hidden while the proposal for Tippen is shown. */
  private lot = new Kit(); private lotLamps: P3[] = [];
  lamps: P3[] = []; private leaf: THREE.MeshLambertMaterial; falls: THREE.ShaderMaterial; private glows: THREE.Points[] = []; private memorial!: Memorial;
  constructor(private G: Ground, private tram: Float32Array, time: { value: number }, amb: { value: number }, noise: THREE.Texture) {
    this.leaf = leafMaterial(); this.falls = new THREE.ShaderMaterial({ uniforms: { uTime: time, uAmb: amb, uN: { value: noise }, uCol: { value: new THREE.Color('#ffffff') } }, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float uTime,uAmb; uniform sampler2D uN; uniform vec3 uCol; void main(){ float a=texture2D(uN,vec2(u.x/2.6,u.y/26.+uTime*.16)).r, b=texture2D(uN,vec2(u.x/.9+.3,u.y/17.+uTime*.23)).r; float f=smoothstep(.36,.66,a*.55+b*.5); vec3 c=mix(vec3(.20,.19,.165),uCol*1.15,f)*uAmb; gl_FragColor=vec4(c,mix(.55,.97,f));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  }
  /** Puts up the buildings, one at a time. */
  *build(carMat: THREE.Material, time: { value: number }) {
    const K = this.kit, G = this.G; buildStation(K, this.existing, (x, n) => this.h(x, n)); yield;
    for (const part of [this.gable, this.south, this.factory, this.small, this.gledeshuset, this.shops, this.church, this.townHall, this.bridge, this.river, this.viaduct, this.far]) { part.call(this); yield; }
    this.street(carMat); yield; this.plants(); yield; const alles = new Alles(K, this.existing, this.planned); alles.ground = (x, n) => this.h(x, n); yield* alles.build(); this.ads = alles.ads; buildBrutorget(K, G); yield; buildKuben(K); yield; buildSentrum(K, G); yield; buildK13(K, G); yield; const torv = buildTorv(K, this.planned, G, time); this.lamps.push(...torv.lamps); yield; buildKvartalet(K, G); yield; buildNordretorv(K, this.existing, G); yield; this.memorial = new Memorial(G); this.group.add(this.memorial.group); yield; K.finish(); yield; this.lot.finish(); this.group.add(this.lot.group); yield; this.lampGlow(this.group, this.lamps); this.lampGlow(this.lot.group, this.lotLamps); this.lampGlow(this.planned.group, torv.newLamps); this.lampGlow(this.planned.group, torv.bulbs, .55);
    yield* buildDevelopments(this.planned, G, this.lloydsNew); for (const k of [this.planned, this.existing, this.lloydsNew, this.lloydsNow]) { k.finish(); this.group.add(k.group); yield; } this.setPhase(3);
  }
  private h(x: number, n: number) { return this.G.h(x, -n); }
  /** The kit for something that stands here today. */
  private at(x: number, n: number) { return tippenSite(x, n) ? this.lot : this.kit; }
  // ---------------------------------------------------------------- Hønefoss kirke (LINK arkitektur, 2017): a low glazed entrance faces the town, the roof rises in a curve to the east, where a tall end wall hides the bells
  private church() {
    const K = this.kit, A: P2 = [134.5, -183.1], D: P2 = [178.9, -169.1], F = frame(A, [D[0] - A[0], D[1] - A[1]]), U = 46.55, V = -20.3, E = 11;
    const P = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }, Q = (u: number, v: number, h: number) => F(u, v, h);
    const g0 = Math.min(...([[0, 0], [0, V], [U, V], [U, 0]] as P2[]).map(([u, v]) => this.h(...P(u, v)))), b = g0 - 1.5;
    const R = (u: number) => g0 + 8.2 + 10.3 * Math.pow(Math.min(1, Math.max(0, (u - E) / (U - E))), 1.5);   // eave line of the church room
    const WH = '#eceae4', WOOD = '#c09163', GL = '#2c373d', ROOF = '#3e4447', LIT = '#f0cf92';
    const W = (a: P2, c: P2, shape: P2[], draw: (g: Paint, h0: number) => void, s = 20) => { const o = P(...a), e = P(...c); K.wall(o, [e[0] - o[0], e[1] - o[1]], shape, draw, s); };
    const slits = (g: Paint, L: number, y: (h: number) => number, top: (x: number) => number, seed: number) => { for (let x = 1.3, k = 0; x < L - 1.2; x += 1.15, k++) { if ((k + seed) % 6 === 5) continue; const hh = Math.min(top(x) - 3, 2.4 + 4.5 * Math.abs(Math.sin(k * 1.7 + seed))); if (hh < 1.2) continue; g.win(x, y(g0 + .9), .42, hh, { frame: '#d6d3cb', cols: 1, rows: 1, glass: GL, lit: .5 }); } };
    // the two long walls, the eave climbing with the roof
    for (const [v, flip] of [[V, false], [0, true]] as [number, boolean][]) {
      const L = U - E, uu = (x: number) => flip ? U - x : E + x, shape: P2[] = [[0, b], [L, b]]; for (let i = 24; i >= 0; i--) shape.push([i / 24 * L, R(uu(i / 24 * L))]);
      W([flip ? U : E, v], [flip ? E : U, v], shape, (g, h0) => { const y = (h: number) => h - h0; g.rect(0, 0, L, 40, WH); g.stain(0, 0, L, 30, .025); g.rect(0, 0, L, y(g0 + .35), '#8f8c86');
        slits(g, L, y, x => R(uu(x)) - g0, flip ? 2 : 0);
        const band: P2[] = []; for (let i = 0; i <= 24; i++) band.push([i / 24 * L, y(R(uu(i / 24 * L)) - .45)]); for (let i = 24; i >= 0; i--) band.push([i / 24 * L, y(R(uu(i / 24 * L)) - 1.75)]); g.poly(band, GL);
        for (let x = .6; x < L; x += 1.25) { const t = R(uu(x)); g.rect(x, y(t - 1.75), .09, 1.3, WOOD); g.e.fillStyle = LIT; g.e.fillRect(x + .12, y(t - 1.68), 1.0, 1.15); } }, 18);
    }
    // the end wall in the east, with two tall glass slots either side of the bell tower
    W([U, V], [U, 0], [[0, b], [-V, b], [-V, R(U)], [0, R(U)]], (g, h0) => { const y = (h: number) => h - h0, L = -V; g.rect(0, 0, L, 30, WH); g.stain(0, 0, L, 30, .03); g.rect(0, 0, L, y(g0 + .35), '#8f8c86'); for (const x of [3.2, L - 4.3]) { g.win(x, y(g0 + .9), 1.1, R(U) - g0 - 3.2, { frame: WOOD, cols: 1, rows: 8, glass: GL, lit: .8 }); } }, 18);
    const t0 = -13.4, t1 = -6.9, T = g0 + 22, tu = U + .45;   // bell tower: a slab of wall standing proud of the end wall and the roof
    W([tu, t0], [tu, t1], [[0, b], [t1 - t0, b], [t1 - t0, T], [0, T]], (g, h0) => { const y = (h: number) => h - h0, L = t1 - t0; g.rect(0, 0, L, 30, '#f1efea'); g.stain(0, 0, L, 30, .03); g.rect(0, 0, L, y(g0 + .35), '#8f8c86');
      g.rect(L / 2 - .3, y(g0 + 5.2), .6, 9.6, WOOD); g.rect(L / 2 - 2.2, y(g0 + 11.6), 4.4, .6, WOOD);   // the cross
      for (const x of [1.2, 2.85, 4.5]) { g.rect(x, y(T - 4.6), .8, 3.2, '#33383b'); for (let k = 0; k < 7; k++) g.rect(x, y(T - 4.5 + k * .45), .8, .1, '#9da1a1'); } g.rect(0, y(T - .5), L, .5, '#d9d7d1'); }, 24);
    W([U - 3, t0], [tu, t0], [[0, b], [tu - U + 3, b], [tu - U + 3, T], [0, T]], (g, h0) => { g.rect(0, 0, 4, 30, '#e6e4de'); for (const x of [1.1]) { g.rect(x, T - 4.6 - h0, .8, 3.2, '#33383b'); } g.rect(0, T - .5 - h0, 4, .5, '#d9d7d1'); });
    W([tu, t1], [U - 3, t1], [[0, b], [tu - U + 3, b], [tu - U + 3, T], [0, T]], (g, h0) => { g.rect(0, 0, 4, 30, '#e6e4de'); g.rect(1.7, T - 4.6 - h0, .8, 3.2, '#33383b'); g.rect(0, T - .5 - h0, 4, .5, '#d9d7d1'); });
    W([U - 3, t1], [U - 3, t0], [[0, R(U - 3) - .6], [t1 - t0, R(U - 3) - .6], [t1 - t0, T], [0, T]], (g, h0) => { g.rect(0, 0, 7, 9, '#e6e4de'); g.rect(0, T - .5 - h0, 7, .5, '#d9d7d1'); });
    K.flat('plain', [P(U - 3, t0), P(tu, t0), P(tu, t1), P(U - 3, t1)], T, '#a9a7a1');
    // west gable of the church room above the entrance, with a high window band
    W([E, 0], [E, V], [[0, b], [-V, b], [-V, R(E)], [0, R(E)]], (g, h0) => { const y = (h: number) => h - h0; g.rect(0, 0, -V, 20, WH); g.win(1.5, y(g0 + 6.3), -V - 3, 1.4, { frame: WOOD, cols: 12, rows: 1, glass: GL, lit: .7 }); });
    // the low entrance: glass and wood towards the town, white sides, a canopy on wooden posts
    const eh = g0 + 5.6;
    W([0, 0], [0, V], [[0, b], [-V, b], [-V, eh], [0, eh]], (g, h0) => { const y = (h: number) => h - h0, L = -V; g.rect(0, 0, L, 12, WH); g.rect(0, 0, L, y(g0 + .3), '#8f8c86'); g.win(1, y(g0 + .3), L - 2, 4.2, { frame: WOOD, fw: .12, cols: 11, rows: 2, glass: '#33434a', lit: .9 }); g.rect(L / 2 - 1.6, y(g0 + .3), 3.2, 2.6, '#4c3c2b'); g.rect(L / 2 - .04, y(g0 + .3), .08, 2.6, '#2a2119'); g.rect(0, y(eh - .7), L, .7, '#d9d7d1'); }, 22);
    for (const [a, c] of [[[0, V], [E, V]], [[E, 0], [0, 0]]] as [P2, P2][]) W(a, c, [[0, b], [E, b], [E, eh], [0, eh]], (g, h0) => { const y = (h: number) => h - h0; g.rect(0, 0, E, 12, WH); g.rect(0, 0, E, y(g0 + .3), '#8f8c86'); g.win(1, y(g0 + 1.1), E - 2, 1.5, { frame: WOOD, cols: 6, rows: 1, glass: GL, lit: .6 }); g.rect(0, y(eh - .7), E, .7, '#d9d7d1'); });
    K.flat('plain', [P(0, 0), P(0, V), P(E, V), P(E, 0)], eh, '#7d8081');
    K.block([P(-4.5, -3.2), P(-4.5, -17.1), P(.02, -17.1), P(.02, -3.2)], eh - .75, eh - .25, 'plain', '#e5e2da', 'plain', '#77797a');
    for (const v of [-3.8, -16.5]) { const [x, y] = P(-3.9, v); K.tube([x, y, this.h(x, y) - .2], [x, y, eh - .75], .14, WOOD); }
    // roof: dark standing seam over the curve, a white fascia and a wooden soffit under the overhang
    const N = 14, uA = E - .6, uB = U + 1, us = (i: number) => uA + (uB - uA) * i / N, Rr = (u: number) => R(u) + .05, v0 = V - 1.1, v1 = 1.1;
    for (let i = 0; i < N; i++) { const a = us(i), c = us(i + 1); K.quad('seam', Q(c, v0, Rr(c)), Q(c, v1, Rr(c)), Q(a, v1, Rr(a)), Q(a, v0, Rr(a)), ROOF);
      for (const [p, q] of [[v0, V], [0, v1]]) K.quad('wood', Q(a, p, Rr(a) - .3), Q(a, q, Rr(a) - .3), Q(c, q, Rr(c) - .3), Q(c, p, Rr(c) - .3), WOOD); }
    K.quad('wood', Q(U, v0, Rr(U) - .3), Q(U, v1, Rr(U) - .3), Q(uB, v1, Rr(uB) - .3), Q(uB, v0, Rr(uB) - .3), WOOD);
    for (const v of [v0, v1]) { const line: P3[] = []; for (let i = 0; i <= N; i++) line.push(Q(us(i), v, Rr(us(i)))); K.beam(line, -.08, .08, -.42, .06, '#f2f1ec'); }
    for (const u of [uA, uB]) K.beam([Q(u, v0, Rr(u)), Q(u, v1, Rr(u))], -.08, .08, -.42, .06, '#f2f1ec');
  }
  // ---------------------------------------------------------------- Rådhuset, Osloveien 1: a tall office slab with lower wings stepping down towards the river
  private townHall() {
    const K = this.kit, F = frame([-60.8, -916.8], [20.8, -5.3]), P = (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; };
    const LITW = '#eed7a4', CREAM = '#e4ddcb', BAND = '#36414a', MULL = '#cfc8b6', CONC = '#7a776f';
    const part = (u0: number, u1: number, v0: number, v1: number, H: number, glazedFloor = true) => {
      const c: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], gs = c.map(([u, v]) => this.h(...P(u, v))), base = Math.min(...gs) - 1, mid = this.h(...P((u0 + u1) / 2, (v0 + v1) / 2)), top = mid + H;
      for (let i = 0; i < 4; i++) { const a = c[i], e = c[(i + 1) % 4], o = P(...a), d = P(...e), L = Math.hypot(d[0] - o[0], d[1] - o[1]), gw = Math.max(gs[i], gs[(i + 1) % 4]);
        K.wall(o, [d[0] - o[0], d[1] - o[1]], [[0, base], [L, base], [L, top], [0, top]], (g, h0) => { const y = (h: number) => h - h0; g.rect(0, 0, L, top - h0 + 1, CREAM); g.stain(0, 0, L, top - h0, .03); g.rect(0, 0, L, y(gw + .3), CONC);
          let f = gw + .3; if (glazedFloor) { g.win(.4, y(f), L - .8, 3.6, { frame: '#5a6066', fw: .1, cols: Math.max(1, Math.round(L / 1.6)), rows: 1, glass: '#2d363c', lit: .8 }); f += 4.3; } else f += .9;
          for (; f + 2.4 < top - 1.1; f += 3.35) { g.rect(0, y(f + .85), L, 1.7, BAND); const n = Math.max(1, Math.round(L / 1.35)); for (let k = 0; k <= n; k++) g.rect(k * L / n - .05, y(f + .85), .1, 1.7, MULL); g.e.fillStyle = LITW; for (let k = 0; k < n; k++) if (Math.sin(k * 12.9898 + f * 78.233) > .25) g.e.fillRect(k * L / n + .1, y(f + .95), L / n - .2, 1.5); }
          g.rect(0, y(top - .9), L, .9, '#d6cfbd'); g.rect(0, y(top - .12), L, .12, '#6d6b66'); }, 14);
      }
      K.flat('plain', c.map(([u, v]) => P(u, v)), top - .7, '#8a8b88'); const t = .28; for (const [a0, a1, b0, b1] of [[u0, u1, v0, v0 + t], [u0, u1, v1 - t, v1], [u0, u0 + t, v0, v1], [u1 - t, u1, v0, v1]]) K.bx(F, a0, a1, b0, b1, top - .7, top - .02, 'plain', '#d3ccba', 'plain', '#7b7975');
      return top; };
    const tC = part(0, 22.5, 0, 11, 29.5); part(-14.3, 0, 3.3, 13, 17); part(22.5, 34.3, 6.6, 21, 13.5); part(22.5, 31.2, 0, 6.6, 13.5); part(31.2, 37.1, .6, 6, 9, false); part(21.5, 31.5, -14, 0, 9); part(22.3, 25, 21, 24, 15, false);
    // plant room, vents and a lift tower on the slab
    K.bx(F, 6.5, 15.5, 3, 8.2, tC - .7, tC + 2.8, 'plain', '#c9c3b2', 'plain', '#7c7e7d'); K.bx(F, 16.5, 19, 4, 7, tC - .7, tC + 1.6, 'plain', '#b9b4a6', 'plain', '#6f7170'); for (const [u, v] of [[3, 2], [4.6, 2], [3, 9], [20, 9.2]]) K.bx(F, u, u + .9, v, v + .9, tC - .7, tC + .6, 'plain', '#9aa0a2', 'plain', '#5e6365');
    // entrance canopy towards the street and three flagpoles with Norwegian flags
    const ge = this.h(...P(8, -2)); K.bx(F, 3.5, 13.5, -3.6, .02, ge + 3.7, ge + 4.15, 'plain', '#e9e6de', 'plain', '#6b6e70'); for (const u of [4, 13]) { const p = F(u, -3.2, 0); K.tube([p[0], p[1], this.h(p[0], p[1]) - .2], [p[0], p[1], ge + 3.7], .1, '#8b8f92'); }
    for (const u of [1, 4, 7]) { const [x, y] = P(u, -7.5), g = this.h(x, y), top = g + 10.5; K.tube([x, y, g - .3], [x, y, top], .07, '#e9eaea', .045); K.tube([x, y, top], [x, y, top + .18], .1, '#d7b65a');
      const dir = P(u + 1, -7.5), d: P2 = [(dir[0] - x) * 2.2, (dir[1] - y) * 2.2], o: P2 = [x + d[0] / 2.2 * .08, y + d[1] / 2.2 * .08], fl = (g2: Paint, back: boolean) => { const X = (a: number) => back ? 2.2 - a : a; g2.rect(0, 0, 2.2, 1.6, '#ba0c2f'); g2.rect(Math.min(X(.6), X(1)), 0, .4, 1.6, '#ffffff'); g2.rect(0, .6, 2.2, .4, '#ffffff'); g2.rect(Math.min(X(.7), X(.9)), 0, .2, 1.6, '#00205b'); g2.rect(0, .7, 2.2, .2, '#00205b'); };
      K.wall(o, d, [[0, top - 1.75], [2.2, top - 1.75], [2.2, top - .15], [0, top - .15]], g2 => fl(g2, false), 40); K.wall([o[0] + d[0], o[1] + d[1]], [-d[0], -d[1]], [[0, top - 1.75], [2.2, top - 1.75], [2.2, top - .15], [0, top - .15]], g2 => fl(g2, true), 40); }
  }
  // ---------------------------------------------------------------- the old power station
  private gable() {
    const K = this.kit, o: P2 = [-60, -7.7], d: P2 = [1.1, 13.9], L = 13.94, A = 6.97;
    const F = K.wall(o, d, [[0, 71], [L, 71], [L, 87], [A, 91.7], [0, 87.2]], (g, h0) => { const y = (h: number) => h - h0; g.brick('#df8b77'); g.rect(0, 0, L, y(75.4), '#5d5550'); g.stain(0, 0, L, y(76.4), .2);
      for (const x of [2.3, 4.35, 7.95, 10.05]) { g.poly([[x - .3, y(80.2)], [x + .8, y(80.75)], [x + 1.9, y(80.2)]], '#8f4f42'); g.win(x, y(75.9), 1.6, 4.15, { arch: .75, frame: '#d8d0c2', fw: .16, cols: 5, rows: 10, bar: '#5d5b55', glass: '#24241f', lit: .9 }); g.path(g.g, x - .16, y(79.35), 1.92, .95, .9); g.g.fillStyle = '#d5ccbd'; g.g.fill(); }
      for (const x of [2.1, 3.6, 5.1, 7.85, 9.35, 10.85]) g.win(x, y(82.7), .82, 1.06, { arch: .41, frame: '#8a4e42', fw: .1, cols: 2, rows: 2, bar: '#8a7d70', glass: '#2a2320' });
      g.circle(6.75, y(86.8), .86, '#874a3e'); g.circle(6.75, y(86.8), .68, '#1f1f1f'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; g.stroke([[6.75 + Math.cos(a) * .66, y(86.8) + Math.sin(a) * .66], [6.75 - Math.cos(a) * .66, y(86.8) - Math.sin(a) * .66]], .05, '#8b7b6e'); } g.circle(13.45, y(85), .5, '#8a4c40'); g.circle(13.45, y(85), .33, '#5b3a33');
      g.text('KRAFTSTASJON', A - .1, y(84.95), .52, '#6d3a30', 4.4); for (const h of [81.6, 84.2]) g.rect(0, y(h), L, .1, 'rgba(70,34,28,.35)'); g.stroke([[0, y(86.95)], [A, y(91.45)], [L, y(86.75)]], .42, '#d3cbbd'); }, 30, .5);
    const S = '#5a5c63'; K.quad('slate', F(A, 40.6, 91.5), F(A, .4, 91.5), F(L + .5, .4, 86.9), F(L + .5, 40.6, 86.9), S); K.quad('slate', F(A, .4, 91.5), F(A, 40.6, 91.5), F(-.5, 40.6, 87), F(-.5, .4, 87), S);
    K.quad('slate', F(A, 31, 91.5), F(-15, 31, 91.5), F(-15, 22, 87), F(A, 22, 87), S); K.quad('slate', F(-15, 31, 91.5), F(A, 31, 91.5), F(A, 40, 87), F(-15, 40, 87), S);
    K.wall([-58.9, 6.2], [-41.3, 3.5], [[0, 68.5], [41.4, 68.5], [41.4, 87], [0, 87]], (g, h0) => { g.brick('#d0816e'); g.rect(0, 0, 42, 5.5, '#6a615a'); for (let i = 0; i < 9; i++) g.win(2.4 + i * 4.4, 77 - h0, 1.8, 6.6, { arch: .9, frame: '#d2c9ba', cols: 4, rows: 10, bar: '#5d5b55' }); g.rect(0, 18, 42, .5, '#7c443a'); }, 14);
    // the long side towards the pizzeria, from the end of the south hall to the street corner
    K.wall([-82.4, -5.93], [22.4, -1.77], [[0, 68.5], [22.47, 68.5], [22.47, 87.35], [0, 87.35]], (g, h0) => { g.brick('#d0816e'); g.rect(0, 0, 23, 75.4 - h0, '#6a615a'); for (let i = 0; i < 4; i++) g.win(3.4 + i * 4.9, 77 - h0, 1.8, 6.6, { arch: .9, frame: '#d2c9ba', cols: 4, rows: 10, bar: '#5d5b55' }); g.rect(0, 86.5 - h0, 23, .5, '#7c443a'); }, 18);
    { const side = frame([-82.4, -5.93], [22.4, -1.77]), b = side(10.35, -.16, 0); handlingensMenn(K, [b[0], b[1]], [22.4, -1.77], 76.7); }
    // the back: west gable of the hall and, in line with it, the end of the wing; then the wing's south gable over the roof of the south hall
    { const a = F(13.94, 40.3, 0), b = F(-14.9, 40.3, 0), W = 28.84, c = F(-14.9, 40.3, 0), e = F(-14.9, 22, 0);
      K.wall([a[0], a[1]], [b[0] - a[0], b[1] - a[1]], [[0, 68.5], [W, 68.5], [W, 86.9], [14.2, 86.9], [A, 91.4], [0, 86.9]], (g, h0) => { g.brick('#c07562'); g.rect(0, 0, W, 5.5, '#6a615a'); for (const x of [2.6, 6.1, 9.6]) g.win(x, 77 - h0, 1.8, 6.6, { arch: .9, frame: '#d2c9ba', cols: 4, rows: 10, bar: '#5d5b55' }); g.circle(A, 87.8 - h0, .8, '#874a3e'); g.circle(A, 87.8 - h0, .6, '#1f1f1f'); }, 14);
      K.wall([c[0], c[1]], [e[0] - c[0], e[1] - c[1]], [[0, 82], [18.3, 82], [18.3, 86.9], [9.3, 91.4], [0, 86.9]], g => g.brick('#b96f5c'), 10); K.wall([-100.4, 0], [-1.6, 0], [[0, 73], [1.6, 73], [1.6, 86], [0, 86]], g => g.brick('#a96b59'), 10); }
    // terrace in front of the south hall, level with its doors: retaining wall, railing, steps down to the south, tables and benches
    { const T = frame([-84.3, -41.1], [2.9, 35.2]), top = 75.8; K.bx(T, 7.4, 35.3, -5.2, 0, 72, top, 'brick', '#a96b59', 'plain', '#a8a297'); K.rail([T(7.5, -2.4, top), T(7.5, -5.1, top), T(35.2, -5.1, top), T(35.2, -.1, top)], 1.05);
      for (let i = 0; i < 8; i++) K.bx(T, 7.4 - (i + 1) * .34, 7.4 - i * .34, -2.3, 0, 72, top - (i + 1) * .17, 'plain', '#99948b', 'plain', '#a8a297'); }
    for (let i = 0; i < 7; i++) { const q = frame([-84.3, -41.1], [2.9, 35.2])(16.5 + i * 2.35, -2.4 - (i % 2) * 1.1, 0), y = 75.8; K.solid.box(q[0], y + .7, -q[1], 1.9, .07, .8, .7, new THREE.Color(i < 5 ? '#d9bf78' : '#c9a97a')); K.solid.box(q[0], y, -q[1], .1, .7, .1, 0, new THREE.Color('#4a4a48')); for (const s of [-1, 1]) K.solid.box(q[0] + s * .55, y + .42, -q[1] + s * .6, 1.8, .06, .3, .7, new THREE.Color('#d9bf78')); }
  }
  private south() {
    const K = this.kit, o: P2 = [-84.3, -41.1], d: P2 = [2.9, 35.2], M = '#b3babf';
    const F = K.wall(o, d, [[0, 73], [35.3, 73], [35.3, 87.2], [27.5, 87.2], [27.5, 93.4], [22.2, 93.4], [22.2, 84], [0, 84]], (g, h0) => { const y = (h: number) => h - h0; g.brick('#ce8f79'); g.brick('#d99a81', 22.2, 0, 14, 21); g.rect(0, 0, 36, y(75.6), '#6b635c'); g.rect(0, y(83.7), 22.2, .3, '#6f4a40'); g.rect(0, y(80), 22.2, .12, 'rgba(60,40,34,.4)');
      for (const x of [1.7, 5.35, 8.9, 12.8, 16.6, 20.2]) g.win(x, y(80.8), 1.6, 2.15, { arch: .22, frame: '#cfc7b9', cols: 3, rows: 4, bar: '#8f897d', glass: '#3a3c3c', sill: true });
      for (const [x, w, sg] of [[2.1, 1.55, 0], [5.7, 1.6, 0], [8.6, 2.9, 1], [12.95, 1.7, 0], [16.2, 2.9, 1], [20.5, 1.6, 0]]) { g.win(x, y(sg ? 75.8 : 76.6), w, sg ? 3.1 : 2.5, { arch: sg ? 0 : .25, frame: sg ? '#5c4238' : '#7d5145', cols: sg ? 3 : 2, rows: 2, glass: '#1d1c1b', bar: '#3a3531', lit: 1 }); if (sg) { g.rect(x - .1, y(78.95), 3.1, .62, '#d9d0b8'); g.text('Kraft Pizzeria', x + 1.45, y(79.26), .42, '#3c3a36', 2.5); } }
      for (const x of [23.4, 25.3]) g.win(x, y(90.1), .95, 1, { frame: '#7f5145', cols: 2, rows: 2, glass: '#3f4132', bar: '#8a7a5c' }); for (const x of [24, 25.1, 26.2, 27.4, 28.5, 29.6]) g.circle(x, y(85.6), .29, '#38201b');
      for (const x of [23.9, 28.1]) { g.win(x, y(80.4), 1.25, 1.95, { arch: .55, frame: '#cfc7b9', cols: 2, rows: 3, glass: '#262626' }); g.path(g.g, x - .1, y(81.75), 1.45, .72, .7); g.g.fillStyle = '#d5ccbd'; g.g.fill(); } g.win(23.5, y(75.7), 2.3, 3.7, { frame: '#4c3b34', cols: 2, rows: 3, glass: '#191817', bar: '#3a3531', lit: 1 }); g.win(28.2, y(75.7), 1.25, 3, { frame: '#d6cfc2', fw: .2, cols: 2, rows: 4 });
      for (let i = 0; i < 800; i++) { const t = Math.random(), X = 35.3 - Math.pow(t, .7) * 5.5, Y = y(79 + Math.random() * 8.2); if (Math.sin(X * 2.1) + Math.cos(Y * 1.3) > -.3) g.circle(X, Y, .1 + Math.random() * .2, ['#3d4a2a', '#4a5a30', '#33401f'][i % 3]); } }, 28, .4, '#8a5a4b');
    K.quad('seam', F(0, 10, 89), F(22.2, 10, 89), F(22.2, -.3, 83.9), F(0, -.3, 83.9), M); K.quad('seam', F(22.2, 10, 89), F(0, 10, 89), F(0, 20.2, 84), F(22.2, 20.2, 84), M); K.quad('plain', F(3, 9.8, 89.25), F(22, 9.8, 89.25), F(22, 8.2, 88.55), F(3, 8.2, 88.55), '#dfe6e8');
    for (const [a, b] of [[3.7, 10.8], [11.9, 21.4]]) { K.quad('glass', F(a, .5, 84.2), F(b, .5, 84.2), F(b, .7, 86.3), F(a, .7, 86.3), '#46555c'); for (let u = a; u <= b + .01; u += (b - a) / Math.round((b - a) / 1.15)) K.beam([F(u, .46, 84.2), F(u, .66, 86.3)], -.05, .05, -.05, .05, '#d2d6d6'); K.quad('plain', F(a - .1, .3, 86.35), F(b + .1, .3, 86.35), F(b + .1, 5, 87), F(a - .1, 5, 87), '#cfd8dc'); for (const u of [a, b]) K.tri('plain', F(u, .5, 84.2), F(u, 5, 87), F(u, .6, 86.4), new THREE.Color('#c3c9ca')); }
    K.bx(F, 22.2, 27.5, .4, 6, 83, 93.4, 'brick', BRICK, 'plain', '#6d6f70'); K.bx(F, 22.7, 27, .5, 5.4, 93.4, 94.9, 'glass', '#55666b', 'plain', '#b8c0c2'); K.quad('seam', F(27.5, 9, 91.3), F(42, 9, 91.3), F(42, -.1, 87.2), F(27.5, -.1, 87.2), M); K.quad('seam', F(42, 9, 91.3), F(27.5, 9, 91.3), F(27.5, 20, 86), F(42, 20, 86), M); K.bx(F, 33, 34.4, 3.4, 4.6, 89, 89.6, 'plain', '#e9ecec'); K.bx(F, 13, 21, 12, 20, 84, 92, 'brick', '#aa6856', 'plain', '#67696b');
    K.wall([-104.4, -39.4], [20.1, -1.7], [[0, 74], [20.2, 74], [20.2, 84], [10.1, 89.2], [0, 84]], (g, h0) => { g.brick('#b37360'); g.rect(0, 0, 21, 2, '#6b635c'); for (const h of [77, 80.8]) for (let i = 0; i < 5; i++) g.win(1.6 + i * 3.8, h - h0, 1.6, 2.1, { arch: .22, cols: 3, rows: 4 }); g.win(9, 84.6 - h0, 2, 2, { arch: 1 }); }, 16, .3, '#8a5a4b');
    K.wall([-102, 0], [-2.4, -39.4], [[0, 73], [39.5, 73], [39.5, 84], [12.3, 84], [12.3, 86], [0, 86]], g => g.brick('#a96b59'), 8);
  }
  // ---------------------------------------------------------------- the long factory with four curved gables
  private factory() {
    const K = this.kit, o: P2 = [-48, 16.9], d: P2 = [6.1, 77.6], F = frame(o, d), cx = [20.2, 32, 44.4, 56.6], pk = [82.4, 82.7, 82.9, 83.1], half = [[5.8, 5.6], [6.2, 6.3], [6.1, 6.2], [6.0, 4.9]], prof: P2[] = [[0, 1], [.35, .995], [.8, .965], [1.2, .90], [1.5, .82], [1.62, .74], [1.72, .66], [1.95, .605], [2.4, .565], [2.95, .51], [3.45, .42], [3.95, .31], [4.5, .19], [5.1, .10], [5.7, .045], [6.3, .02]];
    const base = 75.6, val = 77.75, edge: P2[] = []; cx.forEach((c, i) => { const H = pk[i] - val, l = [...prof].reverse().filter(p => p[0] < half[i][0]).map(p => [c - p[0], val + p[1] * H] as P2), r = prof.slice(1).filter(p => p[0] < half[i][1]).map(p => [c + p[0], val + p[1] * H] as P2); edge.push(...l, ...r); }); const a = edge[0][0], b = edge[edge.length - 1][0];
    K.wall(o, d, [[a, base], [b, base], ...[...edge].reverse()], (g, h0) => { const y = (h: number) => h - h0; g.brick('#d78d79', a, 0, b - a); g.rect(a, 0, b - a, y(77.0), WHITE);
      const half_ = (x: number) => { g.path(g.g, x - .75, y(77.05), 1.5, 1.05, .95); g.g.fillStyle = WHITE; g.g.fill(); g.win(x - .56, y(77.1), 1.12, .82, { arch: .74, frame: 'none', cols: 3, rows: 1, bar: '#d9d5cb', glass: '#2f3334' }); };
      const door = (x: number, w: number, h: number, c: number, dark = false) => { g.path(g.g, x - .15, y(76.5), w + .3, h + .15, w * .55); g.g.fillStyle = dark ? '#8a4c40' : WHITE; g.g.fill(); g.win(x, y(76.5), w, h, { arch: w * .45, frame: 'none', cols: c, rows: dark ? 1 : 3, bar: '#e2ded5', glass: dark ? '#231d1b' : '#41474a', lit: .9 }); };
      half_(17.5); door(19.3, 1.7, 3.3, 2); half_(22.7); half_(27.4); door(29.6, 1.6, 3.2, 2); door(32.1, 1.6, 3.2, 2); half_(34.9); half_(40); door(42.2, 1.5, 2.7, 2); door(44.7, 1.55, 2.9, 2); half_(47.2); g.path(g.g, 52.3, y(77.05), 1.7, 1.1, 1); g.g.fillStyle = '#2a211e'; g.g.fill(); door(54.4, 1.8, 2.6, 1, true); door(56.9, 1.8, 2.6, 1, true); g.rect(56.3, y(80), .5, .5, '#3a2924'); g.circle(20.2, y(81.4), .34, '#8d4f42');
      g.stroke(edge.map(p => [p[0], y(p[1]) - .16] as P2), .5, '#eceae3'); g.stroke(edge.map(p => [p[0], y(p[1]) - .44] as P2), .06, 'rgba(60,40,34,.5)'); }, 26, .45, '#eceae3');
    // N: the rear of the factory as it stands today; in the Lloyds plan its place is taken by the square (lloydsSquares.ts)
    const N = this.lloydsNow;
    // roofs behind the gables, the second one glazed
    cx.forEach((c, i) => { const l = c - (i ? (c - cx[i - 1]) / 2 : 5.8), r = c + (i < 3 ? (cx[i + 1] - c) / 2 : 5), gl = i === 1, k = gl ? 'glass' : 'plain', co = gl ? '#a9b6b8' : '#5b5b5e', R = 81.2; K.quad(k, F(c, .5, R), F(c, 19.6, R), F(l, 19.6, 77.7), F(l, .5, 77.7), co); K.quad(k, F(c, 19.6, R), F(c, .5, R), F(r, .5, 77.7), F(r, 19.6, 77.7), co); if (gl) for (let v = 1; v < 19.5; v += 2.3) { K.beam([F(l, v, 77.8), F(c, v, R + .08), F(r, v, 77.8)], -.05, .05, 0, .09, '#eef0ee'); } });
    K.quad('plain', F(9, 19.6, 77.4), F(62, 19.6, 77.4), F(62, 19.6, 81.74), F(9, 19.6, 81.74), '#e6e4de'); for (const [u, v] of [[18, 26], [24, 25], [30, 25.6], [36.5, 25], [42.5, 25.6], [48.5, 25]]) N.bx(F, u, u + 1.4, v, v + .9, 82.2, 82.75, 'plain', '#e9e9e5');
    const dk = '#67676a'; N.quad('plain', F(3.7, 19.6, 81.7), F(61, 19.6, 81.7), F(61, 27, 83.2), F(3.7, 27, 83.2), dk); N.quad('plain', F(3.7, 27, 83.2), F(61, 27, 83.2), F(61, 34.5, 81.9), F(3.7, 34.5, 81.9), dk); N.block([F(3.7, 34.5, 0), F(61, 34.5, 0), F(61, 50.5, 0), F(3.7, 50.5, 0)].map(p => [p[0], p[1]] as P2), 76, 82.1, 'plain', '#d9d6ce', 'plain', '#b9bbba'); N.bx(F, 52, 61, 49, 50.6, 82, 83.6, 'plain', '#e6e4de');
    // tower at the south end and the low roof beside it
    // the clock tower (after a photo): a curved gable with white coping, the clock, the "EDW. LLOYD LIMITED 1898" plaque and a tall arched window
    { const TW = 3.8, c = TW / 2, SH = 87.3, half: [number, number][] = [[1.98, SH], [1.9, SH + .12], [1.62, SH + .32], [1.32, SH + .62], [1.12, SH + .98], [1.06, SH + 1.28], [1.0, SH + 1.55], [.78, SH + 1.8], [.52, SH + 2.02], [.28, SH + 2.2], [0, SH + 2.3]];
      const top: P2[] = [...half.map(([w, h]) => [c + w, h] as P2), ...[...half].reverse().slice(1).map(([w, h]) => [c - w, h] as P2)], shape: P2[] = [[0, 74.6], [TW, 74.6], [TW, SH], ...top.slice(1, -1), [0, SH]];
      K.wall(o, d, shape, (g, h0) => { const y = (h: number) => h - h0; g.brick('#b8654f', 0, 0, TW, y(SH + 2.4)); g.rect(0, 0, TW, y(76.7), WHITE); g.stain(0, y(76.7), TW, 12, .05);
        g.stroke(top.map(([x, h]) => [x, y(h) - .2] as P2), .42, '#f2f1ec'); g.stroke(top.map(([x, h]) => [x, y(h) - .44] as P2), .05, '#c9c4b8'); g.stroke([[0, y(SH) - .1], [.12, y(SH) - .1]], .3, '#f2f1ec'); g.stroke([[TW - .12, y(SH) - .1], [TW, y(SH) - .1]], .3, '#f2f1ec');
        // clock
        const cy = y(88.05); g.circle(c, cy, .47, '#3c3a38'); g.circle(c, cy, .43, '#f4f2ea'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.stroke([[c + Math.cos(a) * .34, cy + Math.sin(a) * .34], [c + Math.cos(a) * .4, cy + Math.sin(a) * .4]], .035, '#2a2a2a'); }
        g.stroke([[c, cy], [c + .2, cy + .12]], .05, '#1e1e1e'); g.stroke([[c, cy], [c - .06, cy + .33]], .035, '#1e1e1e');
        // plaque with scrolled ends, the name in raised letters
        const p0 = y(84.95), p1 = y(85.95); g.rect(c - 1.15, p0, 2.3, p1 - p0, '#f1efe8'); for (const s of [-1, 1]) { g.circle(c + s * 1.15, p1 - .12, .16, '#f1efe8'); g.circle(c + s * 1.15, p0 + .12, .12, '#f1efe8'); } g.poly([[c - .55, p0], [c + .55, p0], [c + .35, p0 - .35], [c - .35, p0 - .35]], '#f1efe8');
        g.text('EDW. LLOYD', c + .02, p0 + .5, .34, '#8d877d', 2.1); g.text('EDW. LLOYD', c, p0 + .52, .34, '#5b5650', 2.1); g.text('LIMITED', c, p0 + .14, .2, '#5b5650', 1.2); g.text('1898', c, p0 - .25, .13, '#6d675f', .6);
        // the tall window: white surround and sill, white glazing bars
        g.path(g.g, c - .72, y(81.25), 1.44, 3.55, .72); g.g.fillStyle = '#f1efe8'; g.g.fill(); g.win(c - .55, y(81.4), 1.1, 3.3, { arch: .55, frame: 'none', cols: 4, rows: 10, glass: '#7d8c97', bar: '#f4f3ee', lit: .6 }); g.rect(c - .8, y(81.25) - .12, 1.6, .14, '#e4e1d8');
        // low arch at the foot
        g.path(g.g, c - .85, y(76.7), 1.7, .75, .85); g.g.fillStyle = '#9d4f3c'; g.g.fill(); g.rect(c - .7, y(76.7), 1.4, .45, '#c9c7c0'); }, 40);
      // the body behind: brick sides to the shoulders, a matching gable at the back, and a dark roof between the two gables
      K.bx(F, 0, TW, .05, 4.4, 74, SH, 'brick', '#b86e5b', null); const B = F(TW, 4.4, 0), A = F(0, 4.4, 0);
      K.wall([B[0], B[1]], [A[0] - B[0], A[1] - B[1]], [[0, 74.6], [TW, 74.6], [TW, SH], ...top.slice(1, -1).map(([x, h]) => [TW - x, h] as P2).reverse(), [0, SH]].map(p => p as P2), g => { g.brick('#b86e5b'); }, 12);
      const R = SH + 2.05, S = '#4a4b50'; K.quad('slate', F(c, .1, R), F(c, 4.35, R), F(0, 4.35, SH + .02), F(0, .1, SH + .02), S); K.quad('slate', F(c, 4.35, R), F(c, .1, R), F(TW, .1, SH + .02), F(TW, 4.35, SH + .02), S); }
    K.bx(F, 3.8, 14.2, .25, 15, 74.5, 77.6, 'plain', WHITE, null); K.quad('seam', F(3.8, 0, 77.6), F(14.2, 0, 77.6), F(14.2, 16, 81.2), F(3.8, 16, 81.2), '#606165'); K.quad('plain', F(14.2, .4, 77.4), F(14.2, 19.6, 77.4), F(14.2, 19.6, 82.6), F(14.2, .4, 79), '#e6e4de'); K.quad('plain', F(3.8, 16, 80.8), F(9.8, 16, 80.8), F(9.8, 16, 83), F(3.8, 16, 83), '#a59a8b'); K.quad('plain', F(3.8, 15.9, 83), F(9.8, 15.9, 83), F(9.8, 30, 85), F(3.8, 30, 85), dk);
    // the narrow range between the long south wall and the factory roofs: a lean-to roof behind the wall, brick up to the roofs above it, and the open ends closed
    { const top = (v: number) => 77.45 + 4.1 * v / 51.5, face = (a: P2, b: P2, shape: P2[], c: string) => { const p = F(a[0], a[1], 0), q = F(b[0], b[1], 0); K.wall([p[0], p[1]], [q[0] - p[0], q[1] - p[1]], shape, g => g.brick(c), 14); };
      K.quad('seam', F(.03, 4.3, top(4.3)), F(3.8, 4.3, top(4.3) + .3), F(3.8, 51.4, top(51.4) + .3), F(.03, 51.4, top(51.4)), '#606165');
      face([3.76, 34.5], [3.76, 4.3], [[0, 74], [30.2, 74], [30.2, 78.63], [18.6, 81.24], [18.6, 83.03], [4.5, 85.03], [4.5, 82.72], [0, 81.94]], '#b46b5a');
      face([3.7, 51.4], [.05, 51.4], [[0, 69], [3.65, 69], [3.65, top(51.4)], [0, top(51.4) + .3]], '#a96b59');
      face([9.8, 30], [3.8, 30], [[0, 82], [6, 82], [6, 84.98], [0, 84.98]], '#b46b5a'); face([9.8, 15.9], [9.8, 30], [[0, 80.8], [14.1, 80.8], [14.1, 84.98], [0, 82.98]], '#b46b5a');
      K.quad('plain', F(3.76, 15.9, 81.2), F(14.2, 15.9, 81.2), F(14.2, 19.7, 81.2), F(3.76, 19.7, 81.2), dk); }
    // north wing: glazed corner, blue figures on brick
    const X = this.lloydsNow, nu = 61.2;   // the north wing as it stands today; the Lloyds plan replaces it
    X.wall(o, d, [[nu + 2.2, 73.5], [77.84, 73.5], [77.84, 82.5], [nu + 2.2, 82.5]], (g, h0) => { const y = (h: number) => h - h0; g.brick('#d78c78', nu, 0, 20); g.rect(nu, y(82.1), 20, .45, '#77716a'); g.rect(nu + 2.2, 0, 2.9, 9, '#1b1d20'); g.poly([0, 1, 2, 3, 4, 5].map(i => [nu + 3.65 + Math.cos(i * 1.0472 + .52) * .95, y(81.2) + Math.sin(i * 1.0472 + .52) * .95] as P2), '#dfeaf0'); const fig = (x: number, h: number, s: number) => { const c = '#4c86b8'; g.circle(x + .1 * s, y(h + .85 * s), .16 * s, c); g.stroke([[x, y(h + .6 * s)], [x - .1 * s, y(h)], [x + .35 * s, y(h - .6 * s)]], .24 * s, c); g.stroke([[x - .1 * s, y(h)], [x - .5 * s, y(h - .55 * s)]], .22 * s, c); g.stroke([[x - .6 * s, y(h + .75 * s)], [x, y(h + .5 * s)], [x + .6 * s, y(h + .25 * s)]], .2 * s, c); g.stroke([[x - .45 * s, y(h + .1 * s)], [x + .45 * s, y(h - .15 * s)]], .3 * s, c); }; fig(nu + 3.65, 81.1, .62); fig(71.6, 80.6, 1.25); g.win(75.2, y(77.6), 1.2, 1.3, { frame: '#c7b98a', cols: 2, rows: 2, glass: '#7d7a5e' }); g.win(nu + 2.6, y(76.6), 2.1, 2.6, { frame: 'none', cols: 2, rows: 1, glass: '#15181a', lit: 1 }); }, 26);
    X.bx(F, nu, 77.8, .06, 50, 73.5, 82.3, 'plain', '#d8d5cd', 'plain', '#6b6b6d'); X.wall([-41.9, 94.5], [-51.5, 4.2], [[0, 70], [50, 70], [50, 82.5], [0, 82.5]], (g, h0) => { g.brick('#b86e5b'); for (let i = 0; i < 8; i++) g.win(3 + i * 6, 78 - h0, 2.4, 1.6, { cols: 3, rows: 1 }); }, 12); X.bx(F, 66, 71, 19, 23, 82.3, 84.5, 'plain', '#ece9e2', 'plain', '#c4c4c0'); X.quad('plain', F(68, 18.95, 82.6), F(69, 18.95, 82.6), F(69, 18.95, 84), F(68, 18.95, 84), '#7a5a4c'); X.bx(F, 75, 76, 3, 4, 82.3, 83.5, 'plain', '#595a5c'); X.bx(F, 61.5, 62.4, 26, 27, 82.3, 83.2, 'plain', '#dcdcd8');
    const W = F(nu, 0, 0); X.wall([F(nu - .05, 13, 0)[0], F(nu - .05, 13, 0)[1]], [W[0] - F(nu, 13, 0)[0], W[1] - F(nu, 13, 0)[1]], [[0, 77], [13, 77], [13, 82.4], [0, 82.4]], (g, h0) => { g.rect(0, 0, 14, 6, '#e8e5de'); for (let i = 0; i < 4; i++) g.win(1.2 + i * 2.7, 78.9 - h0, 1.9, 1.9, { cols: 2, rows: 1, frame: '#c5cbcd', glass: '#59666b' }); }, 20);
    // long side to the south and the hipped house over the roofs
    K.wall([-99.4, 21], [51.4, -4.1], [[0, 69], [51.6, 69], [51.6, 77.5], [0, 81.6]], (g, h0) => { g.brick('#b46b5a'); g.rect(0, 0, 52, 3.4, '#8d857c'); for (let i = 0; i < 11; i++) g.win(2 + i * 4.5, 76.5 - h0, 2, 1.7, { cols: 3, rows: 2 }); }, 10);
    N.bx(F, 9, 22, 53, 61, 77, 85.2, 'brick', '#c27360', null); { const e = 85.2, r = 88, q = (u: number, v: number, h: number) => F(u, v, h); N.quad('slate', q(8.4, 52.4, e), q(22.6, 52.4, e), q(18.5, 57, r), q(12.5, 57, r), '#505157'); N.quad('slate', q(22.6, 61.6, e), q(8.4, 61.6, e), q(12.5, 57, r), q(18.5, 57, r), '#505157'); N.tri('slate', q(22.6, 52.4, e), q(22.6, 61.6, e), q(18.5, 57, r), new THREE.Color('#505157')); N.tri('slate', q(8.4, 61.6, e), q(8.4, 52.4, e), q(12.5, 57, r), new THREE.Color('#505157')); for (const u of [11.5, 19]) N.quad('plain', q(u, 52.95, 82.8), q(u + 1.2, 52.95, 82.8), q(u + 1.2, 52.95, 84.2), q(u, 52.95, 84.2), '#d7d2c2'); }
    // chimney with light iron rings
    const c: P2 = [-102.7, 61.3]; for (let i = 0; i < 9; i++) { const h = 76 + i * 3.45, r = 1.75 - i * .058; K.tube([...c, h], [...c, h + 3.45], r, i % 2 ? '#a97a69' : '#a07263', r - .058); if (i) K.tube([...c, h - .07], [...c, h + .07], r + .05, '#a48f80'); } K.tube([...c, 106.6], [...c, 107.2], 1.42, '#4d4744', 1.38);
  }
  // ---------------------------------------------------------------- small buildings in the car park
  private small() {
    const K = this.lot; // car wash with three bays
    const F = frame([-19.3, -42.3], [-3.3, 23.6]); K.wall([-19.3, -42.3], [-.6, 6], [[0, 70], [6, 70], [6, 75.3], [0, 75.3]], (g, h0) => { const y = (h: number) => h - h0; g.rect(0, 0, 6, 6, '#cfd2d4'); g.rect(1.2, y(74.35), 3, .5, '#c22a44'); g.text('VASK', 2.7, y(74.6), .36, '#f3e6e8'); g.win(1.35, y(71), 2.9, 2.9, { frame: '#b9bdc0', cols: 4, rows: 2, glass: '#4e565b', bar: '#e2e4e5', lit: 1 }); g.rect(4.7, y(72.3), .8, .5, '#9aa3a8'); }, 30);
    K.block([[-19.35, -42.3], [-19.9, -36.4], [-30.9, -36.9], [-30.8, -42.6]], 70, 75, 'plain', '#d3d5d6', 'plain', '#7b7d80'); K.block([[-19.2, -42.45], [-19.75, -36.2], [-31.1, -36.7], [-31, -42.8]], 75, 75.35, 'plain', '#eceeee', null); K.wall([-19.8, -36.4], [-11, -.5], [[0, 70], [11, 70], [11, 75.2], [0, 75.2]], g => { g.rect(0, 0, 11, 6, '#c9ccce'); g.rect(.5, 1.6, 1, 2.4, '#c22a44'); }, 12);
    K.block([[-20.6, -36.6], [-22.4, -18.6], [-29.4, -18.9], [-28.9, -36.9]], 74.2, 74.75, 'plain', '#dfe3e4', 'plain', '#d5dbdd'); K.beam([[-20.5, -36.4, 74.2], [-22.3, -18.6, 74.2]], -.05, .1, 0, .34, '#c22a44'); K.block([[-28.5, -36.5], [-29, -19], [-29.4, -19], [-28.9, -36.5]], 70.5, 74.3, 'plain', '#d7d5cf', null);
    for (const u of [6.6, 11.6, 12.9, 17.3, 23.4]) { const a = F(u, 1.2, 0), b = F(u, 7.6, 0); K.beam([[a[0], a[1], 70.5], [b[0], b[1], 70.5]], -.12, .12, 0, 3.8, '#4b4e51'); } K.beam([[...(F(12, 1.05, 0).slice(0, 2) as P2), 70.6], [...(F(17.1, 1.05, 0).slice(0, 2) as P2), 70.6]], -.05, .05, 0, 3.2, '#ddd9d0'); K.beam([[...(F(14, .95, 0).slice(0, 2) as P2), 70.8], [...(F(14.8, .95, 0).slice(0, 2) as P2), 70.8]], -.05, .05, 0, 2, '#c22a44');
    // petrol canopy
    const q: P2[] = [[5.8, -48.7], [6.3, -34.7], [-.5, -34.4], [-1, -48.4]]; K.block(q, 75.05, 75.6, 'plain', '#e0a62c', 'plain', '#dfe4e4'); K.block(q.map(([x, y]) => [2.65 + (x - 2.65) * .96, -41.55 + (y + 41.55) * .98] as P2), 75, 75.62, 'plain', '#d5a53a', 'plain', '#dfe4e5'); for (const n of [-46.4, -37]) { const y0 = this.h(2.6, n); K.block([[2.3, n - .25], [2.9, n - .25], [2.9, n + .25], [2.3, n + .25]], y0, 75.1, 'plain', '#6d7378', null); K.block([[2, n + .8], [3.2, n + .8], [3.2, n + 1.5], [2, n + 1.5]], y0, y0 + 1.9, 'plain', '#cdd2d4', 'plain', '#e0a62c'); K.block([[1.2, n - 1.2], [4, n - 1.2], [4, n + 2], [1.2, n + 2]], y0 - .2, y0 + .14, 'plain', '#b9b6ae'); } K.block([[.3, -35.4], [2.4, -35.4], [2.4, -34.9], [.3, -34.9]], 75.6, 76.2, 'plain', '#e0a62c'); K.block([[-.6, -48.6], [.1, -48.6], [.1, -47], [-.6, -47]], 75.6, 76.1, 'plain', '#e0a62c'); K.block([[4.2, -36], [4.7, -36], [4.7, -35.2], [4.2, -35.2]], 70.7, 73.6, 'plain', '#d9a22e');
    // red timber grill bar
    K.wall([8.2, -63.9], [-9.5, -.1], [[0, 70], [9.5, 70], [9.5, 73.4], [4.75, 75.9], [0, 73.4]], (g, h0) => { const y = (h: number) => h - h0; g.rect(0, 0, 10, 6, '#8a2b2c'); for (let i = 0; i < 50; i++) g.rect(i * .2, 0, .03, 6, 'rgba(40,8,8,.35)'); g.win(1.2, y(71.8), .9, 1.1, { frame: '#ecebe6' }); g.win(7, y(71.8), .9, 1.1, { frame: '#ecebe6' }); g.rect(3, y(71), 1.1, 2.2, '#e9e8e3'); g.rect(4.4, y(73.4), 3.6, .5, '#e8d9a2'); g.stroke([[0, y(73.4)], [4.75, y(75.85)], [9.5, y(73.4)]], .22, '#ecebe6'); g.rect(0, 0, .2, 4, '#ecebe6'); g.rect(9.3, 0, .2, 4, '#ecebe6'); }, 28);
    K.wall([8.2, -75], [0, 11.1], [[0, 70], [11.1, 70], [11.1, 73.4], [0, 73.4]], (g, h0) => { g.rect(0, 0, 12, 4, '#862a2b'); for (let i = 0; i < 56; i++) g.rect(i * .2, 0, .03, 4, 'rgba(40,8,8,.35)'); for (const x of [1, 3.2, 7.6, 9.3]) g.win(x, 71.6 - h0, 1.1, 1.2, { frame: '#ecebe6' }); g.rect(5.2, .8, 1.2, 2.3, '#e9e8e3'); }, 28); K.quad('slate', [3.45, -75.4, 75.95], [3.45, -63.5, 75.95], [8.7, -63.5, 73.2], [8.7, -75.4, 73.2], '#35363a'); K.quad('slate', [3.45, -63.5, 75.95], [3.45, -75.4, 75.95], [-1.9, -75.4, 73.2], [-1.9, -63.5, 73.2], '#35363a'); K.block([[-1.3, -75], [8.1, -75], [8.1, -64], [-1.3, -64]], 70, 73.3, 'plain', '#862a2b', null); K.block([[1.5, -71], [2.3, -71], [2.3, -70.2], [1.5, -70.2]], 75, 76.6, 'plain', '#4a4b4d');
    for (const [x, n] of [[10.6, -66.2], [11.6, -69.4], [11.4, -72.4]]) { const y = this.h(x, n); K.solid.box(x, y + .72, -n, 1.8, .07, .8, .2, new THREE.Color('#d8a63c')); for (const s of [-1, 1]) K.solid.box(x, y + .42, -n + s * .75, 1.8, .06, .3, .2, new THREE.Color('#a33a2e')); } K.tube([10.8, -70.6, 71], [10.8, -70.6, 73.7], .04, '#333'); for (let i = 0; i < 8; i++) { const a = i * .785, b = a + .785; K.tri('plain', [10.8, -70.6, 74.1], [10.8 + 2 * Math.cos(a), -70.6 + 2 * Math.sin(a), 73.3], [10.8 + 2 * Math.cos(b), -70.6 + 2 * Math.sin(b), 73.3], new THREE.Color('#33353a')); }
    // signs, posts, bins
    const y0 = this.h(38.9, -42); for (const n of [-43.7, -40.8]) K.tube([38.9, n, y0], [38.9, n, y0 + 2.3], .05, '#74787a'); K.block([[38.85, -43.8], [38.97, -43.8], [38.97, -40.7], [38.85, -40.7]], y0 + 1.1, y0 + 2.3, 'plain', '#eceeec'); K.block([[35.2, -39.1], [35.9, -39.1], [35.9, -38.5], [35.2, -38.5]], 70.4, 72.2, 'plain', '#c4202c'); K.block([[34.6, -39.7], [36.5, -39.7], [36.5, -37.9], [34.6, -37.9]], 70.2, 70.62, 'plain', '#b9b3a8'); K.tube([35, -39.8, 70.4], [35, -39.8, 72.6], .04, '#777'); K.block([[34.95, -40.1], [35.05, -40.1], [35.05, -39.5], [34.95, -39.5]], 71.9, 72.6, 'plain', '#e6e8e6');
    for (const [x, n] of [[-7.6, -67.4], [-8.9, -66.2], [-10, -65], [8.6, -54.2]]) K.block([[x, n], [x + 1, n], [x + 1, n + .9], [x, n + .9]], this.h(x, n), this.h(x, n) + 1.15, 'plain', x > 0 ? '#2c2f31' : '#2f4a38'); K.rail([[23.9, -56.4, 70.6], [18, -55.8, 70.6], [12.6, -55.2, 70.7]], 1, 1.6, '#6a6d6f');
  }
  // ---------------------------------------------------------------- Gledeshuset and its two older riverside neighbours
  private gledeshuset() {
    const K = this.kit;
    // The pale restaurant immediately west of Gledeshuset: brick arches below a cream upper floor.
    const P = frame([38.8, 153.8], [12.1, -6.4]), PL = 13.69, PD = 14.45, p0 = P(0, -.05, 0), p1 = P(PL, -.05, 0);
    K.bx(P, 0, PL, 0, PD, 71.25, 77.25, 'brick', '#855046', null); K.bx(P, 0, PL, 0, PD, 77.25, 81.25, 'plain', '#d8cdb9', null);
    K.wall([p0[0], p0[1]], [p1[0] - p0[0], p1[1] - p0[1]], [[0, 71.25], [PL, 71.25], [PL, 81.25], [0, 81.25]], (g, h0) => {
      const y = (h: number) => h - h0; g.brick('#875046', 0, 0, PL, y(77.25)); g.rect(0, y(77.25), PL, 4.2, '#d8cdb9'); g.rect(0, y(77.05), PL, .3, '#b9ad99');
      for (const x of [1.25, 5.25, 9.25]) g.win(x, y(72.35), 2.15, 4.2, { arch: 1.05, frame: '#c7bfae', fw: .18, cols: 2, rows: 3, glass: '#253039', bar: '#292d30', lit: .8 });
      for (const x of [2.55, 8.65]) g.win(x, y(78.05), 2.05, 2.2, { frame: '#746e64', fw: .13, cols: 2, rows: 2, glass: '#27323a', bar: '#b8b09f' });
    }, 30);
    const pc = '#4c4038', ridge = 84.15; K.quad('slate', P(0, -.35, 81.15), P(PL, -.35, 81.15), P(PL - 3, PD / 2, ridge), P(3, PD / 2, ridge), pc); K.quad('slate', P(PL, PD + .35, 81.15), P(0, PD + .35, 81.15), P(3, PD / 2, ridge), P(PL - 3, PD / 2, ridge), pc); K.tri('slate', P(0, PD + .35, 81.15), P(0, -.35, 81.15), P(3, PD / 2, ridge), new THREE.Color(pc)); K.tri('slate', P(PL, -.35, 81.15), P(PL, PD + .35, 81.15), P(PL - 3, PD / 2, ridge), new THREE.Color(pc));
    K.bx(P, 1.7, 2.25, 5.2, 5.8, 83.25, 85.25, 'brick', '#6f4338', 'plain', '#5a514b');

    // Gledeshuset occupies the long central footprint, not the smaller western building.
    const F = frame([50.4, 141.4], [12.3, -5.9]), L = 13.64, back = 23.9;
    const dark = '#22282b', frameC = '#343b3e', wood = '#d79a3f', soffit = '#5a3924', stone = '#8c8980';
    // The lower edge of the tilted auditorium projects towards the river. The foyer
    // is recessed beneath it to leave a deep, sheltered terrace under the soffit.
    const frontLip = -1.6, frontRoof = 1.0, foyerDepth = 3.6;
    const hf = 86.5, hb = 83.75, uf = 78.4, ub = 72.8;
    const undersideAt = (v: number) => uf + (ub - uf) * (v - frontLip) / (back - frontLip);
    const foyerTop = undersideAt(foyerDepth);
    // Stone terrace and the fully glazed foyer at river level.
    K.bx(F, -.8, L + .8, -2.05, foyerDepth, 69.35, 70.05, 'plain', stone, 'plain', '#aaa79f');
    const a = F(.35, foyerDepth, 0), b = F(L - .35, foyerDepth, 0); K.wall([a[0], a[1]], [b[0] - a[0], b[1] - a[1]], [[0, 69.95], [L - .7, 69.95], [L - .7, foyerTop], [0, foyerTop]], (g, h0) => {
      g.rect(0, 0, L, 8, dark); const w = (L - 1.15) / 8; for (let i = 0; i < 8; i++) g.win(.22 + i * w, 70.25 - h0, w - .12, foyerTop - 70.4, { frame: frameC, fw: .07, cols: 1, rows: i === 3 || i === 4 ? 3 : 2, glass: '#27363b', bar: '#60696c', lit: .95 });
      g.rect(L * .39, 70.25 - h0, L * .22, 2.85, '#171b1d'); g.win(L * .415, 70.4 - h0, L * .17, 2.55, { frame: '#4a5154', fw: .06, cols: 2, rows: 1, glass: '#182126', lit: 1 }); g.text('G', L * .31, 73.25 - h0, .32, '#e7e2d8');
    }, 30);
    // Balcony and entrance bridge inside the tall glass hall.
    K.bx(F, 2.2, 10.9, 2.2, foyerDepth + .2, 74.65, 74.87, 'plain', '#34383a', 'plain', '#555b5d'); K.rail([F(2.2, 2.2, 74.87), F(10.9, 2.2, 74.87)], 1, 1.2, '#4f575b');
    for (const u of [.65, 4.4, L - .65]) K.bx(F, u - .24, u + .24, 2.9, 3.4, 70.05, undersideAt(2.9), 'plain', dark, null);
    // Build every front panel in the same slanted plane, including the ribbon glazing and its frames.
    const front = (u: number, h: number, offset = 0) => F(u, frontLip + (frontRoof - frontLip) * (h - uf) / (hf - uf) - offset, h);
    const panel = (kind: string, u0: number, u1: number, h0: number, h1: number, color: string, offset = 0) => {
      K.quad(kind, front(u0, h0, offset), front(u1, h0, offset), front(u1, h1, offset), front(u0, h1, offset), color);
    };
    const bandBottom = 78.85, bandTop = 81.05;
    panel('wood', 0, L, uf, bandBottom, wood);
    panel('wood', 0, L, bandTop, hf, wood);
    panel('wood', 0, .55, bandBottom, bandTop, wood);
    panel('wood', L - .55, L, bandBottom, bandTop, wood);
    panel('glass', .55, L - .55, bandBottom, bandTop, '#35484e', .015);
    for (let u = .55; u <= L - .5; u += 1.45) panel('plain', u - .035, u + .035, bandBottom, bandTop, frameC, .055);
    for (const h of [bandBottom, bandTop]) panel('plain', .48, L - .48, h - .055, h + .055, frameC, .055);
    K.quad('wood', F(L, frontLip, uf), F(L, back, ub), F(L, back, hb), F(L, frontRoof, hf), wood);
    K.quad('wood', F(0, back, ub), F(0, frontLip, uf), F(0, frontRoof, hf), F(0, back, hb), '#bd7b31');
    K.quad('wood', F(0, frontRoof, hf), F(L, frontRoof, hf), F(L, back, hb), F(0, back, hb), '#bd8138');
    K.quad('wood', F(0, back, ub), F(L, back, ub), F(L, frontLip, uf), F(0, frontLip, uf), soffit);
    // Narrow light fittings follow the timber soffit above the recessed entrance.
    for (const u of [1.4, 3.2, 5, 6.8, 8.6, 10.4, 12.2]) {
      for (const [v0, v1] of [[-.95, .95], [1.35, 3.05]]) {
        K.quad('plain', F(u - .035, v0, undersideAt(v0) - .025), F(u + .035, v0, undersideAt(v0) - .025), F(u + .035, v1, undersideAt(v1) - .025), F(u - .035, v1, undersideAt(v1) - .025), '#dedbd2');
      }
    }
    // Irregular punched windows on the long golden side wall.
    const sideWindows: [number, number, number, number][] = [[2.2, .6, 80.2, 1.45], [4.8, .45, 81.0, .8], [6.7, .4, 79.2, .65], [8.5, .55, 79.8, .9], [10.4, .42, 78.1, .7], [12.25, .75, 77.65, 1.45], [14.5, .45, 79.3, .75], [16.3, .75, 78.0, 1.35], [18.6, .38, 78.95, .6], [20.7, .5, 77.7, .9]];
    for (const [v, w, h, q] of sideWindows) { K.quad('glass', F(L + .025, v, h), F(L + .025, v + w, h), F(L + .025, v + w, h + q), F(L + .025, v, h + q), '#263238'); K.quad('glass', F(-.025, v + w, h), F(-.025, v, h), F(-.025, v, h + q), F(-.025, v + w, h + q), '#263238'); }
    // Glazed side of the foyer with dark structural mullions.
    const baseAt = (v: number) => 70 + 1.65 * (v - foyerDepth) / (back - foyerDepth);
    for (const u of [.35, L - .35]) {
      K.quad('glass', F(u, foyerDepth, 70), F(u, back, baseAt(back)), F(u, back, ub), F(u, foyerDepth, foyerTop), '#31444a');
      for (let v = foyerDepth; v < back; v += 1.65) K.bx(F, u - .045, u + .045, v - .035, v + .035, baseAt(v), undersideAt(v), 'plain', frameC, null);
    }
    // Rear stage tower and pale service core visible beyond the timber shell.
    K.bx(F, .25, 10.95, 23.65, 32.45, 72.1, 83.85, 'plain', '#252a2d', 'plain', '#393d3f'); K.bx(F, 10.95, 13.65, 23.75, 32.1, 72.1, 81.9, 'plain', '#d8c98e', 'plain', '#87857d');
    for (const u of [1.3, 4.15, 7.05]) K.bx(F, u, u + 1.45, 32.4, 32.48, 79.6, 81.15, 'glass', '#26343a', null);
    // External steel stair rising along the east side to the auditorium landing.
    for (let i = 0; i < 11; i++) { const t = i / 10, v = 26.8 - t * 6.1, h = 72.25 + t * 3.25; K.bx(F, L + .28, L + 1.55, v, v + .55, h, h + .13, 'plain', '#a8adb0', 'plain', '#bfc3c4'); }
    K.rail([F(L + 1.56, 27.3, 72.3), F(L + 1.56, 20.7, 75.55)], .95, .7, '#878e92'); K.rail([F(L + .27, 27.3, 72.3), F(L + .27, 20.7, 75.55)], .95, .7, '#878e92'); K.bx(F, L + .1, L + 1.75, 20.25, 20.85, 75.4, 75.6, 'plain', '#a8adb0');

    // The red-brick eastern neighbour, with pale pilasters and a dark hipped tile roof.
    const R = frame([74, 159.5], [27.2, -12.9]), RL = 30.1, RD = 11.18, r0 = R(0, -.04, 0), r1 = R(RL, -.04, 0);
    K.bx(R, 0, RL, 0, RD, 72, 80.7, 'brick', '#8f4d43', null); K.bx(R, 15.85, RL, RD, 30.65, 73.7, 80.7, 'brick', '#88483f', 'slate', '#48413d');
    K.wall([r0[0], r0[1]], [r1[0] - r0[0], r1[1] - r0[1]], [[0, 72], [RL, 72], [RL, 80.7], [0, 80.7]], (g, h0) => {
      const y = (h: number) => h - h0; g.brick('#8f4d43'); g.rect(0, y(76.15), RL, .2, '#baa998');
      for (const x of [0, 7.5, 15, 22.5, 29.7]) g.rect(x, 0, .4, 9, '#b9aa98');
      for (const x of [2.25, 9.75, 17.25, 24.75]) { g.win(x, y(72.9), 2.6, 2.45, { frame: '#4d4640', fw: .16, cols: 2, rows: 2, glass: '#29343a', bar: '#987f6f' }); g.win(x, y(77.05), 2.6, 2.45, { frame: '#4d4640', fw: .16, cols: 2, rows: 2, glass: '#29343a', bar: '#987f6f' }); }
    }, 26);
    const rr = '#3f3d3b', rrh = 83.65; K.quad('slate', R(0, -.4, 80.65), R(RL, -.4, 80.65), R(RL - 3.2, RD / 2, rrh), R(3.2, RD / 2, rrh), rr); K.quad('slate', R(RL, RD + .4, 80.65), R(0, RD + .4, 80.65), R(3.2, RD / 2, rrh), R(RL - 3.2, RD / 2, rrh), rr); K.tri('slate', R(0, RD + .4, 80.65), R(0, -.4, 80.65), R(3.2, RD / 2, rrh), new THREE.Color(rr)); K.tri('slate', R(RL, -.4, 80.65), R(RL, RD + .4, 80.65), R(RL - 3.2, RD / 2, rrh), new THREE.Color(rr));
  }
  // ---------------------------------------------------------------- shops below the bridge
  private shops() {
    const K = this.lot, o: P2 = [-27, 17.7], d: P2 = [20, 45.8], L = 49.97, F = K.wall(o, d, [[0, 69], [L, 69], [L, 73.1], [0, 73.1]], (g, h0) => { const y = (h: number) => h - h0; g.brick('#c87b6c'); g.rect(0, y(72.75), L, .4, '#e8e6e0');
      for (const [x, w] of [[1, 3.2], [5, 3.2], [9, 3.2], [13.2, 4.6]]) g.win(x, y(70.4), w, 1.9, { frame: '#eceae4', fw: .18, cols: 3, rows: 2, glass: '#3a4145', bar: '#eceae4', lit: .9 }); g.win(31.2, y(71.9), 3.4, .75, { frame: '#eceae4', cols: 4, rows: 1 }); g.rect(34.8, y(70.05), 14, 2.7, '#e9e7e1'); for (const [x, w] of [[35.1, 3.2], [38.5, 2.9]]) g.win(x, y(70.4), w, 2.1, { frame: 'none', cols: 2, rows: 1, glass: '#343b3e', bar: '#eceae4', lit: 1 }); for (const x of [41.8, 42.8, 43.8, 45]) g.win(x, y(70), .8, 2.5, { frame: 'none', cols: 1, rows: 2, glass: '#2f3639', bar: '#eceae4', lit: 1 }); g.win(46.1, y(70.1), 2.4, 1.9, { frame: 'none', cols: 2, rows: 2, glass: '#343b3e', bar: '#eceae4', lit: 1 }); g.brick('#c87b6c', 48.9, 0, 1.1, 4); }, 28);
    const roof = '#8b8983'; for (const [a, b] of [[-.3, 19.4], [30.4, L + .2]]) { K.quad('seam', F(a, -.4, 73.05), F(b, -.4, 73.05), F(b, 5.6, 75.7), F(a, 5.6, 75.7), roof); K.quad('plain', F(a, -.42, 72.8), F(b, -.42, 72.8), F(b, -.42, 73.1), F(a, -.42, 73.1), '#4d4e50'); } K.quad('plain', F(L, 0, 68.5), F(L, 6, 68.5), F(L, 6, 75.6), F(L, 0, 73), '#3c3836');
    // white-fronted entrance roof
    K.bx(F, 19.6, 30.2, -4, 6, 72.9, 74.7, 'plain', '#e6e4dd', 'plain', '#8f908e'); K.bx(F, 20, 29.8, -3.6, 5.6, 74.7, 74.72, 'plain', '#9b9c9a'); K.bx(F, 20.3, 29.6, -3, -2.9, 70.6, 72.9, 'glass', '#3e474b', null); for (let i = 0; i <= 6; i++) K.bx(F, 20.3 + i * 1.53, 20.42 + i * 1.53, -3.08, -2.86, 70.6, 72.9, 'plain', '#e4e2dc', null); for (const u of [19.7, 29.6]) K.bx(F, u, u + .5, -3.9, 3, 69.5, 72.9, 'brick', '#c87b6c', null);
    K.rail([F(31, -3.4, 71.1), F(34, -5, 70.9), F(40, -5.2, 70.1)], 1); K.rail([F(31.5, -5.6, 70.9), F(40, -6.8, 70)], 1); K.rail([F(19.6, -4.2, 71.2), F(17.2, -10, 70.8)], 1);
    // corner building with a roof terrace
    K.wall([-24.7, 1.4], [.5, 13], [[0, 69.5], [13, 69.5], [13, 76.6], [0, 76.6]], (g, h0) => { g.brick('#cd7f6c'); g.rect(0, 75.2 - h0, 13, 1.6, '#e8e6df'); g.win(5.2, 70.6 - h0, 3, 2.5, { frame: '#eceae4', fw: .2, cols: 3, rows: 3, bar: '#eceae4' }); g.win(1.4, 71.6 - h0, 1.6, 1.5, { frame: '#eceae4', cols: 2, rows: 2 }); g.rect(0, 74.6 - h0, 13, .5, '#7c4336'); }, 24); K.wall([-38, 1.1], [13.3, .3], [[0, 67], [13.3, 67], [13.3, 76.6], [0, 76.6]], (g, h0) => { g.brick('#cd7f6c'); g.rect(0, 75.2 - h0, 14, 1.6, '#e8e6df'); g.win(6.5, 71.4 - h0, 4, 2, { frame: '#eceae4', cols: 4, rows: 1 }); }, 20); K.block([[-38, 1.3], [-24.8, 1.5], [-24.3, 14.3], [-33, 14.3]], 67, 76, 'plain', '#d9d5cb', 'plain', '#a9a59d'); K.rail([[-33, 14.2, 76.5], [-24.4, 14.2, 76.5], [-24.8, 1.4, 76.5], [-38, 1.2, 76.5]], .8);
    // red barrel-vaulted shelter
    for (let i = 0; i < 8; i++) { const a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8, p = (t: number, n: number): P3 => [-13 + 1.9 * Math.cos(t), n, 71.7 + .95 * Math.sin(t)]; K.quad('plain', p(a, 20.6), p(a, 28.6), p(b, 28.6), p(b, 20.6), i < 4 ? '#a83a3c' : '#96343a'); } for (const n of [20.8, 24.6, 28.4]) for (const e of [-14.8, -11.2]) K.tube([e, n, 69.8], [e, n, 71.7], .06, '#3c3d40'); K.quad('plain', [-14.8, 20.7, 69.9], [-14.8, 28.5, 69.9], [-14.8, 28.5, 71.6], [-14.8, 20.7, 71.6], '#4c4644');
  }
  // ---------------------------------------------------------------- Hønefoss bru and the two footbridges
  private bridge() {
    const K = this.kit, o = [-30.6, 45.3], u = [.399, .917], r = [.917, -.399], T = this.tram, hs: P2[] = []; for (let i = 0; i < T.length; i += 3) { const e = T[i] - o[0], n = -T[i + 2] - o[1], s = e * u[0] + n * u[1]; if (s > -80 && s < 178 && Math.abs(e * r[0] + n * r[1]) < 12) hs.push([s, T[i + 1] - .13]); } hs.sort((a, b) => a[0] - b[0]);
    const at = (s: number) => { let i = 0; while (i < hs.length - 2 && hs[i + 1][0] < s) i++; const [a, b] = [hs[i], hs[i + 1]], t = Math.max(0, Math.min(1, (s - a[0]) / ((b[0] - a[0]) || 1))); return a[1] + (b[1] - a[1]) * t; }, P = (s: number, v: number, dy = 0): P3 => [o[0] + u[0] * s + r[0] * v, o[1] + u[1] * s + r[1] * v, at(s) + dy], q: P3[] = []; for (let s = -58; s <= 158; s += 4) q.push(P(s, 3.95));
    // deck: a = left (west) edge, b = right edge, both seen along the bridge
    K.beam(q, -6.2, 6.25, -1.25, -.02, '#a29c92'); K.beam(q, -6.4, 6.45, -.42, -.02, '#8f8a81'); { const w0 = P(-46, 5.9), w1 = P(47, 5.9); K.quad('plain', [w0[0], w0[1], 68], [w1[0], w1[1], 67], [w1[0], w1[1], w1[2] - .4], [w0[0], w0[1], w0[2] - .4], '#5d5851'); }; K.beam(q, -6.2, -4.2, -.03, .13, '#a6a39d'); K.beam(q, 4.1, 6.25, -.03, .13, '#a6a39d'); K.beam(q, -4.2, 4.1, -.05, 0, '#69686a'); for (const v of [-4.0, 3.9]) K.beam(q, v - .06, v + .06, -.01, .012, '#cfcfca'); for (const [a, b] of [[-6.35, -6.1], [6.15, 6.4]]) K.beam(q, a, b, -.02, .24, '#9b968d');
    const line = (v: number) => q.map((_, i) => P(-58 + i * 4, v, .2)); K.rail(line(-2.3), 1.05, 2.3); K.rail(line(10.2), 1.05, 2.3);
    for (const [s, w] of [[41, 1.5], [76, 2], [111, 2], [140, 1.6]]) for (const v of [-.2, 8]) { const a = P(s, v), y = Math.min(this.h(a[0], a[1]), 67) - 2, an = Math.atan2(u[1], u[0]); K.solid.box(a[0], y, -a[1], w, a[2] - 1.2 - y, 3, an, new THREE.Color('#a39d92')); K.solid.box(a[0], y, -a[1], w + 1.6, 4.6, 4.4, an, new THREE.Color('#8d877d')); } for (const s of [41, 76, 111, 140]) { const a = P(s, 3.95), an = Math.atan2(u[1], u[0]); K.solid.box(a[0], a[2] - 2.1, -a[1], 1.7, .95, 12.6, an, new THREE.Color('#a39d92')); }
    // approach walls and railings by the southern bridgehead
    const E: P3[] = [[-44.6, -13], [-47.6, -19], [-48.8, -24], [-49, -31], [-47.4, -37], [-43, -44], [-36, -50]].map(([a, b]) => [a, b, this.h(a - 1, b) + .1]); K.rail(E, 1.1, 2.2, '#4c5a50'); K.beam(E, -.3, .2, -6, .1, '#99948b'); K.quad('plain', [-44.4, -12.8, 69], [-39.2, .8, 69], [-39.2, .8, 75.3], [-44.4, -12.8, 75.1], '#171615'); K.beam([[-44.6, -13, 75.4], [-38.6, 1, 75.6]], -.4, .3, -1.1, .1, '#a29c92'); K.rail([[-44.6, -13, 75.5], [-38.6, 1, 75.7]], 1.05); { const a = P(22, -2), b = P(47, -2); K.quad('plain', [a[0], a[1], 69], [b[0], b[1], 67], [b[0], b[1], 75.6], [a[0], a[1], 75.6], '#2a2826'); } K.rail([[-79, -44, 76.2], [-71, -29, 75.8], [-64, -17.6, 75.4], [-61.4, -12.4, 75.4]], 1.05); 
    // abutment between the power station and the deck
    K.beam([[-60, -7.4, 75.35], [-55.2, -6.8, 74.95]], -1.1, 1.1, -8.5, .04, '#a29c92');
    // the pavement from the crossing to the footbridge: the fence runs on to its outer railing, and a railing towards the road runs on to the inner one, open at the crossing
    { const on = (p: P2[], up: number) => { const q: P3[] = []; p.forEach((a, i) => { const b = p[i + 1]; if (!b) { q.push([...a, this.h(...a) + up]); return; } const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; q.push([x, y, this.h(x, y) + up]); } }); return q; };
      K.beam([...on([[-62.6, -17.2], [-60.4, -13], [-57.7, -8.8]], .07), [-57.14, -7.81, 75.41]], -1.15, 1.15, -.5, 0, '#a6a39d');
      K.rail([[-61.4, -12.4, 75.4], [-58.3, -7.4, 75.4]], 1.05); K.rail([[-61.6, -17.7, 75.4], [-59.4, -13.6, 75.4], [-56.1, -8.4, 75.35], [-55.85, -6.97, 75]], 1.05); }
    { const W: P3[] = [[-28.9, -82.5], [-31, -74], [-41, -65.5], [-53, -56.3], [-63, -54.6], [-75, -56]].map(([a, b]) => [a, b, this.h(a, b)]); K.rail(W, 1, 2.6, '#6f7375'); }
    // footbridge over the tailrace, with its painted steel girder
    const O = this.lot, H = 70.75; O.block([[36, -14.5], [41.6, -15], [41.9, 6], [36, 6]], 69.9, H, 'plain', '#8f8d89', 'plain', '#98958f'); O.block([[41.9, -14], [42.3, -14], [42.5, 5], [42.1, 5]], 69.35, 70.35, 'plain', '#7fc4b4', 'plain', '#a7d6ca'); O.block([[35.7, -14], [36, -14], [36, 5], [35.7, 5]], 69.35, 70.3, 'plain', '#7fc4b4'); for (const x of [36.4, 38.2, 41.4]) O.block([[x, -14.5], [x + .3, -14.5], [x + .3, 5.6], [x, 5.6]], H, H + (x > 40 ? .42 : .3), 'plain', '#7f7d79', 'plain', '#a19e98'); O.block([[36.4, 4.6], [43.4, 4.6], [43.4, 6.6], [36.4, 6.6]], 65, 71, 'plain', '#aba69c'); O.block([[36.4, -16], [43, -16], [43, -13.6], [36.4, -13.6]], 64.5, 71, 'plain', '#a7a298'); O.block([[43.2, 3.6], [44.4, 3.6], [44.4, 6], [43.2, 6]], 64.5, 66.8, 'plain', '#99948b'); O.block([[24, -13.6], [36, -13.6], [36, 4.6], [24, 4.6]], 64, 69.6, 'plain', '#0e0d0c', null);
    // long footbridge across the river
    const a: P2 = [6.9, 69.6], b: P2 = [30.8, 124], g = frame(a, [b[0] - a[0], b[1] - a[1]]), L = 59.4; K.bx(g, -1, L + 1, -1.7, 1.7, 70.75, 71.15, 'plain', '#9a9791', 'plain', '#8d8b87'); for (const v of [-1.75, 1.6]) K.bx(g, 0, L, v, v + .16, 69.75, 70.85, 'plain', '#7fc4b4', 'plain', '#a7d6ca'); for (const v of [-1.75, 1.45]) K.bx(g, -1, L + 1, v, v + .3, 71.15, 71.6, 'plain', '#a5a29b'); for (const [s, w] of [[-1.6, 2.2], [29, 1.4], [L - .4, 2.2]]) K.bx(g, s, s + w, -1.9, 1.9, 63.5, 70.4, 'plain', '#aca79d'); for (const v of [-1.6, 1.6]) K.rail([g(0, v, 71.5), g(L, v, 71.5)], .75, 2.4);
  }
  // ---------------------------------------------------------------- river edge: painted wall, stones, dam, ruins, pipe, water pillar
  private river() {
    const K = this.kit, T = this.lot, W: P2[] = [[43.2, 6.4], [43, 13.4], [40.6, 19.4], [35.2, 29.6], [29.2, 40.2], [21.4, 53], [13.5, 65.8]], hue = ['#3f7fb0', '#2f5f74', '#3a5f9a', '#2a6f8f', '#1f5a5a', '#2b7f86']; 
    for (let i = 0; i + 1 < W.length; i++) { const a = W[i], b = W[i + 1], d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), lo = i ? 67.2 : 65.6; T.wall(a, d, [[0, lo], [L, lo], [L, 70.25], [0, 70.25]], (g, h0) => { const w = g.g.createLinearGradient(0, 0, 0, 70.25 - h0); w.addColorStop(0, i < 3 ? '#2f6d74' : '#1d4a4c'); w.addColorStop(1, i > 4 ? '#3c9fc4' : '#79bcd8'); g.g.fillStyle = w; g.g.fillRect(0, 0, L, 5); g.poly([[0, 0], [0, 1.2], ...Array.from({ length: 14 }, (_, k) => [L * k / 13, 1.1 + .5 * Math.sin(k * 1.9 + i) + .25 * Math.sin(k * 4.3)] as P2), [L, 0]], '#1c4344'); for (let k = 0; k < 14; k++) { const x = Math.random() * L, y = 1 + Math.random() * 2.2; g.stroke([[x, y], [x + 1.6, y + .4 * Math.sin(k)], [x + 3.4, y + .2]], .25 + Math.random() * .4, [hue[(k + i) % 6], '#27474d', '#5aa7c8', '#31525a'][k % 4]); }
      const rider = (x: number, y: number, s: number, c: string) => { for (const e of [-.55, .55]) { g.g.beginPath(); g.g.arc(x + e * s, y, .34 * s, 0, 7); g.g.lineWidth = .07 * s; g.g.strokeStyle = c; g.g.stroke(); } g.stroke([[x - .55 * s, y], [x, y + .1 * s], [x + .42 * s, y + .5 * s], [x + .55 * s, y]], .07 * s, c); g.stroke([[x, y + .1 * s], [x - .25 * s, y + .75 * s], [x + .1 * s, y + 1.25 * s], [x + .45 * s, y + .8 * s]], .2 * s, c); g.circle(x + .2 * s, y + 1.5 * s, .16 * s, c); };
      if (!i) { g.rect(0, 0, L, 5, '#5fa9d2'); g.poly([[4.6, 0], [L, 0], [L, 4.6], [5.6, 4.6]], '#5fc0b4'); g.circle(3.9, 3, 1.25, '#e39a2e'); g.stroke([[1.8, 1.6], [3.6, .9], [5.8, 1.4]], .2, '#c8465a'); rider(3.8, 2.5, .95, '#1d1a1c'); rider(1.5, 2.6, .8, '#1f2c3a'); rider(5.9, 2.4, .8, '#1f2c3a'); } if (i === 1) { g.rect(0, 0, L, 5, '#6b5648'); g.rect(1, 1.6, 2.4, 1, '#3a2d28'); g.rect(4, 0, L, 5, '#8f8a9a'); rider(4.6, 1.2, .9, '#c99b3c'); } if (i === 2) { g.rect(0, 0, 3, 5, '#6f8794'); for (const x of [1.5, 4, 6.6, 9]) rider(x, .9, .85, ['#b84f3c', '#d0a13e', '#d8d5cc', '#7a3f63'][Math.floor(x) % 4]); } if (i === 5) { g.poly([[L - 4.5, 0], [L, 0], [L, 4], [L - 2, 3.6]], '#e0922c'); g.poly([[L - 6, .4], [L - 3, .2], [L - 1, 2]], '#d9b23f'); } }, 26); T.beam([[...a, 70.25], [...b, 70.25]], -.05, .32, 0, .1, '#a7a299'); } T.rail(W.map(p => [p[0] - .2, p[1], 70.3] as P3), 1.05, 2.4, '#2f3436');
    T.beam([[33.6, 26.6, 69.7], [28, 34.6, 69.7], [21.6, 43, 69.7], [13.6, 54.6, 69.8], [5.4, 66.6, 70.2]], -.25, .25, 0, .85, '#a19c93'); for (const [e, n, an] of [[40.8, 13.6, 0], [17.6, 61.4, 1]] as number[][]) for (let i = 0; i < 12; i++) T.solid.box(e + (an ? .55 * i * .53 : .35 * i + 1.5), 70 - i * .24, -(n - (an ? i * .46 : -i * .05)), .5, .14, 1.6, an ? 1 : 0, new THREE.Color('#77736c'));
    for (const [x, n, a] of [[35.6, 32.4, 1.06], [33, 37, 1.06], [30.6, 41.3, 1.03]]) { const y = this.h(x, n); T.solid.box(x, y + .42, -n, 2, .08, .5, a, new THREE.Color('#c9c7bf')); T.solid.box(x - .3, y + .5, -n, 2, .45, .07, a, new THREE.Color('#d2d0c8')); }
    // riprap
    const st = new THREE.DodecahedronGeometry(.34, 0), sm = new THREE.InstancedMesh(st, new THREE.MeshLambertMaterial({ color: '#fff' }), 6400), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(); let s = 5, k = 0; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), toe: P2[] = [[47, 6.8], [53, 11.6], [50.5, 18], [45, 30], [36.9, 44.7], [30, 55], [24.4, 62.4], [16.5, 70]], top: P2[] = [[44, 7.4], [47, 13], [45.6, 18.6], [39.6, 30], [32.4, 42.6], [26, 52.6], [20.4, 60], [14, 67]];
    const put = (x: number, n: number, z: number) => { M.compose(new THREE.Vector3(x, this.h(x, n) + .12 * z, -n), Q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), new THREE.Vector3(z * (.8 + R() * .7), z * (.6 + R() * .4), z * (.8 + R() * .6))); sm.setMatrixAt(k, M); const v = .30 + R() * .5; sm.setColorAt(k++, C.setRGB(v, v * .985, v * .95).convertSRGBToLinear()); };
    for (let i = 0; i < 5400; i++) { const t = R() * (toe.length - 1), a = Math.floor(t), f = t - a, w = R(), p = (A: P2[]) => [A[a][0] + (A[a + 1][0] - A[a][0]) * f, A[a][1] + (A[a + 1][1] - A[a][1]) * f], o = p(toe), q = p(top); put(o[0] + (q[0] - o[0]) * w + .4, o[1] + (q[1] - o[1]) * w, .4 + R() * R() * 1.3); } for (let i = 0; i < 420; i++) { const t = R(); put(44 + t * 30 + R() * 3, -15 - t * 11 + R() * 6, .5 + R() * .8); } sm.count = k; sm.castShadow = sm.receiveShadow = true; this.lot.group.add(sm);
    // dam: low wall, piers, the open gate with its curtain of water
    K.beam([[-263, 84, 87.2], [-243, 104, 87.2], [-236, 121, 87.2], [-234.6, 133, 87.2]], -.7, .7, -5, .5, '#8b8a83'); K.block([[-236, 124], [-232.4, 124], [-232, 128], [-235.6, 128]], 82, 88.6, 'plain', '#7f7c76'); K.block([[-230.4, 153], [-226, 152], [-224.6, 159], [-229.4, 160]], 82, 90.2, 'plain', '#5d5854', 'plain', '#6e6a65');
    const curtain = (a: P2, b: P2, t: number, l: number, out: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.PlaneGeometry(1, 1, 10, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) { const U = p.getX(i) + .5, V = .5 - p.getY(i); p.setXYZ(i, a[0] + (b[0] - a[0]) * U + out[0] * V, t - (t - l) * V * V * .5 - (t - l) * V * .5, -(a[1] + (b[1] - a[1]) * U + out[1] * V)); uv.setXY(i, U * L, (1 - V) * (t - l)); } const m = new THREE.Mesh(g, this.falls); m.renderOrder = 2; this.group.add(m); }; curtain([-232.6, 127.6], [-227.6, 153.4], 87.05, 84.1, [1.6, -.3]);
    K.block([[-226, 158], [-214, 160], [-213, 172], [-226, 170]], 82, 89.4, 'plain', '#625d59', 'plain', '#77736c'); K.block([[-212, 161], [-193, 163], [-192, 177], [-212, 173]], 80, 88, 'plain', '#57524e', 'plain', '#6d6a5f'); K.block([[-192, 162.6], [-184, 162.6], [-184, 170], [-192, 170]], 78, 85, 'plain', '#6a625b', 'plain', '#7d786e'); K.tube([-180, 162, 78], [-180, 162, 84.6], 3, '#5f5852', 2.9); K.block([[-208, 178], [-203, 178], [-203, 181], [-208, 181]], 88, 90.4, 'plain', '#2f5f96');
    // penstock down to the power station
    const pipe: P3[] = [[-230, 66, 87.6], [-207, 55, 85.8], [-189, 47.6, 83.5], [-168, 40.6, 81.5], [-150, 34.6, 79.8], [-128, 28.6, 78.2], [-108, 23.6, 76.4], [-88, 18.4, 73.8], [-70, 13.6, 73.2], [-61, 10.6, 72.4]]; for (let i = 0; i + 1 < pipe.length; i++) { K.tube(pipe[i], pipe[i + 1], 1.6, '#a3a8a2'); const n = 4; for (let j = 0; j < n; j++) { const f = (j + .5) / n, c = pipe[i].map((v, q) => v + (pipe[i + 1][q] - v) * f) as P3, e = pipe[i].map((v, q) => v + (pipe[i + 1][q] - v) * (f + .035)) as P3; K.tube(c, e, 1.72, '#3c403e'); K.block([[c[0] - .5, c[1] - 1.8], [c[0] + .5, c[1] - 1.8], [c[0] + .5, c[1] + 1.8], [c[0] - .5, c[1] + 1.8]], c[2] - 4, c[2] - .6, 'plain', '#8d8a83'); } } K.block([[-72, 11], [-58, 10], [-57.4, 17], [-71, 18]], 68, 72.2, 'plain', '#8e8a82', 'plain', '#9b978e');
    // the "water pillar" by the falls
    const c: P2 = [-74, 139], g = new THREE.CylinderGeometry(3.1, 4, 12.9, 14, 8, true), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) { const y = p.getY(i); uv.setXY(i, uv.getX(i) * 22, y + 6.45); const f = 1 + .05 * Math.sin(p.getX(i) * 3 + y); p.setX(i, p.getX(i) * f); } g.translate(c[0], 76.9, -c[1]); const m = new THREE.Mesh(g, this.falls); m.renderOrder = 2; this.group.add(m); K.tube([...c, 70], [...c, 83.2], 3.7, '#6d675c', 2.8);
    for (let i = 0; i < 9; i++) { const a = i * .7, b = a + 2.6 + (i % 3) * .5; K.tube([c[0] + 3 * Math.cos(a), c[1] + 3 * Math.sin(a), 82.4], [c[0] + 3.4 * Math.cos(b), c[1] + 3.4 * Math.sin(b), 86.6 + (i % 4) * 1.1], .19, '#a08664', .13); }
  }
  private viaduct() {
    // deck level from the surface scan: the rail lies at 95.72 m by the eastern end, 96.42 m by the western one (the tram track in bake.py sits on it)
    const top = (s: number) => 95.4 + .7 * s / 167.07, a: P2 = [-262, 226], b: P2 = [-405, 139.6], dir = Math.hypot(b[0] - a[0], b[1] - a[1]), d: P2 = [(b[0] - a[0]) / dir, (b[1] - a[1]) / dir], END = 222, sh = new THREE.Shape(); sh.moveTo(0, 80); sh.lineTo(END, 80); sh.lineTo(END, top(END)); sh.lineTo(0, top(0)); sh.closePath();   // brick all the way to the west bank
    for (const p of [15, 39.5, 64, 88.5, 113, 137.5, 162, 186.5, 211]) { const w = 9.2, x0 = p - w, x1 = p + w, h = new THREE.Path(); h.moveTo(x0, 80.2); h.lineTo(x1, 80.2); h.lineTo(x1, 89.2); h.absellipse(p, 89.2, w, 4.9, 0, Math.PI, false, 0); h.lineTo(x0, 80.2); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false, curveSegments: 14 }), c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d')!; q.fillStyle = '#806054'; q.fillRect(0, 0, 256, 256); for (let r = 0; r < 32; r++) for (let k = -1; k < 13; k++) { const v = .7 + Math.random() * .5; q.fillStyle = `rgb(${104 * v},${84 * v},${76 * v})`; q.fillRect(k * 21 + (r % 2) * 10, r * 8, 20, 7.2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.12, .12); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t })), B = new THREE.Matrix4().makeBasis(new THREE.Vector3(d[0], 0, -d[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[1], 0, d[0])); B.setPosition(a[0] - d[1] * 2.5, 0, -(a[1] + d[0] * 2.5)); m.applyMatrix4(B); m.castShadow = m.receiveShadow = true; this.group.add(m); const K = this.kit;
    { const q: P3[] = []; for (let s = 0; s <= END + .01; s += END / 16) q.push([a[0] + d[0] * s, a[1] + d[1] * s, top(s)]); K.beam(q, -2.3, 2.3, 0, .28, '#7d746b'); for (const v of [-2.6, 2.3]) { K.beam(q, v, v + .3, -.3, .7, '#6a5147'); K.beam(q, v - .1, v + .4, .7, .85, '#837a70'); } }
    // the last three arches span Arnemannsveien, the footpath and Soknedalsveien and end in the bank
    for (const p of [27.2, 51.7, 76.2, 100.7, 125.2, 149.7, 174.2, 198.7]) { const F = frame(a, d); K.bx(F, p - 3.6, p + 3.6, -3.1, 3.1, 82, 89, 'brick', '#8c685b', 'plain', '#8b7d72'); }
  }
  // ---------------------------------------------------------------- what closes the view towards the station
  private far() {
    const K = this.kit; { const o: P2 = [-224.3, -23], d: P2 = [8.6, 13.1], L = 15.67, F = frame(o, d), shape = (h: number): P2[] => { const y = (v: number) => h + v; return [[0, 80], [L, 80], [L, y(0)], [L - .7, y(.3)], [L - 1.6, y(1.3)], [L - 2.9, y(2.4)], [L - 4.1, y(3.4)], [L - 5.1, y(5.2)], [L - 6, y(6.5)], [L / 2, y(7.2)], [6, y(6.5)], [5.1, y(5.2)], [4.1, y(3.4)], [2.9, y(2.4)], [1.6, y(1.3)], [.7, y(.3)], [0, y(0)]]; }; const e = 89.6, sh = shape(e);
      K.wall(o, d, sh, (g, h0) => { g.brick('#dc8470'); for (const x of [4.6, 7.2, 9.8]) g.win(x, 85 - h0, 1.2, 2, { frame: '#e6d9c2' }); for (const x of [5.4, 9]) g.win(x, 90.6 - h0, 1.2, 1.6, { frame: '#c39a86' }); g.win(2, 85 - h0, 1.2, 2.6, { frame: '#e6d9c2' }); g.stroke(sh.slice(2).map(p => [p[0], p[1] - h0 - .15] as P2), .5, '#e2cdb2'); }, 16, .5, '#e2cdb2');
      const V = 36; K.wall([F(0, V, 0)[0], F(0, V, 0)[1]], d, sh, g => { g.brick('#aa5c51'); }, 6, .5, '#c9b49c'); K.quad('slate', F(L / 2, V, e + 5), F(L / 2, .5, e + 5), F(L, .5, e), F(L, V, e), '#4b4c52'); K.quad('slate', F(L / 2, .5, e + 5), F(L / 2, V, e + 5), F(0, V, e), F(0, .5, e), '#4b4c52'); K.bx(F, 6.6, 9, 5, 30, e + 4.4, e + 5.7, 'plain', '#45474c');
      K.wall([F(L, 0, 0)[0], F(L, 0, 0)[1]], [-d[1], d[0]], [[0, 80], [V, 80], [V, e], [0, e]], (g, h0) => { g.brick('#dc8470'); for (let i = 0; i < 10; i++) g.win(9 + i * 2.6, 87 - h0, 1.4, 2, { frame: '#ecdcc6' }); }, 12); K.quad('slate', F(L, 8, 87), F(L, V, 87), F(L + 7, V, 84.6), F(L + 7, 8, 84.6), '#4b4c52'); K.block([F(L, 8, 0), F(L + 6.4, 8, 0), F(L + 6.4, V, 0), F(L, V, 0)].map(p => [p[0], p[1]] as P2), 80, 84.6, 'plain', '#d9d6ce', null); K.wall([F(0, V, 0)[0], F(0, V, 0)[1]], [d[1], -d[0]], [[0, 80], [V, 80], [V, e], [0, e]], g => g.brick('#aa5c51'), 6); }
    const w: P2[] = [[-196.1, -24], [-155.2, -21.3], [-156.8, 1.9], [-197.6, -.8]], q = (i: number, h: number): P3 => [...w[i], h]; this.existing.block(w, 80, 88.4, 'plain', '#d3d6d6', null); const r0: P3 = [-196.9, -12.4, 91.4], r1: P3 = [-156, -9.7, 91.4]; this.existing.quad('seam', q(0, 88.4), q(1, 88.4), r1, r0, '#a9b3b8'); this.existing.quad('seam', q(2, 88.4), q(3, 88.4), r0, r1, '#a9b3b8'); this.existing.tri('plain', q(1, 88.4), q(2, 88.4), r1, new THREE.Color('#d3d6d6')); this.existing.tri('plain', q(3, 88.4), q(0, 88.4), r0, new THREE.Color('#d3d6d6'));
    // steel storage racks in the gravel yard, retaining wall of stone, container
    for (let i = 0; i < 3; i++) { const x = -226 + i * 4.5, y0 = this.h(x, 22); for (let j = 0; j < 7; j++) this.existing.tube([x, 13 + j * 3, y0], [x, 13 + j * 3, y0 + 3.6], .12, '#7d8386'); for (const h of [1.8, 3.6]) this.existing.beam([[x, 13, y0 + h], [x, 31, y0 + h]], -.5, .5, -.12, .12, '#878d90'); } this.existing.beam([[-151, 5, this.h(-152, 5) + 2.2], [-141, 27, this.h(-142, 27) + 2.2], [-120, 31, this.h(-120, 32) + 1.6]], -.6, .6, -3.2, 0, '#6d675f');
  }
  // ---------------------------------------------------------------- lamps, flagpoles, cars
  private street(carMat: THREE.Material) {
    const K = this.kit, lamp = (x: number, n: number, y: number, h: number, ball = true) => { const K = this.at(x, n); K.tube([x, n, y], [x, n, y + h], .075, '#4b4f52', .05); if (ball) { K.tube([x, n, y + h], [x, n, y + h + .16], .1, '#55595c', .34); K.tube([x, n, y + h + .16], [x, n, y + h + .34], .34, '#e4e3dc', .18); } else K.tube([x, n, y + h - .05], [x + .9, n - .3, y + h + .1], .06, '#777b7e'); (this.tippen && K === this.lot ? this.lotLamps : this.lamps).push([x, n, y + h + .1]); };
    for (const [x, n] of [[38.9, -40.4], [55.6, -40.8], [7.8, 5.2], [24.5, 4.5], [30.6, 28.4], [19.9, 42.5], [-10.4, -26]]) { const y = this.h(x, n); this.at(x, n).tube([x, n, y - .1], [x, n, y + .35], .42, '#77736c', .36); lamp(x, n, y, 4.4); } const o = [-30.6, 45.3]; for (const [s, v] of [[-34, 10.6], [-7, -2.7], [2, 10.7], [24, -2.7], [33, 10.6], [60, -2.7], [86, -2.7], [112, 10.6]]) { const x = o[0] + .399 * s + .917 * v, n = o[1] + .917 * s - .399 * v; lamp(x, n, 75.7, 6.6); } for (const [x, n, h] of [[-50.3, -40.8, 74.7], [-60.2, -11.6, 75.2], [-46, 60, 76.2]]) lamp(x, n, h, 7.4, n > -60);
    for (const [x, n, h, t] of [[-11.8, 67.2, 75.6, 9], [-19.8, 70.5, 76, 12], [-29, 47, 75.8, 9], [-6.6, 57, 70, 13], [11.6, 47, 69.7, 13], [-57, 12, 75, 12], [-37, 24, 75.6, 10], [-3.6, 100, 76, 9]]) (h < 71 ? this.lot : K).tube([x, n, h], [x, n, h + t], .07, '#e9ebea', .04);
    { const K = this.lot, x = 24.4, n = -13.6, y = this.h(x, n); K.tube([x, n, y], [x, n, y + 3.8], .05, '#c9cbcb'); K.quad('plain', [x, n, y + 1.4], [x + .1, n + .85, y + 1.9], [x + .1, n + .8, y + 3.4], [x, n, y + 3.8], '#d8506a'); } this.lot.beam([[29.9, 4.6, 69.7], [29.2, 9, 69.7], [26.6, 12, 69.6], [23.6, 13.2, 69.6]], -.18, .18, 0, .42, '#8f8b83'); { const y = this.h(-33.5, -67); K.block([[-33.9, -67.6], [-33.6, -67.6], [-33.2, -66], [-33.5, -66]], y + .5, y + 1.6, 'plain', '#e2a22c'); }
    // the cars in the photo; colours as seen, plates left out
    const all: [number, number, number, string][] = [[41, -42, 1.5, '#23262b'], [60, -33, .6, '#eef0f0'], [1.2, -62, 1.5, '#1e2124'], [.4, -48.3, 1.7, '#17191c'], [1.7, -44, 2, '#8f1f2b'], [6, 60, .9, '#e8eaea'], [-24.6, -34, 0, '#15171a'], [-25.2, -26.6, 0, '#191c20'], [-150, 10, .5, '#eef0f0'], [-146, 17, .5, '#1d2023'], [-143, 24, 1.3, '#2c3033'], [-150, 24, .5, '#40464b']], g = carGeometry(), M = new THREE.Matrix4();
    for (const [to, car] of [[this.group, all.filter(c => !tippenSite(c[0], c[1]))], [this.lot.group, all.filter(c => tippenSite(c[0], c[1]))]] as [THREE.Group, typeof all][]) { const m = new THREE.InstancedMesh(g, carMat, car.length); car.forEach(([x, n, a, c], i) => { M.makeRotationY(a).setPosition(x, this.h(x, n) + .05, -n); m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(c)); }); m.castShadow = true; to.add(m); }
  }
  private plants() {
    const f = new Foliage(), lot = new Foliage(), on = (x: number, n: number) => tippenSite(x, n) ? lot : f, y = (x: number, n: number) => this.h(x, n), L1 = '#7b9354', L2 = '#6a8249', DK = '#4d5d38', BR = '#a2b35c', YL = '#c9bd3a';
    f.tree(51.5, y(51.5, -15.2), 15.2, 15.4, 8.4, 11500, { leaf: '#7f9460', low: .15, clusters: 40, card: .34 }); lot.tree(-10.2, y(-10.2, -17.4), 17.4, 8.6, 2.9, 3600, { leaf: '#839a63', bark: '#c9c5bb', low: .3, clusters: 26, card: .25, droop: .7 });
    const b = (x: number, n: number, r: number, h: number, c = L1, d = 1) => on(x, n).bush(x, y(x, n), -n, r, h, c, d);
    for (const [x, n, r, h, c] of [[46.4, 14, 1.9, 3, L1], [31.6, 44.6, 1.7, 2.6, L1], [28.7, 48.6, 1.9, 3, L1], [26, 52, 1.5, 2.4, L2], [23.6, 55, 1.3, 1.8, DK], [20.4, 60, 1.5, 2.5, L1], [34, 40, 1.2, 1.5, L2], [57, -21, 2.4, 2.6, L2], [62, -19, 2.8, 2.6, DK], [66, -25, 2.2, 1.8, L1], [69, -22, 2.8, 3, L2], [60, -12, 2.6, 3.4, L1], [66, -14, 3, 3.4, L1], [74, -24, 3, 3, L1], [58, -23.6, 1.2, 1, YL], [66, -28, 1.2, 1, YL], [48, -17, 2, 2, DK]] as [number, number, number, number, string][]) b(x, n, r, h, c);
    f.tree(64, y(64, 26), -26, 5.4, 3.4, 2400, { leaf: L1, low: .12, clusters: 26, card: .5 }); f.tree(70, y(70, 18), -18, 7, 4, 2400, { leaf: L1, low: .12, clusters: 26, card: .5 });
    // round shrubs, dark tree and cypresses by the shops
    b(-13.6, 38, 1.7, 2.6, '#5a8a34', 2.2); b(-11.4, 36, 1.6, 2.4, '#4f7d30', 2.2); lot.tree(-7.4, y(-7.4, 41), -41, 4.4, 2.6, 1500, { leaf: '#5d4a3c', low: .12, clusters: 18, card: .3 }); b(-16.4, 30.4, .9, 3.2, '#33422a', 3); b(-15.2, 30.1, .8, 3, '#33422a', 3); lot.hedge([[-14, 70.1, -31.4], [-6, 69.8, -31.8], [-3, 69.7, -34], [-1, 69.7, -39]], .9, .7, DK); lot.hedge([[-10, 70.2, -43], [-4, 70, -46]], .9, .8, '#6b4a3c');
    // hedge and shrubs on the bank under the main road; rockery flowers
    const bank: P2[] = [[-9.6, -76], [-13.6, -71], [-20.6, -64.4], [-27.4, -58], [-34.4, -51], [-38.6, -45.4]]; for (const [dx, w, h] of [[0, 2, 1.9], [1.5, 1.8, 1.6]]) f.hedge(bank.map(([x, n]) => [x + dx * .7, y(x + dx * .7, n + dx * .7), -(n + dx * .7)]), w, h, dx ? '#748d42' : '#62803c'); for (let i = 0; i < 30; i++) { const t = i / 30, x = -12 - t * 24, n = -64 + t * 24 + Math.sin(i * 5) * 2.4; b(x, n, .8 + (i % 3) * .3, .9 + (i % 4) * .2, i % 3 ? BR : YL); } for (const [x, n] of [[-36.5, -40], [-37.5, -34], [-37, -28], [-36, -22], [-34.5, -18]]) b(x, n, 1.7, 2, L2, .8); lot.tree(-31, y(-31, -23), 23, 6.6, 3.4, 1500, { leaf: L2, low: .16, clusters: 18, card: .4 });
    // low dark hedge along the car park, by the footpath
    f.hedge(([[41.4, -21.4], [47, -23.2], [53, -26.3], [62.9, -30.6], [74, -36]] as P2[]).map(([x, n]) => [x, y(x, n), -n]), 1.1, .75, '#3f4a30', 1.4);
    // planting in front of the Lloyds gables exists today only; the plan turns that ground into Tømmertorget (lloydsSquares.ts)
    const now = new Foliage(), court = (x: number, n: number) => { const dx = x + 48, dn = n - 16.9, u = .0784 * dx + .9969 * dn, v = -.9969 * dx + .0784 * dn; return u > 12 && u < 80 && v > -21 && v < .5; };
    const bt = (x: number, n: number, r: number, h: number, c: string) => court(x, n) ? now.bush(x, y(x, n), -n, r, h, c) : b(x, n, r, h, c);
    now.hedge([[-38, 76.4, -70], [-36.6, 76.4, -77]], 2, 3.1, '#36452b', 1.6); for (const [x, n, r, h, c] of [[-38.5, 82, 1.6, 1.6, L2], [-36.4, 86, 1.6, 1.4, L1], [-35, 88.5, 1.7, 1.6, DK], [-37, 91, 1.8, 2, L1], [-31, 74, 1.3, 1.1, L1], [-33, 71, 1.4, 1.2, L2], [-30, 68, 1.2, 1, L1], [-34, 66, 1.3, 1, L2], [-42.6, 42, 1.4, 1.6, DK], [-43.4, 45, 1.2, 1.1, L2], [-32, 91, 1.6, 1.5, L1], [-29, 87, 1.4, 1.3, BR], [-46.8, 22.5, 1.1, .9, L2], [-46, 27, 1.1, 1, L2]] as [number, number, number, number, string][]) bt(x, n, r, h, c);
    { const m = new THREE.Mesh(now.geometry(), this.leaf); m.castShadow = true; this.lloydsNow.group.add(m); }
    // birches and thickets by the pipe, dark rocks' edge, north bank
    for (const [x, n, h, r, c] of [[-150, 62, 12, 4, L1], [-143, 66, 10, 3.6, BR], [-137, 60, 8, 3.4, L1], [-168, 28, 11, 2.2, L1], [-164, 33, 10, 2, L2], [-176, 20, 7, 3, DK], [-158, 14, 8, 3, L1], [-138, -8, 13, 5, L2], [-133, -14, 12, 5, L1], [-146, -12, 9, 4, L2], [-186, 62, 9, 3.4, L1], [-198, 66, 7, 3, BR], [-120, 38, 6, 2.6, DK], [-128, 40, 6, 2.4, L1]] as [number, number, number, number, string][]) f.tree(x, y(x, n), -n, h, r, 900, { leaf: c, low: .12, clusters: 18, card: .62 });
    for (const [x, n, r, h] of [[-90, 150, 4, 5], [-98, 153, 4, 5.4], [-84, 153, 3.6, 5], [-66, 150, 3.6, 4.6], [-60, 154, 4, 5], [-106, 158, 4, 5], [-54, 150, 3, 3.4], [20, 128, 2.8, 4], [26, 127, 3, 4.4], [32, 127, 2.6, 3.6], [38, 129, 3, 4], [14, 129, 2.4, 3], [46, 131, 3, 4]] as number[][]) b(x, n, r, h, L1, .8);
    const m = new THREE.Mesh(f.geometry(), this.leaf); m.castShadow = true; m.receiveShadow = false; this.group.add(m); const o = new THREE.Mesh(lot.geometry(), this.leaf); o.castShadow = true; this.lot.group.add(o);
  }
  private lampGlow(to: THREE.Group, lamps: P3[], size = 5) { if (!lamps.length) return; const p = new Float32Array(lamps.flatMap(([x, n, y]) => [x, y, -n])), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d')!, r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,200,1)'); r.addColorStop(.2, 'rgba(255,210,140,.6)'); r.addColorStop(1, 'rgba(255,190,110,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); const glow = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.renderOrder = 6; to.add(glow); this.glows.push(glow); }
  /** The advertisements on Alles kulturhus, which only exist with the plan. */
  ads: AdScreen | null = null;
  advertise(night: number, dt: number, cam: THREE.Vector3, reduced: boolean) { if (this.phase > 0) this.ads?.update(night, dt, cam, reduced); }
  update(night: number, amb: number, dist: number) { this.kit.light(night, amb); this.memorial.update(night); for (const k of [this.planned, this.existing, this.lloydsNew, this.lloydsNow, this.lot]) k.light(night, amb); for (const o of this.glows) { o.visible = night > .05; (o.material as THREE.PointsMaterial).opacity = night; } this.group.visible = dist < 3200; }
}
