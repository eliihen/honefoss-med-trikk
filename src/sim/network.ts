import { type Car, SECTIONED } from './cars';
// Static network: paths (one per running direction), platforms, conflict zones. Baked by pipeline/routes.py.
export interface RawStop { stop: string; pf: string; s: number; side: number }
/** The three tram lines: blue (phase 1), red (phase 2 and 3) and green, Eggemoen - station - Almemoen (phase 4). */
export type LineColour = 'blue' | 'red' | 'green';
export interface RawPath { line: LineColour; xyz: number[]; vmax: number[]; stops: RawStop[] }
export interface RawNetwork {
  step: number;
  stops: Record<string, { name: string; x: number; y: number; z: number }>;
  paths: Record<string, RawPath>;
  zones: { a: string; a0: number; a1: number; b: string; b0: number; b1: number }[];
  shared: { p: string; s0: number; s1: number; q: string; t0: number }[];
  approaches: Record<string, number[][]>; moved?: boolean;
}
export const TRAM_LEN = 32, SECTIONS = 4, SEC = TRAM_LEN / SECTIONS;
export const ACC = 1.1, BRK = 1.0;
/** The chosen tram model, as far as the sim cares: its top speed caps every speed limit (m/s), and the part of it that sticks out past the 32 m slot keeps following trams further back; passengers stand on its floor, inside its cars. */
export const FIT = { cars: SECTIONED as Car[], vmax: 100 / 3.6, over: 0, floor: .36 };

export interface P3 { x: number; y: number; z: number }
/** q: the other path through the zone. */
export interface ZoneRef { id: number; side: 0 | 1; s0: number; s1: number; q: string }
export interface SharedRef { s0: number; s1: number; q: Path; t0: number }

/** The street fronts of Cirohjørnet, Storgata 8 (east, north), from the yard side in Storgata to the taxi office. The map data lacks the house, so footpaths laid out from the map may run through it. */
export const CIRO: [number, number][] = [[-61.4, -408.7], [-65.3, -393.7], [-62.9, -390.1], [-33.7, -382.2], [-21.6, -378.8]];
/** Moves a point that is inside the house, or right up against it, out onto the pavement. */
function besideCiro(p: number[]) {
  const e = p[0], n = -p[2]; if (e < -70 || e > -20 || n < -410 || n > -375) return p; let bd = 1e9, side = 1, c = [0, 0], w = [0, 0];
  for (let i = 0; i + 1 < CIRO.length; i++) { const [a, b] = CIRO[i], [x, y] = CIRO[i + 1], L = Math.hypot(x - a, y - b), u = (x - a) / L, v = (y - b) / L, t = Math.max(0, Math.min(L, (e - a) * u + (n - b) * v)), q = [a + u * t, b + v * t], d = Math.hypot(e - q[0], n - q[1]); if (d < bd - 1e-6) { bd = d; c = q; w = [-v, u]; side = (e - a) * -v + (n - b) * u; } }
  return side >= 0 && bd > .55 || side < 0 && bd > 7 ? p : [c[0] + w[0] * .6, p[1], -(c[1] + w[1] * .6)];
}
const A: P3 = { x: 0, y: 0, z: 0 };
export class Path {
  n: number; length: number; v: Float32Array; zones: ZoneRef[] = []; shared: SharedRef[] = [];
  xyz: Float32Array;
  constructor(public id: string, public raw: RawPath, public step: number) {
    this.xyz = Float32Array.from(raw.xyz); this.n = this.xyz.length / 3; this.length = (this.n - 1) * step;
    // speed limit for the front of the tram: applies while any part of the tram is in the slow stretch, and leaves room to brake
    const w = Math.ceil(TRAM_LEN / step), v = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) { let m = 99; for (let j = Math.max(0, i - w); j <= i; j++) m = Math.min(m, raw.vmax[j]); v[i] = m; }
    for (let i = this.n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * BRK * .9 * step));
    this.v = v;
  }
  get stops() { return this.raw.stops; }
  vAt(s: number) { const i = Math.max(0, Math.min(this.n - 2, Math.floor(s / this.step))); return Math.min(this.v[i], this.v[i + 1], FIT.vmax); }
  at(s: number, o: P3): P3 {
    const f = s / this.step, i = Math.max(0, Math.min(this.n - 2, Math.floor(f))), t = f - i, a = this.xyz, k = i * 3; // extrapolates past the ends
    o.x = a[k] + (a[k + 3] - a[k]) * t; o.y = a[k + 1] + (a[k + 4] - a[k + 1]) * t; o.z = a[k + 2] + (a[k + 5] - a[k + 2]) * t; return o;
  }
  /** Point beside the track: lat metres to the right of the running direction. */
  beside(s: number, lat: number, o: P3): P3 & { hx: number; hz: number } {
    // called for every rider in every step, so it makes no objects of its own
    const a = this.at(s - 1, A), ax = a.x, az = a.z, b = this.at(s + 1, A);
    let hx = b.x - ax, hz = b.z - az; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; this.at(s, o);
    const r = o as P3 & { hx: number; hz: number }; r.x += -hz * lat; r.z += hx * lat; r.hx = hx; r.hz = hz; return r;
  }
}

