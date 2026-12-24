import { ACC, BRK, LineColour, Network, Path, TRAM_LEN, type ZoneRef } from './network';
export type Service = 'B+' | 'B-' | 'RS+' | 'RS-' | 'RJ+' | 'RJ-' | 'RG+' | 'RG-' | 'RL' | 'E+' | 'E-';
/** Lines whose frequency can be set: blue, red to the station (phase 2), the three red branches (phase 3) and green, Eggemoen - Almemoen (phase 4). */
export type LineKey = 'B' | 'RS' | 'RL' | 'RJ' | 'RG' | 'E'; export type Period = 0 | 1;          // 0 rush, 1 the rest of the day
/** Minutes between departures [rush, otherwise]; on: does the line run at all? train: the same for Ringeriksbanen, all day. */
export type Plan = Record<LineKey, { on: boolean; every: [number, number] }> & { train: number };
export const LINES: Record<number, LineKey[]> = { 0: [], 1: ['B'], 2: ['B', 'RS'], 3: ['B', 'RL', 'RJ', 'RG'], 4: ['B', 'RL', 'RJ', 'RG', 'E'] };
export const defaultPlan = (): Plan => ({ B: { on: true, every: [7.5, 15] }, RS: { on: true, every: [7.5, 15] }, RL: { on: true, every: [22.5, 45] }, RJ: { on: true, every: [22.5, 45] }, RG: { on: true, every: [22.5, 45] }, E: { on: true, every: [15, 30] }, train: 30 });
/** Choices for each line in minutes. The lower ends are what the track allows: beyond them trams queue at the termini, or on the single track to Jevnaker. */
const STEPS = [5, 6, 7.5, 10, 12, 15, 20, 22.5, 30, 45, 60], LOWEST: Record<LineKey, number> = { B: 5, RS: 5, RL: 10, RJ: 20, RG: 20, E: 10 };
export const choices = (k: LineKey | 'train') => k === 'train' ? [15, 20, 30, 60] : STEPS.filter(m => m >= LOWEST[k]);
export const FIRST_TRIP = 5.25 * 3600, LAST_TRIP = 23.75 * 3600;
/** Peak departures from the outer end. They start 45 minutes ahead, so that the whole network is up to speed when the rush begins. */
export const isRush = (t: number) => { const h = (t / 3600) % 24; return (h >= 6 && h < 9) || (h >= 14 && h < 17); };
const PARTS: [number, number, Period][] = [[FIRST_TRIP, 6 * 3600, 1], [6 * 3600, 9 * 3600, 0], [9 * 3600, 14 * 3600, 1], [14 * 3600, 17 * 3600, 0], [17 * 3600, LAST_TRIP + 1, 1]];
/** Match day at Schjongslunden: extra trams before kick-off and after the final whistle (departures from the outer end), at these minutes between departures or the rush value if that is shorter. */
export const MATCH_WINDOWS: [number, number][] = [[16.4 * 3600, 18.4 * 3600], [19.5 * 3600, 21.4 * 3600]];
const MATCH_EVERY: Record<LineKey, number> = { B: 7.5, RS: 5, RL: 11.25, RJ: 22.5, RG: 22.5, E: 15 };   // RL twice per branch cycle, so the shared stretch stays evenly spaced
/** The parts of the day, with the match windows cut in as a third period. */
function dayParts(match: boolean): [number, number, 0 | 1 | 2][] {
  if (!match) return PARTS; const o: [number, number, 0 | 1 | 2][] = [];
  for (const [a, b, p] of PARTS) { let x = a; for (const [c, d] of MATCH_WINDOWS) { if (d <= x || c >= b) continue; if (c > x) o.push([x, c, p]); x = Math.max(x, d); } if (x < b) o.push([x, b, p]); }
  return [...o, ...MATCH_WINDOWS.map(([c, d]) => [c, d, 2] as [number, number, 2])].sort((m, n) => m[0] - n[0]);
}
/** Where in its cycle each line departs, so that departures from the shared terminus are spread as evenly as they can be. */
export function phases(every: number[]): number[] {
  const W = 10800, ev = (h: number, p: number) => { const o: number[] = []; for (let t = p; t < W; t += h) o.push(t); return o; }, score = (l: number[]) => { l.sort((a, b) => a - b); let m = 1e9, q = 0; for (let i = 1; i < l.length; i++) { const d = l[i] - l[i - 1]; m = Math.min(m, d); q += d * d; } return m * 1e6 - q / 1e3; };
  if (!every.length) return []; const out = [0], step = 75; if (every.length === 1) return out; const A = ev(every[0], 0); let best = -1e18, x = [0, 0];
  for (let p = 0; p < every[1]; p += step) { const B = [...A, ...ev(every[1], p)]; if (every.length === 2) { const s = score(B); if (s > best + 1) { best = s; x = [p]; } } else for (let r = 0; r < every[2]; r += step) { const s = score([...B, ...ev(every[2], r)]); if (s > best + 1) { best = s; x = [p, r]; } } }
  return [...out, ...x];
}
export interface Call { stop: string; pf: string; path: Path; s: number; side: number; leg: number }
export interface ServiceDef { id: Service; line: LineColour; legs: Path[]; from: string; to: string; calls: Call[]; dep: number[]; /** Start of every trip of the day, seconds after midnight. */ t: number[]; key: LineKey }

