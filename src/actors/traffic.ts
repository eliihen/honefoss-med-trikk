import * as THREE from 'three'; import type { Meta } from '../data'; import type { Sim } from '../sim/sim'; import { CARS, carGeometry } from '../world/nature'; import { cell } from '../world/ribbon';
interface Car { r: number; dir: 1 | -1; s: number; v: number; v0: number; col: number; wait: number; x: number; y: number; z: number; hx: number; hz: number; size: number }
/** Light car traffic. Cars keep their distance to each other and always give way to trams. */
export class Traffic {
  mesh: THREE.InstancedMesh; cars: Car[] = []; private routes: { x: Float32Array; y: Float32Array; z: Float32Array; tram: Uint8Array; len: number; st: number; /** Already in the middle of its lane, and driven one way only. */ lane?: boolean }[] = []; private seed = 11; private M = new THREE.Matrix4(); private hash = new Map<number, Car[]>(); private spots = new Map<number, number[]>();
  constructor(meta: Meta, mat: THREE.Material, private max = 230) {
    for (const t of meta.traffic) { const n = t.p.length / 3, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n); let L = 0; for (let i = 0; i < n; i++) { x[i] = t.p[i * 3]; z[i] = -t.p[i * 3 + 1]; y[i] = t.p[i * 3 + 2]; if (i) L += Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]); } this.routes.push({ x, y, z, tram: Uint8Array.from(t.tram), len: L, st: L / (n - 1) }); }
    this.mesh = new THREE.InstancedMesh(carGeometry(), mat, max); this.mesh.frustumCulled = false; this.mesh.castShadow = true; const tot = this.routes.reduce((a, r) => a + r.len, 0); for (let i = 0; i < max; i++) { let k = this.r() * tot, r = 0; while (k > this.routes[r].len && r < this.routes.length - 1) k -= this.routes[r++].len; this.cars.push(this.make(r, i % 2 ? 1 : -1, k)); }
    // the town bridge is the busiest road: start a queue of cars there, as in the reference photo
    const over: [number, number][] = []; this.routes.forEach((R, i) => { let b = 1e9, at = 0; for (let k = 0; k < R.x.length; k++) { const d = Math.hypot(R.x[k] - 5, R.z[k] + 125); if (d < b) { b = d; at = k * R.st; } } if (b < 12 && R.len > 300) over.push([i, at]); }); if (over.length) for (let i = 0; i < 26; i++) { const [r, at] = over[i % over.length], dir = i % 2 ? 1 : -1, s0 = at - 95 + (i >> 1) * 13 + this.r() * 7; this.cars[i] = this.make(r, dir, Math.max(0, dir > 0 ? s0 : this.routes[r].len - s0)); }
  }
  private r() { return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647; }
  private make(r: number, dir: 1 | -1, s: number): Car { return { r, dir, s, v: 8, v0: 10 + this.r() * 3, col: Math.floor(this.r() * CARS.length), wait: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, size: .95 + this.r() * .1 }; }
  private at(c: Car, s: number, o: { x: number; y: number; z: number; hx: number; hz: number }) { const r = this.routes[c.r], n = r.x.length, u = (c.dir > 0 ? s : r.len - s) / r.st, i = Math.max(0, Math.min(n - 2, Math.floor(u))), f = Math.max(0, Math.min(1, u - i)); let hx = r.x[i + 1] - r.x[i], hz = r.z[i + 1] - r.z[i]; const L = (Math.hypot(hx, hz) || 1) * c.dir; hx /= L; hz /= L; const off = r.lane ? 0 : 1.75; o.x = r.x[i] + (r.x[i + 1] - r.x[i]) * f - hz * off; o.z = r.z[i] + (r.z[i + 1] - r.z[i]) * f + hx * off; o.y = r.y[i] + (r.y[i + 1] - r.y[i]) * f; o.hx = hx; o.hz = hz; }
  /** Whether a car parked here would stand in the way of the moving cars: closer to the middle of the road than the outer edge of a lane plus half a car. */
  inLane(x: number, z: number) { return this.routes.some(r => { if (r.lane) return false; for (let i = 0; i + 1 < r.x.length; i++) { const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], f = Math.max(0, Math.min(1, ((x - r.x[i]) * dx + (z - r.z[i]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - r.x[i] - dx * f, z - r.z[i] - dz * f) < 3.5) return true; } return false; }); }
  /** Two-way routes with another way round a rebuilt junction: the one-way routes that stand in for route `of`, forwards and back. */
  private ways: { of: number; to: [number, number] }[] = []; private rebuilt = false;
  /** Whether a car has to wait for someone at a crossing. */
  yields: ((car: { x: number; n: number; hx: number; hn: number }) => boolean) | null = null;
  /** Where today's road is gone: cars are not drawn there. */
  shut: ((x: number, z: number) => boolean) | null = null;
  private hold(c: Car) { return this.rebuilt && this.yields!({ x: c.x, n: -c.z, hx: c.hx, hn: -c.hz }); }
  /** Give the route that passes both ends of the new lines (east and north, in the direction of travel) a separate lane each way through a junction. */
  addWays(lines: readonly [(readonly [number, number])[], (readonly [number, number])[]], y: (x: number, z: number) => number) {
    this.routes.slice().forEach((r, of) => {
      const near = (p: readonly [number, number]) => { let d = 1e9, k = 0; for (let i = 0; i < r.x.length; i++) { const e = Math.hypot(r.x[i] - p[0], r.z[i] + p[1]); if (e < d) { d = e; k = i; } } return d < 5 ? k : -1; };
      const cut = lines.map(l => [near(l[0]), near(l[l.length - 1])]); if (r.lane || cut.some(c => c.includes(-1))) return; const o = { x: 0, y: 0, z: 0, hx: 1, hz: 0 }, n = r.x.length - 1;
      const to = lines.map((l, d) => {
        const dir = cut[d][0] < cut[d][1] ? 1 : -1 as 1 | -1, c = this.make(of, dir, 0), at = (k: number) => { this.at(c, (dir > 0 ? k : n - k) * r.st, o); return [o.x, o.y, o.z]; }, p: number[][] = [];
        for (let k = dir > 0 ? 0 : n; k !== cut[d][0] - dir; k += dir) p.push(at(k)); if (p.length > 1) p.splice(-2); for (const [x, e] of l) p.push([x, y(x, -e), -e]); for (let k = cut[d][1] + 2 * dir; k >= 0 && k <= n; k += dir) p.push(at(k));
        // even steps, as the other routes have
        const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); const len = s[s.length - 1], N = Math.round(len / 1.5) + 1, R = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), tram: new Uint8Array(N), len, st: len / (N - 1), lane: true };
        for (let i = 0, k = 1; i < N; i++) { const u = i * R.st; while (k < p.length - 1 && s[k] < u) k++; const f = (u - s[k - 1]) / (s[k] - s[k - 1] || 1); R.x[i] = p[k - 1][0] + (p[k][0] - p[k - 1][0]) * f; R.y[i] = p[k - 1][1] + (p[k][1] - p[k - 1][1]) * f; R.z[i] = p[k - 1][2] + (p[k][2] - p[k - 1][2]) * f; }
        return this.routes.push(R) - 1; });
      const forward = cut[0][0] < cut[0][1]; this.ways.push({ of, to: (forward ? to : to.reverse()) as [number, number] });
    });
  }
  /** Send the cars through the rebuilt junction, or back the way they drive today. Everyone carries on from the nearest place. */
  rebuild(on: boolean) {
    if (on === this.rebuilt) return; this.rebuilt = on;
    for (const c of this.cars) for (const w of this.ways) {
      const k = w.to.indexOf(c.r); if (on ? c.r !== w.of : k < 0) continue; const old = this.routes[c.r], o = { x: 0, y: 0, z: 0, hx: 1, hz: 0 }; this.at(c, c.s, o);
      if (on) { c.r = w.to[c.dir > 0 ? 0 : 1]; c.dir = 1; } else { c.r = w.of; c.dir = k ? -1 : 1; }
      const r = this.routes[c.r], g = c.s / old.len * r.len; let d = 1e9, b = 0; for (let i = 0; i < r.x.length; i++) { const s = c.dir > 0 ? i * r.st : r.len - i * r.st, e = Math.hypot(r.x[i] - o.x, r.z[i] - o.z) + Math.abs(s - g) * .05; if (e < d) { d = e; b = s; } } c.s = b; break;
    }
  }
  active(hour: number, phase: number) { const b = (c: number, w: number) => Math.exp(-(((hour - c) / w) ** 2)); return Math.min(1, .06 + .9 * b(7.8, 1.2) + .95 * b(15.8, 1.6) + .55 * b(12, 3) + .4 * b(19, 2.5)) * (1 - .1 * phase); }
  step(dt: number, sim: Sim, hour: number) {
    const n = Math.round(this.max * this.active(hour, sim.phase)); this.hash.clear(); this.cars.forEach((c, i) => { if (i < n) { const k = cell(Math.floor(c.x / 16), Math.floor(c.z / 16)); const l = this.hash.get(k); l ? l.push(c) : this.hash.set(k, [c]); } });
    this.spots.clear(); const q = { x: 0, y: 0, z: 0 }; for (const t of sim.trams) for (let u = -3; u <= 33; u += 3) { t.path.at(t.s - u, q); const k = cell(Math.floor(q.x / 16), Math.floor(q.z / 16)), l = this.spots.get(k); l ? l.push(q.x, q.y, q.z) : this.spots.set(k, [q.x, q.y, q.z]); } const o = { x: 0, y: 0, z: 0, hx: 1, hz: 0 };
    for (let i = 0; i < n; i++) { const c = this.cars[i], r = this.routes[c.r]; let v = c.v0; this.at(c, c.s + 14, o); const bend = 1 - Math.max(0, o.hx * c.hx + o.hz * c.hz); v = Math.min(v, 4 + 9 * Math.exp(-bend * 5)); let stop = false;
      for (const a of [4.5, 7, 10, 13]) { if (a > 5 + c.v * 1.2) break; this.at(c, c.s + a, o); const I0 = Math.floor((o.x - 3) / 16), I1 = Math.floor((o.x + 3) / 16), J0 = Math.floor((o.z - 3) / 16), J1 = Math.floor((o.z + 3) / 16); /* only what is within 3 m counts */ for (let I = I0; I <= I1; I++) for (let J = J0; J <= J1; J++) { const pts = this.spots.get(cell(I, J)); if (pts) for (let k = 0; k < pts.length; k += 3) if (Math.abs(pts[k] - o.x) < 3 && Math.abs(pts[k + 2] - o.z) < 3 && Math.abs(pts[k + 1] - o.y) < 3) { const ox = pts[k] - c.x, oz = pts[k + 2] - c.z; if (ox * c.hx + oz * c.hz > 1.5) stop = true; } }
        if (!stop) { for (let I = I0; I <= I1; I++) for (let J = J0; J <= J1; J++) { const l = this.hash.get(cell(I, J)); if (l) for (const e of l) if (e !== c && Math.hypot(e.x - o.x, e.z - o.z) < 2.6 && Math.abs(e.y - o.y) < 3 && (e.x - c.x) * c.hx + (e.z - c.z) * c.hz > 1 && (e.hx * c.hx + e.hz * c.hz > .3 || c.wait < 5)) stop = true; } } if (stop) break; }
      if (stop || this.yields && this.hold(c)) { c.v = Math.max(0, c.v - 7 * dt); c.wait += dt; if (c.wait > 60) c.wait = 0; } else { c.v += Math.max(-4 * dt, Math.min(1.8 * dt, v - c.v)); if (c.v > 2) c.wait = 0; }
      c.s += c.v * dt; if (c.s > r.len) this.cars[i] = this.make(c.r, c.dir, 0); else { this.at(c, c.s, o); const k = Math.min(1, .12 * c.v * dt * 3 + (c.x ? 0 : 1)); Object.assign(c, { x: o.x, y: o.y, z: o.z }); c.hx += (o.hx - c.hx) * k; c.hz += (o.hz - c.hz) * k; const L = Math.hypot(c.hx, c.hz) || 1; c.hx /= L; c.hz /= L; } }
    this.mesh.count = n;
  }
  draw() { for (let i = 0; i < this.mesh.count; i++) { const c = this.cars[i], r = this.routes[c.r], f = this.shut?.(c.x, c.z) ? 0 : c.size * Math.min(1, c.s / 5, (r.len - c.s) / 5 + .01); this.M.set(c.hx * f, 0, -c.hz * f, c.x, 0, f, 0, c.y, c.hz * f, 0, c.hx * f, c.z, 0, 0, 0, 1); this.mesh.setMatrixAt(i, this.M); this.mesh.setColorAt(i, CARS[c.col]); } this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}
