import type { P2 } from './kit';
import { inside } from './stationplan';
/** The Øya project (plan 387, adopted by the council on 7 May 2026): outlines, heights, levels and paths only, no drawing. Local metres east and north; heights above sea.
 *  The houses are simple stepped blocks of our own, not those in the illustration booklet: Eline chose the ones the model had before the booklet was traced. They were changed only where the plan or
 *  the new paths ask for it: the business building is one storey lower and a little smaller and further east, one block starts with three storeys instead of four, one is 2 m shorter by the
 *  stair from the footbridge, and the small house by the falls stands back from Elvelangs. They keep to the provisions on height (at most +113, and +109.5 by the street KV2; down in steps to +99.9 by
 *  Arnemannsveien 7 and +96.6 by the small boiler house) and on area, but stand 6 to 8 m apart, and the plan wants 14 m where yards and playgrounds lie between.
 *  The streets, levels, the southern paths and the dam are traced from the vector drawings in the booklet (Norconsult, 11 April 2025); the paths between the blocks are ours. */
export type Block = 'F1' | 'B1' | 'B2' | 'B3' | 'K3';
/** A stack of storeys: corner, width, depth, number of storeys and colour. The first is the whole footprint, and the next ones stand on it, drawn in. */
export interface Tier { x: number; n: number; w: number; d: number; floors: number; color: string }
export interface House { block: Block; name: string; o: P2; dir: P2; style: 'housing' | 'office'; floor: number; base: number; tiers: Tier[] }
const ROW: { o: P2; dir: P2 } = { o: [-239, 0], dir: [1, -.075] };
const flats = (block: Block, name: string, ...tiers: Tier[]): House => ({ block, name, ...ROW, style: 'housing', floor: 3.15, base: 85.05, tiers });
export const HOUSES: House[] = [
  { block: 'F1', name: 'office', o: [-280.5, 21.5], dir: [1, -.12], style: 'office', floor: 3.55, base: 85.45, tiers: [{ x: 0, n: 0, w: 28, d: 24, floors: 2, color: '#d2c4ad' }, { x: 2, n: 4, w: 24, d: 20, floors: 6, color: '#ddd4c4' }] },
  flats('B1', 'west', { x: 0, n: 18, w: 19, d: 24, floors: 4, color: '#dfd5c5' }, { x: 2, n: 25, w: 16, d: 17, floors: 3, color: '#e2d9cb' }),
  flats('B1', 'south', { x: 25, n: 3, w: 21, d: 22, floors: 4, color: '#cbb99e' }, { x: 29, n: 12, w: 17, d: 13, floors: 3, color: '#ded7c7' }),
  flats('B1', 'north', { x: 25, n: 32, w: 21, d: 13, floors: 4, color: '#d9cebc' }, { x: 29, n: 34, w: 17, d: 11, floors: 3, color: '#e1d8c8' }),
  flats('B2', 'south', { x: 53, n: -6, w: 24, d: 23, floors: 3, color: '#d4c4b3' }, { x: 56, n: 2, w: 20, d: 15, floors: 4, color: '#e4d9ca' }),
  flats('B2', 'north', { x: 54, n: 24, w: 23, d: 16, floors: 5, color: '#b0775b' }, { x: 58, n: 27, w: 19, d: 13, floors: 2, color: '#dbcbbb' }),
  flats('B3', 'south', { x: 85, n: -18, w: 23, d: 22, floors: 3, color: '#dfd8ca' }, { x: 87, n: -9, w: 21, d: 13, floors: 2, color: '#c9c2b2' }, { x: 92, n: -6, w: 16, d: 10, floors: 2, color: '#e3d9c9' }),
  flats('B3', 'north', { x: 84, n: 11, w: 24, d: 17, floors: 4, color: '#d1bc9f' }, { x: 90, n: 14, w: 18, d: 14, floors: 3, color: '#dacdbc' }),
  { block: 'K3', name: 'falls', o: [-183, 51.9], dir: [1, 0], style: 'office', floor: 3.65, base: 84.4, tiers: [{ x: 0, n: 0, w: 21.4, d: 9.4, floors: 2, color: '#b0775b' }] },
];
/** How high the technical room reaches above the roof. */
export const PLANT = 1.2;
/** The top of each tier, from the ground up, without the technical room. */
export const tops = (h: House) => { let z = h.base; return h.tiers.map(t => z += t.floors * h.floor); };
export const toWorld = ({ o, dir }: Pick<House, 'o' | 'dir'>, u: number, v: number): P2 => { const L = Math.hypot(...dir), X = dir[0] / L, N = dir[1] / L; return [o[0] + X * u - N * v, o[1] + N * u + X * v]; };
/** The four corners of a tier, counterclockwise. */
export const corners = (h: House, t = h.tiers[0]): P2[] => [toWorld(h, t.x, t.n), toWorld(h, t.x + t.w, t.n), toWorld(h, t.x + t.w, t.n + t.d), toWorld(h, t.x, t.n + t.d)];
/** The house over a point, or within `near` metres of it. */
export const houseAt = (x: number, n: number, near = 0) => HOUSES.find(h => { const L = Math.hypot(...h.dir), X = h.dir[0] / L, N = h.dir[1] / L, a = x - h.o[0], b = n - h.o[1], u = a * X + b * N, v = b * X - a * N, t = h.tiers[0]; return u > t.x - near && u < t.x + t.w + near && v > t.n - near && v < t.n + t.d + near; });
export const REGION: P2[] = [[-291.8,49.8],[-234.7,60.5],[-119.7,22.2],[-120.6,15.6],[-123.3,15.5],[-123.4,-27.5],[-124.3,-43],[-127.2,-46.6],[-130.5,-48],[-163,-54],[-175,-54.8],[-183.9,-54.8],[-199.2,-51.4],[-204.8,-49.9],[-221.6,-43.2],[-237,-31.5],[-245,-25],[-257.6,-13.9],[-263.1,-7.1],[-268.2,0.2],[-272.9,7.7],[-282.1,23.2],[-286.2,29.4],[-289.5,35],[-294,46.5]];
/** A path: a band of width w along a line. */
function band(p: P2[], w = 2.6): P2[] { return [...aside(p, -w / 2), ...aside(p, w / 2).reverse()]; }
/** Paths between the blocks, in the axes of the rows, and along the river to the stair from the footbridge. */
const between = (...p: P2[]) => band(p.map(([u, v]) => toWorld(ROW, u, v)));
const WALKS: P2[][] = [
  between([22, 3], [22, 45.5]), between([49.7, -7], [49.7, 42]), between([80.7, -22], [80.7, 33]),
  between([22, 28.5], [49.7, 28.5]), between([49.7, 20.5], [80.7, 20.5]), between([80.7, 7.5], [110.5, 7.5]),
  band([[-201.5, -10.5], [-198.5, -7.6], [-194, -6.3], [-189.8, -7.5]]), band([[-216.8, 5], [-217, 1]]), band([[-160.4, -27.6], [-156, -30.5], [-152.4, -33.6]]),
  band([[-241, 57.2], [-232, 57.2], [-213, 50.9], [-206.5, 48.4], [-200.5, 46.2], [-194, 44], [-186.2, 41.4]], 2.2),
];
/** Outlines of what lies on the grass, each followed by its holes. */
export const GROUND: Record<'pave' | 'walk' | 'lane' | 'play' | 'rain', P2[][][]> = {
  pave: [[[[-207.2,-47.1],[-206.3,-42.7],[-204.2,-37.1],[-201.4,-32],[-199.8,-29.7],[-196.8,-26.3],[-175.2,-38.9],[-173.3,-36.1],[-169.1,-42.6],[-165.6,-40.4],[-166.4,-39],[-165.4,-38.3],[-162.3,-42.8],[-159,-41.8],[-155.6,-39.6],[-154,-38],[-152.6,-35.9],[-151.5,-33.3],[-147.6,-34.9],[-149.3,-38.3],[-151.2,-41],[-153,-42.8],[-155.9,-44.6],[-159.9,-46.3],[-164.1,-46.7],[-168.3,-46.3],[-170.7,-45.5],[-172.3,-44.7],[-185.3,-37.1],[-196.1,-32.4],[-197.4,-32.3],[-198.4,-32.6],[-201.4,-34.4],[-202.6,-37],[-203.7,-39.9],[-204.2,-42.5],[-204.5,-45.6],[-204.4,-48.5]]],[[[-270.3,20],[-267.3,19.7],[-263.6,9.3],[-262.4,8.4],[-261.3,8.5],[-256.1,11.6],[-251.4,14.6],[-249.9,20.4],[-243.5,28.5],[-242.4,36],[-242.4,58],[-239.9,58.5],[-239.8,36],[-239.9,28],[-240.3,22.5],[-246.8,17],[-208.8,-8.5],[-204.2,-10.6],[-198.8,-10],[-197.6,-13],[-197.2,-23.2],[-196.8,-26.3],[-199.8,-29.7],[-200.5,-30.7],[-204,-27.9],[-208.7,-25.4],[-209.5,-25.3],[-210.5,-25.7],[-213.9,-28.1],[-215,-32.8],[-217.7,-31.8],[-218,-30.5],[-218.6,-29.6],[-224.7,-25.7],[-226,-25.3],[-235.9,-24.2],[-253.7,-9.4],[-256.1,-7.2],[-258.2,-4.7],[-260.9,-0.6],[-264.8,8.3],[-265.1,8.4],[-265,8.7]],[[-257.7,-0.7],[-224.3,-23.1],[-215.6,-9.9],[-249.3,12.8]]],[[[-220.2,-39],[-219.7,-37.5],[-215.7,-38.8],[-214.6,-39.9],[-214.3,-39.9],[-213.6,-41.6],[-213.4,-41.7],[-213.6,-41.9],[-213.5,-42.9],[-213.8,-44.1],[-216.4,-43],[-216.2,-41.3],[-217,-40.1]]],[[[-287.5,32.6],[-294,46.5],[-291.8,49.8],[-252.8,57],[-251.5,50],[-256,43],[-277.7,45.2],[-278.8,35.9]]],[[[-287.3,31.7],[-278.9,34.9],[-280.4,21.5],[-276.2,21],[-267.7,-0.3],[-272.9,7.7]]]],
  walk: WALKS.map(p => [p]),
  lane: [[[[-276.6,21],[-270.3,20.2],[-261.6,1],[-259.2,-3.3],[-256.8,-6.4],[-253.7,-9.4],[-235.9,-24.2],[-232.3,-26.5],[-210.6,-34.4],[-209,-34.4],[-207.6,-33.5],[-205.8,-30.5],[-204,-27.9],[-200.5,-30.7],[-200.9,-31.2],[-202.7,-34.1],[-202.7,-34.6],[-203,-34.7],[-205.7,-40.9],[-207.3,-47.1],[-213.7,-44.2],[-213.5,-42.5],[-213.8,-41.1],[-214.5,-39.8],[-215.6,-39],[-233.3,-32.7],[-238.5,-29.8],[-257.6,-13.9],[-263.1,-7.1],[-267.5,-0.7],[-276.1,19.6]]]],
  play: [[[[-196.6,-24.5],[-188.4,-24.5],[-188,-9.2],[-196.8,-9.2]]]],
  rain: [[[[-162,36],[-203.9,49.8],[-203.9,50.2],[-120.8,22.6],[-120.9,22.2],[-123.4,22.9],[-123.4,15.7],[-123.7,15.7],[-123.8,23.2],[-130,25.2],[-130.1,21.2],[-130.3,21.1],[-130.5,25.4],[-136.7,27.5],[-136.8,26.7],[-137.1,26.6],[-137.2,27.7],[-156.5,34.1],[-156.6,17.7],[-157.4,17.6]]],[[[-165.1,-38.3],[-161.3,-37.8],[-158.8,-37.1],[-157.4,-36.4],[-154.7,-38.5],[-156,-39.8],[-158.3,-41.4],[-160.9,-42.4],[-162.3,-42.7]]],[[[-214.7,-32.7],[-213.8,-28.2],[-213.3,-27.6],[-210.5,-25.8],[-209.5,-25.4],[-208.7,-25.5],[-204.2,-27.9],[-205.8,-30.3],[-206.1,-30.4],[-206,-30.7],[-206.8,-32],[-207.1,-32.1],[-207,-32.4],[-207.6,-33.5],[-209.1,-34.3],[-210.5,-34.3]]],[[[-234.2,-32.3],[-220,-37.5],[-220.3,-38.7],[-220.6,-38.9],[-216.9,-40.4],[-216.4,-41.5],[-216.4,-42.5],[-216.7,-42.7],[-216.6,-43],[-204.5,-48.6],[-204.3,-50],[-221.6,-43.2],[-237,-31.5],[-245,-25],[-248.4,-21.9],[-238.5,-29.9]]],[[[-245.8,17.9],[-209.4,-5.7],[-209.1,-6.1],[-208.9,-8.2],[-246.6,17.1]]],[[[-234.1,-25.4],[-235.2,-24.5],[-226,-25.4],[-224.7,-25.8],[-218.6,-29.7],[-218.1,-30.5],[-217.9,-31.5],[-230.3,-27.2]]],[[[-230.8,45.3],[-230.9,45.4],[-230.9,56.7],[-219.8,53.1]]],[[[-263.5,9.4],[-266.7,16.8],[-265.6,21.4],[-255.2,21.4],[-254.4,18.2],[-255.8,12.3],[-256.2,11.7],[-261.3,8.6],[-262.4,8.5],[-263,8.8]]],[[[-266,50.4],[-261.9,53.1],[-261.2,53],[-260.4,52.6],[-258.4,50.4]]]],
};
/** Spot heights: printed in the illustration plan inside the site, and today's ground where streets come in along the edge. */
const SPOTS: [number, number, number][] = [
  [-205, 22, 84.7], [-139, 0, 84.7], [-150, 2, 84.7], [-168, 28, 84.3], [-158, 31, 84], [-150, 29, 84], [-128, 21, 84], [-148, -25, 84.94], [-232, 18, 84.4], [-210, -6, 84.4], [-261, 16, 84.7], [-262, 9, 84.7], [-227, 52, 84.5], [-212, -29, 84.5], [-216, 46, 84.6], [-195, 46, 84.5],
  [-185, 42.5, 84.3], [-160, -44, 83.6], [-172, -42, 83.5], [-169, -34, 83.6], [-234, 45, 84.9], [-235, 30, 84.9], [-238, 57.5, 85.3], [-246, 24, 84.9], [-199, -14, 84.7], [-184, 12, 84.5], [-274, 29, 85.1], [-281, 27, 85.3], [-272, 12, 85.1], [-262, -5, 85], [-248, -15, 84.9], [-232, -27, 84.7],
  [-234, -32, 84.8], [-214, -38, 84.3], [-207, -48, 83.9], [-221, -42, 84.5], [-197, -49, 83.9], [-184, -53, 83.6], [-172, -53.5, 83.5], [-160, -51, 83.6], [-145, -48, 83.8], [-129, -45, 84], [-126, -35, 84], [-180, -40, 83.8], [-190, -30, 84.3], [-226, 0, 84.5], [-240, 0, 84.7], [-236, -12, 84.7], [-222, -14, 84.6]];