/** Free running time between two front positions on a path. */
export function runTime(p: Path, a: number, b: number) {
  let v = 0, t = 0, s = a; const h = 1;
  while (s < b - .01) {
    const va = Math.min(p.vAt(s), Math.sqrt(2 * BRK * (b - s))), n = Math.max(.4, Math.min(va, Math.sqrt(v * v + 2 * ACC * h)));
    t += h / ((v + n) / 2 || .4); v = n; s += h;
  }
  return t;
}
const DWELL = 27, SLACK = 1.05, REV = 50;

/** When a tram holds each stretch it shares with trams coming the other way (by zone id): seconds after the trip starts, from the front going in until the rear is out. */
function singleTrack(s: ServiceDef, other: ServiceDef) {
  const p = s.legs[0], c = s.calls, o = new Map<number, [number, number]>(), H = TRAM_LEN / 2;
  const at = (x: number, leaving: boolean) => { let i = -1; c.forEach((q, k) => { if (q.s + H <= x) i = k; }); if (i < 0) return 0; if (i === c.length - 1) return s.dep[i]; if (!leaving && x - c[i].s - H < 1) return s.dep[i] - DWELL;
    const a = c[i].s + H, b = c[i + 1].s + H, full = s.dep[i + 1] - DWELL - s.dep[i]; return s.dep[i] + Math.min(full, runTime(p, a, x) / runTime(p, a, b) * full); };
  for (const z of p.zones) if (z.q === other.legs[0].id) o.set(z.id, [at(z.s0, false), at(z.s1 + TRAM_LEN, true)]);
  return o;
}

