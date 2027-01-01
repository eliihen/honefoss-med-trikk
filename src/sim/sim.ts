import { ACC, BRK, FIT, LineColour, Network, P3, Path, Platform, TRAM_LEN, ZoneRef } from './network'; import { lie } from './cars';
import { CAR, FRONT, PLAT_Y, Rail, SEAT_L, SEAT_U, SET, Train, TRAIN_DOORS, TRAIN_LEN } from './rail';
import { buildServices, Call, defaultPlan, firstFrom, isRush, Plan, runTime, ServiceDef } from './timetable';

export const DOORS = [5.5, 12, 20, 26.5];          // metres behind the front, on the right-hand side
const HALF_W = 1.325, PLAT_H = .3;
/** Middle of the island platform's stairs, metres south of the train track. */
export const ISLAND_L = 7;
/** Seats and standing places as [u, lateral, sitting, facing] */
export const PLACES: [number, number, 0 | 1, number][] = [];
export let SEATS = 0;
/** Door u on a side: the doors on the left are the right-hand ones turned round, so a tram looks the same after it changes direction. */
export const doorU = (side: number, d: number) => side < 0 ? TRAM_LEN - DOORS[3 - d] : DOORS[d];
/** Seats and standing places for a door layout (right-hand side, front to back) and the stretches of floor with room for seats; nobody stands closer to the ends of the slot than end, where the cab is. */
export function layoutPlaces(doors: number[], room: [number, number][] = [[0, TRAM_LEN]], wide = 1, end = 0) {
  const places: [number, number, 0 | 1, number][] = [], all = [...doors, ...doors.map(d => TRAM_LEN - d)], inRoom = (u: number, m: number) => room.some(([a, b]) => u > a + m && u < b - m);
  const sym = doors.every((d, i) => Math.abs(d + doors[3 - i] - TRAM_LEN) < .01);
  for (let k = 0, u = 3.29; k < 32; k++, u = 3.29 + k * .82) {   // symmetrical, so the car looks the same from both ends
    if (all.some(d => Math.abs(d - u) < 1.15) || [8, 16, 24].some(j => Math.abs(j - u) < .55) || !inRoom(u, .3)) continue;
    for (const l of [-1, -.52, .52, 1]) places.push([u, l * wide, 1, u < 16 ? 1 : -1]);
  }
  const seats = places.length;
  for (const d of new Set(doors)) for (const [a, l] of [[-.75, -.7], [.75, .7], [-.8, .65], [.8, -.65], [-.3, -.85], [.3, .85]]) places.push([Math.max(end, Math.min(TRAM_LEN - end, d + a)), (sym ? l : Math.abs(l) * .9) * wide, 0, a > 0 ? 1 : -1]);
  for (let u = 4; u < 28.5; u += 1.05) if (!all.some(d => Math.abs(d - u) < 1.3) && inRoom(u, .4)) places.push([u, 0, 0, 1]);
  return { places, seats };
}
/** Sets the doors and seats of the chosen tram model. */
export function setLayout(doors = [5.5, 12, 20, 26.5], room: [number, number][] = [[0, TRAM_LEN]], wide = 1, end = 0) {
  const o = layoutPlaces(doors, room, wide, end); DOORS.splice(0, 4, ...doors); PLACES.length = 0; PLACES.push(...o.places); SEATS = o.seats;
}
setLayout();

export const enum RS { Arriving, Waiting, Boarding, Riding, Alighting, Leaving, Gone, TrainWalk, TrainWait, TrainBoard, TrainRide }
export interface Leg { from: string; pf: string; to: string }
export interface Rider {
  id: number; state: RS; kind: number; seed: number; speed: number; legs: Leg[]; leg: number; origin: string; dest: string;
  tram: Tram | null; place: number; door: number; u: number; l: number; way: [number, number][];  // tram-local
  line: number[][]; li: number; ld: number; pu: number; pl: number;                               // world walking
  x: number; y: number; z: number; hx: number; hz: number; walk: number; sit: number; phase: number; waited: number; released: boolean;
  /** Train slot this person travels with; back: coming from Oslo and still on board. */
  tid?: number; back?: boolean;
  /** The traveller of the commute tool: leaves home at start and walks the tail at the other end. */
  mine?: boolean; start?: number; tail?: number[][];
}
export interface Tram {
  id: number; svc: ServiceDef; k: number; line: LineColour; call: number; path: Path; s: number; v: number; acc: number;
  state: 'run' | 'dwell' | 'idle'; doors: number; side: number; doorT: number; stopT: number; sched: number[]; riders: Rider[]; free: Set<number>;
  held: Set<number>; queue: Rider[][]; gate: number[]; flips: number; idleAt: string; next: { svc: ServiceDef; k: number } | null; blocked: string; fade: number;
}
const tmpA: P3 = { x: 0, y: 0, z: 0 };
/** Tram-local (u behind the front, l to the right) to world, using the rigid car of the chosen model that the point is in, or nearest to. */
export function local(p: Path, s: number, u: number, l: number, o: { x: number; y: number; z: number; hx: number; hz: number }) {
  const cars = FIT.cars; let k = 0; while (k + 1 < cars.length && u >= (cars[k].b + cars[k + 1].a) / 2) k++;
  const { f: a, r: b } = lie(cars, p, s)[k]; let hx = a.x - b.x, hz = a.z - b.z; const L = Math.hypot(hx, hz) || 1, f = (u - cars[k].a) / (cars[k].b - cars[k].a); hx /= L; hz /= L;
  o.x = a.x + (b.x - a.x) * f - hz * l; o.z = a.z + (b.z - a.z) * f + hx * l; o.y = a.y + (b.y - a.y) * f; o.hx = hx; o.hz = hz; return o;
}

// demand: how many journeys start (home) and end (work, school, shops, sport) at each stop
const HOME: Record<string, number> = { hverv: 3, syk: .7, univ: 1, eikli: 1, bent: 1, raad: 1.2, schj: .5, sent: 1.6, stas: 1.6, ntorg: 1.2, honen: 1.5, gummi: 2.6, alme: 2.6, nedre: 1.6, oppen: 1.8, hil: 1, hvals: .8, haug: 2, hade: .5, jevn: 2.6, follum: .9, hofs: .8, hfoss: .6, hen: 1, hensm: .9, eind: .1, eggem: .1 };
const WORK: Record<string, number> = { hverv: 1.6, syk: 3, univ: 3, eikli: 1.3, bent: 1, raad: 1.4, schj: .7, sent: 5, stas: 1.6, ntorg: 1.6, honen: 1, gummi: .5, alme: .2, nedre: .4, oppen: .3, hil: .6, hvals: .5, haug: .7, hade: 1, jevn: 1, follum: 1.4, hofs: .2, hfoss: 1.2, hen: .3, hensm: 1.4, eind: .9, eggem: 2 };
const bell = (h: number, c: number, w: number) => Math.exp(-(((h - c) / w) ** 2));
/** Share of the peak number of commuters towards Oslo, and back, through the day (assumed). */
const OUT = (h: number) => .10 + bell(h, 6.9, 1.2) + .16 * bell(h, 11.5, 3) + .26 * bell(h, 16, 2), BACK = (h: number) => .10 + .22 * bell(h, 8, 1.3) + .2 * bell(h, 13, 2.5) + bell(h, 17, 1.5) + .16 * bell(h, 21.5, 1.6);