const ramp = (t: number, a: number, b: number) => a + (b - a) * Math.max(0, Math.min(1, t));
/** Where the upper square ends in the open, with a wall down to the lane: a line west of the house. Above 0 is up on the square. */
export const BRINK = -278.6, brink = (x: number, n: number) => n - 34.5 - .3 * (x + 282.6);
/** The grass bank east of the business building, from the upper square down to the yard: how far up it a point is, from 0 to 1. */
const bank = (x: number, n: number) => Math.max(0, Math.min(1, ((n - 41.8) * .903 - (x + 250.2) * .43) / 7));
/** The upper square in the west, one storey up, and round behind the business building, whose walls hide the step on that side. */
export const upper = (x: number, n: number) => x < BRINK ? brink(x, n) > 0 : n > (x < -249.8 ? 43.8 - .12 * (x + 277.6) : 41.8) && x < -239.3 && bank(x, n) > 0;
/** The new ground inside REGION. up: which side of the brink to take, for a point on it. */
export function level(x: number, n: number, up = upper(x, n)) {
  let s = 0, w = 0; for (const [a, b, h] of SPOTS) { const k = 1 / ((a - x) ** 2 + (b - n) ** 2 + 2) ** 2; s += h * k; w += k; } s /= w; if (!up) return s;
  const top = x < -288 ? ramp((-288 - x) / 4, 89, 89.7) : ramp((x + 252.9) / 13.6, 89, 85.4); return x < BRINK ? top : s + (top - s) * bank(x, n);
}
export const inRegion = (x: number, n: number) => x > -294.1 && x < -119.6 && n > -54.9 && n < 60.6 && inside(x, n, REGION);