export function buildServices(net: Network, phase: number, plan: Plan = defaultPlan(), match = false): ServiceDef[] {
  const P = net.paths, mk = (id: Service, key: LineKey, legs: string[], from: string, to: string): ServiceDef => {
    const line: LineColour = key === 'B' ? 'blue' : key === 'E' ? 'green' : 'red';
    const calls: Call[] = [], dep: number[] = []; let t = 0;
    legs.forEach((l, leg) => {
      const p = P[l];
      p.stops.forEach((st, i) => {
        if (leg && !i) { const c = calls[calls.length - 1]; Object.assign(c, { path: p, s: st.s, side: st.side, leg }); dep[dep.length - 1] += REV; t += REV; return; }
        if (i) t += runTime(p, p.stops[i - 1].s + TRAM_LEN / 2, st.s + TRAM_LEN / 2) * SLACK + DWELL;
        calls.push({ stop: st.stop, pf: st.pf, path: p, s: st.s, side: st.side, leg }); dep.push(t);
      });
    });
    return { id, line, legs: legs.map(l => P[l]), from, to, calls, dep, t: [], key };
  };
  const green = LINES[phase].includes('E') && plan.E.on, bU = phase >= 1 && plan.B.on ? mk('B+', 'B', ['BN'], 'hvervB', 'alme') : null, gU = green ? mk('E+', 'E', ['EN'], 'eggem', 'almeE') : null;
  const reds = LINES[phase].filter(k => k !== 'B' && k !== 'E' && plan[k].on), H = (k: LineKey, p: 0 | 1 | 2) => (p === 2 ? Math.min(plan[k].every[0], MATCH_EVERY[k]) : plan[k].every[p]) * 60, parts = dayParts(match);
  const at = ([0, 1, 2] as const).map(p => { const r = phases(reds.map(k => H(k, p))), o: Partial<Record<LineKey, number>> = {}; reds.forEach((k, i) => (o[k] = r[i]));
    // blue goes where it is furthest from the red departures it shares the first stretch with
    let best = -1; const h = H('B', p); for (let x = 0; x < h; x += 75) { let m = 1e9; for (let t = x; t < 10800; t += h) for (const k of reds) { const d = (((t - o[k]!) % H(k, p)) + H(k, p)) % H(k, p); m = Math.min(m, d, H(k, p) - d); } if (m > best && m < 1e9) { best = m; o.B = x; } } o.B ??= h / 2;
    o.E = 0; return o; });
  /** Trip starts through the day; shift: how long after the outbound departure this direction sets off, for a given headway. */
  const day = (k: LineKey, shift: (h: number) => number) => { const o: number[] = []; for (const [a, b, p] of parts) { const h = H(k, p), f = at[p][k]!; for (let t = f + Math.ceil((a - f) / h) * h; t < b; t += h) o.push(t + shift(h)); } return o.sort((a, b) => a - b); };
  const out: ServiceDef[] = [], last = (s: ServiceDef) => s.dep[s.dep.length - 1];
  /** Pick a layover at the far end so that the layover at Hvervenmoen lands near its target. */
  const fit = (trip: number, lo: number, hi: number, target: number, h: number) => { let best = lo, e = 1e9; for (let x = lo; x <= Math.max(lo, hi); x += 5) { const d = Math.abs((((-(trip + x)) % h) + h) % h - target); if (d < e) { e = d; best = x; } } return best; };
  const pair = (u: ServiceDef, d: ServiceDef) => { u.t = day(u.key, () => 0); d.t = day(u.key, h => last(u) + fit(last(u) + last(d), 130, Math.min(330, h - 90), Math.min(220, h / 2), h)); out.push(u, d); };
  if (bU) pair(bU, mk('B-', 'B', ['BS'], 'alme', 'hvervB'));
  if (gU) out.push(gU, mk('E-', 'E', ['ES'], 'almeE', 'eggem'));   // their times are set last, when all the others are known
  if (phase === 2 && plan.RS.on) pair(mk('RS+', 'RS', ['RU'], 'hvervR', 'stasR'), mk('RS-', 'RS', ['RT'], 'stasR', 'hvervR'));
  let rlHold = 0, rlStop = -1;
  if (phase >= 3 && reds.length) {
    const l = mk('RL', 'RL', ['RL'], 'hvervR', 'hvervR'), trunk = 1 / reds.reduce((a, k) => a + 1 / H(k, 0), 0), i0 = l.calls.map(c => c.stop).lastIndexOf('stas');
    const hold = fit(last(l), 45, 260, Math.min(220, trunk / 2), trunk); // waiting time at the station that evens out the common stretch
    rlHold = hold; rlStop = i0;
    for (let i = i0; i < l.dep.length; i++) l.dep[i] += hold; const D = l.dep[i0]; if (plan.RL.on) { l.t = day('RL', () => 0); out.push(l); }
    for (const [k, o, i, end] of [['RJ', 'JO', 'JI', 'jevn'], ['RG', 'GO', 'GI', 'haug']] as const) if (plan[k].on) {
      const u = mk(`${k}+`, k, ['RU', o], 'hvervR', end), d = mk(`${k}-`, k, [i, 'RD'], end, 'hvervR'), off = D - d.dep[d.calls.findIndex(c => c.stop === 'stas')];
      const shift = (h: number) => off + Math.ceil(Math.max(0, 150 - (off - last(u))) / h) * h;
      // A long single track on the branch: trams meet at the station before it, so the outbound tram waits there in the timetable, not on the line
      for (const z of P[o].zones) { const back = P[i].zones.find(y => y.id === z.id && y.side !== z.side); if (!back || z.s1 - z.s0 < 2000) continue;
        const ix = (s: ServiceDef, leg: number, f: (s: number) => boolean) => s.calls.findIndex(c => c.leg === leg && f(c.s)), ua = ix(u, 1, s => s > z.s0) - 1, ub = ix(u, 1, s => s > z.s1), da = ix(d, 0, s => s > back.s0) - 1, db = ix(d, 0, s => s > back.s1);
        if (ua < 0 || ub < 0 || da < 0 || db < 0) continue;
        const hs = [...new Set(parts.map(([, , p]) => H(k, p)))], gap = 45, base = u.dep.slice(), meet = (w: number) => hs.every(h => {
          const a0 = base[ua] + w, a1 = base[ub] - DWELL + w, b0 = d.dep[da] + shift(h), b1 = d.dep[db] - DWELL + shift(h);   // shift() reads last(u), which already holds w
          for (let n = -3; n <= 3; n++) if (a0 < b1 + n * h + gap && b0 + n * h < a1 + gap) return false; return true; });
        for (let w = 0; w < 900; w += 15) { for (let j = ua; j < u.dep.length; j++) u.dep[j] = base[j] + w; if (meet(w)) break; if (w + 15 >= 900) for (let j = ua; j < u.dep.length; j++) u.dep[j] = base[j]; }
      }
      u.t = day(k, () => 0); d.t = day(k, shift); out.push(u, d);
    }
    // Where rush hour and the rest of the day meet, two branches can reach the station in the same minute: send the later one a little later.
    const into = out.filter(s => s.id === 'RL' || s.id === 'RG-' || s.id === 'RJ-').map(s => ({ s, i: s.id === 'RL' ? i0 : s.calls.findIndex(c => c.stop === 'stas') })), all = into.flatMap(({ s, i }) => s.t.map((t, k) => ({ s, k, at: t + s.dep[i] }))).sort((a, b) => a.at - b.at);
    for (let n = 1; n < all.length; n++) { const gap = all[n].at - all[n - 1].at; if (gap >= 120) continue; const m = all[n].s.id === 'RG-' ? n : all[n - 1].s.id === 'RG-' ? n - 1 : -1, next = all[n + 1]?.at ?? 1e9; if (m < 0) continue; const by = Math.min(225, (next - all[n].at) / 2); all[m].s.t[all[m].k] += by; all[m].at += by; all.sort((a, b) => a.at - b.at); }
  }
  // Green shares platforms with red at the station and with blue from Nordre Torg to Almemoen. Shift its whole day to where its trams keep furthest from the others there.
  // The same goes for the single track they share: two trams in opposite directions must not be due on one stretch at the same time.
  // Each call holds the platform from arrival to departure: at the station the Heradsbygda tram waits there for minutes, and it meets green head on on the single track just west of it.
  const gD = out.find(s => s.id === 'E-');
  if (gU && gD) {
    const at = new Map<string, [number, number][]>(), put = (k: string, a: number, b: number) => { const l = at.get(k) ?? []; l.push([a, b]); at.set(k, l); };
    for (const s of out) if (s.key !== 'E') s.calls.forEach((c, i) => { const w = DWELL + (s.id === 'RL' && i === rlStop ? rlHold : 0); for (const t of s.t) { put(c.pf, t + s.dep[i] - w, t + s.dep[i]); if (s.id === 'RL' && c.stop === 'stas') put('west', t + s.dep[i] - w, t + s.dep[i]); } });
    /** Seconds after the trip start when the front of the tram passes s on a leg, by distance between the stops around it. */
    const passes = (s: ServiceDef, leg: number, x: number) => { let i = -1, j = -1; s.calls.forEach((c, k) => { if (c.leg !== leg) return; if (c.s <= x) i = k; else if (j < 0) j = k; }); if (i < 0) return s.dep[j] - DWELL - (s.calls[j].s - x) / 12; if (j < 0) return s.dep[i] + (x - s.calls[i].s) / 12; const a = s.dep[i], b = s.dep[j] - DWELL - (s.id === 'RL' && j === rlStop ? rlHold : 0); return a + (b - a) * (x - s.calls[i].s) / (s.calls[j].s - s.calls[i].s); };
    const spans = (s: ServiceDef, f: (z: ZoneRef, a: number, b: number) => void) => s.legs.forEach((p, leg) => { const on = s.calls.filter(c => c.leg === leg).map(c => c.s); for (const z of p.zones) if (on.length && z.s1 > on[0] && z.s0 < on[on.length - 1]) f(z, passes(s, leg, Math.max(z.s0, on[0])), passes(s, leg, Math.min(z.s1 + 32, on[on.length - 1]))); });
    for (const s of out) if (s.key !== 'E') spans(s, (z, a, b) => { for (const t of s.t) put(`z${z.id}/${z.side}`, t + a, t + b); });
    const single = [gU, gD].flatMap(s => { const o: { s: ServiceDef; l: [number, number][]; a: number; b: number }[] = []; spans(s, (z, a, b) => { const l = at.get(`z${z.id}/${1 - z.side}`); if (l) o.push({ s, l, a, b }); }); return o; });
    for (const l of at.values()) l.sort((a, b) => a[0] - b[0]);
    /** Seconds from [a, b] to the nearest interval in l; below zero when they overlap, by as much as one of them would have to move. */
    const gap = (l: [number, number][], a: number, b: number) => { let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m][0] < a) lo = m + 1; else hi = m; } let g = 1e9; for (let j = Math.max(0, lo - 3); j < Math.min(l.length, lo + 2); j++) g = Math.min(g, Math.max(l[j][0] - b, a - l[j][1])); return g; };
    const cost = (s: ServiceDef, ts: number[], d: number) => { let c = 0; s.calls.forEach((x, i) => { for (const l of [at.get(x.pf), x.stop === 'stas' ? at.get('west') : undefined]) if (l) for (const t of ts) c += Math.max(0, 150 - gap(l, t + s.dep[i] - DWELL + d, t + s.dep[i] + d)) ** 2; }); for (const q of single) if (q.s === s) for (const t of ts) c += Math.max(0, 60 - gap(q.l, t + q.a + d, t + q.b + d)) ** 2 * 4; return c; };
    // Two choices, made together: when the day starts, and how long trams stand at Almemoen at each headway. The layover also decides where green meets itself, which should be at the loops on the single track.
    const trip = last(gU) + last(gD), U = singleTrack(gU, gD), D = singleTrack(gD, gU), hs = [...new Set(([0, 1] as const).map(p => H('E', p)))], STEP = 15;
    const lays = hs.map(h => { const ts = day('E', q => q === h ? 0 : 1e7).filter(t => t < 1e7), seen = new Map<number, number>(), x: [number, number][] = [];
      for (let w = 135; w <= h - 90; w += STEP) { const back = (((-(trip + w)) % h) + h) % h, shift = last(gU) + w; let c = Math.max(0, 130 - back) ** 2 * 100 + Math.abs(back - Math.min(220, h / 2)) + Math.max(0, w - 330);
        for (const [id, [a, b]] of U) { const o = D.get(id); if (!o) continue; const n0 = Math.floor((a - o[1] - shift) / h) - 1; for (let n = n0; n < n0 + 5; n++) c += Math.max(0, Math.min(b, o[1] + shift + n * h) - Math.max(a, o[0] + shift + n * h) + 30) ** 2; }
        x.push([w, c * ts.length]); }
      return { h, x, down: (d: number) => { let c = seen.get(d); if (c === undefined) seen.set(d, c = cost(gD, ts, last(gU) + d)); return c; } }; });
    const ups = day('E', () => 0), pick = (d: number) => { let c = cost(gU, ups, d); const w = lays.map(l => { let b = 135, low = 1e18; for (const [x, m] of l.x) { const v = m + l.down(d + x); if (v < low) { low = v; b = x; } } c += low; return b; }); return { c, w }; };
    let best = 0, got = pick(0); for (let d = STEP; d < H('E', 0); d += STEP) { const g = pick(d); if (g.c < got.c - 1) { got = g; best = d; } }
    gU.t = ups.map(t => t + best); gD.t = day('E', h => last(gU) + got.w[hs.indexOf(h)] + best);
  }
  return out;
}
/** First trip that starts at t or later. */
export const firstFrom = (s: ServiceDef, t: number) => { let a = 0, b = s.t.length; while (a < b) { const m = (a + b) >> 1; if (s.t[m] < t) a = m + 1; else b = m; } return a; };
/** Most trams out at once, one per trip under way, with the turnaround at the ends included. */
export function fleet(services: ServiceDef[], from: number, to: number) { const by: Partial<Record<LineKey, number>> = {}; for (const key of new Set(services.map(s => s.key))) { let m = 0; for (let t = from; t < to; t += 60) { let n = 0; for (const s of services) if (s.key === key) for (const x of s.t) if (t >= x - 120 && t < x + s.dep[s.dep.length - 1] + 60) n++; m = Math.max(m, n); } by[key] = m; } return by; }
