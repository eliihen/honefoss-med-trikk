import { FIT, TRAM_LEN } from '../sim/network'; import { type Car, SECTIONED } from '../sim/cars'; import { halfAt, noseDepth, profile } from './build'; import { setLayout } from '../sim/sim';
import type { BogieSpec, Look, ModSpec, Nose } from './build';
/**
 * The trams that can run in the model. Shapes, lengths and door layouts follow published specs and photos;
 * colours follow each city's livery (the Citadis is shown in a neutral livery, as it runs in many cities).
 * The sim keeps its 32 m slot: a model is centred in it, and its doors and top speed are handed to the sim.
 */
export type ModelId = 'forslag' | 'sl18' | 'vario' | 'avenio' | 'citadis' | 'citylink' | 'sm53' | 't3';
export interface TramModel {
  id: ModelId; look: Look | null; mods: ModSpec[]; joints: ('bellows' | 'coupler')[]; bogies: BogieSpec[];
  /** Four doors on the right-hand side, metres behind the front, that passengers use in the sim */
  sim: number[];
  kmh: number; len: number; width: number; height: number; cap: number; seats: number; low: number; built: string; count: string;
  /** Colour of the swatch in the picker */
  swatch: string;
  /** The count is what has been ordered, not built */
  ordered?: boolean;
  /** Text on the roof boards, where the model has them */
  board?: string;
}

// ---- helpers for noses
const face = (o: { glass: [number, number, number, number]; mask?: [number, number, number, string]; side?: [number, number]; low: string; body: string; top?: string; bumper?: [number, string]; band?: [number, number, string]; pillars?: number[] }) => (y: number, a: number) => {
  const [g0, g1, ga0, ga1] = o.glass, ga = ga0 + (ga1 - ga0) * Math.min(1, Math.max(0, (y - g0) / (g1 - g0)));
  if (o.bumper && y < o.bumper[0]) return o.bumper[1];
  if (y > g0 && y < g1 && a < ga) return o.pillars?.some(p => Math.abs(a - p) < .035) ? o.mask?.[3] ?? o.body : 'glass';
  if (o.side && y > o.side[0] && y < o.side[1] && a > ga + .12) return 'glass';
  if (o.mask && y > o.mask[0] && y < o.mask[1] && a < o.mask[2]) return o.mask[3];
  if (o.band && y > o.band[0] && y < o.band[1]) return o.band[2];
  if (o.top && y > g1) return o.top;
  return y < g0 ? o.low : o.body;
};
const dbl = (d: number, w = 1.3) => ({ d, w, sides: [-1, 1] });
/** Seat rows of the sim are between the cabs; the cab takes the nose and about a metre behind it. */

// ---------------------------------------------------------------- CAF Urbos 100, Oslo SL18
// Ruter's blue, with a black band through the windows and a black mask around the windscreen (photo of car 401 at CAF)
const RB = '#2f95ea', RK = '#15181c';
const sl18Nose: Nose = { rows: [[.22, 1.4], [.55, 1.48], [.95, 1.42], [1.5, 1.22], [2.1, .92], [2.6, .6], [3.0, .3], [3.3, .08]], p: .62,
  paint: face({ glass: [1.55, 2.66, .78, .66], side: [1.05, 2.66], mask: [1.42, 3.02, 1.2, RK], low: RB, body: RK, top: RB, bumper: [.36, '#2a2d31'] }), lamps: [[1.12, .64]], sign: [2.7, 2.9, .5] };
