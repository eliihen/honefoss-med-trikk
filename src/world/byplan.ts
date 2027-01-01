import * as THREE from 'three';
import { GATE } from './lloydsWay';
import { alongOld as along, AREAS, FOOT, footEdge, nearest, OLD, oldDeck, SPANS, survey, type Bridge, type EN, type Plan, type Stop, type Track } from '../sim/byplan';
import { byplanClear, tunnel } from '../sim/tangent';
import { surface } from './developments';
import { Roundabout } from './roundabout';
import { drawTunnel } from './tangent';
import { frame, Kit, type P2, type P3 } from './kit';
import { Foliage, leafMaterial } from './plants';
import { col, Mesher, type RPoint } from './ribbon';
import { flat } from './roads'; import { PHASE_PATHS } from './tramway';
import { bank, parapets, squares as weaveSquares } from './weave'; import { BANK } from '../sim/weave';
import type { Ground } from './terrain';
import type { Water } from './water';

/** Everything Byplan 431 adds to the streets and the river: cycle tracks, river paths, bridges, squares and stops for buses. Shown with the tram. */
const RED = col('#a4553c'), EDGE = col('#e4dfd3'), PATH = col('#8f8a80'), WOOD = col('#a98a62'), BUS = col('#5d5f63'), GREEN = col('#6f8455'), STEEL_RAIL = col('#b9bcbe');
const STEEL = '#4a5354', TIMBER = '#b98d5b', CONCRETE = '#b3ada2';
const TREES: { route: string; side: 1 | -1; from: number; to: number }[] = [
  { route: 'kongens', side: -1, from: -385, to: -432 }, { route: 'kongens', side: -1, from: -446, to: -490 }, { route: 'kongens', side: -1, from: -514, to: -574 }, { route: 'kongens', side: -1, from: -604, to: -632 }];
const rp = (o: Stop, dy = 0): RPoint => ({ x: o.x, y: o.h + dy, z: -o.n });

/** The southern end of the railings on Hønefoss bru: with the plan they run on along the new pavement (see footway). Today the fence turns in to the railing of the bridge, and people walk on to the pavement inside it. */
export const southEnd = (K: Kit, plan: boolean) => K.rail(plan ? [[-59.4, -13.6, 75.4], [-56.1, -8.4, 75.35], [-55.85, -6.97, 75]] : [[-58.3, -7.4, 75.4], [-55.85, -6.97, 75]], 1.05);

export class Byplan {
  group = new THREE.Group(); readonly plan: Plan; readonly clear: (x: number, z: number) => boolean;
  private K = new Kit(); /** The plan's station square, which makes way for the new station of Ringeriksbanen. */ private square = new Kit(); /** What stands only while the plan is not shown. */ readonly today = new Kit(); /** The railing that closes the opening for Elvelangs while the new Lloyds is not shown. */ private gate = new Kit(); private paint = new Mesher(); /** Tram crossings, one mesh for each phase, painted on the tracks there are in it. In phase 1 S4 has plain track by the station, since no trams go there yet. */ private turn = [1, 2, 3, 4].map(() => new Mesher()); private turnMesh: THREE.Mesh[] = []; private leaf = new Foliage(); private on = true; private phase = 3; private rails: Record<string, { xyz: ArrayLike<number> }> = {}; roundabout!: Roundabout;
  /** tram: a track over Hønefoss bru, which gives the height of its deck. */
  constructor(private G: Ground, private water: Water, private tram: Float32Array) {
    this.plan = survey((x, n) => G.h(x, -n), (x, n) => water.level(x, -n) ?? null, oldDeck(this.tram));
    this.clear = byplanClear(this.plan, (x, n) => G.h(x, -n));
  }
  /** Draws it all, one thing at a time. */
  *build(paths: Record<string, { xyz: ArrayLike<number> }>, oldRoads: ConstructorParameters<typeof Roundabout>[4]) {
    this.rails = paths; const G = this.G, t = tunnel(this.plan, (x, n) => G.h(x, -n)); yield;
    for (const t of this.plan.cycle) if (!t.id.startsWith('rund')) { this.cycle(t); yield; }
    for (const t of this.plan.walks) { this.walk(t); yield; }
    for (const b of this.plan.bridges) { this.bridge(b); yield; }
    drawTunnel(this.K, t, (x, n) => G.h(x, -n), (...a) => this.band(...a), (q, v, len, step) => this.dashes(q, v, len, step, .15), this.leaf);
    yield; for (const part of [this.footway, this.squares, this.busStreet, this.stationSquare, this.rainBeds, this.zone]) { part.call(this); yield; }
    southEnd(this.today, false); this.K.finish(); this.square.finish(); this.gate.finish(); this.today.finish(); this.today.group.traverse(o => { o.matrixAutoUpdate = false; }); this.group.add(this.K.group, this.square.group, this.gate.group); yield;
    const ground = new THREE.Mesh(this.paint.geometry(), flat); ground.receiveShadow = true; this.group.add(ground); this.turnMesh = this.turn.map(m => { const o = new THREE.Mesh(m.geometry(), flat); o.receiveShadow = true; this.group.add(o); return o; });
    const leaves = new THREE.Mesh(this.leaf.geometry(), leafMaterial()); leaves.castShadow = leaves.receiveShadow = true; this.group.add(leaves); yield;
    this.roundabout = new Roundabout(G, paths, this.plan.cycle, this.water.uniforms, oldRoads); this.group.add(this.roundabout.group);
    this.group.traverse(o => { o.matrixAutoUpdate = false; });
  }
  setPhase(phase: number) { this.phase = phase; this.roundabout.setPhase(phase); this.show(); }
  private show() { this.group.visible = this.shown; this.turnMesh.forEach((o, i) => { o.visible = this.phase === i + 1; }); this.today.group.visible = !this.shown; this.roundabout.show(this.shown); }
  set(on: boolean) { this.on = on; this.show(); }
  /** on: the new station stands, and its models replace the square of the plan. */
  station(on: boolean) { this.square.group.visible = !on; }
  lloyds(on: boolean) { this.gate.group.visible = !on; }
  get shown() { return this.on && this.phase > 0; }
  update(night: number, amb: number) { if (this.shown) { for (const k of [this.K, this.square]) k.light(night, amb); this.roundabout.update(night, amb); } else this.today.light(night, amb); }

