import type { P3 } from './network';
/** Ringeriksbanen as seen from Hønefoss: a train every half hour. It arrives by today's Randsfjordbanen into the east end of the station and leaves west on the new line. Baked by pipeline/rail.py. */
/** tunnel: where the drawn line ends (a tunnel mouth unless portal is false); side -1: the line leaves the platform westwards, so left and right swap;
 *  covered: culverts and roads over the line; banked: where a fill carries it, which sim/styggdalen.ts makes; bridges: spans that keep the ground below them. */
/** in: the way arriving trains come, from the start of the line outwards (it is run backwards); inV: its speed limit every step; inDraw: stretches of it that are new track. */
export interface RawRail { step: number; split: number; tunnel: number; xyz: number[]; ground: number[]; away: number[]; portal?: boolean; side?: number; covered?: number[][]; banked?: number[][]; bridges?: number[][]; /** Where the line used to end, before pipeline/e16_south.py took it on to the new edge of the map. */ was?: number; in?: number[]; inV?: number[]; inDraw?: number[][]; inCovered?: number[][] }
/** A train is two sets of SET carriages coupled together; each set has a driver's cab at both ends. */
export const CAR = 21.1, SET = 5, CARS_N = SET * 2, TRAIN_LEN = CAR * CARS_N, RIDE = 1800, PLAT_Y = .76;
/** Door centres in metres behind the southern end: two per car and side (assumed). */
export const TRAIN_DOORS = Array.from({ length: CARS_N * 2 }, (_, i) => Math.floor(i / 2) * CAR + (i % 2 ? 15.6 : 5.5));
/** Seat rows (metres behind the front of a carriage) and their sideways positions. */
export const SEAT_U = Array.from({ length: 21 }, (_, i) => 1.35 + i * .92).filter(u => ![5.5, 15.6].some(d => Math.abs(d - u) < 1.1)), SEAT_L = [-1.12, -.62, .62, 1.12];
/** Where the front of a standing train is: the train stands at the middle of the 250 m island platform (metres 10 to 260, see world/stationplan.ts). */
export const FRONT = 240;
/** How far inside the end of the line a camera waits for a train from outside the map: near the edge, but where the haze over it has thinned. */
export const REST = 1200;
const DEP0 = 600, VMAX = 250 / 3.6, ACC = .85,   // design speed of Ringeriksbanen: 250 km/h
  FIRST = 5 * 3600, LAST = 23.8 * 3600;