const sl18: TramModel = {
  id: 'sl18', swatch: RB, kmh: 70, len: 34.166, width: 2.65, height: 3.65, cap: 220, seats: 56, low: 100, built: '2020–2025', count: '87',
  look: { W: 2.65, skirt: .22, floor: .356, winBot: 1.0, winTop: 2.36, roof: 3.32, doorTop: 2.28, shoulder: .36, lean: .07, tumble: .05, tumbleTop: .55, crown: .03,
    bands: [[.36, '#2a2d31'], [1.0, RB], [2.88, RK]], frame: RK, pane: 1.45, pillar: .1, roofCol: RB, end: '#2a2e33', doorCol: RK, doorGlass: [.5, 2.18], doorEdge: '#e8c21a', seat: '#2b3f73', floorCol: '#5a6166', pole: '#e3b820', nose: sl18Nose, pan: 'arm' },
  mods: [{ len: 9.483, front: 'nose', doors: [dbl(2.6, .9), dbl(7.6)], boxes: [[-3.6, .4, .3, RB]] }, { len: 4.9, doors: [dbl(2.45)] }, { len: 5.4, doors: [], panto: 0, boxes: [[-2.3, -1.2, .25, RB]] }, { len: 4.9, doors: [dbl(2.45)] }, { len: 9.483, front: 'nose', flip: true, doors: [dbl(2.6, .9), dbl(7.6)], boxes: [[-3.6, .4, .3, RB]] }],
  joints: ['bellows', 'bellows', 'bellows', 'bellows'], bogies: [{ u: 4.6, base: 1.8, wheel: .66 }, { u: 17.083, base: 1.8, wheel: .66 }, { u: 29.566, base: 1.8, wheel: .66 }], sim: [7.6, 11.94, 22.23, 26.57],
};
// ---------------------------------------------------------------- Stadler Variobahn, Bybanen in Bergen (as delivered: 5 modules, 32 m)
// Skyss livery: orange front and roof edge, black window band, light grey below, grey bellows (photo of car 203 in Bergen)
const BO = '#ff5424', BK = '#17191c', BW = '#dfe1e2';
const varioNose: Nose = { rows: [[.25, .95], [.6, 1.05], [1.0, 1.0], [1.7, .82], [2.4, .58], [2.9, .32], [3.35, .1]], p: 1.15,
  paint: face({ glass: [1.12, 2.7, .8, .66], side: [1.12, 2.5], mask: [1.06, 2.92, .9, BK], low: BO, body: BO, top: BO, band: [.84, 1.0, BK], bumper: [.3, BO] }), lamps: [[.92, .42]], sign: [2.72, 2.9, .48] };
const vario: TramModel = {
  id: 'vario', swatch: BO, kmh: 70, len: 32, width: 2.65, height: 3.5, cap: 220, seats: 84, low: 100, built: '2009–2022', count: '34',
  look: { W: 2.65, skirt: .25, floor: .35, winBot: .95, winTop: 2.42, roof: 3.36, doorTop: 2.3, shoulder: .42, lean: .05, tumble: .04, tumbleTop: .5, crown: .04,
    bands: [[.3, '#4f565c'], [.95, BW], [2.78, BK], [3.4, BO]], frame: BK, pane: 1.6, pillar: .08, roofCol: BO, end: '#2a2e33', doorCol: BK, doorGlass: [.55, 2.22], bellows: '#8d9399', seat: '#3d4651', floorCol: '#6b6f72', pole: '#f08a00', nose: varioNose, pan: 'arm' },
  mods: [{ len: 8.7, front: 'nose', doors: [dbl(2.25, .9), dbl(7.25)], boxes: [[-3.4, .6, .3, BO]] }, { len: 5.0, doors: [dbl(2.5)] }, { len: 4.6, doors: [], panto: 0 }, { len: 5.0, doors: [dbl(2.5)] }, { len: 8.7, front: 'nose', flip: true, doors: [dbl(2.25, .9), dbl(7.25)], boxes: [[-3.4, .6, .3, BO]] }],
  joints: ['bellows', 'bellows', 'bellows', 'bellows'], bogies: [{ u: 4.3, base: 1.8, wheel: .68 }, { u: 16, base: 1.8, wheel: .68 }, { u: 27.7, base: 1.8, wheel: .68 }], sim: [7.25, 11.2, 20.8, 24.75],
};
// ---------------------------------------------------------------- Siemens Avenio, Hovedstadens Letbane, Copenhagen (4 modules, each on its own bogie)
// Letbanen's green, with a black window band that sweeps down to the windscreen, and white stripes where the doors meet (photo at Ishøj)
const AG = '#30ec74', AK = '#15181b';
const avenioNose: Nose = { rows: [[.25, .82], [.7, .9], [1.15, .86], [2.0, .7], [2.6, .5], [3.0, .28], [3.3, .08]], p: .5,
  paint: face({ glass: [1.2, 2.74, .82, .72], side: [.98, 2.74], mask: [1.12, 2.94, .95, AK], low: AG, body: AK, top: AG, bumper: [.3, AG] }), lamps: [[.86, .6]], sign: [2.76, 2.92, .52] };