/** The timber deck on the dam, from Arnemannsveien to the viewpoint over the falls. */
export const DECK: P2[] = [[-284, 51.3], [-234.7, 60.5], [-229.5, 61.5], [-224.5, 60], [-222.7, 58], [-215.5, 55.5], [-214.3, 59.8], [-211, 59], [-211, 66.5], [-202, 68], [-199.5, 65.6], [-196.1, 66.9], [-194.8, 69.8], [-195.3, 73], [-197.3, 74.2], [-200, 73.7], [-201.2, 72], [-284.9, 56.3]];
export const deckAt = (x: number) => x < -262 ? ramp((-262 - x) / 22, 88.6, 90) : x < -228 ? ramp((x + 262) / 34, 88.6, 88.2) : ramp((x + 228) / 24, 88.2, 87.5);
/** Elvelangs down along the river wall: middle line and height, from the viewpoint to Pipeplassen. The heights are within 0.6 m of those printed in the plan, evened out so that no part is steeper than the rest; where the wall is higher today the path is dug in. */
export const PATH: [number, number, number][] = [[-196.5, 67.3, 87.35], [-192, 68.3, 86.7], [-183.5, 70.2, 85.4], [-172, 70.9, 83.6], [-161, 71.4, 81.9], [-154.5, 72.2, 80.95], [-144, 74.4, 80], [-134.6, 76, 79.45], [-132.7, 75, 79.35], [-130.3, 63.4, 78.75], [-129, 62, 78.55], [-126.2, 62.3, 78.2]];
/** Half the width of the path. */
export const HALF = 1.5;
/** Edges of a band along a line, d metres to the left of it. */
export function aside(p: number[][], d: number): P2[] { return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], x = b[0] - a[0], n = b[1] - a[1], L = Math.hypot(x, n); return [q[0] - n / L * d, q[1] + x / L * d]; }); }
/** Where the path is dug into today's river wall. */
const DUG = PATH.slice(0, 6);
export const TRENCH: P2[] = [...aside(DUG, -HALF - .15), ...aside(DUG, HALF + .15).reverse()];
export function pathAt(x: number, n: number): { d: number; h: number } {
  let d = 1e9, h = 0; for (let i = 0; i + 1 < PATH.length; i++) { const a = PATH[i], b = PATH[i + 1], X = b[0] - a[0], N = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (n - a[1]) * N) / (X * X + N * N))), e = Math.hypot(x - a[0] - X * t, n - a[1] - N * t); if (e < d) { d = e; h = a[2] + (b[2] - a[2]) * t; } } return { d, h };
}
/** The footbridge over the penstock and its stair down to the yard. */
export const BRIDGE = { a: [-206.2, 51.2] as P2, b: [-203, 61.5] as P2, h: 87.85, w: 2.4, foot: [-199.6, 47.6] as P2 };
const paved = (x: number, n: number) => [...WALKS, ...GROUND.play.map(p => p[0])].some(p => [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].some(([a, b]) => inside(x + a, n + b, p)));
/** Trees in the yards, from the illustration plan where no house or path of ours is, and along the river, from the cover. */
export const TREES: P2[] = ([[-122.2, 20.2], [-127.5, 22.4], [-133.7, 23.9], [-144.6, -2.9], [-143.9, 1], [-144, -9], [-144, -13.4], [-145.2, 28.4], [-149.4, 29.4], [-155, 27.4], [-154.5, 31.3], [-161.7, -36.2], [-160.4, -32.7], [-157.7, -35.2], [-176.5, 14.3], [-179.6, -33.8], [-176.2, -35.1], [-185.1, 1.5], [-182.4, 4], [-182.4, 18], [-184.3, 13.4],
  [-187.8, -49.8], [-191.6, 6.5], [-187, 8.3], [-194.4, 3.6], [-193.1, -49.3], [-191.5, -46.5], [-193.4, -3.9], [-199, -35.6], [-194.2, -36.6], [-196.4, -7.3], [-200.7, -47.8], [-196.5, -46.5], [-200.8, -43.9], [-204.4, 24.1], [-204.6, 19.5], [-208.1, -30.6], [-212.9, -28.6], [-212.6, -31.8], [-214.3, 24.3], [-215, 20.9], [-225.6, -37.4], [-219.6, -41.5], [-222.3, -38.3],
  [-241.6, 32.2], [-253, 21.9], [-243, 29], [-247.4, 27], [-257.8, 45.4], [-261.3, 48.2], [-262.4, 44.5]] as P2[]).filter(([x, n]) => !houseAt(x, n, 2.2) && !paved(x, n));