export class Sim {
  time = 0; services: ServiceDef[] = []; trams: Tram[] = []; riders: Rider[] = []; matchDay = false;
  counts = { boarded: 0, alighted: 0, carried: 0, toTrain: 0, fromTrain: 0 }; phase = 0; rail: Rail | null = null; private met = -1e9; private trainOut: { t: number; k: number; door: number }[] = []; hold = false;
  private seed = 7; private nextId = 1; private nextRider = 1; private acc = 0; private due = new Map<string, number>();
  private zone: Set<Tram>[][] = []; private routes = new Map<string, Leg[] | null>(); private stopIds: string[] = [];
  departures: { tram: number; pf: string; stop: string; line: string; t: number }[] = [];
  constructor(public net: Network, public plan: Plan = defaultPlan()) {}
  rnd() { let t = (this.seed += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  /** Start fresh at a time of day, with trams already spread along the lines. */
  reset(time: number, phase: number, warm = 4200) { this.begin(time, phase, warm); this.work(1e9); }
  /** The same in slices, so that switching phase never stalls the picture: begin(), then work(ms) until it returns true. */
  begin(time: number, phase: number, warm = 4200) {
    this.phase = phase; this.trams = []; this.riders = []; this.acc = 0; this.routes.clear(); this.departures = []; this.seed = 7; this.due.clear();
    this.counts = { boarded: 0, alighted: 0, carried: 0, toTrain: 0, fromTrain: 0 }; this.met = -1e9; this.trainOut = [];
    this.zone = Array.from({ length: this.net.nZones }, () => [new Set<Tram>(), new Set<Tram>()]);
    this.services = phase ? buildServices(this.net, phase, this.plan, this.matchDay) : [];
    this.stopIds = [...new Set(this.services.flatMap(s => s.calls.map(c => c.stop)))];
    this.goal = time; this.time = phase ? time - warm : time; for (const s of this.services) this.due.set(s.id, firstFrom(s, this.time));
  }
  private goal = 0; /** Front of every tram on its way to or standing at a platform, by platform. Only valid while the riders are moved. */ private coming = new Map<string, P3[]>();
  work(ms: number) { const t = performance.now(); while (this.time < this.goal - .01) { for (let i = 0; i < 20 && this.time < this.goal - .01; i++) this.step(Math.min(.5, this.goal - this.time)); if (performance.now() - t > ms) return this.time >= this.goal - .01; } return true; }
  advance(dt: number) { if (!this.phase) { this.time += dt; return; } const n = Math.ceil(dt / .25); for (let i = 0; i < n; i++) this.step(dt / n); }

  step(dt: number) {
    this.time += dt; this.dispatch(); this.demand(dt); if (this.trainsRun) this.meetTrain();
    for (const t of this.trams) this.moveTram(t, dt);
    if (this.trams.some(t => t.fade <= 0)) this.trams = this.trams.filter(t => { if (t.fade <= 0) this.releaseAll(t); return t.fade > 0; });
    // trams stand still while the riders move, so where they are and which platform they are heading for is worked out once per step
    this.coming.clear(); for (const t of this.trams) if (t.state !== 'idle') { const pf = t.svc.calls[t.call]?.pf; if (pf === undefined) continue; const p = t.path.at(t.s, { x: 0, y: 0, z: 0 }), l = this.coming.get(pf); if (l) l.push(p); else this.coming.set(pf, [p]); }
    let gone = false; for (const r of this.riders) { this.moveRider(r, dt); if (r.state === RS.Gone) gone = true; }
    if (gone) this.riders = this.riders.filter(r => r.state !== RS.Gone);
  }

  // ---------------------------------------------------------------- timetable
  private dispatch() {
    for (const s of this.services) {
      let k = this.due.get(s.id)!;
      while (k < s.t.length && s.t[k] - 100 <= this.time) {
        {
          const idle = this.trams.find(t => t.state === 'idle' && t.idleAt === s.from && !t.next);
          if (idle) idle.next = { svc: s, k };
          else if (!this.trams.some(t => t.state === 'idle' && t.idleAt === s.from) && this.originClear(s)) this.trams.push(this.make(s, k));
          else break;                                   // try again on the next tick
        }
        k++;
      }
      this.due.set(s.id, k);
    }
  }
  private originClear(s: ServiceDef) {
    const c = s.calls[0], f = c.s + 16; if (c.path.zones.some(z => z.s0 < f + .5 && z.s1 > f - TRAM_LEN && this.zone[z.id][1 - z.side].size)) return false;
    const a = c.path.at(c.s, { x: 0, y: 0, z: 0 }), b = { x: 0, y: 0, z: 0 };
    return this.trams.every(t => { t.path.at(t.s - 16, b); return Math.hypot(a.x - b.x, a.z - b.z) > 34 || (t.path !== c.path && this.lateral(c.path, c.s, b) > 3); });
  }
  private lateral(p: Path, s: number, q: P3) { const o = p.beside(s, 0, { x: 0, y: 0, z: 0 }); return Math.abs(-(q.x - o.x) * o.hz + (q.z - o.z) * o.hx); }
  private make(svc: ServiceDef, k: number): Tram {
    const c = svc.calls[0], t: Tram = { id: this.nextId++, svc, k, line: svc.line, call: 0, path: c.path, s: c.s + 16, v: 0, acc: 0, state: 'dwell', doors: 0, side: c.side, doorT: 0, stopT: 0,
      sched: [], riders: [], free: new Set(PLACES.keys()), held: new Set(), queue: [[], [], [], []], gate: [0, 0, 0, 0], flips: 0, idleAt: svc.from, next: null, blocked: '', fade: 1 };
    this.assign(t, svc, k); return t;
  }
  /** Puts an extra blue tram, outside the timetable, on its way north with its front at s. It keeps to signals and stops like any other and goes to the depot at the far end. False if the track there is not free. */
  extra(s: number): boolean {
    const plan = { ...this.plan }; for (const k of ['RS', 'RL', 'RJ', 'RG', 'E'] as const) plan[k] = { ...plan[k], on: false }; plan.B = { ...defaultPlan().B };
    const b = buildServices(this.net, this.phase, plan).find(o => o.id === 'B+'); if (!b) return false;
    const p = b.legs[0], call = b.calls.findIndex(c => c.s + TRAM_LEN / 2 > s + 60); if (call < 1 || this.trams.some(o => Math.abs(this.along(p, o) - s) < 150) || p.zones.some(z => z.s0 < s + .5 && z.s1 > s - TRAM_LEN && this.zone[z.id][1 - z.side].size)) return false;
    const start = this.time + runTime(p, s, b.calls[call].s + TRAM_LEN / 2) + 27 - b.dep[call], svc = { ...b, t: [start] }, t = this.make(svc, 0);   // on time at the next stop
    this.releaseAll(t); Object.assign(t, { call, s, v: p.vAt(s), state: 'run', side: svc.calls[call].side }); this.grabUnder(t); this.trams.push(t); return true;
  }
  private assign(t: Tram, svc: ServiceDef, k: number) {
    const c = svc.calls[0]; if (t.state === 'idle') this.turn(t, c); else t.s = c.s + 16;
    Object.assign(t, { svc, k, line: svc.line, call: 0, state: 'dwell', stopT: 0, next: null, side: c.side, idleAt: '' });
    t.sched = svc.dep.map(d => svc.t[k] + d); this.grabUnder(t);
  }
  /** Driver changes ends: same place, opposite running direction. */
  /** A tram that will change direction at a platform claims the track it leaves on against trams that follow it in on its own track (green behind a red tram turning
   *  at the station), from when it sets off towards that platform: they wait outside instead of standing nose to nose with it once it has turned. All or nothing,
   *  and only once nobody is left in front of it: a tram further ahead has to get through first. */
  private reserveTurn(t: Tram, c: Call) {
    const s = c.s + 16, zs = c.path.zones.filter(z => z.s1 > s - TRAM_LEN && z.s0 < s + 200 && t.path.shared.some(h => h.q.id === z.q));
    // not before it is on the track they share, or one of them could still slip in ahead of it where the lines join
    if (t.state === 'run' && zs.some(z => { const l = t.path.shared.filter(h => h.q.id === z.q); return !l.some(h => t.s >= h.s0 && h.s1 >= Math.max(...l.map(o => o.s1)) - .5); })) return false;
    if (zs.length && t.state === 'run' && this.trams.some(o => { if (o === t) return false; const f = this.along(t.path, o); return f > t.s && f - TRAM_LEN < this.stopTarget(t, c); })) return false;
    if (!zs.every(z => this.has(t, z) || this.clear(t, z))) return false; for (const z of zs) this.take(t, z); return true;
  }
  private turning(o: Tram) { const c = o.state === 'run' || o.state === 'dwell' ? o.svc.calls[o.call] : undefined; return !!c && c.leg > this.legOf(o); }
  private turn(t: Tram, c: Call) {
    const keep = c.path.zones.filter(z => this.has(t, z));
    this.releaseAll(t); t.path = c.path; t.s = c.s + 16; t.side = c.side; t.flips++; for (const z of keep) this.take(t, z);
    for (const r of t.riders) { r.u = TRAM_LEN - r.u; r.l = -r.l; for (const w of r.way) { w[0] = TRAM_LEN - w[0]; w[1] = -w[1]; } }
    t.queue.reverse(); t.gate.reverse(); this.grabUnder(t);
  }

  // ---------------------------------------------------------------- track safety
  private releaseAll(t: Tram) { for (const h of t.held) this.zone[h >> 1][h & 1].delete(t); t.held.clear(); }
  private grabUnder(t: Tram) { for (const z of t.path.zones) if (z.s0 < t.s + .5 && z.s1 > t.s - TRAM_LEN) this.take(t, z); }
  private take(t: Tram, z: ZoneRef) { this.zone[z.id][z.side].add(t); t.held.add(z.id * 2 + z.side); }
  private has(t: Tram, z: ZoneRef) { return t.held.has(z.id * 2 + z.side); }
  /** Distance the front may travel before it has to stop for a conflict zone. */
  private zoneLimit(t: Tram, horizon: number) {
    const zs = t.path.zones; let limit = 1e9;
    for (const z of zs) if (z.s1 < t.s - TRAM_LEN - 1 && this.has(t, z)) { this.zone[z.id][z.side].delete(t); t.held.delete(z.id * 2 + z.side); }
    const first = zs.find(z => !this.has(t, z) && z.s1 > t.s - TRAM_LEN && z.s0 > t.s - .5 && z.s0 < t.s + horizon);
    if (!first) return limit;
    // take this zone together with any that follow so closely that the tram could not stand clear between them
    let reach = first.s1 + TRAM_LEN + 6; const group: typeof zs = [];
    for (const z of zs) if (z.s1 > t.s - TRAM_LEN && z.s0 >= first.s0 - .01 && z.s0 < reach) { group.push(z); reach = Math.max(reach, z.s1 + TRAM_LEN + 6); }
    const free = group.every(z => this.has(t, z) || this.clear(t, z)) &&
      !this.trams.some(o => { if (o === t || o.v >= .5 && !o.blocked && !this.turning(o)) return false; const f = this.along(t.path, o); return f - TRAM_LEN < reach && f - TRAM_LEN > t.s; });   // slow, or about to come back towards us
    if (free) for (const z of group) this.take(t, z);
    else limit = first.s0 - t.s - 2;
    return limit;
  }
  /** Front of another tram measured along path p, also where it runs on another line sharing the track; -1 if it is elsewhere. */
  private along(p: Path, o: Tram) { if (o.path === p) return o.s; for (const h of p.shared) if (h.q === o.path) { const a = o.s - h.t0; if (a >= 0 && a - TRAM_LEN <= h.s1 - h.s0) return h.s0 + a; } return -1e9; }
  private clear(t: Tram, z: ZoneRef) { for (const o of this.zone[z.id][1 - z.side]) if (o !== t) return false; return true; }
  /** Where a line ends on one track: wait outside until the tram at the platform has left. */
  private terminusLimit(t: Tram, toStop: number) {
    const e = t.path.length, hold = t.path.stops[t.path.stops.length - 1].stop === 'stas' ? 150 : 92; if (toStop > 260 || t.s + toStop < e - 60) return 1e9;
    if (t.s > e - hold + 4) { // already past that point: keep clear of a tram that has just changed direction at the platform
      const f = t.path.beside(t.s, 0, { x: 0, y: 0, z: 0 }); let lim = 1e9; for (const o of this.trams) if (o !== t && o.path !== t.path) for (let u = 0; u <= 32; u += 8) { o.path.at(o.s - u, tmpA); const dx = tmpA.x - f.x, dz = tmpA.z - f.z, d = dx * f.hx + dz * f.hz; if (d > 0 && d < 110 && this.lateral(t.path, Math.min(e, t.s + d), tmpA) < 2.6) lim = Math.min(lim, d - 4); } return lim; }
    const c = this.lastOf(t); const q = t.path.beside(c, 0, { x: 0, y: 0, z: 0 });
    // a tram at the other platform of the same terminus is not in the way, even where its track curves across the line of ours
    const end = t.path.stops[t.path.stops.length - 1], other = (p: Path) => [p.stops[0], p.stops[p.stops.length - 1]].some(x => x.stop === end.stop && x.pf !== end.pf);
    for (const o of this.trams) if (o !== t && (o.path === t.path || !other(o.path))) for (const u of [0, 16, 32]) { o.path.at(o.s - u, tmpA); if (Math.hypot(tmpA.x - q.x, tmpA.z - q.z) < 70 && this.lateral(t.path, c, tmpA) < 2.6) return e - hold - t.s; }
    return 1e9;
  }
  /** Distance to the rear of the tram ahead, also when it runs on another line sharing the track. */
  private ahead(t: Tram, range: number) {
    let best = 1e9;
    for (const o of this.trams) {
      if (o === t) continue;
      if (o.path === t.path) { const d = o.s - TRAM_LEN - t.s; if (d > -TRAM_LEN && d < best) best = d; continue; }
      for (const h of t.path.shared) if (h.q === o.path) {
        const a = o.s - h.t0; if (a < 0 || a - TRAM_LEN > h.s1 - h.s0) continue;
        const d = h.s0 + a - TRAM_LEN - t.s; if (d > -TRAM_LEN && d < best) best = d;
      }
    }
    return best < range ? best - 4 - FIT.over : 1e9;
  }

  // ---------------------------------------------------------------- trams
  private moveTram(t: Tram, dt: number) {
    const v0 = t.v;
    if (t.state === 'run') {
      const c = t.svc.calls[t.call], target = this.stopTarget(t, c), toStop = target - t.s; if (c.leg > this.legOf(t)) this.reserveTurn(t, c);
      const hz = Math.min(t.v * t.v / (2 * BRK) + 25, toStop + 1);
      const zl = this.zoneLimit(t, hz), al = this.ahead(t, t.v * t.v / (2 * BRK) + 60);
      const tl = this.terminusLimit(t, toStop), free = Math.max(0, Math.min(toStop, zl, al, tl)); t.blocked = free === toStop ? '' : Math.min(zl, tl) < al ? 'signal' : 'tram';
      const cap = Math.min(t.path.vAt(t.s), Math.sqrt(2 * BRK * free) + .02, free / dt);
      t.v = Math.min(t.v + ACC * dt, Math.max(cap, 0)); t.s += t.v * dt;
      if (toStop < .06 || target - t.s < .04) { t.s = target; t.v = 0; this.arrive(t); }
    } else if (t.state === 'dwell') this.dwell(t, dt);
    else {
      t.stopT += dt; t.doors = Math.max(0, t.doors - dt / 1.6);
      if (t.next && t.stopT > 8 && t.doors === 0) this.assign(t, t.next.svc, t.next.k);
      else if (!t.next && t.stopT > 60 && (!this.wantedSoon(t.idleAt) || t.stopT > 75 && this.trams.some(o => o !== t && o.state === 'run' && o.svc.to === t.idleAt && o.v < .5 && o.path.length - o.s < 170))) t.fade -= dt / 3;   // surplus tram goes to the depot
    }
    t.acc = (t.v - v0) / dt;
  }
  private stopTarget(t: Tram, c: Call) { return (c.leg > this.legOf(t) ? this.lastOf(t) : c.s) + TRAM_LEN / 2; }
  private legOf(t: Tram) { return t.svc.legs.indexOf(t.path); }
  private lastOf(t: Tram) { return t.path.stops[t.path.stops.length - 1].s; }
  private wantedSoon(term: string) {
    for (const s of this.services) if (s.from === term) if (s.t[this.due.get(s.id)!] < this.time + 420) return true; return false;
  }
  private arrive(t: Tram) {
    const c = t.svc.calls[t.call]; t.state = 'dwell'; t.stopT = 0; t.gate = [0, 0, 0, 0]; t.queue = [[], [], [], []];
    t.side = c.leg > this.legOf(t) ? t.path.stops[t.path.stops.length - 1].side : c.side;
    for (const r of t.riders) if (r.state === RS.Riding && r.legs[r.leg].to === c.stop) {
      let d = 0; for (let i = 1; i < 4; i++) if (Math.abs(doorU(t.side, i) - r.u) < Math.abs(doorU(t.side, d) - r.u)) d = i;
      r.door = d; r.state = RS.Alighting; r.released = false; r.way = [[r.u, r.l * .2], [doorU(t.side, d), t.side * .35]]; t.queue[d].push(r);
    }
    for (const q of t.queue) q.sort((a, b) => Math.abs(a.u - doorU(t.side, a.door)) - Math.abs(b.u - doorU(t.side, b.door)));
  }
  remaining(t: Tram) { return t.svc.calls.slice(t.call + 1).map(c => c.stop); }
  private takes(t: Tram, r: Rider) { return t.call < t.svc.calls.length - 1 && t.svc.calls.some((c, i) => i > t.call && c.stop === r.legs[r.leg].to); }
  private dwell(t: Tram, dt: number) {
    t.stopT += dt; const c = t.svc.calls[t.call], end = t.call === t.svc.calls.length - 1, leave = t.sched[t.call];
    const pf = c.pf, open = t.doors >= 1;
    const late = this.time >= leave - 2, terminal = t.call === 0 && t.stopT < 1e9;
    let busy = t.queue.some(q => q.length > 0) || t.riders.some(r => r.state === RS.Boarding || r.state === RS.Alighting);
    if (open && !end && !(late && t.stopT > 45)) for (const r of this.riders) {
      if (r.state !== RS.Waiting || r.legs[r.leg].pf !== pf || !t.free.size || !this.takes(t, r)) continue;
      this.board(t, r); busy = true;
    }
    // one person per door at a time; those getting off go first
    for (let d = 0; d < 4; d++) {
      t.gate[d] -= dt; const q = t.queue[d]; if (!open || !q.length || t.gate[d] > 0) continue;
      let i = q.findIndex(r => r.state === RS.Alighting); if (i < 0) i = 0; const r = q[i], out = r.state === RS.Alighting;
      if (out ? r.way.length > 1 || Math.hypot(r.u - doorU(t.side, d), r.l - t.side * .35) > .5 : r.way.length > 0) {
        if (out || this.riders.length && r.way.length > 1) { if (t.stopT < 90) continue; } else continue;
      }
      if (!out && t.riders.some(o => o.state === RS.Alighting && o.door === d && !o.released)) continue;
      q.splice(i, 1); r.released = true; t.gate[d] = .85;
      if (out) r.way = [[doorU(t.side, d), t.side * (HALF_W + .9)]];
      else { const p = this.placeOf(t, r.place); r.way = [[doorU(t.side, d), t.side * (HALF_W + .15)], [doorU(t.side, d), t.side * .4], [p[0], p[1] * .15], [p[0], p[1]]]; }
    }
    const wantOpen = end ? t.stopT < 5 || busy : t.stopT < 9 || busy || this.time < leave - 4;
    if (wantOpen || t.riders.some(r => (r.state === RS.Boarding || r.state === RS.Alighting) && Math.abs(r.l) > .9)) t.doors = Math.min(1, t.doors + dt / 1.4);
    else t.doors = Math.max(0, t.doors - dt / 1.6);
    if (t.doors > 0 || t.stopT < 6 || busy) return;
    if (end) { t.state = 'idle'; t.stopT = 0; t.idleAt = t.svc.to; return; }
    if (c.leg > this.legOf(t)) { if (this.reserveTurn(t, c)) this.turn(t, c); return; }
    if (this.time < leave || this.hold) return;
    this.departures.push({ tram: t.id, pf, stop: c.stop, line: t.line, t: this.time }); if (this.departures.length > 4000) this.departures.splice(0, 1000);
    t.call++; t.state = 'run'; void terminal;
  }
  /** The visitor has chosen another tram model: everyone on board gets a place in the new one, and those on their way in or out go by its doors. If it is too small, the last ones are left out. */
  refit() {
    for (const t of this.trams) {
      t.free = new Set(PLACES.keys()); for (const r of t.riders.slice()) {
        let best = -1, bd = 1e9; for (const i of t.free) { const p = this.placeOf(t, i), k = Math.abs(p[0] - r.u) + Math.abs(p[1] - r.l) * .3 + (r.kind && p[2] ? 50 : 0); if (k < bd) { bd = k; best = i; } }
        if (best < 0) { t.riders.splice(t.riders.indexOf(r), 1); for (const q of t.queue) if (q.includes(r)) q.splice(q.indexOf(r), 1); r.tram = null; r.place = -1; r.state = RS.Gone; continue; }
        t.free.delete(best); r.place = best; const p = this.placeOf(t, best), at = doorU(t.side, r.door), out = Math.abs(r.l) > 1.1;
        if (r.state === RS.Riding) { r.u = p[0]; r.l = p[1]; }
        else if (r.state === RS.Alighting) { if (!out) { r.u = p[0]; r.l = p[1]; } r.way = r.released ? [...out ? [] : [[at, t.side * .35] as [number, number]], [at, t.side * (HALF_W + .9)]] : [[r.u, r.l * .2], [at, t.side * .35]]; }
        else if (r.released) r.way = out ? [[at, t.side * (HALF_W + .15)], [at, t.side * .4], [p[0], p[1] * .15], [p[0], p[1]]] : [[p[0], p[1] * .15], [p[0], p[1]]];
      }
    }
  }
  private placeOf(t: Tram, i: number): [number, number, number, number] {
    const p = PLACES[i]; return t.flips % 2 ? [TRAM_LEN - p[0], -p[1], p[2], -p[3]] : [...p];
  }
  private board(t: Tram, r: Rider) {
    const c = t.svc.calls[t.call], pf = this.net.platforms[r.legs[r.leg].pf];
    const h0 = pf.path.beside(pf.s, 0, { x: 0, y: 0, z: 0 }), h1 = t.path.beside(t.s - 16, 0, { x: 0, y: 0, z: 0 }), same = h0.hx * h1.hx + h0.hz * h1.hz > 0, u = 16 - (same ? r.pu : -r.pu); let d = 0;
    // nearest door, with a nudge away from long queues
    let bc = 1e9; for (let i = 0; i < 4; i++) { const k = Math.abs(doorU(c.side, i) - u) + t.queue[i].length * 1.1; if (k < bc) { bc = k; d = i; } }
    let best = -1, bd = 1e9; for (const i of t.free) { const p = this.placeOf(t, i), k = Math.abs(p[0] - doorU(c.side, d)) + (p[2] ? 0 : 3) + (r.kind && p[2] ? 50 : 0) + ((r.seed * 97 + i * 31) % 7) * .5; if (k < bd) { bd = k; best = i; } }
    t.free.delete(best); r.place = best; r.tram = t; r.state = RS.Boarding; r.released = false; r.door = d; r.u = u; r.l = c.side * (HALF_W + r.pl);
    // walk from where the rider stands: the tram does not always stop in the middle of the platform
    for (let i = 0; i < 4; i++) { const o = local(t.path, t.s, r.u, 0, scratch), x = r.x - o.x, z = r.z - o.z; r.u -= x * o.hx + z * o.hz; r.l = z * o.hx - x * o.hz; }
    const n = t.queue[d].filter(o => o.state === RS.Boarding).length, sgn = n % 2 ? 1 : -1;
    r.way = [[doorU(c.side, d) + sgn * (.95 + .32 * Math.floor(n / 2)), c.side * (HALF_W + .55 + .16 * (n % 3))]]; t.queue[d].push(r); t.riders.push(r); this.counts.boarded++;
  }

  // ---------------------------------------------------------------- riders
  private demand(dt: number) {
    const h = (this.time / 3600) % 24; if (!this.phase || h < 5.2 || h > 23.4) return;
    const rate = [0, 700, 1000, 1600, 1900][this.phase] * (.16 + bell(h, 7.6, 1.1) + .95 * bell(h, 15.8, 1.3) + .42 * bell(h, 12, 3) + .22 * bell(h, 19, 2.2)) * (this.matchDay && h > 16.3 && h < 22 ? 2.2 : 1);
    if (this.trainsRun) { this.oslo += [0, 0, 190, 300, 310][this.phase] * OUT(h) * dt / 3600; while (this.oslo > 1) { this.oslo--; this.spawnOslo(h); } }
    this.acc += rate * dt / 3600; while (this.acc > 1) { this.acc--; this.spawn(h); }
  }
  private pick(w: (s: string) => number) { let t = 0; for (const s of this.stopIds) t += w(s); t *= this.rnd(); for (const s of this.stopIds) { t -= w(s); if (t <= 0) return s; } return this.stopIds[0]; }
  private spawn(h: number) {
    const am = 1 / (1 + Math.exp((h - 11.5) * 1.1)), before = this.matchDay ? 34 * bell(h, 17.5, .85) : 0, after = this.matchDay ? 52 * bell(h, 20.2, .6) : 0;   // match-day crowds to and from Schjongslunden
    const o = this.pick(s => HOME[s] * am + WORK[s] * (1 - am) + (s === 'schj' ? after : 0));
    let d = o; for (let i = 0; i < 8 && d === o; i++) d = this.pick(s => WORK[s] * am + HOME[s] * (1 - am) + (s === 'schj' ? before : 0));
    const legs = d === o ? null : this.route(o, d); if (!legs) return;
    const pf = this.net.platforms[legs[0].pf], seed = this.rnd(), k = this.rnd();
    const r: Rider = { id: this.nextRider++, state: RS.Arriving, kind: k < .035 ? 1 : k < .05 ? 2 : k < .085 ? 3 : 0, seed, speed: 1.15 + this.rnd() * .55, legs, leg: 0, origin: o, dest: d, tram: null, place: -1, door: 0, u: 0, l: 0, way: [],
      line: [], li: 0, ld: 0, pu: 0, pl: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, walk: 0, sit: 0, phase: seed * 6, waited: 0, released: false };
    this.spot(r); r.line = this.toPlatform(pf, r, this.approach(pf)); [r.x, r.y, r.z] = r.line[0]; this.riders.push(r);
  }
  get trainsRun() { return !!this.rail && this.phase >= 2; }
  private oslo = 0;
  private person(o: string, d: string, legs: Leg[]): Rider { const seed = this.rnd(), k = this.rnd(); return { id: this.nextRider++, state: RS.Arriving, kind: k < .02 ? 1 : k < .03 ? 2 : k < .05 ? 3 : 0, seed, speed: 1.2 + this.rnd() * .5, legs, leg: 0, origin: o, dest: d, tram: null, place: -1, door: 0, u: 0, l: 0, way: [], line: [], li: 0, ld: 0, pu: 0, pl: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, walk: 0, sit: 0, phase: seed * 6, waited: 0, released: false }; }
  /** Commuters to Oslo set off so that the tram brings them to the station shortly before a train leaves. */
  private spawnOslo(h: number) {
    const am = 1 / (1 + Math.exp((h - 11.5) * 1.1)), o = this.pick(s => HOME[s] * am + WORK[s] * (1 - am)), legs = o === 'stas' ? [] : this.route(o, 'stas'); if (!legs) return;
    const est = this.time + 330 + legs.reduce((a, l) => a + this.rideTime(l) + 200, 0), k = this.rail!.nextDep(est + 150), slack = this.rail!.dep(k) - est; if (slack > 840 && this.rnd() < .85) return;
    const r = this.person(o, 'oslo', legs); this.riders.push(r);
    if (!legs.length) { const w = this.trainWays(), a = w[Math.floor(this.rnd() * w.length)]; r.state = RS.TrainWalk; r.line = [...a, ...this.toTrain(r, a[a.length - 1])]; } else { const pf = this.net.platforms[legs[0].pf]; this.spot(r); r.line = this.toPlatform(pf, r, this.approach(pf)); } [r.x, r.y, r.z] = r.line[0];
  }
  private rideTime(l: Leg) { let n = 1500; for (const s of this.services) for (let i = 0; i < s.calls.length; i++) if (s.calls[i].pf === l.pf) { const j = s.calls.findIndex((c, x) => x > i && c.stop === l.to); if (j > 0) n = Math.min(n, s.dep[j] - s.dep[i]); } return n; }
  /** Station interchange: the train stands at the island platform south of it, which is reached from below: by the underpass from the tram platforms and the hillside, and by the hall under the tracks from the town. */
  private rp(u: number, l: number, y: number) { const o = this.rail!.at(u, -l, { x: 0, y: 0, z: 0 }); return [o.x, o.y + y, o.z]; }
  /** Down from the southern tram platform into the underpass. */
  private down(): number[][] { return [this.rp(207.5, 4.1, .1), this.rp(221, 4.1, .06), this.rp(220.4, 3.15, .06), this.rp(209, 3.15, -4.35)]; }
  /** From the underpass up onto the island platform, clear of the stair head. */
  private up(): number[][] { return [this.rp(209, -ISLAND_L, -4.35), this.rp(207.5, -ISLAND_L, -4.35), this.rp(196.6, -ISLAND_L, PLAT_Y), this.rp(194.5, -3.9, PLAT_Y)]; }
  /** From the street end of today's platform down into the hall, under the tracks and up onto the island platform. */
  private hall(): number[][] { return [this.rp(39.5, 3, .05), this.rp(31.5, 5.6, .05), this.rp(18.5, 5.6, -5), this.rp(16.5, 5.6, -5), this.rp(16.5, -ISLAND_L, -5), this.rp(103, -ISLAND_L, -5), this.rp(101.5, -ISLAND_L, -4.6), this.rp(87.6, -ISLAND_L, PLAT_Y), this.rp(86, -3.9, PLAT_Y)]; }
  /** How far from the track people walk along the island platform: close to the edge line where the footbridge stairs stand. */
  private aisle(u: number) { return u > 212 ? 2.75 : 3.9; }
  /** Along the island platform from one place to another, following its curve. */
  private stroll(a: number, b: number): number[][] { const n = Math.ceil(Math.abs(b - a) / 12), o: number[][] = []; for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; o.push(this.rp(u, -this.aisle(u), PLAT_Y)); } return o; }
  private crossing(): number[][] { return [this.rp(202.3, 3.5, .14), this.rp(202.3, 10.9, -.12)]; }
  private northSide(p: number[]) { const a = this.net.platforms.stas1, b = this.net.platforms.stas2, d = (pf: Platform) => { const q = pf.path.at(pf.s, { x: 0, y: 0, z: 0 }); return Math.hypot(q.x - p[0], q.z - p[2]); }; return d(a) < d(b); }
  /** From wherever the walk has reached, onto the island platform to a waiting spot. */
  private toTrain(r: Rider, from: number[]) { const s = FRONT - TRAIN_LEN + 4 + this.rnd() * (TRAIN_LEN - 8), w = 1.05 + this.rnd() * (s > 212 ? .25 : 1.5); r.pu = s; r.pl = w;
    const east = this.rp(40, 1.95, .05), pf = this.net.platforms.stas2, q = pf.path.at(pf.s, { x: 0, y: 0, z: 0 }), spot = this.rp(s, -1.6 - w, PLAT_Y), d = (p: number[]) => Math.hypot(p[0] - from[0], p[2] - from[2]);
    if (d(this.mouth()) < 1) return [...this.up(), ...this.stroll(194.5, s), spot];   // from the hillside, already in the underpass
    if (d(east) < d([q.x, 0, q.z])) return [...this.hall(), ...this.stroll(86, s), spot];   // nearer the street end
    return [...(this.northSide(from) ? [this.onPlatform(this.net.platforms.stas1, -16.5, HALF_W + 1.6), ...this.crossing().reverse()] : [this.onPlatform(pf, 16.5, HALF_W + 1.6)]), ...this.down(), ...this.up(), ...this.stroll(194.5, s), spot]; }
  /** People off the train from Oslo: some live nearby, most walk over to a tram. */
  private meetTrain() {
    const R = this.rail!, k = R.nextArr(this.time - 60), t = R.train(k, this.time), h = (this.time / 3600) % 24;
    if (t && t.state === 'stand' && t.doors > .95 && this.met < k) { this.met = k; const n = Math.round([0, 0, 95, 150, 155][this.phase] * BACK(h)); for (let i = 0; i < n; i++) this.trainOut.push({ t: this.time + 1 + Math.floor(i / TRAIN_DOORS.length) * 1.3 + this.rnd(), k, door: i % TRAIN_DOORS.length }); for (const r of this.riders) if (r.back && r.tid === k) this.offTrain(r, t, Math.floor(this.rnd() * TRAIN_DOORS.length)); }
    if (this.trainOut.length) { const now = this.trainOut.filter(o => o.t <= this.time); this.trainOut = this.trainOut.filter(o => o.t > this.time); const am = 1 / (1 + Math.exp((h - 11.5) * 1.1)); for (const o of now) { const v = R.train(o.k, this.time); if (!v || v.state !== 'stand') continue; const d = this.pick(s => (HOME[s] * (1 - am) + WORK[s] * am) * (s === 'stas' ? 1.6 : 1)), legs = d === 'stas' ? [] : this.route('stas', d); if (!legs) continue; const r = this.person('oslo', d, legs); this.riders.push(r); this.offTrain(r, v, o.door); } }
  }
  private offTrain(r: Rider, t: Train, door: number) {
    const P = (u: number, l: number, y = PLAT_Y) => { const o = this.rail!.at(u, -l, { x: 0, y: 0, z: 0 }); return [o.x, o.y + y, o.z]; }, u = t.s - TRAIN_DOORS[door], out = [P(u, -.4, .8), P(u, -2.35), P(u, -this.aisle(u))], below = [...out, ...this.stroll(u, 194.5), ...this.up().reverse()], west = [...below, ...this.down().reverse()], north = this.crossing(); r.back = false; r.tid = undefined; r.li = 0; r.ld = 0; r.sit = 0; this.counts.fromTrain++;
    if (r.legs.length) { const pf = this.net.platforms[r.legs[0].pf]; this.spot(r); r.state = RS.Arriving; r.line = this.toPlatform(pf, r, pf.id === 'stas1' ? [...west, ...north] : west); } else { r.state = RS.Leaving; const ways = this.trainWays(), a = r.tail ?? ways[Math.floor(this.rnd() * ways.length)].slice().reverse(), m = this.mouth();
      r.line = r.tail ? [...out, ...this.stroll(u, 86), ...this.hall().reverse(), ...a] : a.length && Math.hypot(a[0][0] - m[0], a[0][2] - m[2]) < 1 ? [...below, ...a] : [...west, ...north, ...a]; } [r.x, r.y, r.z] = r.line[0];
  }
  private trainSeat(r: Rider, car: number) { const c = car % SET, row = SEAT_U.filter(u => c > 0 && c < SET - 1 || (c ? CAR - u : u) > 5); r.u = car * CAR + row[Math.floor(this.rnd() * row.length)]; r.l = SEAT_L[Math.floor(this.rnd() * 4)]; }
  private atTrain(r: Rider, dt: number) {
    const R = this.rail; if (!R) { r.state = RS.Gone; return; }
    if (r.state === RS.TrainWait) { r.waited += dt; r.walk = 0; const v = R.train(R.nextDep(this.time), this.time), o = R.at(r.pu, 0, { x: 0, y: 0, z: 0 }), dx = o.x - r.x, dz = o.z - r.z, L = Math.hypot(dx, dz) || 1; this.face(r, dx / L, dz / L, dt * .4);
      if (v && v.state === 'stand' && v.doors >= 1 && this.time < v.dep - 34 && this.time > v.arr + 28 + r.seed * 25) { let d = 0; TRAIN_DOORS.forEach((u, i) => { if (Math.abs(v.s - u - r.pu) < Math.abs(v.s - TRAIN_DOORS[d] - r.pu)) d = i; }); const P = (l: number, y: number) => { const q = R.at(v.s - TRAIN_DOORS[d], -l, { x: 0, y: 0, z: 0 }); return [q.x, q.y + y, q.z]; }; r.door = d; r.tid = v.id; r.li = 0; r.ld = 0; r.line = [[r.x, r.y, r.z], P(-2.3, PLAT_Y), P(-.5, .8)]; r.state = RS.TrainBoard; } return; }
    const v = R.train(r.tid!, this.time); if (!v) { if (r.back && this.time < R.arr(r.tid!)) { const o = R.inN > 1 ? R.atIn(R.inLen, 0, { x: 0, y: 0, z: 0 }) : R.at(R.tunnel, -2, { x: 0, y: 0, z: 0 }); [r.x, r.y, r.z] = [o.x, o.y, o.z]; } else r.state = RS.Gone; return; }
    const s = v.s - r.u, o = R.pos(v, s, r.l, { x: 0, y: 0, z: 0 }); r.x = o.x; r.y = o.y + .8; r.z = o.z; const f = r.u % CAR < CAR / 2 ? 1 : -1; r.hx = o.hx * f; r.hz = o.hz * f; r.sit = 1; r.walk = 0;
  }
  /** The traveller of the commute tool. */
  travel(o: { origin: string; dest: string; legs: Leg[]; home: number[][]; tail: number[][]; start: number; train?: number }): Rider {
    const r = this.person(o.origin, o.dest, o.legs); Object.assign(r, { mine: true, kind: 0, speed: 1.42, start: o.start, tail: o.tail }); this.riders.push(r);
    if (o.origin === 'oslo') { Object.assign(r, { state: RS.TrainRide, back: true, tid: o.train, }); this.trainSeat(r, 1); this.atTrain(r, 0); }
    else if (!o.legs.length && o.dest === 'oslo') { r.state = RS.TrainWalk; r.line = [...o.home, ...this.toTrain(r, o.home[o.home.length - 1])]; }
    else if (!o.legs.length) { r.state = RS.Leaving; r.line = [...o.home, ...o.tail]; }
    else { const pf = this.net.platforms[o.legs[0].pf]; this.spot(r); r.line = this.toPlatform(pf, r, o.home); }
    if (r.line.length) [r.x, r.y, r.z] = r.line[0]; return r;
  }
  private spot(r: Rider) { r.pu = (this.rnd() - .5) * 27; r.pl = .75 + this.rnd() * 1.35; }
  /** Sideways offset from Ringeriksbanen (positive = south of it), or null away from the station. */
  private railLat(x: number, z: number) { const R = this.rail!, a = { x: 0, y: 0, z: 0 }, c = { x: 0, y: 0, z: 0 }; let best: number | null = null; for (let s = 60; s < 360; s += 1) { R.at(s, 0, a); R.at(s + 1, 0, c); const hx = c.x - a.x, hz = c.z - a.z, L = Math.hypot(hx, hz) || 1, dx = x - a.x, dz = z - a.z; if (Math.abs((dx * hx + dz * hz) / L) > .5) continue; const l = (dx * hz - dz * hx) / L; if (best === null || Math.abs(l) < Math.abs(best)) best = l; } return best; }
  private ways: Record<string, number[][][]> | null = null;
  /** Walks to the station's tram platforms: from the north as mapped; from the south through the underpass, up the stairs onto the southern platform. */
  private stationWays() {
    if (this.ways) return this.ways; const s1 = this.net.platforms.stas1, s2 = this.net.platforms.stas2, pts = (f: number[]) => { const o: number[][] = []; for (let i = 0; i < f.length; i += 3) o.push([f[i], f[i + 1], f[i + 2]]); return o; };
    const lat = (p: number[]) => this.railLat(p[0], p[2]) ?? 0, top = this.onPlatform(s2, 4, 2.65), m = this.mouth();
    // from the south a walk is followed as mapped all the way to the mouth of the underpass; the ones that never come by it are left out
    const near = (p: number[][]) => p.reduce((b, q, i) => Math.hypot(q[0] - m[0], q[2] - m[2]) < Math.hypot(p[b][0] - m[0], p[b][2] - m[2]) ? i : b, 0);
    const north = s1.approaches.map(pts).filter(p => lat(p[0]) < -8), hill = [...s1.approaches, ...s2.approaches].map(pts).filter(p => { const q = p[near(p)]; return lat(p[0]) > 8 && Math.hypot(q[0] - m[0], q[2] - m[2]) < 5; }).map(p => [...p.slice(0, near(p) + 1), m]);
    const stairs = [this.rp(209, 3.15, -4.35), this.rp(220, 3.15, 0)].map((q, i) => i ? [q[0], top[1], q[2]] : q), south = hill.map(p => [...p, ...stairs]);
    const across = [this.onPlatform(s2, 16.5, HALF_W + 1.6), ...this.crossing()];
    return this.ways = { stas1: [...north, ...south.map(p => [...p, ...across])], stas2: [...north, ...south], train: [...north, ...hill] };
  }
  /** The mouth of the underpass at the foot of the hillside. */
  private mouth() { return this.rp(209, -20.2, -4.35); }
  /** Walks to the train itself: to the northern tram platform, or to the mouth of the underpass. */
  private trainWays() { return this.stationWays().train; }
  private approach(pf: Platform): number[][] {
    if (this.rail && (pf.id === 'stas1' || pf.id === 'stas2')) { const w = this.stationWays()[pf.id]; if (w.length) return w[Math.floor(this.rnd() * w.length)]; }
    const a = pf.approaches; if (!a.length) { const q = pf.path.beside(pf.s - 17, pf.side * 3.2, { x: 0, y: 0, z: 0 }); return [[q.x + q.hx * -30, q.y, q.z + q.hz * -30], [q.x, q.y, q.z]]; }
    const f = a[Math.floor(this.rnd() * a.length)], o: number[][] = []; for (let i = 0; i < f.length; i += 3) o.push([f[i], f[i + 1], f[i + 2]]); return o;
  }
  private onPlatform(pf: Platform, pu: number, lat: number) { const q = pf.path.beside(pf.s + pu, pf.side * lat, { x: 0, y: 0, z: 0 }); return [q.x, q.y + PLAT_H, q.z]; }
  /** Door of a building -> streets -> the nearer end of the platform -> waiting spot */
  private toPlatform(pf: Platform, r: Rider, a: number[][]) {
    const l = a[a.length - 1], e = [-17.5, 17.5].map(u => this.onPlatform(pf, u, HALF_W + 1.6)), i = Math.hypot(e[0][0] - l[0], e[0][2] - l[2]) < Math.hypot(e[1][0] - l[0], e[1][2] - l[2]) ? 0 : 1;
    return [...a, e[i], this.onPlatform(pf, r.pu, HALF_W + r.pl)];
  }
  /** Fewest-stops route: direct if a line serves both stops, otherwise one change. */
  private route(o: string, d: string): Leg[] | null {
    const key = o + d; if (this.routes.has(key)) return this.routes.get(key)!;
    const direct = (a: string, b: string) => {
      let best: Leg | null = null, n = 1e9;
      for (const s of this.services) for (let i = 0; i < s.calls.length - 1; i++) if (s.calls[i].stop === a) { const j = s.calls.findIndex((c, x) => x > i && c.stop === b); if (j > 0 && s.dep[j] - s.dep[i] < n) { n = s.dep[j] - s.dep[i]; best = { from: a, pf: s.calls[i].pf, to: b }; } }
      return { best, n };
    };
    let { best, n } = direct(o, d), r: Leg[] | null = best && [best];
    for (const x of ['sent', 'honen', 'univ', 'raad', 'stas', 'hvals']) if (x !== o && x !== d) { const a = direct(o, x), b = direct(x, d); if (a.best && b.best && a.n + b.n + 420 < n) { n = a.n + b.n + 420; r = [a.best, b.best]; } }
    this.routes.set(key, r); return r;
  }
  private face(r: Rider, hx: number, hz: number, dt: number) {
    const k = Math.min(1, dt * 6); r.hx += (hx - r.hx) * k; r.hz += (hz - r.hz) * k; const l = Math.hypot(r.hx, r.hz); if (l > .01) { r.hx /= l; r.hz /= l; } else { r.hx = hx; r.hz = hz; }
  }
  private moveRider(r: Rider, dt: number) {
    if (r.start && this.time < r.start) { r.walk = 0; if (!r.back) return; } if (r.state === RS.TrainWait || r.state === RS.TrainRide) { this.atTrain(r, dt); return; }
    if (r.state === RS.Arriving || r.state === RS.Leaving || r.state === RS.TrainWalk || r.state === RS.TrainBoard) {
      let m = r.speed * dt; r.walk = 1; r.sit = 0; r.phase += r.speed * dt * 4.2;
      while (m > 0 && r.li < r.line.length - 1) {
        const a = r.line[r.li], b = r.line[r.li + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || .001;
        if (r.ld + m < L) { r.ld += m; m = 0; } else { m -= L - r.ld; r.ld = 0; r.li++; continue; }
        const f = r.ld / L; r.x = a[0] + (b[0] - a[0]) * f; r.y = a[1] + (b[1] - a[1]) * f; r.z = a[2] + (b[2] - a[2]) * f; this.face(r, (b[0] - a[0]) / L, (b[2] - a[2]) / L, dt);
      }
      if (r.li >= r.line.length - 1) {
        const e = r.line[r.line.length - 1]; r.x = e[0]; r.y = e[1]; r.z = e[2];
        if (r.state === RS.Leaving) r.state = RS.Gone; else if (r.state === RS.TrainWalk) { r.state = RS.TrainWait; r.waited = 0; r.walk = 0; } else if (r.state === RS.TrainBoard) { r.state = RS.TrainRide; this.trainSeat(r, Math.floor(r.door / 2)); this.counts.toTrain++; } else { r.state = RS.Waiting; r.waited = 0; r.walk = 0; }
      }
      return;
    }
    if (r.state === RS.Waiting) {
      r.waited += dt; r.walk = 0; const pf = this.net.platforms[r.legs[r.leg].pf]; let fx = 0, fz = 0, best = 220;
      const near = this.coming.get(pf.id); if (near) for (const p of near) { const dx = p.x - r.x, dz = p.z - r.z, L = Math.hypot(dx, dz); if (L < best && L > 1) { best = L; fx = dx / L; fz = dz / L; } }
      if (best === 220) { const q = pf.path.beside(pf.s + r.pu, 0, { x: 0, y: 0, z: 0 }); const w = (r.seed - .5) * 1.6; fx = pf.side * q.hz + q.hx * w; fz = -pf.side * q.hx + q.hz * w; const L = Math.hypot(fx, fz); fx /= L; fz /= L; }
      this.face(r, fx, fz, dt * .4); return;
    }
    const t = r.tram!; r.walk = 0; r.sit = 0;
    if (r.way.length && (r.state !== RS.Boarding || r.released || r.way.length === 1)) {
      const w = r.way[0], du = w[0] - r.u, dl = w[1] - r.l, L = Math.hypot(du, dl), m = 1.35 * dt;
      if (L <= m) { r.u = w[0]; r.l = w[1]; r.way.shift(); } else { r.u += du / L * m; r.l += dl / L * m; r.walk = 1; r.phase += m * 4.2; }
      const o = local(t.path, t.s, r.u, r.l, scratch); if (L > .05) this.face(r, (o.hx * -du - o.hz * dl) / L, (o.hz * -du + o.hx * dl) / L, dt * 1.6);
    }
    const o = local(t.path, t.s, r.state === RS.Boarding ? r.u : Math.max(0, Math.min(TRAM_LEN, r.u)), r.l, scratch); r.x = o.x; r.z = o.z;
    const inside = 1 - Math.min(1, Math.max(0, (Math.abs(r.l) - 1.1) / .4)); r.y = o.y + PLAT_H + (FIT.floor - PLAT_H) * inside;
    if (r.state === RS.Boarding && r.released && !r.way.length) r.state = RS.Riding;
    if (r.state === RS.Riding) { const p = this.placeOf(t, r.place); r.sit = p[2]; r.hx = o.hx * p[3]; r.hz = o.hz * p[3]; }
    if (r.state === RS.Alighting && r.released && !r.way.length) this.stepOff(t, r);
  }
  private stepOff(t: Tram, r: Rider) {
    t.riders.splice(t.riders.indexOf(r), 1); t.free.add(r.place); r.tram = null; r.place = -1; this.counts.alighted++; r.leg++; r.li = 0; r.ld = 0;
    const c = t.svc.calls[t.call], here = this.net.platforms[c.pf]; const du = 16 - r.u, pu = here.path === t.path ? du : -du;
    const edge = [r.x, r.y, r.z], e = this.onPlatform(here, pu > 0 ? 17.5 : -17.5, HALF_W + 1.6);
    if (r.leg < r.legs.length) {
      const pf = this.net.platforms[r.legs[r.leg].pf]; this.spot(r); r.state = RS.Arriving;
      r.line = pf === here ? [edge, this.onPlatform(pf, r.pu, HALF_W + r.pl)] : [edge, e, ...this.toPlatform(pf, r, [e]).slice(1)];
    } else if (r.dest === 'oslo' && this.rail) { r.state = RS.TrainWalk; r.line = [edge, e, ...this.toTrain(r, e)]; }
    else {
      r.state = RS.Leaving; const a = r.tail ?? this.approach(here).slice().reverse(), f = a[0], ends = [-17.5, 17.5].map(u => this.onPlatform(here, u, HALF_W + 1.6));
      const n = Math.hypot(ends[0][0] - f[0], ends[0][2] - f[2]) < Math.hypot(ends[1][0] - f[0], ends[1][2] - f[2]) ? ends[0] : ends[1]; r.line = [edge, n, ...a];
    }
  }

  // ---------------------------------------------------------------- questions the interface asks
  /** Expected departures from a stop, soonest first. */
  board_(stop: string, max = 6) {
    const out: { line: string; dest: string; t: number; pf: string }[] = [];
    for (const t of this.trams) if (t.state !== 'idle') t.svc.calls.forEach((c, i) => {
      if (c.stop !== stop || i < t.call || i === t.svc.calls.length - 1) return;
      const late = Math.max(0, t.state === 'dwell' ? this.time - t.sched[t.call] : 0); out.push({ line: t.line, dest: this.destOf(t.svc, i), t: Math.max(this.time, t.sched[i] + late), pf: c.pf });
    });
    for (const s of this.services) for (let k = this.due.get(s.id)!, n = 0; n < 12 && k < s.t.length; k++, n++) s.calls.forEach((c, i) => { if (c.stop === stop && i < s.calls.length - 1) out.push({ line: s.line, dest: this.destOf(s, i), t: s.t[k] + s.dep[i], pf: c.pf }); });
    return out.sort((a, b) => a.t - b.t).slice(0, max);
  }
  destOf(s: ServiceDef, call: number) { const c = s.calls; if (s.id === 'RL') { const st = c.map(x => x.stop).lastIndexOf('hil'); return call < st ? 'oppen' : 'hverv'; } return c[c.length - 1].stop; }
}
const scratch = { x: 0, y: 0, z: 0, hx: 1, hz: 0 };
export { isRush };