const avenio: TramModel = {
  id: 'avenio', swatch: AG, kmh: 70, len: 36.9, width: 2.65, height: 3.5, cap: 258, seats: 64, low: 100, built: '2023–2025', count: '29',
  look: { W: 2.65, skirt: .24, floor: .3, winBot: .92, winTop: 2.44, roof: 3.3, doorTop: 2.3, shoulder: .3, lean: .04, tumble: .03, tumbleTop: .5, crown: .03,
    bands: [[.3, '#34393e'], [.92, AG], [2.8, AK], [3.4, AG]], frame: AK, pane: 1.5, pillar: .08, roofCol: AG, end: '#2a2e33', doorCol: AK, doorGlass: [.4, 2.2], doorEdge: '#f4f4f2', doorEdgeIn: true, seat: '#30553a', floorCol: '#64696d', pole: '#d9dcdd', nose: avenioNose, pan: 'arm', bellows: '#2f3337' },
  mods: [{ len: 9.225, front: 'nose', doors: [dbl(2.5, 1.3), dbl(7.6)], boxes: [[-3.8, 1.0, .3, AG]] }, { len: 9.225, doors: [dbl(1.85), dbl(7.375)], panto: -.6 }, { len: 9.225, doors: [dbl(1.85), dbl(7.375)], boxes: [[-3.4, 3.4, .28, AG]] }, { len: 9.225, front: 'nose', flip: true, doors: [dbl(2.5, 1.3), dbl(7.6)], boxes: [[-3.8, 1.0, .3, AG]] }],
  joints: ['bellows', 'bellows', 'bellows'], bogies: [{ u: 5.1, base: 1.8, wheel: .6 }, { u: 13.84, base: 1.8, wheel: .6 }, { u: 23.06, base: 1.8, wheel: .6 }, { u: 31.8, base: 1.8, wheel: .6 }], sim: [7.6, 11.075, 25.825, 29.3],
};
// ---------------------------------------------------------------- Alstom Citadis 302 (5 modules, bogies under 1, 3 and 5), in a neutral livery
const citNose: Nose = { rows: [[.25, 1.62], [.55, 1.7], [.9, 1.6], [1.5, 1.28], [2.2, .82], [2.75, .45], [3.27, .1]], p: .85,
  paint: face({ glass: [1.05, 2.6, .8, .62], side: [1.0, 2.34], mask: [.95, 2.78, .88, '#1e2328'], low: '#f1f1ee', body: '#f1f1ee', band: [.62, .7, '#8a9196'], bumper: [.38, '#6f767b'] }), lamps: [[.82, .58]], sign: [2.64, 2.82, .5] };
const citadis: TramModel = {
  id: 'citadis', swatch: '#e9e9e4', kmh: 70, len: 32.4, width: 2.4, height: 3.27, cap: 200, seats: 56, low: 100, built: '2000–', count: '8000+',
  look: { W: 2.4, skirt: .25, floor: .35, winBot: .95, winTop: 2.34, roof: 3.24, doorTop: 2.25, shoulder: .36, lean: .06, tumble: .05, tumbleTop: .5, crown: .03,
    bands: [[.38, '#6f767b'], [3.4, '#f1f1ee']], stripes: [[.62, .7, '#8a9196']], frame: '#1e2328', pane: 1.4, pillar: .09, roofCol: '#e6e7e6', end: '#2a2e33', doorCol: '#dfe0dd', doorGlass: [.9, 2.18], seat: '#5b2b36', floorCol: '#5c6266', pole: '#c9ccce', nose: citNose, pan: 'arm' },
  mods: [{ len: 8.75, front: 'nose', doors: [dbl(2.55, .85), dbl(6.9)], boxes: [[-3.2, .4, .3]] }, { len: 4.9, doors: [dbl(2.45)] }, { len: 5.1, doors: [], panto: 0 }, { len: 4.9, doors: [dbl(2.45)] }, { len: 8.75, front: 'nose', flip: true, doors: [dbl(2.55, .85), dbl(6.9)], boxes: [[-3.2, .4, .3]] }],
  joints: ['bellows', 'bellows', 'bellows', 'bellows'], bogies: [{ u: 4.3, base: 1.6, wheel: .59 }, { u: 16.2, base: 1.6, wheel: .59 }, { u: 28.1, base: 1.6, wheel: .59 }], sim: [6.9, 11.2, 21.2, 25.5],
};
// ---------------------------------------------------------------- Stadler Citylink, the VDV tram-train for AVG in Karlsruhe (class 492: 3 modules, the middle one on two bogies)
// AVG's yellow with a red skirt, a black mask around the windscreen inside a yellow frame, and a dark grey roof (photos of car 401; figures from Stadler's data sheet)
const CY = '#f6ab0c', CR = '#c8281c', CK = '#14171b', CG = '#3d4349';
const clNose: Nose = { rows: [[.3, 1.12], [.62, 1.32], [.98, 1.34], [1.22, 1.24], [1.7, 1.12], [2.3, .94], [2.9, .7], [3.25, .48], [3.6, .1]], p: .48,
  paint: (y, a) => y < .58 ? CR : y < .8 ? CY : y < 1.2 ? (a < .62 - (1.2 - y) * .35 ? CK : CY) : y > 3.3 ? CG : a < .6 ? (y < 1.28 || y > 3.0 ? CK : 'glass') : a < .72 ? CY : y > 1.3 && y < 2.86 ? 'glass' : y < 3.02 ? CK : CY, lamps: [[1.12, .5]], sign: [3.02, 3.22, .5] };
