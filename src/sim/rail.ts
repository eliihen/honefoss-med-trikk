import type { P3 } from './network';
/** Ringeriksbanen as seen from Hønefoss: a train every half hour that turns at the station. Baked by pipeline/rail.py. */
/** tunnel: where the drawn line ends (a tunnel mouth unless portal is false); side -1: the line leaves the platform westwards, so left and right swap;
 *  covered: culverts and roads over the line; bridges: spans that keep the ground below them. */
export interface RawRail { step: number; split: number; tunnel: number; xyz: number[]; ground: number[]; away: number[]; portal?: boolean; side?: number; covered?: number[][]; bridges?: number[][] }
export const CAR = 21.1, CARS_N = 5, TRAIN_LEN = CAR * CARS_N, RIDE = 1800, PLAT_Y = .76;
/** Door centres in metres behind the southern end: two per car and side (assumed). */
export const TRAIN_DOORS = Array.from({ length: CARS_N * 2 }, (_, i) => Math.floor(i / 2) * CAR + (i % 2 ? 15.6 : 5.5));
/** Seat rows (metres behind the front of a carriage) and their sideways positions. */
export const SEAT_U = Array.from({ length: 21 }, (_, i) => 1.35 + i * .92).filter(u => ![5.5, 15.6].some(d => Math.abs(d - u) < 1.1)), SEAT_L = [-1.12, -.62, .62, 1.12];
const DEP0 = 600, FRONT = 156, VMAX = 250 / 3.6, ACC = .85,   // design speed of Ringeriksbanen: 250 km/h
  FIRST = 5 * 3600, LAST = 23.8 * 3600;
export interface Train { id: number; s: number; lane: number; state: 'in' | 'stand' | 'out'; dep: number; arr: number; doors: number; v: number }
export class Rail {
  xyz: Float32Array; n: number; length: number; private run: Float32Array; tunnel: number; split: number; side: number;
  /** Seconds between trains, and how long each one stands at the platform. */
  every = 1800; get lay() { return Math.min(720, this.every - 300); }
  constructor(public raw: RawRail) {
    this.xyz = Float32Array.from(raw.xyz); this.n = this.xyz.length / 3; this.length = (this.n - 1) * raw.step; this.tunnel = raw.tunnel; this.split = raw.split; this.side = raw.side ?? 1;
    // one running profile, used forwards for departures and backwards for arrivals: 50 km/h through the station curve, then faster
    const o: number[] = []; let s = FRONT, v = 0; while (s - TRAIN_LEN < raw.tunnel + 60) { o.push(s); const cap = s < raw.split + 60 ? 14 : VMAX; v = Math.min(cap, v + ACC * .5); s += v * .5; } this.run = Float32Array.from(o);
  }
  get runTime() { return (this.run.length - 1) / 2; }
  at(s: number, lat: number, o: P3 & { hx?: number; hz?: number }) {
    lat *= this.side; const f = s / this.raw.step, i = Math.max(0, Math.min(this.n - 2, Math.floor(f))), t = f - i, k = i * 3, a = this.xyz; let hx = a[k + 3] - a[k], hz = a[k + 5] - a[k + 2]; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
    o.x = a[k] + (a[k + 3] - a[k]) * t - hz * lat; o.y = a[k + 1] + (a[k + 4] - a[k + 1]) * t; o.z = a[k + 2] + (a[k + 5] - a[k + 2]) * t + hx * lat; o.hx = hx; o.hz = hz; return o as P3 & { hx: number; hz: number };
  }
  /** Sideways position of a track: single at the station, then double. */
  lane(s: number, side: number) { const t = Math.max(0, Math.min(1, (s - this.split) / 130)); return side * 2.3 * t * t * (3 - 2 * t); }
  runs(k: number) { const d = ((DEP0 + k * this.every) % 86400 + 86400) % 86400; return d >= FIRST && d <= LAST; }
  dep(k: number) { return DEP0 + k * this.every; }
  arr(k: number) { return this.dep(k) - this.lay; }
  nextDep(t: number) { let k = Math.ceil((t - DEP0) / this.every); for (let i = 0; i < 60; i++, k++) if (this.runs(k)) return k; return k; }
  nextArr(t: number) { let k = Math.ceil((t + this.lay - DEP0) / this.every); for (let i = 0; i < 60; i++, k++) if (this.runs(k)) return k; return k; }
  /** Where train k is at time t, or null when it is beyond the tunnel mouth. */
  train(k: number, t: number): Train | null {
    if (!this.runs(k)) return null; const dep = this.dep(k), arr = this.arr(k), T = this.runTime, get = (tau: number) => { const f = Math.max(0, Math.min(this.run.length - 1.001, tau * 2)), i = Math.floor(f); return this.run[i] + (this.run[i + 1] - this.run[i]) * (f - i); };
    if (t < arr - T || t > dep + T) return null; const base = { id: k, dep, arr, doors: 0, v: 0 };
    if (t < arr) return { ...base, s: get(arr - t), lane: -1, state: 'in', v: get(arr - t + .5) - get(arr - t - .5) }; if (t > dep) return { ...base, s: get(t - dep), lane: 1, state: 'out', v: get(t - dep + .5) - get(t - dep - .5) };
    return { ...base, s: FRONT, lane: 1, state: 'stand', doors: Math.max(0, Math.min(1, (t - arr - 5) / 2, (dep - 14 - t) / 2)) };
  }
  all(t: number) { const k = Math.floor((t - DEP0) / this.every), o: Train[] = []; for (let i = k - 1; i <= k + 2; i++) { const x = this.train(i, t); if (x) o.push(x); } return o; }
  /** Fraction of the way to Oslo of every train on the line, also in the tunnel, for the network map. */
  onMap(t: number) { const k = Math.floor((t - DEP0) / this.every), o: { id: number; f: number }[] = []; for (let i = k - 2; i <= k + 3; i++) if (this.runs(i)) { const d = this.dep(i), a = this.arr(i); if (t >= a - RIDE && t <= d + RIDE) o.push({ id: i, f: t < a ? (a - t) / RIDE : t > d ? (t - d) / RIDE : 0 }); } return o; }
}
