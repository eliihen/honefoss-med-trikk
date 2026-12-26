/** Søndre torv: outlines and levels, no drawing (world/torv.ts draws it).
 *  Traced from the municipality's sketch of where the pavilion is to stand (Ringerikes Blad, 25 December 2026). The sketch was fitted to the outlines of the houses round
 *  the square: 11.81 pixels to a metre, north up, a few centimetres off. What the sketch shows in brown and with thin lines is new; the grey is there today.
 *  That the terrace and its steps are there today can be seen in the laser scan too: level at 79.8, and 0.7 m down to the street in the east. */
export type P = [number, number];
/** From pixels in the sketch to metres east and north. */
export const px = (x: number, y: number): P => [(x - 340.22) / 11.811 - 105, -265 - (y - 518.47) / 11.811];
const all = (...p: P[]) => p.map(q => px(...q));
/** A direction in the sketch, as a unit vector east and north. */
const way = (x: number, y: number): P => { const l = Math.hypot(x, y); return [x / l, -y / l]; };

/** The upper edge of the steps: from the north side, down along the houses in the east, and back west towards the middle of the square. */
export const EDGE = all([267, 110], [363, 58], [470, 385], [197, 537]);
/** The rest of the way round the terrace, where it runs level into the street. */
export const TERRACE: P[] = [...EDGE, ...all([100, 345], [60, 250], [150, 170])];
export const TOP = 79.98, LIFT = .18, TREAD = .38, RISE = .145, STEPS = 6;
export const inside = (x: number, n: number, p: P[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** The edge moved d metres out from the terrace, with sharp corners. */
export function outward(d: number): P[] {
  const n = EDGE.slice(1).map((b, i): P => { const a = EDGE[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return EDGE.map((p, i): P => { const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = d / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
}
/** Distance to the edge of the steps, and the nearest point on it. */
function toEdge(x: number, n: number) { let d = 1e9, at: P = [0, 0]; for (let i = 0; i + 1 < EDGE.length; i++) { const [ax, ay] = EDGE[i], ux = EDGE[i + 1][0] - ax, uy = EDGE[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (n - ay) * uy) / (ux * ux + uy * uy))), q: P = [ax + ux * t, ay + uy * t], e = Math.hypot(x - q[0], n - q[1]); if (e < d) { d = e; at = q; } } return { d, at }; }
type Patch = { y: Float32Array; at(a: Float32Array, x: number, z: number): number; dig(p: P[], top: (e: number, n: number) => number): void };
/** The scan has a soft slope where the steps are. Cuts it down to the street below them. */
export function digSteps(patch: Patch) {
  const was = patch.y.slice(), W = TREAD * STEPS + .4;
  patch.dig([...EDGE, ...outward(W).reverse()], (e, n) => { const { d, at } = toEdge(e, n); if (d < .05) return 1e9; const k = (W + 1.4) / d; return patch.at(was, at[0] + (e - at[0]) * k, -(at[1] + (n - at[1]) * k)); });
}
type Height = (x: number, n: number) => number;
/** Height of the paving, away from the steps. */
export const paved = (h: Height, x: number, n: number) => inside(x, n, TERRACE) ? Math.max(TOP, h(x, n) + LIFT) : h(x, n) + LIFT;

/** The pavilion: eight sides, with corners due north, east, south and west. R is to the corners of the roof as drawn, 8.1 m across. The heights are ours. */
export const PAVILION = { at: px(412.5, 362), R: 4.05, posts: 3.4, floor: 3.72, step: .3, eave: 3.15, top: 5.55 };
export const corner = (r: number, i: number, at = PAVILION.at): P => [at[0] + r * Math.cos(i * Math.PI / 4), at[1] + r * Math.sin(i * Math.PI / 4)];
/** Something with a place and the direction of its long side. */
export interface Thing { at: P; d: P }
const row = (d: P, ...p: P[]): Thing[] => p.map(q => ({ at: px(...q), d }));
const A = way(20, -9), B = way(273, -152), C = way(245, -115.5), E = way(107, 327), S = way(20, 42);
/** New: tables with a bench on both sides on Byterrassen, under the string of lights. */
export const TABLES = row(A, [189, 293], [231, 272], [271, 250], [215, 347], [257, 325], [298, 307]);
/** New: tables along the steps and in front of the playground, with a new bench on one side and one of today's on the other. */
export const LOUNGE = [...row(B, [260, 479], [286, 465], [311, 451], [337, 437]), ...row(C, [381, 787], [417, 769], [460, 748], [488, 733], [534, 711], [576, 689])];
export const NEW_PLANTERS = [...row(A, [211, 284], [253, 264], [237, 338], [278, 318]), ...row(B, [244, 496], [360, 431])];
/** New: the four masts that carry the lights, in order round Byterrassen. */
export const MASTS = all([168, 263], [265, 216], [320, 334], [222, 382]);

// ---- there today
export const FOUNTAIN = { at: px(435, 604), R: 2.03 };
export const TREES = all([129, 142], [226, 90], [225, 536], [508, 437], [537, 525], [569, 611], [598, 691], [512, 733], [444, 768], [361, 808], [407, 878], [452, 967]);
/** Trees in raised beds in the steps. */
export const BED_TREES = row(E, [373, 64], [404, 157], [440, 260], [474, 353]);
export const LAMPS = all([198, 525], [460, 382], [56, 229], [346, 814], [480, 750], [561, 711], [602, 746], [662, 880]);
/** The benches along the steps and the low kerb, on the side away from the tables in LOUNGE. */
export const LOUNGE_BENCH = 1.02;
export const BENCHES = [...row(E, [528, 504], [545, 551], [557, 583], [387, 163], [421, 261]), ...row(S, [369, 828], [388, 870], [411, 912], [431, 953])];
export const PLANTERS = [...row(A, [109, 331], [159, 432], [233, 577]), ...row(A, [128, 384], [261, 530])];
/** The municipality's power cabinet, which the pavilion is to stand close to, and one by the street. */
export const CABINETS = row(E, [405, 213], [247, 616]);
export const PLAYGROUND = all([431, 803], [590, 731], [663, 893], [504, 965]);
export const KERB = all([530, 478], [606, 692], [358, 808]);
export const CAFES = all([322, 104], [349, 90], [368, 143], [343, 158], [317, 167], [409, 807], [423, 832], [398, 847], [434, 857], [446, 881], [421, 893], [458, 905], [433, 918], [470, 928], [447, 941]);
export const TENT = { at: px(493, 498), d: E, r: 3.1 };
