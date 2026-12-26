import { type P2 } from './kit';
/** The yellow terrace blocks in Heradsbygda: nine along Oppenåsen (1981) and five by Fjellveien (1983–84). Outlines, levels and doors only, no drawing.
 *  Outlines are from OpenStreetMap and roof heights from the laser scan. Eight flats to a block, garages under those by Fjellveien and terraces of 30–40 m² are from sale adverts.
 *  Four storeys of two flats each, stepping up the slope, fit those numbers; how deep each step is, and the windows, are our estimate. */
export interface Block { id: number; /** the lower corner to the south, the upper corner on the same side, the lower corner to the north */ a: P2; b: P2; c: P2; top: number; /** depth of a terrace */ step: number; /** a storey of garages below the flats */ garage?: boolean; /** entrance building at the upper end: across the slope from, to, and how far out */ annex?: [number, number, number] }
const opp = (id: number, a: P2, b: P2, c: P2, top: number, annex?: Block['annex']): Block => ({ id, a, b, c, top, step: 4.5, annex }), fj = (id: number, a: P2, b: P2, c: P2): Block => ({ id, a, b, c, top: 233.9, step: 4.2, garage: true });
export const BLOCKS: Block[] = [
  opp(1041644890, [-3380.3, 2075.3], [-3356.7, 2089.4], [-3388, 2088], 220.3, [4.5, 10.6, 2.3]), opp(1041644892, [-3392, 2102.9], [-3368.7, 2117], [-3399.7, 2115.7], 223.4, [7.5, 15, 1.5]), opp(1041644893, [-3407.5, 2128.6], [-3383.8, 2142.8], [-3415.2, 2141.3], 224.3),
  opp(1041644895, [-3422.8, 2154.3], [-3399.2, 2168.5], [-3430.5, 2167.1], 224.9, [9.4, 14.9, 2.4]), opp(1041644897, [-3436.4, 2181.1], [-3412.8, 2195.3], [-3444.1, 2193.8], 224.4), opp(1041645085, [-3448.6, 2208.6], [-3425, 2222.7], [-3456.3, 2221.4], 226.6),
  opp(1041645087, [-3460.4, 2236.1], [-3436.8, 2250.5], [-3468.2, 2248.9], 228.2, [8.4, 12.9, 2.8]), opp(1041645089, [-3463.4, 2269.2], [-3439.8, 2283.4], [-3471.1, 2282], 232.5, [7.3, 14, 2.2]), opp(1041644907, [-3472.4, 2298.9], [-3447.4, 2313.7], [-3480, 2311.6], 235.8, [3.7, 7.7, 2.7]),
  fj(1041644758, [-3075.9, 1798.1], [-3052.6, 1813.4], [-3084.1, 1810.5]), fj(1041644759, [-3090.8, 1820.4], [-3067.5, 1836], [-3099.1, 1832.8]), fj(1041644760, [-3105.6, 1842.9], [-3082.4, 1858.2], [-3113.8, 1855.2]), fj(1041644761, [-3120.5, 1865.3], [-3097.2, 1880.9], [-3128.7, 1877.6]),
  { id: 1041644741, a: [-3144.9, 1879], b: [-3132.3, 1896.6], c: [-3156.9, 1887.6], top: 230.25, step: 2.2 },
];
export const TERRACE_BUILDINGS = BLOCKS.map(b => b.id);
export const STOREY = 2.8, LEVELS = 4;
const len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const size = (b: Block) => ({ L: len(b.a, b.b), W: len(b.a, b.c) });
/** Floor of storey k; -1 is the garages. */
export const floor = (b: Block, k: number) => b.top - (LEVELS - k) * STOREY;
/** Where along the side of the house the ground reaches storey k, so that one can walk in there; null if it never does. */
export function door(b: Block, k: number, ground: (u: number) => number) { const { L } = size(b), f = floor(b, k); for (let u = k * b.step + 1.6; u < L - 1.4; u += .2) if (ground(u) >= f - .15) return ground(u) < f + .9 ? u : null; return ground(L - 1.4) > f - 1.2 ? L - 1.4 : null; }
/** Inside a block, a little margin included, in local metres. */
export const inBlock = (x: number, n: number, m = 1.5) => BLOCKS.some(b => { const { L, W } = size(b), dx = (b.b[0] - b.a[0]) / L, dy = (b.b[1] - b.a[1]) / L, X = x - b.a[0], Y = n - b.a[1], u = X * dx + Y * dy, v = Y * dx - X * dy; return u > -m && u < L + (b.annex?.[2] ?? 0) + m && v > -m && v < W + m; });
/** x, z in the scene: no automatic trees or parked cars here. */
export const terraceClear = (x: number, z: number) => x < -3040 && x > -3500 && z < -1780 && z > -2340 && inBlock(x, -z);