const citylink: TramModel = {
  id: 'citylink', swatch: CY, kmh: 100, len: 37.2, width: 2.65, height: 3.9, cap: 229, seats: 93, low: 100, built: '2025–', count: '75', ordered: true,
  look: { W: 2.65, skirt: .3, floor: .55, winBot: 1.28, winTop: 2.66, roof: 3.58, doorTop: 2.66, shoulder: .4, lean: .06, tumble: .05, tumbleTop: .7, crown: .04,
    bands: [[.58, CR], [3.4, CY]], frame: CY, pane: 1.7, pillar: .13, roofCol: CG, end: '#2a2e33', doorCol: CK, doorGlass: [.8, 2.54], doorEdge: CY, doorEdgeIn: true, seat: '#3c4148', floorCol: '#4b4f54', pole: '#c9ccce', nose: clNose, pan: 'arm', bellows: '#3a3f44' },
  mods: [{ len: 13.6, front: 'nose', doors: [dbl(6.5), dbl(9.6)], boxes: [[-5.6, 3.4, .28, CG]] }, { len: 10, doors: [], panto: 2.6, boxes: [[-4.2, 1.2, .28, CG]] }, { len: 13.6, front: 'nose', flip: true, doors: [dbl(6.5), dbl(9.6)], boxes: [[-5.6, 3.4, .28, CG]] }],
  joints: ['bellows', 'bellows'], bogies: [{ u: 3.9, base: 1.9, wheel: .7 }, { u: 15.6, base: 1.8, wheel: .7 }, { u: 21.6, base: 1.8, wheel: .7 }, { u: 33.3, base: 1.9, wheel: .7 }], sim: [6.5, 9.6, 27.6, 30.7],
};
// ---------------------------------------------------------------- SM53, bodies by Høka in Hønefoss. One-way cars: two coupled back to back here.
// light blue below the windows, cream above and on the roof, a steel kick strip at the bottom (photo of car 248 on Østbanen)
const SMB = '#86acd3', SMC = '#ede8d8', SMR = '#e2ddcd', SMS = '#a9afb3';
const smNose: Nose = { rows: [[.55, .72], [1.1, .8], [1.7, .78], [2.3, .64], [2.8, .44], [3.1, .26], [3.3, .1]], p: .62,
  paint: face({ glass: [1.72, 2.62, .9, .9], pillars: [.62], mask: [0, 0, 0, SMC], low: SMB, body: SMC, top: SMR, bumper: [.68, SMS] }), lamps: [[.86, 0]], stalk: true, sign: [2.68, 2.86, .34] };
const smRear: Nose = { rows: [[.55, .5], [1.2, .56], [1.8, .55], [2.4, .45], [2.9, .3], [3.3, .08]], p: .7,
  paint: face({ glass: [1.72, 2.62, .55, .55], low: SMB, body: SMC, top: SMR, bumper: [.68, SMS] }) };