export const RIVER_TREES: P2[] = [[-189, 63.5], [-186.5, 58], [-180, 65.6], [-173.5, 66.4], [-167.5, 66.3], [-157.5, 64.5], [-155.8, 55.5], [-154.5, 47.5]];
/** Steps down from the footbridge: to the lawn by the small building, and to the yard with a landing first. Each as [start, direction, half width, treads], a tread as [from, to, height]. */
export const STEPS: { o: P2; d: P2; w: number; treads: [number, number, number][] }[] = (() => {
  const { a, b, h, w, foot } = BRIDGE, d: P2 = [foot[0] - a[0], foot[1] - a[1]], l = Math.hypot(...d) * .83, lo = level(...foot), N = 19;
  return [{ o: b, d: [b[0] - a[0], b[1] - a[1]], w: w / 2, treads: [0, 1, 2].map((i): [number, number, number] => [i * .38, (i + 1) * .38, h - .22 * (i + 1)]) },
    { o: [a[0] + d[0] * .17, a[1] + d[1] * .17], d, w: .8, treads: Array.from({ length: N }, (_, i): [number, number, number] => [i * l / N, (i + 1) * l / N + .03, h - (h - lo) * (i + 1) / (N + 1)]) }];
})();
/** Glass towards the street under the park, in the corner by Arnemannsveien 3, and the line of the noise screen on top. */
export const SHOP: P2[] = [[-146, -50.9], [-130.5, -48], [-127.2, -46.6], [-124.3, -43], [-123.6, -27.5]];
export const SCREEN: P2[] = [[-183.9, -46.3], [-183.9, -54.6], [-175, -54.6], [-163, -53.8], ...SHOP.map(([x, n]): P2 => [x, n])];
/** Where trees and parked cars from the map may not stand. */
export const oyaClear = (x: number, n: number) => inRegion(x, n) || inside(x, n, DECK) || (x > -200 && x < -125 && pathAt(x, n).d < 2.5);