  private h(x: number, n: number) { return this.G.h(x, -n); }
  /** A flat band between two sideways distances, following the ground where the line does. */
  private band(q: Stop[], l: (o: Stop) => number, r: (o: Stop) => number, c: THREE.Color, dy: number, cols = 1) {
    const M = this.paint; let prev = -1;
    q.forEach((o, i) => {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.n - a.n) || 1, rx = (b.n - a.n) / L, rn = -(b.x - a.x) / L, onGround = !o.deck && o.h < o.ground + .3, first = M.n;
      for (let k = 0; k <= cols; k++) { const v = l(o) + (r(o) - l(o)) * k / cols, x = o.x + rx * v, n = o.n + rn * v; M.v(x, (onGround ? Math.max(o.h - .05, this.h(x, n)) : o.h) + dy, -n, c); }
      if (prev >= 0) for (let k = 0; k < cols; k++) M.ix.push(prev + k, prev + k + 1, first + k, prev + k + 1, first + k + 1, first + k); prev = first;
    });
  }
  private runs(q: Stop[], same: (a: Stop, b: Stop) => boolean) { const o: Stop[][] = [[q[0]]]; for (let i = 1; i < q.length; i++) { const r = o[o.length - 1]; if (same(q[i - 1], q[i])) r.push(q[i]); else o.push([q[i]]); } return o.filter(r => r.length > 1); }
  /** Place and direction at a distance along a line. */
  private spot(q: Stop[], s: number) { let i = 0; while (i < q.length - 2 && q[i + 1].s < s) i++; const a = q[i], b = q[i + 1], L = b.s - a.s || 1, t = Math.max(0, Math.min(1, (s - a.s) / L)), D = Math.hypot(b.x - a.x, b.n - a.n) || 1; return { x: a.x + (b.x - a.x) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t, d: [(b.x - a.x) / D, (b.n - a.n) / D] as P2, at: a }; }

  // ---------------------------------------------------------------- cycle tracks
  private cycle(t: Track) {
    for (const r of this.runs(t.q, (a, b) => a.part === b.part)) {
      const red = (q = r) => { this.band(q, o => -o.w, o => o.w, RED, .1, 3); for (const s of [-1, 1]) this.band(q, o => s * o.w - .06, o => s * o.w + .06, EDGE, .115); };
      if (r[0].kind === 'x') {
        const all = this.paint, s4 = t.id === 'stasjonsaksen'; for (let ph = s4 ? 2 : 1; ph <= 4; ph++) { this.paint = this.turn[ph - 1]; this.crossing(r, ph); }
        if (s4) { this.paint = this.turn[0]; const i = t.q.indexOf(r[0]); red([...t.q.slice(i - 2, i), ...r.slice(1, -1), ...t.q.slice(i + r.length, i + r.length + 2)]); /* a little into the track on both sides, so that the bends have no gaps */ }
        this.paint = all; continue;
      }
      if (r[0].kind !== 't') { this.crossing(r); continue; }
      red();
      this.boardwalk(r);
      const a = r[0].s, b = r[r.length - 1].s; for (let s = a + 9, k = 0; s < b - 6; s += 30, k++) { const p = this.spot(r, s); if (p.at.w > .9) this.symbol(p, k % 2 ? 1 : -1); }
      for (let s = a + 1; s < b - 1; s += 4) { const p = this.spot(r, s); if (p.at.w > .9) this.dash(p, 0, 1.2, .05); }
    }
  }
  private dash(p: ReturnType<Byplan['spot']>, v: number, len: number, half: number, c = EDGE, dy = .12) {
    const M = this.paint, k = M.n; for (const [u, w] of [[-len / 2, v - half], [-len / 2, v + half], [len / 2, v - half], [len / 2, v + half]]) M.v(p.x + p.d[0] * u + p.d[1] * w, p.h + dy, -(p.n + p.d[1] * u - p.d[0] * w), c); M.ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  /** White squares along both sides, with the red surface in blocks between them. Each block is laid in small pieces over the ground and the paving of the trams, which is a little higher, with the rails on top. */
  private crossing(r: Stop[], phase = 0) {
    const M = this.paint, a = r[0].s, b = r[r.length - 1].s, m = r[r.length >> 1], R = (b - a) / 2 + 4, rails: number[][] = [];
    // the same tracks as Tramway draws: a later one that runs in an earlier one is left out
    const drawn: number[][] = []; for (let ph = 1; ph <= phase; ph++) for (const id of PHASE_PATHS[ph]) { const p = this.rails[id].xyz, mine: number[][] = []; for (let i = 3; i < p.length; i += 3) if (Math.hypot(p[i] - m.x, p[i + 2] + m.n) < R) { mine.push([p[i], p[i + 2]]); if (!drawn.some(o => Math.hypot(o[0] - p[i], o[1] - p[i + 2]) < .5)) rails.push([p[i - 3], p[i - 1], p[i - 2], p[i], p[i + 2], p[i + 1]]); } drawn.push(...mine); }
    const y = (x: number, n: number, h: number, deck: boolean, dy: number) => { const base = deck ? h : Math.max(h - .05, this.h(x, n)); let top = -1e9; for (const [x0, z0, y0, x1, z1, y1] of rails) { const dx = x1 - x0, dz = z1 - z0, t = ((x - x0) * dx + (-n - z0) * dz) / (dx * dx + dz * dz || 1), q = y0 + (y1 - y0) * t - .007; if (t > -.05 && t < 1.05 && q > base && q < base + .7 && Math.hypot(x0 + dx * t - x, z0 + dz * t + n) < 1.5) top = Math.max(top, q); } return top > -1e9 ? top : base + dy; };   // on the paving just below the top of the rails, elsewhere on the ground
    const block = (s: number, v0: number, v1: number, c: THREE.Color, dy: number) => { const p = this.spot(r, s), k = M.n, w = Math.ceil((v1 - v0) / .24); for (let i = 0; i <= 2; i++) for (let j = 0; j <= w; j++) { const u = (i - 1) * .25, v = v0 + (v1 - v0) * j / w, x = p.x + p.d[0] * u + p.d[1] * v, n = p.n + p.d[1] * u - p.d[0] * v; M.v(x, y(x, n, p.h, p.at.deck, dy), -n, c); if (i && j) { const e = k + i * (w + 1) + j, f = e - w - 1; M.ix.push(f - 1, f, e - 1, f, e, e - 1); } } };
    for (let s = a + .5; s < b; s += 1) { for (const v of [-1.3, 1.3]) block(s, v - .22, v + .22, EDGE, .1); block(s, -.95, .95, RED, .09); }
    // the rails once more, a little above the paint, in short pieces that follow it
    for (const [x0, z0, y0, x1, z1, y1] of rails) { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < .01) continue; for (let k = 0; k < 8; k++) for (const g of [-.7175, .7175]) { const e = nearest(r, x0 + dx * (k + .5) / 8 - dz / L * g, -(z0 + dz * (k + .5) / 8 + dx / L * g)); if (e.d > 1.7) continue; const n = M.n; for (const f of [k / 8, (k + 1) / 8]) for (const w of [g - .04, g + .04]) M.v(x0 + dx * f - dz / L * w, y0 + (y1 - y0) * f + .012, z0 + dz * f + dx / L * w, STEEL_RAIL); M.ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } }
  }
  /** A bicycle, 1.7 m long, painted for one direction. */
  private symbol(p: ReturnType<Byplan['spot']>, dir: 1 | -1) {
    const M = this.paint, at = (u: number, v: number) => M.v(p.x + p.d[0] * u * dir + p.d[1] * (v + .55) * dir, p.h + .125, -(p.n + p.d[1] * u * dir - p.d[0] * (v + .55) * dir), EDGE);
    const line = (a: P2, b: P2, w = .035) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / L * w, y = (b[0] - a[0]) / L * w, k = M.n; at(a[0] + x, a[1] + y); at(a[0] - x, a[1] - y); at(b[0] + x, b[1] + y); at(b[0] - x, b[1] - y); M.ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
    // the bicycle lies on its side: u is up, v is along its frame
    const pt = (x: number, y: number): P2 => [y * 1.5, x * .62];
    for (const x of [-.5, .5]) for (let i = 0; i < 10; i++) { const f = i * .6283, g = f + .6283; line(pt(x + Math.cos(f) * .3, Math.sin(f) * .3), pt(x + Math.cos(g) * .3, Math.sin(g) * .3)); }
    for (const [a, b] of [[[-.5, 0], [-.05, 0]], [[-.05, 0], [.38, .5]], [[-.5, 0], [-.18, .5]], [[-.18, .5], [.38, .5]], [[-.05, 0], [-.22, .62]], [[.5, 0], [.36, .68]], [[.24, .68], [.46, .68]], [[-.32, .62], [-.1, .62]]] as [P2, P2][]) line(pt(...a), pt(...b));
  }

  // ---------------------------------------------------------------- paths along the river
  private walk(t: Track) {
    const road = this.plan.bridges.find(b => b.land)!, on = (o: Stop) => { const e = nearest(road.q, o.x, o.n); return e.d < road.w / 2 && e.s > road.land!; };   // paths stop at the kerb of a road on the ground, and cross on a zebra
    { const c = t.q.filter(on); if (c.length) { const s = nearest(road.q, c[c.length >> 1].x, c[c.length >> 1].n).s, p = this.spot(road.q, s); for (let v = -4.3; v < 1.8; v += 1) this.dash(p, v, 3, .25, EDGE, .09); } }
    for (const r of this.runs(t.q, (a, b) => on(a) === on(b) && (a.h > a.ground + .3) === (b.h > b.ground + .3))) { if (on(r[0])) continue; const next = t.q[t.q.indexOf(r[r.length - 1]) + 1]; if (next && !on(next)) r.push(next); /* no gap where a path leaves the ground */ const lifted = r[0].h > r[0].ground + .3; this.band(r, o => -o.w, o => o.w, lifted ? WOOD : PATH, .08, 3); }
    this.boardwalk(t.q);
    const L = t.q[t.q.length - 1].s; for (let s = 14; s < L - 5; s += 32) { const p = this.spot(t.q, s), v = p.at.w + .7, x = p.x + p.d[1] * v, n = p.n - p.d[0] * v, wet = this.water.level(x, -n) ?? -99, y = this.h(x, n); if (p.h > y + 2) continue; /* not on the ground far below a raised path */ if (y > wet + .2) this.lamp(x, n, y); if (Math.round(s / 32) % 2 && y > wet + .4) this.bench(x + p.d[0] * 4, n + p.d[1] * 4, p.d); }
  }
  /** Where a path leaves the ground it stands on posts, with a railing on both sides. */
  private boardwalk(q: Stop[]) {
    for (const r of this.runs(q, (a, b) => this.lifted(a) && this.lifted(b))) {
      if (!this.lifted(r[0])) continue; const i0 = q.indexOf(r[0]), i1 = i0 + r.length; if (i0 === 1 && q[0].deck) r.unshift(q[0]); if (i1 === q.length - 1 && q[i1].deck) r.push(q[i1]);   // a path that ends at a bridge is carried all the way to its edge
      const w = r[0].w, line = r.map(o => rp(o)); this.K.solid.beam(line, -w, w, -.22, .06, col('#8c7250'));
      for (const s of [-1, 1]) this.K.rail(this.side(r, s * w, .06), 1.05, 2.2, '#6b6355');
      r.forEach((o, i) => { if (i % 2 || o.deck) return; for (const e of this.side(r, 0, 0).slice(i, i + 1)) this.K.tube([e[0], e[1], o.ground - .5], [e[0], e[1], o.h - .1], .11, '#7b6547'); });
    }
  }
  private lifted(o: Stop) { return !o.deck && o.h > o.ground + .3; }
  /** The line shifted sideways, positive to the right. */
  private side(q: Stop[], v: number, dy: number): P3[] { return q.map((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.n - a.n) || 1; return [o.x + (b.n - a.n) / L * v, o.n - (b.x - a.x) / L * v, o.h + dy]; }); }
  private lamp(x: number, n: number, y: number) { this.K.tube([x, n, y - .2], [x, n, y + 3.6], .05, STEEL); this.K.tube([x, n, y + 3.55], [x, n, y + 3.8], .16, '#efe6c8', .1); }
  private bench(x: number, n: number, d: P2) { const F = frame([x, n], d), y = this.h(x, n); this.K.bx(F, -.9, .9, -.22, .22, y + .4, y + .48, 'wood', TIMBER); for (const u of [-.65, .65]) this.K.bx(F, u - .05, u + .05, -.2, .2, y - .1, y + .4, 'plain', STEEL, null); }

  // ---------------------------------------------------------------- bridges
  private bridge(b: Bridge) {
    const K = this.K, q = b.q, w = b.w / 2, line = q.map(o => rp(o)), road = b.look === 'road', deep = road ? 1.5 : b.look === 'girder' ? 1 : b.look === 'weave' ? .8 : .7;
    if (b.look === 'slender') { K.solid.beam(line, -w, w, -.24, 0, col('#c4bfb4')); K.solid.beam(line, -w * .45, w * .45, -deep, -.22, col('#8a5a44')); }
    else if (b.look === 'girder') { K.solid.beam(line, -w, w, -.28, 0, col('#c4bfb4')); for (const v of [-w * .62, w * .62]) K.solid.beam(line, v - .2, v + .2, -deep, -.26, col(STEEL)); }
    else if (b.look === 'weave') { K.solid.beam(line, -w, w, -.34, 0, col('#d3cabb')); K.solid.beam(line, -w * .62, w * .62, -deep, -.32, col('#c3b9a9')); }
    else K.solid.beam(line, -w, w, -deep, 0, col(CONCRETE));
    this.band(q, () => -w, () => w, road ? col('#4a4b4f') : PATH, .03, 2);
    if (road) { this.band(q.filter(o => o.s < b.length - 10), () => w - 3, () => w, RED, .05); K.solid.beam(line, w - 3.35, w - 3.05, 0, .16, col('#a9a59b')); this.dashes(q, -1.65, 3, 9); }
    if (b.look === 'weave') { const from = b.id === 'petersoya-vest' ? BANK : 0; this.band(q, () => -w + .12, () => 0, RED, .05, 2); parapets(K, q.filter(o => o.s >= from), w); if (from) bank(K, q.filter(o => o.s <= from), w, (x, n) => this.h(x, n)); } else for (const r of road ? this.runs(q, (a, c) => a.h - a.ground > 1 && c.h - c.ground > 1) : [q]) for (const s of [-1, 1]) K.rail(this.side(r, s * (w - .1), .02), 1.2, 2.2, STEEL);
    this.piers(b, deep);
  }
  private dashes(q: Stop[], v: number, len: number, step: number, dy = .06) { for (let s = step; s < q[q.length - 1].s - step; s += step) this.dash(this.spot(q, s), v, len, .06, EDGE, dy); }
  /** Piers in even bays; never more than the gap apart. */
  private piers(b: Bridge, deep: number) {
    const K = this.K, L = b.length, bays = Math.max(1, Math.round(L / b.gap));
    for (let i = 1; i < bays; i++) {
      const p = this.spot(b.q, L * i / bays), foot = Math.min(this.h(p.x, p.n), this.water.level(p.x, -p.n) ?? 1e9) - 1.5, top = p.h - deep, F = frame([p.x, p.n], p.d); if (top - foot < 2.4 || b.id === 'petersoya-vest' && L * i / bays < BANK + 5) continue;
      if (b.look === 'slender') for (const s of [-1, 1]) K.tube([p.x, p.n, foot], F(0, s * b.w * .36, top), .34, CONCRETE, .2);
      else if (b.look === 'road') { for (const v of [-2.6, 2.6]) K.bx(F, -.75, .75, v - .75, v + .75, foot, top - 1, 'concrete', CONCRETE); K.bx(F, -.9, .9, -4.2, 4.2, top - 1, top, 'concrete', CONCRETE); }
      else K.bx(F, -.55, .55, -b.w * .34, b.w * .34, foot, top, 'concrete', CONCRETE);
    }
    for (const s of [0, L]) { const p = this.spot(b.q, s), F = frame([p.x, p.n], p.d); K.bx(F, -.9, .9, -b.w / 2 - .2, b.w / 2 + .2, p.h - deep - 1.6, p.h - .06, 'concrete', CONCRETE); }
  }
  /** Hønefoss bru: the western pavement becomes the cycle track, so people on foot get a new, wider one outside the railing, towards the falls. */
  private footway() {
    const K = this.K, v0 = FOOT.inner, deck = oldDeck(this.tram), at = (s: number, v: number, dy: number): P3 => { const x = OLD.o[0] + OLD.u[0] * s + OLD.r[0] * v, n = OLD.o[1] + OLD.u[1] * s + OLD.r[1] * v, m = deck(OLD.o[0] + OLD.u[0] * s, OLD.o[1] + OLD.u[1] * s)!; return [x, n, s < 39 ? Math.max(m + dy, this.h(x, n) + .05) : m + dy]; };   // by the houses in the south the ground is a little higher than the bridge
    const up = (s: number) => .1 - .12 * Math.max(0, (s - 151) / (FOOT.to - 151)), q: P3[] = [], inner: P3[] = [], S: number[] = [];   // the last metres go down to the pavement on land
    for (let s = FOOT.from; s < FOOT.to; s += 3) S.push(s); S.push(FOOT.to); for (const s of S) { inner.push(at(s, v0, up(s))); q.push(at(s, footEdge(s), up(s))); }
    for (let i = 0; i + 1 < q.length; i++) { K.quad('pavers', inner[i], inner[i + 1], q[i + 1], q[i], '#bdb6aa'); const d = (p: P3): P3 => [p[0], p[1], p[2] - .3]; K.quad('plain', d(q[i]), d(q[i + 1]), q[i + 1], q[i], '#8f8a81'); K.quad('plain', d(inner[i]), d(q[i]), d(q[i + 1]), d(inner[i + 1]), '#8f8a81'); if (i % 2 === 0) { const a = d(inner[i]), b = d(q[i]); K.tube([a[0], a[1], a[2] - .9], b, .08, STEEL); } }
    // by Lloyds the top of the bank comes up between those points, so a finer piece lies over it
    { const p = (s: number, k: number): P3 => { const o = at(s, v0 + (footEdge(s) - v0) * k, up(s) + .01); return [o[0], o[1], Math.max(o[2], this.h(o[0], o[1]) + .05)]; }; for (let s = 31; s < 40; s += .5) for (let k = 0; k < 8; k++) K.quad('pavers', p(s, k / 8), p(s + .5, k / 8), p(s + .5, (k + 1) / 8), p(s, (k + 1) / 8), '#bdb6aa'); }
    { // on over the grass to the pavement on land
      const e = (s: number, v: number): P3 => { const x = OLD.o[0] + OLD.u[0] * s + OLD.r[0] * v, n = OLD.o[1] + OLD.u[1] * s + OLD.r[1] * v; return [x, n, this.h(x, n) + .08]; }, l = (s: number) => -5.85 + .1 * (s - FOOT.to), r = (s: number) => FOOT.inner - .09 * Math.max(0, s - 164);
      for (let s = FOOT.to; s < 171; s += 2) for (const [a, b] of [[0, .5], [.5, 1]]) { const p = (t: number, k: number) => e(t, r(t) + (l(t) - r(t)) * k); K.quad('pavers', p(s, a), p(s + 2, a), p(s + 2, b), p(s, b), '#bdb6aa'); }
    }
    // open where a river path comes in
    const gates = this.plan.walks.flatMap(t => [t.q[0], t.q[t.q.length - 1]].map(o => [...along(o.x, o.n), o.w]).filter(([s, v]) => s > FOOT.from && s < FOOT.to && Math.abs(v - footEdge(s)) < .3).map(([s, , w]) => [s, w])).concat([[(GATE[0] + GATE[1]) / 2, (GATE[1] - GATE[0]) / 2]]).sort((a, b) => a[0] - b[0]), fence = (a: number, b: number, to = K) => to.rail([a, ...S.filter(s => s > a + .5 && s < b - .5), b].map(s => at(s, footEdge(s), up(s))), 1.15, 2.2, STEEL);
    southEnd(K, true); K.rail([[-58.3, -7.4, 75.4], at(FOOT.from, footEdge(FOOT.from), .1)], 1.15, 2.2, STEEL);
    let from = FOOT.from; for (const [s, w] of gates) { fence(from, s - w); from = s + w; } fence(from, FOOT.to); fence(...GATE as [number, number], this.gate);
  }

  // ---------------------------------------------------------------- squares, buses, rain beds
  private squares() {
    const color: Record<string, string> = { 'nordre torg': '#b9ada0', skolegangen: '#b4aca0', norderhovsgata: '#b08f7f', petersplassen: '#c9b795', 'ole thorkelsens plass': '#cdbfb4' };
    weaveSquares(this.K, this.leaf, (x, n) => this.h(x, n));
    for (const a of AREAS) if (a.id !== 'stasjonstorg' && a.id !== 'trapp') surface(this.K, this.G, a.p as EN[], color[a.id], a.id === 'norderhovsgata' ? 'cobbles' : 'pavers', a.id === 'ole thorkelsens plass' ? .32 : .1);   // the edge of the bank is uneven there
    // the gatetun: trees and benches in turn, no kerbs
    for (const [x, n, k] of [[-94, -578, 0], [-88.5, -590, 1], [-88, -603, 0], [-81, -612, 1], [-80, -624, 0]]) k ? this.bench(x, n, [.27, -.96]) : this.tree(x, n, 6);
    for (const [x, n] of [[34, 224], [42, 240]]) this.tree(x, n, 5.5); this.bench(37, 235, [.5, .86]);
    for (let i = 0; i < 6; i++) this.tree(2 + i * 15, -528 + i * 4.1, 5.5);
  }
  private tree(x: number, n: number, H: number) { const y = this.h(x, n); this.leaf.tree(x, y, -n, H, H * .3, 420, { leaf: '#7f9455', clusters: 13, card: .42 }); const F = frame([x, n], [1, 0]); this.K.bx(F, -.8, .8, -.8, .8, y - .3, y + .16, 'plain', '#6d6650', 'plain', '#6f7a4c'); }
  /** Waiting shelter with a sedum roof. */
  private shelter(F: ReturnType<typeof frame>, u: number, v: number, L = 8) {
    const K = this.K, p = F(u, v, 0), y = this.h(p[0], p[1]) + .12; for (const a of [-L / 2 + .3, 0, L / 2 - .3]) K.tube(F(u + a, v + .8, y - .3), F(u + a, v + .8, y + 2.6), .06, STEEL);
    K.bx(F, u - L / 2, u + L / 2, v - 1.2, v + 1.2, y + 2.6, y + 2.78, 'wood', TIMBER, 'plain', '#7e8f56'); K.bx(F, u - L / 2 + .15, u + L / 2 - .15, v - 1.05, v + 1.05, y + 2.78, y + 2.9, 'plain', '#7e8f56', 'plain', '#8a9a5c');
    K.bx(F, u - L / 2 + .3, u + L / 2 - .3, v + .84, v + .88, y + .3, y + 2.3, 'glass', '#5d7276', null); K.bx(F, u - 2, u + 2, v + .3, v + .7, y + .42, y + .5, 'wood', TIMBER);
  }
  /** Row of hoops with a few bicycles, under a light roof if asked. */
  private racks(F: ReturnType<typeof frame>, u: number, v: number, count: number, roof = true) {
    const K = this.K, L = count * .9; for (let i = 0; i <= count; i++) { const a = u + i * .9, p = F(a, v, 0), y = this.h(p[0], p[1]) + .1; K.tube(F(a, v - .4, y), F(a, v - .4, y + .8), .025, '#8d9698'); K.tube(F(a, v + .4, y), F(a, v + .4, y + .8), .025, '#8d9698'); K.tube(F(a, v - .4, y + .8), F(a, v + .4, y + .8), .025, '#8d9698'); if (i % 5 !== 3 && i < count) this.bike(F, a + .2, v, y, ['#a33c35', '#2f5d7c', '#2c2f33', '#6a8a4c', '#c9a13b'][i % 5]); }
    if (roof) { const p = F(u + L / 2, v, 0), y = this.h(p[0], p[1]); for (const a of [0, L]) for (const s of [-1, 1]) K.tube(F(u + a, v + s * 1.1, y - .2), F(u + a, v + s * 1.1, y + 2.4), .05, STEEL); K.bx(F, u - .3, u + L + .3, v - 1.3, v + 1.3, y + 2.4, y + 2.6, 'plain', STEEL, 'plain', '#84955a'); }
  }
  private bike(F: ReturnType<typeof frame>, u: number, v: number, y: number, c: string) {
    const K = this.K; for (const s of [-.52, .52]) for (let i = 0; i < 8; i++) { const f = i * .7854, g = f + .7854; K.tube(F(u, v + s + Math.cos(f) * .32, y + .34 + Math.sin(f) * .32), F(u, v + s + Math.cos(g) * .32, y + .34 + Math.sin(g) * .32), .02, '#1d1e20'); }
    for (const [a, b, d, e] of [[-.52, .34, -.05, .36], [-.05, .36, .38, .85], [-.2, .85, .38, .85], [-.05, .36, -.22, .95], [.52, .34, .36, 1]]) K.tube(F(u, v + a, y + b), F(u, v + d, y + e), .02, c); K.tube(F(u - .25, v + .36, y + 1), F(u + .25, v + .36, y + 1), .018, '#222');
  }
  private bus(F: ReturnType<typeof frame>, u: number, v: number) {
    const K = this.K, p = F(u, v, 0), y = this.h(p[0], p[1]) + .1; K.bx(F, u - 6, u + 6, v - 1.27, v + 1.27, y + .4, y + 3.1, 'plain', '#d5b74a', 'plain', '#c6c6bb'); K.bx(F, u - 6.03, u + 6.03, v - 1.3, v + 1.3, y + 1.45, y + 2.75, 'glass', '#354548', null);
    for (const x of [-3.7, 3.6]) for (const s of [-1, 1]) K.tube(F(u + x, v + s * 1.1, y + .5), F(u + x, v + s * 1.36, y + .5), .5, '#303030');
  }
  /** A line on the ground as stops, for bands that belong to no route. */
  private lay(p: P2[], w: number) { const q: Stop[] = []; let s = 0; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(L / 2); for (let j = i ? 1 : 0; j <= k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, n = a[1] + (b[1] - a[1]) * j / k, g = this.h(x, n); q.push({ s: s + L * j / k, x, n, w, h: g, ground: g, part: 0, kind: 't', deck: false }); } s += L; } return q; }
  /** Sentrumsterminal: Kvernberggata north of the tram stop as a green street for buses only. */
  private busStreet() {
    const q = this.lay([[-30, -260], [-21.5, -297], [-15, -318], [-6.5, -334], [-1, -352]], 3.4); this.band(q, () => -3.4, () => 3.4, BUS, .1, 3); for (const s of [-1, 1]) this.band(q, () => s * 3.4 - .08, () => s * 3.4 + .08, EDGE, .115); this.dashes(q, 0, 2, 6, .13);
    for (const s of [-1, 1]) for (const [a, b] of [[6, 34], [50, 78]]) { const part = q.filter(o => o.s >= a && o.s <= b); this.band(part, () => s * 4.1, () => s * 5.6, GREEN, .12); for (let u = a + 4; u < b; u += 9) { const p = this.spot(q, u); this.leaf.bush(p.x + p.d[1] * s * 4.85, p.h, -(p.n - p.d[0] * s * 4.85), .6, .6, '#8a9558'); } }
    const F = frame([-21.5, -297], [.23, -.973]); this.shelter(F, -8, 7.2); this.shelter(F, 6, 7.2); this.racks(frame([-6, -322], [.23, -.973]), 0, 9, 14); this.racks(frame([-6, -322], [.23, -.973]), 0, 12.6, 14);
    const sign = this.spot(q, 3), S = frame([sign.x, sign.n], sign.d); for (const v of [-4, 4]) { const p = S(0, v, 0), y = this.h(p[0], p[1]); this.K.tube(p.slice(0, 2).concat(y) as P3, [p[0], p[1], y + 2.8], .04, '#8d9698'); this.K.bx(S, -.03, .03, v - .32, v + .32, y + 2.1, y + 2.75, 'plain', '#1f5aa6'); this.K.bx(S, -.05, .05, v - .2, v + .2, y + 2.25, y + 2.55, 'plain', '#f1f1ec'); }
  }
  /** Bays for buses, shelters and bicycle parking in front of the station (plan 529). */
  private stationSquare() { const all = this.K; this.K = this.square; for (const a of AREAS) if (a.id === 'stasjonstorg') surface(this.K, this.G, a.p as EN[], '#aea79b', 'pavers', .1); const F = frame([-425, 90], [.93, -.37]); for (const u of [4, 22]) { this.bus(F, u, 3.4); this.shelter(F, u, -1.2, 9); } this.racks(F, 40, -1.2, 16); this.racks(frame([-385, 56], [.83, -.56]), 0, 0, 16); this.K = all; }
  /** Rain beds with trees between the cycle track and the traffic in Kongens gate. */
  private rainBeds() {
    for (const t of TREES) { const q = this.plan.cycle.find(c => c.id === t.route)!.q.filter(o => o.n <= t.from && o.n >= t.to); if (q.length < 4) continue; const l = (o: Stop) => t.side * (o.w + .25), r = (o: Stop) => t.side * (o.w + 1.35); this.band(q, l, r, GREEN, .13); this.band(q, r, o => r(o) + t.side * .12, col('#b8b2a6'), .16);
      for (let s = q[0].s + 3, k = 0; s < q[q.length - 1].s - 2; s += 4, k++) { const p = this.spot(q, s), v = t.side * (p.at.w + .8), x = p.x + p.d[1] * v, n = p.n - p.d[0] * v, y = this.h(x, n); if (k % 3 === 0) this.leaf.tree(x, y, -n, 6, 1.7, 420, { leaf: k % 2 ? '#7f9455' : '#8da05c', clusters: 13, card: .4, low: .34 }); else this.leaf.bush(x, y, -n, .5, .7, k % 2 ? '#9a9c62' : '#74874c'); } }
  }
  /** 30 km/h zone signs where the streets enter the inner centre. */
  private zone() {
    for (const [x, n, d] of [[66, -338, [1, .2]], [139, -640, [.2, -1]], [-60, -24, [.4, .92]], [-36, -256, [-.96, -.27]]] as [number, number, P2][]) {
      const y = this.h(x, n), a = frame([x, n], d); this.K.tube([x, n, y], [x, n, y + 2.9], .035, '#8d9698');
      for (const s of [1, -1]) { const o = a(s * .05, s * .35, 0), e = a(s * .05, -s * .35, 0); this.K.wall([o[0], o[1]], [e[0] - o[0], e[1] - o[1]], [[0, y + 2], [.7, y + 2], [.7, y + 2.9], [0, y + 2.9]], g => { g.rect(0, 0, .7, .9, '#f2f1ec'); g.circle(.35, .52, .3, '#c22a2a'); g.circle(.35, .52, .22, '#f7f6f2'); g.text('30', .35, .52, .27, '#16181a'); g.text('SONE', .35, .11, .14, '#16181a'); }, 90); }
    }
  }
}
/** Bridges whose name stands alone on the map, without their status. */
const NAME_ONLY = new Set(['petersoya-vest', 'petersoya-ost', 'krakstad', 'tangent']);
/** Names to show over the map: x, z, Norwegian and English, with the status of the other bridges. */
export const BYPLAN_LABELS: [number, number, string, string][] = [
  ...SPANS.map((b): [number, number, string, string] => { const m = b.p[Math.floor(b.p.length / 2)], e = b.p.length === 2 ? [(b.p[0][0] + b.p[1][0]) / 2, (b.p[0][1] + b.p[1][1]) / 2] : b.id === 'tangent' ? [-490, 302] : m; const label = (i: 0 | 1) => NAME_ONLY.has(b.id) ? b.name[i] : `${b.name[i]} (${b.status[i]})`; return [e[0], -e[1], label(0), label(1)]; }),
  [133, -421, 'Nordre tangent, tunnel', 'Nordre tangent, tunnel'], [-385, -90, 'Stasjonstorget', 'Station square'], [17.8, 694, 'Nederlandsk rundkjøring', 'Dutch roundabout'], [-85, 598, 'Norderhovsgata gatetun', 'Norderhovsgata shared street'],
  [84, 445, 'Sykkelveien i Kongens gate', 'Kongens gate cycle track'], [490, 645, 'Elvelangs', 'Elvelangs river path'], [38, -234, 'Torget på Nordre torg', 'Nordre torg square']];