const smDoors = [{ d: 1.75, w: 1.15, sides: [1] }, { d: 7.45, w: .8, sides: [1] }, { d: 12.85, w: 1.15, sides: [1] }];
const sm53: TramModel = {
  id: 'sm53', swatch: SMB, board: 'From Hønefoss with ❤️', kmh: 60, len: 30.0, width: 2.5, height: 3.3, cap: 116, seats: 36, low: 0, built: '1952–1958', count: '50',
  look: { W: 2.5, skirt: .55, floor: .9, winBot: 1.78, winTop: 2.62, roof: 3.2, doorTop: 2.58, shoulder: .5, lean: .06, tumble: .12, tumbleTop: 1.2, crown: .1,
    bands: [[.68, SMS], [1.72, SMB], [2.95, SMC]], frame: SMC, pane: 1.05, pillar: .13, roofCol: SMR, end: '#2f3236', doorCol: SMB, doorGlass: [1.5, 2.48], seat: '#7a4a2b', floorCol: '#5b4a3b', pole: '#b9b9b0', nose: smNose, rear: smRear, pan: 'diamond' },
  mods: [{ len: 14.7, front: 'nose', back: 'rear', doors: smDoors, panto: 3.2, board: [-5.6, 1.9] }, { len: 14.7, front: 'nose', back: 'rear', flip: true, doors: smDoors, panto: 3.2, board: [-5.6, 1.9] }],
  joints: ['coupler'], bogies: [{ u: 3.75, base: 1.8, wheel: .68 }, { u: 10.95, base: 1.8, wheel: .68 }, { u: 19.05, base: 1.8, wheel: .68 }, { u: 26.25, base: 1.8, wheel: .68 }], sim: [1.75, 7.45, 12.85, 12.85],
};
// ---------------------------------------------------------------- Tatra T3, in the red and cream of Prague. One-way cars: two coupled back to back.
const TR = '#c3161c', TC = '#f0e4c2';
const t3Nose: Nose = { rows: [[.45, .62], [.95, .72], [1.35, .7], [1.9, .56], [2.45, .36], [2.8, .2], [3.05, .06]], p: .6,
  paint: face({ glass: [1.38, 2.42, .74, .62], low: TR, body: TC, top: TC, mask: [2.48, 2.72, .3, '#15181b'], band: [1.25, 1.35, TC] }), lamps: [[1.02, .5]], sign: [2.5, 2.7, .26] };
const t3Rear: Nose = { rows: [[.45, .48], [1.0, .55], [1.4, .53], [2.0, .42], [2.6, .24], [3.05, .06]], p: .65,
  paint: face({ glass: [1.42, 2.4, .5, .45], low: TR, body: TC, top: TC, band: [1.25, 1.35, TC] }) };
const t3Doors = [{ d: 1.55, w: 1.34, sides: [1] }, { d: 6.95, w: 1.34, sides: [1] }, { d: 12.4, w: 1.34, sides: [1] }];
const t3: TramModel = {
  id: 't3', swatch: TR, kmh: 65, len: 29.2, width: 2.5, height: 3.05, cap: 110, seats: 25, low: 0, built: '1960–1999', count: '~14 000',
  look: { W: 2.5, skirt: .45, floor: .9, winBot: 1.38, winTop: 2.42, roof: 3.0, doorTop: 2.42, shoulder: .42, lean: .05, tumble: .14, tumbleTop: 1.0, crown: .05,
    bands: [[1.25, TR], [3.2, TC]], frame: '#cfc4a3', pane: 1.15, pillar: .09, roofCol: '#d8cfb5', end: '#2f3236', doorCol: TR, doorGlass: [1.4, 2.3], seat: '#8f2a22', floorCol: '#4e4a45', pole: '#9ea2a5', nose: t3Nose, rear: t3Rear, pan: 'diamond' },
  mods: [{ len: 14, front: 'nose', back: 'rear', doors: t3Doors, panto: 2.2, boxes: [[-4.8, -2.2, .16, '#a59d86']] }, { len: 14, front: 'nose', back: 'rear', flip: true, doors: t3Doors, panto: 2.2, boxes: [[-4.8, -2.2, .16, '#a59d86']] }],
  joints: ['coupler'], bogies: [{ u: 3.8, base: 1.9, wheel: .7 }, { u: 10.2, base: 1.9, wheel: .7 }, { u: 19.0, base: 1.9, wheel: .7 }, { u: 25.4, base: 1.9, wheel: .7 }], sim: [1.55, 6.95, 12.4, 12.4],
};
// ---------------------------------------------------------------- the tram drawn for the proposal (reference/tram-illustration.webp), the original model of this site
const forslag: TramModel = { id: 'forslag', swatch: '#f4f4f1', look: null, mods: [], joints: [], bogies: [], sim: [5.5, 12, 20, 26.5], kmh: 100, len: 32, width: 2.65, height: 3.6, cap: 0, seats: 0, low: 100, built: '', count: '', };