export interface Train { id: number; s: number; lane: number; state: 'in' | 'stand' | 'out'; dep: number; arr: number; doors: number; v: number }
export class Rail {
  xyz: Float32Array; n: number; length: number; private run: Float32Array; tunnel: number; split: number; side: number;
  /** The arrival path: a train coming in is at s < 0 while it is on it, at -s along it; inLen is where it leaves the tunnel. */
  inXyz: Float32Array; inN: number; inLen: number; private runIn: Float32Array;
  /** Seconds between trains, and how long each one stands at the platform. */
  every = 1800; get lay() { return Math.min(720, this.every - 300); }
  constructor(public raw: RawRail) {
    this.xyz = Float32Array.from(raw.xyz); this.n = this.xyz.length / 3; this.length = (this.n - 1) * raw.step; this.tunnel = raw.tunnel; this.split = raw.split; this.side = raw.side ?? 1;
    // one running profile, used forwards for departures and backwards for arrivals: 50 km/h through the station curve, then faster
    const o: number[] = []; let s = FRONT, v = 0; while (s - TRAIN_LEN < raw.tunnel + 60) { o.push(s); const cap = s - TRAIN_LEN < raw.split - 45 ? 14 : VMAX; v = Math.min(cap, v + ACC * .5); s += v * .5; } this.run = Float32Array.from(o);
    // arrivals: the same, from the stop backwards along the arrival path, which gives the braking curve; a line without one turns its trains at the station
    this.inXyz = Float32Array.from(raw.in ?? []); this.inN = this.inXyz.length / 3; this.inLen = this.inN > 1 ? (this.inN - 1) * raw.step : 0;
    // speed on a 1 m grid: no faster than the limit under any part of the train, accelerating and braking at ACC; then the distance to go every half second
    const vi = raw.inV ?? [], cap = (x: number) => x >= 0 ? 14 : vi[Math.min(vi.length - 1, Math.floor(-x / raw.step))] ?? VMAX, x0 = FRONT - Math.ceil(FRONT + this.inLen + TRAIN_LEN + 60), N = FRONT - x0 + 1, vg = new Float64Array(N);
    if (this.inN > 1) {
      for (let i = 0; i < N; i++) { const x = x0 + i; vg[i] = VMAX; for (let k = 0; k <= CARS_N; k++) vg[i] = Math.min(vg[i], cap(x - k * CAR)); if (i) vg[i] = Math.min(vg[i], Math.sqrt(vg[i - 1] ** 2 + 2 * ACC)); }
      vg[N - 1] = 0; for (let i = N - 2; i >= 0; i--) vg[i] = Math.min(vg[i], Math.sqrt(vg[i + 1] ** 2 + 2 * ACC));
      const tg = new Float64Array(N); for (let i = N - 2; i >= 0; i--) tg[i] = tg[i + 1] + 2 / Math.max(.3, vg[i] + vg[i + 1]);   // seconds before the stop
      const r: number[] = []; let j = N - 1; for (let tau = 0; j > 0; tau += .5) { while (j > 0 && tg[j - 1] <= tau) j--; const f = j > 0 ? (tau - tg[j]) / (tg[j - 1] - tg[j]) : 0; r.push(FRONT - (x0 + j - Math.min(1, Math.max(0, f)))); }
      this.runIn = Float32Array.from(r);
    } else this.runIn = new Float32Array(2);
  }
  get runTime() { return (this.run.length - 1) / 2; }
  get runTimeIn() { return this.inN > 1 ? (this.runIn.length - 1) / 2 : this.runTime; }
  /** A point on the arrival path, p metres out from the start of the line, facing the way the train runs (towards the station). */
  atIn(p: number, lat: number, o: P3 & { hx?: number; hz?: number }) {
    lat *= this.side; const f = p / this.raw.step, i = Math.max(0, Math.min(this.inN - 2, Math.floor(f))), t = f - i, k = i * 3, a = this.inXyz; let hx = a[k] - a[k + 3], hz = a[k + 2] - a[k + 5]; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
    o.x = a[k] + (a[k + 3] - a[k]) * t - hz * lat; o.y = a[k + 1] + (a[k + 4] - a[k + 1]) * t; o.z = a[k + 2] + (a[k + 5] - a[k + 2]) * t + hx * lat; o.hx = hx; o.hz = hz; return o as P3 & { hx: number; hz: number };
  }
  /** Where a point s metres along train t's way is, lat metres to its side: on the arrival path while it is coming in, otherwise on its track of the line. */
  pos(t: { state: Train['state']; lane: number }, s: number, lat: number, o: P3 & { hx?: number; hz?: number }) {
    if (s < 0 && this.inN > 1 && t.state === 'in') return this.atIn(Math.min(-s, this.inLen + 30), lat, o);   // a little past the tunnel mouth, so that the two bogies of a carriage on its way out are never in one place
    return this.at(Math.max(0, s), this.lane(s, t.lane) + lat, o);
  }
  /** Is a point s metres along train t's way out of sight in the tunnel? */
  hidden(t: { state: Train['state'] }, s: number) { return t.state === 'in' && this.inN > 1 ? s < -this.inLen : s > this.tunnel; }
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
  /** Where train k is at time t, or null when it is beyond the end of the drawn line. */
  train(k: number, t: number): Train | null {
    if (!this.runs(k)) return null; const dep = this.dep(k), arr = this.arr(k), T = this.runTime, Ti = this.runTimeIn, get = (tau: number) => { const f = Math.max(0, Math.min(this.run.length - 1.001, tau * 2)), i = Math.floor(f); return this.run[i] + (this.run[i + 1] - this.run[i]) * (f - i); };
    const rI = this.runIn, getIn = (tau: number) => { const f = Math.max(0, Math.min(rI.length - 1.001, tau * 2)), i = Math.floor(f); return FRONT - (rI[i] + (rI[i + 1] - rI[i]) * (f - i)); };
    if (t < arr - Ti || t > dep + T) return null; const base = { id: k, dep, arr, doors: 0, v: 0 };
    if (t < arr) return this.inN > 1 ? { ...base, s: getIn(arr - t), lane: -1, state: 'in', v: getIn(arr - t - .5) - getIn(arr - t + .5) } : { ...base, s: get(arr - t), lane: -1, state: 'in', v: get(arr - t + .5) - get(arr - t - .5) }; if (t > dep) return { ...base, s: get(t - dep), lane: 1, state: 'out', v: get(t - dep + .5) - get(t - dep - .5) };
    return { ...base, s: FRONT, lane: 1, state: 'stand', doors: Math.max(0, Math.min(1, (t - arr - 5) / 2, (dep - 14 - t) / 2)) };
  }
  all(t: number) { const k = Math.floor((t - DEP0) / this.every), o: Train[] = []; for (let i = k - 1; i <= k + 2; i++) { const x = this.train(i, t); if (x) o.push(x); } return o; }
  /** When the front of arriving train k comes in over the end of the drawn line. */
  appears(k: number) { let i = 0; if (this.inN > 1) { while (i < this.runIn.length - 1 && FRONT - this.runIn[i] > -this.inLen) i++; } else { while (i < this.run.length - 1 && this.run[i] < this.tunnel) i++; } return this.arr(k) - i / 2; }
  /** Is train k on its way between Hønefoss and Oslo, or at the platform? Most of the trip is outside the map. */
  underway(k: number, t: number) { return this.runs(k) && t >= this.arr(k) - RIDE && t <= this.dep(k) + RIDE; }
  /** The number train k has when the clock starts again at midnight, or null if the trains do not run the same every day. */
  nextDay(k: number) { const n = 86400 / this.every; return Number.isInteger(n) ? k - n : null; }
  /** Fraction of the way to Oslo of every train on the line, also outside the map, for the network map. */
  onMap(t: number) { const k = Math.floor((t - DEP0) / this.every), o: { id: number; f: number; /** 1 on the way to Oslo, -1 on the way from it, 0 at the platform */ side: number }[] = []; for (let i = k - Math.ceil(RIDE / this.every); i <= k + 1 + Math.ceil((RIDE + this.lay) / this.every); i++) if (this.underway(i, t)) { const d = this.dep(i), a = this.arr(i); o.push({ id: i, f: t < a ? (a - t) / RIDE : t > d ? (t - d) / RIDE : 0, side: t < a ? -1 : t > d ? 1 : 0 }); } return o; }
  /** Where a camera that follows train k looks: at the middle of the train, but never nearer the end of the line than REST.
   *  There it waits for a train that has not reached the map yet, and there it stays when one has left it. Null when the train is not under way. */
  focus(k: number, t: number, o: P3 & { hx?: number; hz?: number }) {
    if (!this.underway(k, t)) return null; const x = this.train(k, t), state = x?.state ?? (t < this.arr(k) ? 'in' : 'out'), old = state === 'in' && this.inN > 1, way = { state, lane: x?.lane ?? (state === 'in' ? -1 : 1) };
    const end = old ? REST - this.inLen : this.tunnel - REST, s = x ? x.s - TRAIN_LEN / 2 : old ? -Infinity : Infinity, waits = old ? s < end : s > end;
    return { ...this.pos(way, waits ? end : s, 0, o), /** the camera stands still by the edge */ waits, /** which way along the heading the edge is */ out: state === 'in' ? -1 : 1 };
  }
}
