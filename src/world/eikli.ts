import * as THREE from 'three';
import type { Network } from '../sim/network';
import { at, CROSSING, DECK, eikli, SQUARE, type EikliPlan, type EikliWay } from '../sim/eikli';
import { built, PATHS, SITE } from '../sim/eikliSite';
import { inside, sample } from '../sim/byplan';
import { surface } from './developments';
import { eikliSite } from './eikliSite';
import { Foliage, leafMaterial } from './plants';
import { frame, Kit, type P2, type P3 } from './kit';
import { col, Mesher } from './ribbon';
import { flat } from './roads';
import type { Ground } from './terrain';

const STEEL = '#4a5354', PATH = col('#8f8a80'), EDGE = col('#e4dfd3'), TIMBER = '#b98d5b';
/** The part of Eiklibrua that belongs to people on foot and on bikes: the path on the deck, railings, lamps, the square at Rådhuset and the ways from the bridge and the stop.
 *  The deck, the pylon and the tracks are drawn by tramway.ts. */
export class Eiklibrua {
  group = new THREE.Group(); readonly plan: EikliPlan; /** Trees go here. */ readonly clear: (x: number, z: number) => boolean; /** Parked cars go here. */ readonly noCars: (x: number, z: number) => boolean; private K = new Kit(); private paint = new Mesher();
  /** taken: ground used by the rest of the plan, where no tree is planted. */
  constructor(net: Network, private G: Ground, taken: (x: number, z: number) => boolean) {
    this.plan = eikli(net.paths.RU, (x, n) => G.h(x, -n)); this.clear = (x, z) => this.plan.clear(x, -z) || built(x, -z); this.noCars = (x, z) => this.clear(x, z) || inside(SITE, x, -z);
    surface(this.K, G, SQUARE as P2[], '#b9ada0', 'pavers', .1);
    const leaf = new Foliage(); eikliSite(this.K, G, leaf, (x, n) => this.plan.clear(x, n) || taken(x, -n)); const leaves = new THREE.Mesh(leaf.geometry(), leafMaterial()); leaves.castShadow = leaves.receiveShadow = true; this.group.add(leaves);
    const yard = PATHS.map((w): EikliWay => ({ ...w, q: sample(w.p, 2, w.w).map(o => { const g = G.h(o.x, -o.n); return { ...o, ground: g, h: g, part: 0, kind: 't', deck: false }; }) }));
    for (const w of [...this.plan.ways, ...yard]) { this.band(w, -w.w, w.w, PATH, .13); for (const s of [-1, 1]) this.band(w, s * w.w - .05, s * w.w + .05, EDGE, .145); if (w.id !== 'bru') this.lamps(w); }
    this.deck(); this.furniture(); this.stopCrossing(net);
    this.K.finish(); this.group.add(this.K.group); const m = new THREE.Mesh(this.paint.geometry(), flat); m.receiveShadow = true; this.group.add(m);
    this.group.visible = false; this.group.traverse(o => { o.matrixAutoUpdate = false; });
  }
  setPhase(p: number) { this.group.visible = p > 1; }
  update(night: number, amb: number) { if (this.group.visible) this.K.light(night, amb); }
  private band(w: EikliWay, l: number, r: number, c: THREE.Color, dy: number) {
    const M = this.paint, q = w.q, cols = r - l > 1 ? 3 : 1; let prev = -1;
    q.forEach((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.n - a.n) || 1, first = M.n;
      for (let k = 0; k <= cols; k++) { const v = l + (r - l) * k / cols, x = o.x + (b.n - a.n) / L * v, n = o.n - (b.x - a.x) / L * v; M.v(x, (o.deck ? o.h : Math.max(o.h, this.G.h(x, -n))) + dy, -n, c); }
      if (prev >= 0) for (let k = 0; k < cols; k++) M.ix.push(prev + k, prev + k + 1, first + k, prev + k + 1, first + k + 1, first + k); prev = first; });
  }
  private lamp(x: number, n: number, y: number) { this.K.tube([x, n, y - .2], [x, n, y + 3.6], .05, STEEL); this.K.tube([x, n, y + 3.55], [x, n, y + 3.8], .16, '#efe6c8', .1); }
  private lamps(w: EikliWay) { for (let i = 6; i < w.q.length - 3; i += 12) { const o = w.q[i], b = w.q[i + 1], L = Math.hypot(b.x - o.x, b.n - o.n) || 1, x = o.x - (b.n - o.n) / L * (w.w + .6), n = o.n + (b.x - o.x) / L * (w.w + .6); this.lamp(x, n, this.G.h(x, -n)); } }
  /** Railing along both edges, and one between the path and the trams. */
  private deck() {
    const line = (v: number, a: number = DECK.from, b: number = DECK.to) => { const o: P3[] = []; for (let s = a; s <= b; s += 5) o.push([...at(s, v), this.plan.rail(s) - .04]); return o; };
    for (const v of [DECK.left + .1, DECK.path[1] + .1, DECK.right - .1]) this.K.rail(line(v), 1.2, 2.5, STEEL);
    this.K.beam(line((DECK.path[0] + DECK.path[1]) / 2), -1.8, 1.8, -.02, .14, '#a9a59b');
    for (let s = DECK.from + 9; s < DECK.to - 4; s += 18) { const p = at(s, DECK.left + .3), y = this.plan.rail(s); this.K.tube([...p, y], [...p, y + 3.4], .05, STEEL); this.K.tube([...p, y + 3.35], [...p, y + 3.6], .15, '#efe6c8', .1); }
  }
  private furniture() { for (const [s, v] of [[20, -11], [34, -11], [48, -11], [30, 8.6], [46, 8.6]]) { const p = at(s, v), F = frame(p, [.9515, .3072]), y = this.G.h(p[0], -p[1]) + .1; this.K.bx(F, -.9, .9, -.22, .22, y + .4, y + .48, 'wood', TIMBER); for (const u of [-.65, .65]) this.K.bx(F, u - .05, u + .05, -.2, .2, y - .1, y + .4, 'plain', STEEL, null); } }
  /** Level crossing for people at the north end of the stop, from one platform to the other and on to the two ways. */
  private stopCrossing(net: Network) {
    const p = net.paths.RU, s = p.stops.find(o => o.stop === 'schj')!.s - CROSSING, M = this.paint, c = { x: 0, y: 0, z: 0 }, v = [-8.4, -5.2, -1.75, 1.7, 5]; let prev = -1;
    for (const o of v) { const first = M.n; for (const u of [-1.3, 1.3]) { const e = p.beside(s + u, o, c); M.v(e.x, Math.max(e.y - .02, this.G.h(e.x, e.z) + .1), e.z, PATH); } if (prev >= 0) M.ix.push(prev, prev + 1, first, prev + 1, first + 1, first); prev = first; }
  }
}
