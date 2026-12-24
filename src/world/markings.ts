import type { Lines } from '../data'; import { cell, type RPoint } from './ribbon';
/** A point on a road with what the shader needs to paint it: width left of the line, and how far in from each edge the edge lines run. */
export interface MPoint extends RPoint { left: number; inL: number; inR: number }
interface Seg { road: number; x: number; z: number; hx: number; hz: number; L: number; hw: number; one: boolean }
const CELL = 24, EDGE = .35, /** Puts an edge line outside the asphalt, where it cannot be seen. */ HIDE = -1;
/** Lanes to paint: 0 for no markings. Two-way roads count as two lanes. */
export function lanesOf(c: number, w: number, one?: number) { return c > 1 || w <= (one && c === 0 ? 38 : 58) ? 0 : one ?? 2; }
/** Finds how main roads lie beside each other. OSM draws each direction of a divided street as its own one-way road:
 *  where two such roads run close together they share the asphalt between them and one centre line. */
export class Markings {
  private g = new Map<number, Seg[]>();
  constructor(roads: Lines['roads']) {
    roads.forEach(([c, w, p, one], road) => { if (c !== 0) return; for (let i = 2; i < p.length; i += 2) { const x = p[i - 2] / 10, z = -p[i - 1] / 10, dx = p[i] / 10 - x, dz = -p[i + 1] / 10 - z, L = Math.hypot(dx, dz); if (L < .01) continue;
      const s: Seg = { road, x, z, hx: dx / L, hz: dz / L, L, hw: w / 20, one: one !== undefined }, seen = new Set<number>();
      for (let d = 0; ; d += CELL / 2) { const t = Math.min(d, L), k = this.key(x + s.hx * t, z + s.hz * t); if (!seen.has(k)) { seen.add(k); if (!this.g.has(k)) this.g.set(k, []); this.g.get(k)!.push(s); } if (d >= L) break; } } });
  }
  private key(x: number, z: number, i = 0, j = 0) { return cell(Math.floor(x / CELL) + i, Math.floor(z / CELL) + j); }
  private near(x: number, z: number, road: number) { const o: Seg[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.g.get(this.key(x, z, i, j)); if (l) for (const s of l) if (s.road !== road) o.push(s); } return o; }
  /** Whether a point lies on the asphalt of another main road, as where two roads meet. */
  private covered(x: number, z: number, road: number, skip: Set<number>) { for (const s of this.near(x, z, road)) { if (skip.has(s.road)) continue; const dx = x - s.x, dz = z - s.z, t = dx * s.hx + dz * s.hz; if (t > 0 && t < s.L && Math.abs(dx * s.hz - dz * s.hx) < s.hw - .3) return true; } return false; }
  /** Mark up the points of one road, given in the direction of travel. */
  along(q: RPoint[], road: number, c: number, w: number, one?: number): MPoint[] {
    const hw = w / 20; if (c !== 0) return q.map(o => ({ ...o, left: hw, inL: EDGE, inR: EDGE }));
    return q.map((o, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, hx = (b.x - a.x) / L, hz = (b.z - a.z) / L; let left = hw, inL = EDGE, best = 1e9; const skip = new Set<number>();
      if (one !== undefined) for (const s of this.near(o.x, o.z, road)) { if (!s.one || s.hx * hx + s.hz * hz > -.9) continue; const dx = o.x - s.x, dz = o.z - s.z, t = dx * s.hx + dz * s.hz; if (t < -.5 || t > s.L + .5) continue;
        const f = Math.max(0, Math.min(s.L, t)), ex = s.x + s.hx * f - o.x, ez = s.z + s.hz * f - o.z, d = ex * hz - ez * hx; // to the left of the way we drive
        if (d < 1 || d > hw + s.hw + 1.6) continue; skip.add(s.road); if (d < best) { best = d; left = Math.max(1, d / 2); inL = 0; } }
      if (this.covered(o.x + hz * left, o.z - hx * left, road, skip)) inL = HIDE;
      return { ...o, left, inL, inR: this.covered(o.x - hz * hw, o.z + hx * hw, road, skip) ? HIDE : EDGE }; });
  }
}
