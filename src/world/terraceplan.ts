import { type P2 } from './kit';
/** The terrace blocks in Heradsbygda: nine along Oppenåsen (1981), four of them yellow and five red, and five yellow ones by Fjellveien (1983–84). Outlines, levels and doors only, no drawing.
 *  Outlines are from OpenStreetMap, heights from the laser scan, and storeys, setbacks and entrances after three photos of Oppenåsen. In one the block south of the side road is red, with its yellow neighbour beyond, and at least two more red ones follow it; that the two southernmost are red too is assumed.
 *  The blocks by Fjellveien are not in the photos. They follow the same type, with garages by the lane that crosses under them on the map. */
export interface Block { id: number; /** the lower corner to the south, the upper corner on the same side, the lower corner to the north */ a: P2; b: P2; c: P2; top: number; red?: boolean; /** height of a storey */ h: number; /** depth of a terrace */ step: number; /** a storey below the lowest balcony */ under: boolean; /** depth of the lower part at the upper end, where one walks in two storeys below the roof */ back: number; /** where along the side a lane runs up to garages */ lane?: number; /** middle of the road in front: metres below the house */ road?: number; /** what sticks out at the upper end: across the slope from, to, and how far */ annex?: [number, number, number] }
/** scan: the height most of the roof has in the laser scan, which is the lower part and the terrace level with it, one storey below the top. */
const opp = (id: number, a: P2, b: P2, c: P2, scan: number, red: boolean, road?: number, annex?: Block['annex']): Block => ({ id, a, b, c, top: scan + 2.7, red, h: 2.7, step: 5.3, under: true, back: 4.5, road, annex }), fj = (id: number, a: P2, b: P2, c: P2): Block => ({ id, a, b, c, top: 233.9, h: 2.8, step: 4.4, under: true, back: 0, lane: 6.5 });
export const BLOCKS: Block[] = [
  opp(1041644890, [-3380.3, 2075.3], [-3356.7, 2089.4], [-3388, 2088], 220.3, true, undefined, [4.5, 10.6, 2.3]), opp(1041644892, [-3392, 2102.9], [-3368.7, 2117], [-3399.7, 2115.7], 223.4, true, 12, [7.5, 15, 1.5]), opp(1041644893, [-3407.5, 2128.6], [-3383.8, 2142.8], [-3415.2, 2141.3], 224.3, true, 7.7),
  opp(1041644895, [-3422.8, 2154.3], [-3399.2, 2168.5], [-3430.5, 2167.1], 224.9, true, 8.3, [9.4, 14.9, 2.4]), opp(1041644897, [-3436.4, 2181.1], [-3412.8, 2195.3], [-3444.1, 2193.8], 224.4, true, 10.2), opp(1041645085, [-3448.6, 2208.6], [-3425, 2222.7], [-3456.3, 2221.4], 226.6, false, 13.3),
  opp(1041645087, [-3460.4, 2236.1], [-3436.8, 2250.5], [-3468.2, 2248.9], 228.2, false, 16, [8.4, 12.9, 2.8]), opp(1041645089, [-3463.4, 2269.2], [-3439.8, 2283.4], [-3471.1, 2282], 232.5, false, undefined, [7.3, 14, 2.2]), opp(1041644907, [-3472.4, 2298.9], [-3447.4, 2313.7], [-3480, 2311.6], 235.8, false, 22.5, [3.7, 7.7, 2.7]),
  fj(1041644758, [-3075.9, 1798.1], [-3052.6, 1813.4], [-3084.1, 1810.5]), fj(1041644759, [-3090.8, 1820.4], [-3067.5, 1836], [-3099.1, 1832.8]), fj(1041644760, [-3105.6, 1842.9], [-3082.4, 1858.2], [-3113.8, 1855.2]), fj(1041644761, [-3120.5, 1865.3], [-3097.2, 1880.9], [-3128.7, 1877.6]),
  { id: 1041644741, a: [-3144.9, 1879], b: [-3132.3, 1896.6], c: [-3156.9, 1887.6], top: 230.25, h: 2.8, step: 2.8, under: false, back: 0, lane: 10.8 },
];
export const TERRACE_BUILDINGS = BLOCKS.map(b => b.id);
/** Terraced storeys; the one below the balcony is number -1. */
export const LEVELS = 4;
const len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const size = (b: Block) => ({ L: len(b.a, b.b), W: len(b.a, b.c) });
export const floor = (b: Block, k: number) => b.top - (LEVELS - k) * b.h;
/** Where along the side of the house the ground reaches storey k, so that one can walk in there; null if it never does. */
export function door(b: Block, k: number, ground: (u: number) => number) { const { L } = size(b), f = floor(b, k); for (let u = Math.max(0, k) * b.step + 1.6; u < L - b.back - 1.4; u += .2) if (ground(u) >= f - .15) return ground(u) < f + .9 ? u : null; return null; }
/** Inside a block, a little margin included, in local metres. */
export const inBlock = (x: number, n: number, m = 1.5) => BLOCKS.some(b => { const { L, W } = size(b), dx = (b.b[0] - b.a[0]) / L, dy = (b.b[1] - b.a[1]) / L, X = x - b.a[0], Y = n - b.a[1], u = X * dx + Y * dy, v = Y * dx - X * dy; return u > -m && u < L + (b.annex?.[2] ?? 0) + m && v > -m && v < W + m; });
/** x, z in the scene: no automatic trees or parked cars here. */
export const terraceClear = (x: number, z: number) => x < -3040 && x > -3500 && z < -1780 && z > -2340 && inBlock(x, -z);
