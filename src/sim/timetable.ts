import { ACC, BRK, Network, Path, TRAM_LEN } from './network';
export type Service = 'B+' | 'B-' | 'RS+' | 'RS-' | 'RJ+' | 'RJ-' | 'RG+' | 'RG-' | 'RL';
export const HEADWAY = 450;                       // one timetable slot: 7.5 minutes
/** Peak departures from the outer end. They start 45 minutes ahead, so that the whole network has its 7.5 minutes when the rush begins. */
export const isRush = (t: number) => { const h = (t / 3600) % 24; return (h >= 6 && h < 9) || (h >= 14 && h < 17); };
export interface Call { stop: string; pf: string; path: Path; s: number; side: number; leg: number }
export interface ServiceDef { id: Service; line: 'blue' | 'red'; legs: Path[]; from: string; to: string; calls: Call[]; dep: number[]; offset: number; branch: number }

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

export function buildServices(net: Network, phase: number): ServiceDef[] {
  const P = net.paths, mk = (id: Service, line: 'blue' | 'red', legs: string[], from: string, to: string, branch = -1): ServiceDef => {
    const calls: Call[] = [], dep: number[] = []; let t = 0;
    legs.forEach((l, leg) => {
      const p = P[l];
      p.stops.forEach((st, i) => {
        if (leg && !i) { const c = calls[calls.length - 1]; Object.assign(c, { path: p, s: st.s, side: st.side, leg }); dep[dep.length - 1] += REV; t += REV; return; }
        if (i) t += runTime(p, p.stops[i - 1].s + TRAM_LEN / 2, st.s + TRAM_LEN / 2) * SLACK + DWELL;
        calls.push({ stop: st.stop, pf: st.pf, path: p, s: st.s, side: st.side, leg }); dep.push(t);
      });
    });
    return { id, line, legs: legs.map(l => P[l]), from, to, calls, dep, offset: 0, branch };
  };
  const mod = (a: number) => ((a % HEADWAY) + HEADWAY) % HEADWAY;
  const out: ServiceDef[] = [];
  /** Pick a layover at the far end so that the layover at Hvervenmoen lands near its target. */
  const fit = (trip: number, lo: number, hi: number, target: number) => {
    let best = lo, e = 1e9; for (let x = lo; x <= hi; x += 5) { const d = Math.abs(mod(-(trip + x)) - target); if (d < e) { e = d; best = x; } } return best;
  };
  const last = (s: ServiceDef) => s.dep[s.dep.length - 1];
  if (phase >= 1) {
    const u = mk('B+', 'blue', ['BN'], 'hvervB', 'alme'), d = mk('B-', 'blue', ['BS'], 'alme', 'hvervB');
    u.offset = HEADWAY / 2; d.offset = u.offset + last(u) + fit(last(u) + last(d), 130, 330, 220); out.push(u, d);
  }
  if (phase === 2) {
    const u = mk('RS+', 'red', ['RU'], 'hvervR', 'stasR'), d = mk('RS-', 'red', ['RT'], 'stasR', 'hvervR');
    d.offset = last(u) + fit(last(u) + last(d), 130, 330, 220); out.push(u, d);
  }
  if (phase === 3) {
    const l = mk('RL', 'red', ['RL'], 'hvervR', 'hvervR', 0);
    const at = l.calls.map(c => c.stop).lastIndexOf('stas'), tail = last(l) - l.dep[at];
    const hold = fit(last(l), 45, 260, 220); // waiting time at the station that evens out the common stretch
    for (let i = at; i < l.dep.length; i++) l.dep[i] += hold;
    const D = l.dep[at]; out.push(l); void tail;
    for (const [b, o, i, end] of [[1, 'JO', 'JI', 'jevn'], [2, 'GO', 'GI', 'haug']] as const) {
      const k = b === 1 ? 'RJ' : 'RG', u = mk(`${k}+` as Service, 'red', ['RU', o], 'hvervR', end, b), d = mk(`${k}-` as Service, 'red', [i, 'RD'], end, 'hvervR', b);
      const j = d.calls.findIndex(c => c.stop === 'stas'); let off = D - d.dep[j]; const lay = off - last(u);
      off += Math.ceil(Math.max(0, 150 - lay) / (HEADWAY * 3)) * HEADWAY * 3; d.offset = off; out.push(u, d);
    }
  }
  return out;
}
/** Does timetable slot k (starting at Hvervenmoen at k * 7.5 min) run, and to which red branch? */
export function slot(k: number): { on: boolean; branch: number } {
  const t = k * HEADWAY, h = t / 3600; if (h < 5.25 || h > 23.75) return { on: false, branch: 0 };
  return isRush(t) ? { on: true, branch: k % 3 } : { on: k % 2 === 0, branch: (k / 2) % 3 };
}