export interface Platform { id: string; stop: string; path: Path; s: number; side: number; approaches: number[][] }

export class Network {
  paths: Record<string, Path> = {}; platforms: Record<string, Platform> = {}; nZones: number;
  constructor(public raw: RawNetwork) {
    for (const [id, p] of Object.entries(raw.paths)) this.paths[id] = new Path(id, p, raw.step);
    raw.zones.forEach((z, id) => {
      if (z.a === z.b && z.b0 < z.a0) return;         // a path that meets itself is listed from both ends
      this.paths[z.a].zones.push({ id, side: 0, s0: z.a0, s1: z.a1, q: z.b }); this.paths[z.b].zones.push({ id, side: 1, s0: z.b0, s1: z.b1, q: z.a });
    });
    this.nZones = raw.zones.length;
    for (const p of Object.values(this.paths)) p.zones.sort((a, b) => a.s0 - b.s0);
    this.pavements();
    for (const h of raw.shared) this.paths[h.p].shared.push({ s0: h.s0, s1: h.s1, q: this.paths[h.q], t0: h.t0 });
    for (const p of Object.values(this.paths)) for (const st of p.stops)
      if (!this.platforms[st.pf]) this.platforms[st.pf] = { id: st.pf, stop: st.stop, path: p, s: st.s, side: st.side, approaches: raw.approaches[st.pf] ?? [] };
  }
  /** The baked footpaths follow street centrelines. Where a tram runs along the same street, people keep to the pavement beside it. */
  private pavements() {
    if (this.raw.moved) return; this.raw.moved = true; const g = new Map<number, number[]>(), C = 8, cell = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
    for (const p of Object.values(this.paths)) for (let i = 0; i + 1 < p.n; i++) { const k = i * 3, a = p.xyz, key = cell(Math.floor(a[k] / C), Math.floor(a[k + 2] / C)), l = Math.hypot(a[k + 3] - a[k], a[k + 5] - a[k + 2]) || 1; let v = g.get(key); if (!v) g.set(key, v = []); v.push(a[k], a[k + 2], (a[k + 3] - a[k]) / l, (a[k + 5] - a[k + 2]) / l); }
    const near = (x: number, z: number, hx: number, hz: number) => { let best = 99 * 99; const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = g.get(cell(i + a, j + b)); if (v) for (let k = 0; k < v.length; k += 4) if (Math.abs(v[k + 2] * hx + v[k + 3] * hz) > .75) { const dx = v[k] - x, dz = v[k + 1] - z, d = dx * dx + dz * dz; if (d < best) best = d; } } return Math.sqrt(best); };
    for (const list of Object.values(this.raw.approaches)) list.forEach((f, n) => {
      const q: number[][] = []; for (let i = 0; i + 5 < f.length; i += 3) { const m = Math.max(1, Math.ceil(Math.hypot(f[i + 3] - f[i], f[i + 5] - f[i + 2]) / 3)); for (let k = 0; k < m; k++) q.push([0, 1, 2].map(c => f[i + c] + (f[i + 3 + c] - f[i + c]) * k / m)); } q.push(f.slice(-3)); if (q.length < 6) return;
      const H = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; }), sh = new Array(q.length).fill(0); let left = 0;
      for (let i = q.length - 1; i >= 0; i--) { if (i < q.length - 1) left += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][2] - q[i][2]); if (left < 20) continue; const [hx, hz] = H[i]; if (near(q[i][0], q[i][2], hx, hz) > 3.1) continue; let done = 0; for (let o = .4; o < 9 && !done; o += .4) for (const s of sh[i + 1] < 0 ? [-1, 1] : [1, -1]) if (near(q[i][0] - hz * o * s, q[i][2] + hx * o * s, hx, hz) > 3.1) { done = o * s; break; } sh[i] = done; }
      for (let r = 0; r < 3; r++) for (let i = 1; i < sh.length - 1; i++) sh[i] = Math.abs(sh[i - 1] + sh[i + 1]) / 2 > Math.abs(sh[i]) ? (sh[i - 1] + sh[i + 1]) / 2 : sh[i];
      list[n] = q.flatMap((p, i) => besideCiro([p[0] - H[i][1] * sh[i], p[1], p[2] + H[i][0] * sh[i]]));
    });
  }
  name(stop: string) { return this.raw.stops[stop].name; }
}