// The one-way pairs only have doors on the right of the leading car, so passengers there share the rear door between two sim doors.
export const MODELS: TramModel[] = [forslag, sl18, vario, avenio, citadis, citylink, sm53, t3];
export const modelOf = (id: string | null) => MODELS.find(m => m.id === id) ?? forslag;

/** Where a module starts and ends, metres behind the front of the model. */
export function spans(m: TramModel) { let u = 0; const gap = (i: number) => m.joints[i] === 'coupler' ? m.len - m.mods.reduce((a, b) => a + b.len, 0) : 0; return m.mods.map((d, i) => { const a = u; u += d.len + (i < m.joints.length ? gap(i) : 0); return [a, a + d.len] as [number, number]; }); }
/** Doors of the model on one side, as [u, width] behind the front. */
export function doorsOf(m: TramModel, side: number) { const sp = spans(m), o: [number, number][] = []; m.mods.forEach((d, i) => { for (const x of d.doors) { const s = d.flip ? -side : side; if (x.sides.includes(s)) o.push([d.flip ? sp[i][1] - x.d : sp[i][0] + x.d, x.w]); } }); return o.sort((a, b) => a[0] - b[0]); }
/** What the sim needs: the door u in its 32 m slot, and where along the floor there is room for seats. */
export function simLayout(m: TramModel) {
  const off = (TRAM_LEN - m.len) / 2; if (!m.look) return { off: 0, doors: [5.5, 12, 20, 26.5], room: [[0, TRAM_LEN]] as [number, number][], wide: 1, end: 0 };
  const right = doorsOf(m, 1).map(d => d[0]), doors = m.sim.map(u => right.reduce((a, b) => Math.abs(b - u) < Math.abs(a - u) ? b : a) + off);
  const room = spans(m).map(([a, b], i) => { const d = m.mods[i], f = d.flip ? d.back : d.front, r = d.flip ? d.front : d.back, cab = (e?: string) => e === 'nose' ? 2.4 : e === 'rear' ? 1.0 : .1; return [a + off + cab(f), b + off - cab(r)] as [number, number]; });
  // seats sit 0.2 m either side of their place; narrow and old cars pull the outer ones in
  const wide = Math.min(1, halfAt(profile(m.look), m.look.winBot) - .06 - .27);
  return { off, doors, room, wide, end: off + noseDepth(m.look.nose) + .25 };
}
/** The model's cars in the sim's slot, with the bogies each one stands on. One list per model, so that the riders and the drawing share the answers of lie(). */
const made = new Map<TramModel, Car[]>();
export function carsOf(m: TramModel): Car[] { if (!m.look) return SECTIONED; const done = made.get(m); if (done) return done; const { off } = simLayout(m); const o = spans(m).map(([a, b]) => ({ a: a + off, b: b + off, piv: m.bogies.filter(q => q.u > a && q.u < b).map(q => q.u + off) })); made.set(m, o); return o; }
/** Hands a model to the sim: its doors and seats, its top speed, how far it sticks out past the slot, and its floor height. */
/** Where a rider sits to look ahead: u back from the front of the sim's slot, l to the right, h above the rail. Just behind the cab, at the model's own floor height. */
export function rideEye(m: TramModel) { if (!m.look) return { u: 2.7, l: -.28, h: 1.92 }; return { u: (TRAM_LEN - m.len) / 2 + noseDepth(m.look.nose) + .55, l: -.28, h: Math.min(m.look.floor + 1.56, m.look.winTop - .36) }; } // high floors (T3, SM53) would put a standing eye above the windows, so sit a little lower
export function useInSim(m: TramModel) { const l = simLayout(m); setLayout(l.doors, l.room, l.wide, l.end); FIT.cars = carsOf(m); FIT.vmax = m.kmh / 3.6; FIT.over = Math.max(0, m.len - TRAM_LEN); FIT.floor = m.look?.floor ?? .36; }
