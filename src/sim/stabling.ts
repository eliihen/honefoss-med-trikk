import { Rail, TRAIN_LEN } from './rail';
/** The stabling yard for Ringeriksbanen at Tolpinrud («hensettingsanlegg», the train parking): where everything is and which trains stand there when. No drawing.
 *  Traced from the project's own 3D pictures (Fellesprosjektet Ringeriksbanen og E16, in Ringerikes Blad 16 June 2017 and 12 February 2018), whose camera was fitted to the school, the houses and today's railway:
 *  eight tracks 6.4 m apart in four pairs, a service platform in each pair, a road and a service area on the field side, and a wash hall on the way in.
 *  The adopted plan (planbeskrivelse FRE-00-A-26100, 27 March 2020, pp. 59 to 71) has the same layout: 16 sets on 8 tracks, a wash hall of about 70 m, a service building of about 150 m2 and a noise screen towards the houses.
 *  It gives no level. That is worked out from two of the pictures and today's railway beside it (107 to 110 m): about 108 m, which is up to 10 m above the field.
 *  Axes: u metres along the tracks from the buffer stops towards town, v metres to the left of that, out over the field. */
type P2 = [number, number]; type P3 = [number, number, number];
export const ORIGIN: P2 = [-1972.12, -1146.38], DIR: P2 = [.71461, .69952], LEVEL = 108;
export const at = (u: number, v: number): P2 => [ORIGIN[0] + DIR[0] * u - DIR[1] * v, ORIGIN[1] + DIR[1] * u + DIR[0] * v];
export const local = (x: number, n: number): P2 => { const e = x - ORIGIN[0], o = n - ORIGIN[1]; return [e * DIR[0] + o * DIR[1], o * DIR[0] - e * DIR[1]]; };
const GAP = 6.38; /** Sideways position of the eight tracks, from the field towards today's railway, and of the platforms between them in pairs. */
export const TRACKS = Array.from({ length: 8 }, (_, i) => GAP * (3.5 - i)), PLATFORMS = [0, 2, 4, 6].map(i => GAP * (3 - i)), PLAT = { from: -9, to: 254, half: 1.42, h: .35 };
/** The wash hall stands over the lead of tracks 1 to 4. */
export const HALL = { from: 583, to: 653, half: 4.4, high: 8.2, door: 2.35, clear: 6.4 };
/** The service road, from the turning area south of the buffer stops to the farm road that goes under the railway. The road on southwards along the main line in the pictures is not included. */
export const ROAD: P2[] = [[-30, 30], [-12, 34], [262, 34], [300, 31], [340, 20], [380, 6], [430, -11], [500, -33], [560, -49], [600, -59], [655, -74], [700, -87], [740, -97], [770, -96]], ROAD_HALF = 3;
/** Noise screen between today's railway and the houses: from, to, metres beyond the middle of the railway, and height. The plan gives the height (2.5 m); how far it reaches is a guess. */
export const SCREEN = { from: 60, to: 690, off: 6, h: 2.5 };
/** Service area beside it, and the paved end behind the buffer stops. */
export const YARD: P2[] = [[17, 36], [23, 47], [56, 62.5], [86, 63], [98, 51], [252, 50.5], [254, 36]], APRON: P2[] = [[-10.5, 29], [-10.5, -26], [-37, -22], [-40, 14], [-31, 33]];
/** Outer edge of the level ground on the field side: [u, v]. */
const EDGE: P2[] = [[-44, 18], [-34, 36], [8, 39], [20, 50], [54, 71], [88, 71], [98, 60], [130, 60], [136, 54], [255, 54], [263, 39.5], ...ROAD.slice(3).map(([u, v]): P2 => [u, v + 5])];
const lerp = (p: readonly P2[], u: number) => { let i = 0; while (i + 2 < p.length && p[i + 1][0] < u) i++; const [a, b] = [p[i], p[i + 1]], f = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * f; };
const ease = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Where the lead joins today's railway (metres along the arrival path, see Rail.in), and where the northern end of a train stands when it has passed the points and changes direction. */
export const JOIN = 1560, TURN = JOIN - TRAIN_LEN - 20;
const FAN = 262, R = 190, ANG = 18.5 * Math.PI / 180, SLOPE = Math.tan(ANG), RUN = R * Math.sin(ANG);
/** The end of a standing train is this far from the buffer stop. */
export const STAND = 8 + TRAIN_LEN;
export class Stabling {
  /** Today's railway beside the yard: [u, v, height], from the south. */
  private old: P3[] = []; private lead: [P2[], P2[]]; readonly join: number;
  /** For each track a point every 2 m from the buffer stop to the points on today's railway and on past them to TURN: x, height, z in the scene. n is how many of them are new track, and end how far along the way TURN is, in metres. */
  readonly ways: { p: Float32Array; n: number; end: number }[];
  constructor(public rail: Rail) {
    const o = { x: 0, y: 0, z: 0 }, A = (p: number, l = 0): P3 => { rail.atIn(p, 0, o); const q = o as typeof o & { hx: number; hz: number }; /* left of the way in, seen towards town, is the field side */ const x = q.x + q.hz * l, n = -q.z + q.hx * l; return [...local(x, n), q.y]; };
    for (let p = 2500; p >= JOIN - 20; p -= 5) this.old.push(A(p));
    const cosine = (p: number, a: number, b: number) => p >= a ? 1 : p <= b ? 0 : .5 - .5 * Math.cos(Math.PI * (p - b) / (a - b)), off = (d: number, a: number, b: number) => { const q: P2[] = []; for (let p = 1960; p >= JOIN; p -= 2) { const [u, v] = A(p, d * cosine(p, a, b)); q.push([u, v]); } return q; };
    this.lead = [off(17, 1690, JOIN), off(9.5, 1700, 1590)]; this.join = A(JOIN)[0];
    this.ways = TRACKS.map((_, i) => {
      const q: P3[] = []; for (let u = 0; u < this.join; u += 2) q.push([...at(u, this.v(i, u)), this.level(u)] as P3); const n = q.length, turn = n + (JOIN - TURN) / 2; for (let p = JOIN; p >= TURN - 8; p -= 2) { rail.atIn(p, 0, o); q.push([o.x, -o.z, o.y]); }
      const out: number[] = []; let next = 0, s = 0, cut = 0, end = 0; for (let k = 0; k + 1 < q.length; k++) { const [a, b] = [q[k], q[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next <= s + L) { const f = (next - s) / (L || 1); out.push(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f, -(a[1] + (b[1] - a[1]) * f)); next += 2; } if (k === Math.floor(turn)) end = s + L * (turn - k); s += L; if (k < n) cut = out.length / 3; }
      return { p: Float32Array.from(out), n: cut, end };
    });
  }
  /** Today's railway at u: sideways position and height. */
  railway(u: number): P2 { const p = this.old; return [lerp(p.map((q): P2 => [q[0], q[1]]), u), lerp(p.map((q): P2 => [q[0], q[2]]), u)]; }
  /** Sideways position of track i at u: straight, a curve of 190 m onto the slanting ladder of its half, and then the lead beside today's railway. */
  v(i: number, u: number) {
    const k = i < 4 ? i : i - 1, a = FAN + k * GAP / SLOPE, side = i < 4 ? 0 : 1, v0 = TRACKS[i]; if (u <= a) return v0; const du = u - a, line = du < RUN ? v0 - (R - Math.sqrt(R * R - du * du)) : v0 - R * (1 - Math.cos(ANG)) - (du - RUN) * SLOPE, w = ease(495, 580, u); return w ? line * (1 - w) + lerp(this.lead[side], u) * w : line;
  }
  /** Height of the rails: level in the yard and through the wash hall, 15 per mille between them. */
  level(u: number) { const top = 112.7; if (u <= 262) return LEVEL; if (u <= 570) return LEVEL + (top - LEVEL) * (u - 262) / 308; const w = ease(690, this.join, u); return w ? top * (1 - w) + this.railway(u)[1] * w : top; }
  /** The level ground at u, from the side of today's railway to the field side. */
  edges(u: number): P2 { return [Math.min(-26.8, this.v(7, Math.min(u, this.join)) - 3.4), lerp(EDGE, u)]; }
  /** Surface of the bank at (u, v), or null outside it. It fills the hollow over to today's railway and slopes 1 : 2 down to the field; where it is below the ground of today there is no bank. */
  bank(u: number, v: number): number | null {
    if (u < -80 || u > 700) return null; const [r, l] = this.edges(u), [ov, oz] = this.railway(u), h = this.level(u) - .22, end = Math.max(0, -42 - u, u - 684) / 2; if (v < ov + 2.2) return null;
    return (v > l ? h - (v - l) / 2 : v < r ? h + (oz - .45 - h) * Math.min(1, (r - v) / Math.max(.5, r - ov - 2.2)) : h) - end;
  }
  /** Height of the bank at a point in the scene, for the camera; far below everything outside it. */
  over(x: number, z: number) { const [u, v] = local(x, -z); return this.bank(u, v) ?? -Infinity; }
  /** Where a train on each way stands when it changes direction: its northern end this many metres from the buffer stop, the same place as TURN on the railway. */
  get turn() { return this.ways.map(w => w.end); }
  /** The trains at a time of day, as Rail describes its own: `in` is on the railway (s = minus the metres out from the station), `stand` is on a yard track (id). */
  trains(time: number) {
    const t = ((time % 86400) + 86400) % 86400, o: { id: number; s: number; lane: number; state: 'in' | 'stand'; dep: number; arr: number; doors: number; v: number }[] = [], put = (id: number, s: number, state: 'in' | 'stand', v = 0) => o.push({ id, s, lane: 0, state, dep: 0, arr: 0, doors: 0, v });
    for (const id of DAY) put(id, STAND, 'stand');
    NIGHT.forEach((id, i) => { const home = COME + i * EVERY, away = LEAVE + i * EVERY, far = this.rail.inLen + 40, end = this.turn[id], a = trip(far - TURN, 21), b = trip(end - STAND, 5.6), whole = a.T + WAIT + b.T; if (t < home || t > away + whole) return;
      const x = t < home + whole ? t - home : t > away ? away + whole - t : whole;      // leaving is arriving backwards
      if (x < a.T) put(id, -(far - a.s(x)), 'in', a.s(x + .5) - a.s(x - .5)); else { const y = x - a.T - WAIT; put(id, end - b.s(y), 'stand', b.s(y + .5) - b.s(y - .5)); } });
    return o;
  }
  /** Where a point s metres along a train's way is. */
  pos(t: { id: number; state: string }, s: number, lat: number, o: { x: number; y: number; z: number }) {
    if (t.state === 'in') return this.rail.atIn(-s, lat, o);   /* past the tunnel mouth it goes straight on, so that both bogies of a carriage never end up in one place */
    const a = this.ways[t.id].p, f = Math.max(0, s) / 2, i = Math.min(a.length / 3 - 2, Math.floor(f)), k = i * 3, w = f - i, hx = a[k + 3] - a[k], hz = a[k + 5] - a[k + 2], L = Math.hypot(hx, hz) || 1;
    o.x = a[k] + hx * w - hz / L * lat; o.y = a[k + 1] + (a[k + 4] - a[k + 1]) * w; o.z = a[k + 2] + hz * w + hx / L * lat; return o;
  }
  hidden(t: { state: string }, s: number) { return t.state === 'in' && s < -this.rail.inLen; }
  readonly side = 1;
}
/** Tracks in use. The pictures show room for 16 sets; the project later cut it to 10 (Ringerikes Blad: «Parkeringen er krympet»), so at most five double trains stand here: two all day, three more at night.
 *  When which train comes is our own guess. The three come empty from Oslo after the last train and go back before the first, when the railway is free. */
export const DAY = [2, 5], NIGHT = [3, 6, 1];
const COME = 6 * 60, LEAVE = 3.75 * 3600, EVERY = 15 * 60, WAIT = 75;
/** A run of L metres from standstill to standstill at no more than V m/s. */
function trip(L: number, V: number) { const A = .6, v = Math.min(V, Math.sqrt(L * A)), t1 = v / A, d1 = v * v / 2 / A, T = 2 * t1 + (L - 2 * d1) / v; return { T, s: (t: number) => t <= 0 ? 0 : t >= T ? L : t < t1 ? A * t * t / 2 : t > T - t1 ? L - A * (T - t) ** 2 / 2 : d1 + (t - t1) * v }; }
/** The lead goes through the edge of a knoll just before it joins today's railway: the middle of the strip that is cut down there (in every phase, up to 1.5 m beside the track), and its half width. */
export const CUT: P2[] = [[672, -97], [690, -106], [710, -116], [730, -125], [748, -132]], CUT_HALF = [9.5, 8.5, 7.5, 6, 4.5];
export const digLead = (G: { carve(e: number, n: number, r: number, top: (e: number, n: number) => number | null): void }) => { const m = at(710, -115); G.carve(m[0], m[1], 50, (e, n) => { const [u, v] = local(e, n); if (u < 672 || u > 748) return null; return Math.abs(v - lerp(CUT, u)) < lerp(CUT.map(([x], i): P2 => [x, CUT_HALF[i]]), u) ? 112.4 : null; }); };
/** Trees and parked cars that make way for the yard and its bank (scene coordinates). FOOT is a little wider than the foot of the bank. */
export const FOOT: P2[] = [[-78, -48], [-72, 40], [-20, 56], [16, 70], [52, 92], [90, 95], [110, 86], [150, 80], [200, 74], [262, 72], [300, 55], [350, 38], [400, 18], [450, 2], [520, -20], [600, -44], [680, -72], [745, -86], [764, -93], [764, -127], [700, -113], [630, -94], [533, -71], [435, -52], [335, -41], [235, -36], [135, -37], [36, -44], [-14, -49]];
export const stablingMakesWay = (x: number, z: number) => { const [u, v] = local(x, -z); if (u < -80 || u > 770 || v < -130 || v > 96) return false; let r = false; for (let i = 0, j = FOOT.length - 1; i < FOOT.length; j = i++) { const [a, b] = [FOOT[i], FOOT[j]]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
