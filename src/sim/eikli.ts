/** Eiklibrua (B4 in Byplan 431): one bridge for trams and people, on the plan's line from Rådhuset to Schjongslunden, with the paths at both ends and the way to the stadium.
 *  It opens with the red line in phase 2. The track itself comes from pipeline/routes.py (EIKLI). No rendering here. */
import type { Path } from './network';
import { around, inside, ramp, sample, type EN, type Stop } from './byplan';

/** The old school stands on the plan's line, and a house where the plan has a new block. Both are there until phase 2, and the school's north wing stays (SCHOOL in eikliSite.ts). */
export const EIKLI_CLEARED = [681415634, 1041655019];
const O: EN = [-20, -1040], L = Math.hypot(192, 62), U: EN = [192 / L, 62 / L];
/** The bridge's own axes: s metres from Osloveien along the plan's line, v metres to the right of its middle. */
export const at = (s: number, v: number): EN => [O[0] + U[0] * s + U[1] * v, O[1] + U[1] * s - U[0] * v];
export const along = (x: number, n: number): EN => { const e = x - O[0], f = n - O[1]; return [e * U[0] + f * U[1], e * U[1] - f * U[0]]; };
/** Across the deck, from north to south: path, railing, tram masts, two tracks. The tram takes the south side because it turns right in Schjongslunden. */
export const DECK = { from: 68, to: 203, left: -6.9, right: 5.1, path: [-6.7, -3.2] as const, tracks: [-.05, 3.45] as const };
const MID = (DECK.path[0] + DECK.path[1]) / 2, W = (DECK.path[1] - DECK.path[0]) / 2;
export interface Way { id: string; w: number; p: EN[] }
export const WAYS: Way[] = [
  { id: 'torg', w: W, p: [at(4, -9), at(58, -9), at(67, MID)] },
  { id: 'bru', w: W, p: [at(67, MID), at(204, MID)] },
  // across the returning tracks and Ringeriksgata to the path along the park
  { id: 'ringeriksgata', w: W, p: [at(204, MID), at(222, MID), [212, -961.5], [222, -961.5], [229, -967.5], [244, -964.5], [258, -962]] },
  // the first point of these two is the end of the crossing at the stop: see eikli()
  // from the stop, between the pitches and the running track, to the stadium
  { id: 'stadion', w: 1.6, p: [[0, 0], [295, -1017], [303, -1002], [319, -990], [345, -982.5], [388, -972], [393, -973]] },
  { id: 'park', w: 1.3, p: [[0, 0], [268, -1034], [262.5, -1037]] },
];
/** The square around the red line's stop at Rådhuset. */
export const SQUARE: EN[] = [at(8, -11.5), at(66, -11.5), at(66, 9.5), at(20, 9.5)];
export interface EikliWay extends Way { q: Stop[] }
/** Where people cross the tracks at the north end of the stop, measured back from it along the track. */
export const CROSSING = 22.5;
export interface EikliPlan { ways: EikliWay[]; /** Rail height at a distance along the bridge. */ rail: (s: number) => number; clear: (x: number, n: number) => boolean }

export function eikli(ru: Path, ground: (x: number, n: number) => number): EikliPlan {
  const S: [number, number][] = []; for (let i = 0; i < ru.n; i++) { const [s, v] = along(ru.xyz[i * 3], -ru.xyz[i * 3 + 2]); if (Math.abs(v - DECK.tracks[1]) < .8 && s > 20 && s < DECK.to + 6) S.push([s, ru.xyz[i * 3 + 1]]); }
  const rail = (s: number) => { let k = 1; while (k < S.length - 1 && S[k][0] < s) k++; const [a, b] = [S[k - 1], S[k]], t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
  const stop = ru.stops.find(o => o.stop === 'schj')!.s - CROSSING, end = (v: number): EN => { const e = ru.beside(stop, v, { x: 0, y: 0, z: 0 }); return [e.x, -e.z]; }, ends: Record<string, EN> = { stadion: end(-8.4), park: end(5) };
  const ways = WAYS.map((o): EikliWay => {
    const w = ends[o.id] ? { ...o, p: [ends[o.id], ...o.p.slice(1)] } : o;
    const q = sample(w.p, 2, w.w).map((o): Stop => { const [s] = along(o.x, o.n), g = ground(o.x, o.n), deck = w.id === 'bru'; return { ...o, ground: g, h: deck ? rail(s) + .08 : g, part: 0, kind: 't', deck }; });
    if (w.id === 'torg') q[q.length - 1].h = Math.max(q[q.length - 1].h, rail(67) - .1); if (w.id === 'ringeriksgata') q[0].h = Math.max(q[0].h, rail(204)); ramp(q, .08); return { ...w, q };
  });
  // asked for every tree in the model, nearly all of them far away. The metre extra keeps rounding on the safe side.
  const box = around([...[DECK.from - 3, DECK.to + 3].flatMap(s => [DECK.left - 3, DECK.right + 3].map(v => [...at(s, v), 1] as const)), ...SQUARE.map(p => [...p, 1] as const), ...ways.flatMap(w => w.q.map(o => [o.x, o.n, w.w + 2.8] as const))]);
  const clear = (x: number, n: number) => { if (!box(x, n)) return false; const [s, v] = along(x, n); return s > DECK.from - 3 && s < DECK.to + 3 && v > DECK.left - 3 && v < DECK.right + 3 || inside(SQUARE, x, n) || ways.some(w => w.q.some(o => Math.hypot(o.x - x, o.n - n) < w.w + 1.8)); };
  return { ways, rail, clear };
}
