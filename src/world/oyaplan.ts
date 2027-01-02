import type { P2 } from './kit';
import { inside } from './stationplan';
/** The Øya project (plan 387, adopted by the council on 7 May 2026): outlines, heights, levels and paths only, no drawing. Local metres east and north; heights above sea.
 *  The houses are plain blocks of our own. The case put to the council says that the ones in the illustration booklet are no longer so relevant to build, so Eline asked for generic
 *  buildings. They keep to the provisions: at most +113, and +109.5 by the street KV2; down in steps towards the south, to +99.9 by Arnemannsveien 7 and +96.6 by the small boiler house; at most
 *  3700 m² on the ground and 18500 m² of floors for the housing; and 14 m between houses with a yard between them.
 *  Yards, streets, levels and paths are traced from the vector drawings in the booklet (Norconsult, 11 April 2025). */
export const FLOOR = 85;
/** Storey heights: homes, and the business building and the house by the falls. */
export const HOME = 3.05, OFFICE = 3.6, PARAPET = .55;
export type Look = 'light' | 'sand' | 'grey';
/** F1 is the business building in the west, B1 to B3 the housing, K3 the small building by the falls. */
export type Block = 'F1' | 'B1' | 'B2' | 'B3' | 'K3';
/** A house in axes of its own: corner, direction of u in degrees from east, and its parts as [u from, u to, v from, v to, height], v to the left of u. Parts lie side by side and never overlap. */
type Part = [number, number, number, number, number];
/** The ground floor by the falls, level with the yard behind it. */
export const FALLS = 84.35;
const homes = (n: number) => FLOOR + n * HOME + PARAPET, offices = (n: number) => FLOOR + n * OFFICE + PARAPET;
/** Along the river, as the penstock and the edge of the site run. */
const RIVER = -18.4;
const HOUSES: { block: Block; name: string; o: P2; deg: number; look: Look; parts: Part[] }[] = [
  { block: 'B1', name: 'north', o: [-226, 38.6], deg: RIVER, look: 'light', parts: [[0, 29, 0, 13.2, homes(8)], [29, 42.5, 0, 13.2, homes(6)]] },
  { block: 'B1', name: 'south', o: [-235.5, 12.6], deg: RIVER, look: 'sand', parts: [[0, 35.5, 0, 12.6, homes(4)]] },
  { block: 'B2', name: 'middle', o: [-174, 3.4], deg: 0, look: 'grey', parts: [[0, 13, 0, 13.6, homes(6)]] },
  { block: 'B2', name: 'south', o: [-194.6, -23.2], deg: 0, look: 'light', parts: [[0, 37, 0, 12.4, homes(3)]] },
  { block: 'B3', name: 'street', o: [-136.6, -33], deg: 0, look: 'sand', parts: [[0, 13.2, 0, 18, homes(3)], [0, 13.2, 18, 36, homes(5)], [0, 13.2, 36, 54, homes(7)]] },
  { block: 'F1', name: 'office', o: [-282.6, 26], deg: 0, look: 'grey', parts: [[0, 10.8, 8.5, 22, offices(5)], [10.8, 36.6, 0, 11, offices(5)], [32.4, 43.3, 11, 27.3, offices(6)]] },
  // two storeys by the falls; the rules allow up to 93.2
  { block: 'K3', name: 'falls', o: [-183, 51.9], deg: 0, look: 'sand', parts: [[0, 21.4, 0, 9.4, FALLS + 2 * OFFICE + PARAPET]] },
];
type Axes = { o: P2; d: P2 };
export interface Plate { block: Block; house: number; name: string; h: number; look: Look; part: Part; axes: Axes }
export const PLATES: Plate[] = HOUSES.flatMap(({ block, name, o, deg, look, parts }, house) => { const a = deg * Math.PI / 180, axes: Axes = { o, d: [Math.cos(a), Math.sin(a)] }; return parts.map(part => ({ block, house, name, h: part[4], look, part, axes })); });
export const toWorld = ({ o, d }: Axes, u: number, v: number): P2 => [o[0] + d[0] * u - d[1] * v, o[1] + d[1] * u + d[0] * v];
const toLocal = ({ o, d }: Axes, x: number, n: number): P2 => [(x - o[0]) * d[0] + (n - o[1]) * d[1], (n - o[1]) * d[0] - (x - o[0]) * d[1]];
/** How high the lift house reaches above the roof. The low parts, of two and three storeys, have none: by the falls and the boiler house it would go over the limit. */
export const head = ({ h, part: [u0, u1, v0, v1] }: Plate) => h > homes(3) && u1 - u0 > 9 && v1 - v0 > 9 ? 1.7 : 0;
/** The four corners, counterclockwise. */
export const corners = ({ part: [u0, u1, v0, v1], axes }: Plate): P2[] => [toWorld(axes, u0, v0), toWorld(axes, u1, v0), toWorld(axes, u1, v1), toWorld(axes, u0, v1)];
/** The roof over a point, or within `near` metres of it. */
export const plateAt = (x: number, n: number, near = 0) => PLATES.find(({ axes, part: [u0, u1, v0, v1] }) => { const [u, v] = toLocal(axes, x, n); return u > u0 - near && u < u1 + near && v > v0 - near && v < v1 + near; });
/** A stretch of wall from a to b, with the outside to the right. below: the roof it stands on, if it is the step up from a lower one. */
export interface Wall { a: P2; b: P2; p: Plate; below?: Plate }
export function walls(): Wall[] {
  const out: Wall[] = [];
  for (const p of PLATES) {
    const near = PLATES.filter(q => q.house === p.house).map(q => q.part), [u0, u1, v0, v1] = p.part;
    for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]] as [P2, P2][]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], along = (u: number, v: number) => (u - a[0]) * d[0] + (v - a[1]) * d[1], at = (s: number, off = 0) => toWorld(p.axes, a[0] + d[0] * s + d[1] * off, a[1] + d[1] * s - d[0] * off);
      const cuts = [0, L, ...near.flatMap(r => [along(r[0], r[2]), along(r[1], r[3])])].filter(s => s >= 0 && s <= L).sort((s, t) => s - t).filter((s, i, all) => !i || s - all[i - 1] > .02);
      let last: Wall | null = null;
      for (let i = 0; i + 1 < cuts.length; i++) {
        const q = plateAt(...at((cuts[i] + cuts[i + 1]) / 2, .1));
        if (q && p.h < q.h + .05) { last = null; continue; }
        if (last && last.below === q) last.b = at(cuts[i + 1]); else out.push(last = { a: at(cuts[i]), b: at(cuts[i + 1]), p, below: q });
      }
    }
  }
  return out;
}
export const REGION: P2[] = [[-291.8,49.8],[-234.7,60.5],[-119.7,22.2],[-120.6,15.6],[-123.3,15.5],[-123.4,-27.5],[-124.3,-43],[-127.2,-46.6],[-130.5,-48],[-163,-54],[-175,-54.8],[-183.9,-54.8],[-199.2,-51.4],[-204.8,-49.9],[-221.6,-43.2],[-237,-31.5],[-245,-25],[-257.6,-13.9],[-263.1,-7.1],[-268.2,0.2],[-272.9,7.7],[-282.1,23.2],[-286.2,29.4],[-289.5,35],[-294,46.5]];
/** The path between the two long houses by the river. */
const WALK: P2[] = [[-233,33.4],[-181.2,16.2],[-182,13.6],[-233.9,30.8]];
/** Outlines of what lies on the grass, each followed by its holes. */
export const GROUND: Record<'pave' | 'walk' | 'lane' | 'play' | 'rain', P2[][][]> = {
  pave: [[[[-207.2,-47.1],[-206.3,-42.7],[-204.2,-37.1],[-201.4,-32],[-199.8,-29.7],[-196.8,-26.3],[-175.2,-38.9],[-173.3,-36.1],[-169.1,-42.6],[-165.6,-40.4],[-166.4,-39],[-165.4,-38.3],[-162.3,-42.8],[-159,-41.8],[-155.6,-39.6],[-154,-38],[-152.6,-35.9],[-151.5,-33.3],[-151.1,-31.5],[-150.3,-7.1],[-160.5,-7.1],[-160.5,17.5],[-157.5,17.4],[-157.5,-4.1],[-136.6,-4.1],[-136.6,-6.1],[-146.8,-6.1],[-146.8,-30.3],[-147.6,-34.9],[-149.3,-38.3],[-151.2,-41],[-153,-42.8],[-155.9,-44.6],[-159.9,-46.3],[-164.1,-46.7],[-168.3,-46.3],[-170.7,-45.5],[-172.3,-44.7],[-185.3,-37.1],[-196.1,-32.4],[-197.4,-32.3],[-198.4,-32.6],[-201.4,-34.4],[-202.6,-37],[-203.7,-39.9],[-204.2,-42.5],[-204.5,-45.6],[-204.4,-48.5]]],[[[-270.9,24],[-271,26.4],[-264.5,26.4],[-266.8,16.8],[-263.6,9.3],[-263,8.7],[-262.4,8.4],[-261.3,8.5],[-256.1,11.6],[-255.7,12.2],[-254.3,18.2],[-255.5,23.3],[-251.9,23.4],[-251.9,21.5],[-249.4,19.4],[-241.7,28.1],[-241.6,28.5],[-241.3,28.5],[-239.7,30.4],[-237.8,33.7],[-237.3,35.8],[-237.1,38.1],[-237.2,59.4],[-234.8,59.4],[-231.4,58.7],[-207.1,50.6],[-206.8,51.2],[-204.1,50.3],[-204.1,49.6],[-201.8,48.5],[-199.5,47],[-197.6,45.3],[-196.4,44.7],[-187.7,43.6],[-185.3,43],[-183.3,42.2],[-177.9,39.5],[-177.9,37.9],[-184.2,40.9],[-186.8,41.8],[-189.5,42.4],[-197.2,43.3],[-198.4,43.9],[-201.2,46.3],[-204.9,48.3],[-230.9,56.9],[-231.1,38],[-229,32.4],[-234.4,28.5],[-236.8,27.8],[-238.3,26.7],[-246.8,17],[-208.8,-8.5],[-204.2,-10.6],[-201,-6.7],[-198.8,-2.2],[-197.1,-0.1],[-195.1,1.5],[-189.6,4.8],[-186.5,7.3],[-183.4,11.7],[-181.8,15.6],[-180.6,17.6],[-179.1,19],[-176.9,20.5],[-174.3,18.2],[-176.7,16.4],[-178,15.1],[-181.3,8.4],[-184.4,4.5],[-188.2,1.5],[-193.6,-1.8],[-195.2,-3.2],[-198.4,-9],[-197.6,-13],[-197.2,-23.2],[-196.8,-26.3],[-199.8,-29.7],[-200.5,-30.7],[-204,-27.9],[-208.7,-25.4],[-209.5,-25.3],[-210.5,-25.7],[-213.9,-28.1],[-215,-32.8],[-217.7,-31.8],[-218,-30.5],[-218.6,-29.6],[-224.7,-25.7],[-226,-25.3],[-235.9,-24.2],[-253.7,-9.4],[-256.1,-7.2],[-258.2,-4.7],[-260.9,-0.6],[-264.8,8.3],[-265.1,8.4],[-265,8.7],[-270.3,21]],[[-257.7,-0.7],[-224.3,-23.1],[-215.6,-9.9],[-249.3,12.8]]],[[[-220.2,-39],[-219.7,-37.5],[-215.7,-38.8],[-214.6,-39.9],[-214.3,-39.9],[-213.6,-41.6],[-213.4,-41.7],[-213.6,-41.9],[-213.5,-42.9],[-213.8,-44.1],[-216.4,-43],[-216.2,-41.3],[-217,-40.1]]],[[[-287.5,32.3],[-289.3,35.2],[-289.6,35.2],[-294,46.5],[-291.8,49.8],[-252.8,57],[-253,48],[-250.2,47.8],[-250.3,37.1],[-266.2,37.1],[-266.2,42.5],[-269,42.7],[-268.9,48],[-269.1,48.2],[-269.2,52.5],[-282.3,50.1],[-282.5,49.8],[-282.7,35]],[[-263,40.7],[-258.2,39],[-256.9,39],[-256,39.6],[-253.2,43.6],[-253.1,44.6],[-253.5,45.6],[-260.4,52.6],[-261.1,53.1],[-261.9,53.2],[-263,52.8],[-266.4,50.4],[-266.9,49.7],[-267,48.8],[-266.8,48]]],[[[-287.3,31.7],[-282.7,34.4],[-277.3,34.3],[-277.1,25],[-276.2,19.9],[-267.7,-0.3],[-272.9,7.7]]]],
  walk: [[WALK]],
  lane: [[[[-277.1,26.4],[-277.1,31.9],[-271.9,31.9],[-271.9,26.5],[-271.1,26.3],[-271,24.2],[-270.1,20.7],[-261.6,1],[-259.2,-3.3],[-256.8,-6.4],[-253.7,-9.4],[-235.9,-24.2],[-232.3,-26.5],[-210.6,-34.4],[-209,-34.4],[-207.6,-33.5],[-205.8,-30.5],[-204,-27.9],[-200.5,-30.7],[-200.9,-31.2],[-202.7,-34.1],[-202.7,-34.6],[-203,-34.7],[-205.7,-40.9],[-207.3,-47.1],[-213.7,-44.2],[-213.5,-42.5],[-213.8,-41.1],[-214.5,-39.8],[-215.6,-39],[-233.3,-32.7],[-238.5,-29.8],[-257.6,-13.9],[-263.1,-7.1],[-267.5,-0.7],[-276.1,19.6],[-276.7,22]]]],
  play: [[[[-178,21.5],[-177.9,41.1],[-162,35.9],[-157.6,17.5],[-173.5,17.5]]]],
  rain: [[[[-162,36],[-203.9,49.8],[-203.9,50.2],[-120.8,22.6],[-120.9,22.2],[-123.4,22.9],[-123.4,15.7],[-123.7,15.7],[-123.8,23.2],[-130,25.2],[-130.1,21.2],[-130.3,21.1],[-130.5,25.4],[-136.7,27.5],[-136.8,26.7],[-137.1,26.6],[-137.2,27.7],[-156.5,34.1],[-156.6,17.7],[-157.4,17.6]]],[[[-165.1,-38.3],[-161.3,-37.8],[-158.8,-37.1],[-157.4,-36.4],[-154.7,-38.5],[-156,-39.8],[-158.3,-41.4],[-160.9,-42.4],[-162.3,-42.7]]],[[[-214.7,-32.7],[-213.8,-28.2],[-213.3,-27.6],[-210.5,-25.8],[-209.5,-25.4],[-208.7,-25.5],[-204.2,-27.9],[-205.8,-30.3],[-206.1,-30.4],[-206,-30.7],[-206.8,-32],[-207.1,-32.1],[-207,-32.4],[-207.6,-33.5],[-209.1,-34.3],[-210.5,-34.3]]],[[[-234.2,-32.3],[-220,-37.5],[-220.3,-38.7],[-220.6,-38.9],[-216.9,-40.4],[-216.4,-41.5],[-216.4,-42.5],[-216.7,-42.7],[-216.6,-43],[-204.5,-48.6],[-204.3,-50],[-221.6,-43.2],[-237,-31.5],[-245,-25],[-248.4,-21.9],[-238.5,-29.9]]],[[[-245.8,17.9],[-209.4,-5.7],[-209.1,-6.1],[-208.9,-8.2],[-246.6,17.1]]],[[[-234.1,-25.4],[-235.2,-24.5],[-226,-25.4],[-224.7,-25.8],[-218.6,-29.7],[-218.1,-30.5],[-217.9,-31.5],[-230.3,-27.2]]],[[[-230.8,45.3],[-230.9,45.4],[-230.9,56.7],[-219.8,53.1]]],[[[-263.5,9.4],[-266.7,16.8],[-265.6,21.4],[-255.2,21.4],[-254.4,18.2],[-255.8,12.3],[-256.2,11.7],[-261.3,8.6],[-262.4,8.5],[-263,8.8]]],[[[-266,50.4],[-261.9,53.1],[-261.2,53],[-260.4,52.6],[-258.4,50.4]]]],
};
/** Spot heights: printed in the illustration plan inside the site, and today's ground where streets come in along the edge. */
const SPOTS: [number, number, number][] = [
  [-205, 22, 84.7], [-139, 0, 84.7], [-150, 2, 84.7], [-168, 28, 84.3], [-158, 31, 84], [-150, 29, 84], [-128, 21, 84], [-148, -25, 84.94], [-232, 18, 84.4], [-210, -6, 84.4], [-261, 16, 84.7], [-262, 9, 84.7], [-227, 52, 84.5], [-212, -29, 84.5], [-216, 46, 84.6], [-195, 46, 84.5],
  [-185, 42.5, 84.3], [-160, -44, 83.6], [-172, -42, 83.5], [-169, -34, 83.6], [-234, 45, 84.9], [-235, 30, 84.9], [-238, 57.5, 85.3], [-246, 24, 84.9], [-199, -14, 84.7], [-184, 12, 84.5], [-274, 29, 85.1], [-281, 27, 85.3], [-272, 12, 85.1], [-262, -5, 85], [-248, -15, 84.9], [-232, -27, 84.7],
  [-234, -32, 84.8], [-214, -38, 84.3], [-207, -48, 83.9], [-221, -42, 84.5], [-197, -49, 83.9], [-184, -53, 83.6], [-172, -53.5, 83.5], [-160, -51, 83.6], [-145, -48, 83.8], [-129, -45, 84], [-126, -35, 84], [-180, -40, 83.8], [-190, -30, 84.3], [-226, 0, 84.5], [-240, 0, 84.7], [-236, -12, 84.7], [-222, -14, 84.6]];
const ramp = (t: number, a: number, b: number) => a + (b - a) * Math.max(0, Math.min(1, t));
/** Where the upper square ends in the open, with a wall down to the lane: a line west of the house. Above 0 is up on the square. */
export const BRINK = -282.6, brink = (x: number, n: number) => n - 34.5 - .3 * (x - BRINK);
/** The upper square in the west, one storey up, with the court inside the business building. */
export const upper = (x: number, n: number) => x < BRINK ? brink(x, n) > 0 : n > 34.5 && ((x < -239.3 && n > 48) || (x < -250.2 && n > 37 && x > -271.8));
/** The new ground inside REGION. up: which side of the brink to take, for a point on it. */
export function level(x: number, n: number, up = upper(x, n)) {
  if (up) return x < -288 ? ramp((-288 - x) / 4, 89, 89.7) : ramp((x + 252.9) / 13.6, 89, 85.4);
  let s = 0, w = 0; for (const [a, b, h] of SPOTS) { const k = 1 / ((a - x) ** 2 + (b - n) ** 2 + 2) ** 2; s += h * k; w += k; } return s / w;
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
export const aside = (p: number[][], d: number): P2[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], x = b[0] - a[0], n = b[1] - a[1], L = Math.hypot(x, n); return [q[0] - n / L * d, q[1] + x / L * d]; });
/** Where the path is dug into today's river wall. */
const DUG = PATH.slice(0, 6);
export const TRENCH: P2[] = [...aside(DUG, -HALF - .15), ...aside(DUG, HALF + .15).reverse()];
export function pathAt(x: number, n: number): { d: number; h: number } {
  let d = 1e9, h = 0; for (let i = 0; i + 1 < PATH.length; i++) { const a = PATH[i], b = PATH[i + 1], X = b[0] - a[0], N = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (n - a[1]) * N) / (X * X + N * N))), e = Math.hypot(x - a[0] - X * t, n - a[1] - N * t); if (e < d) { d = e; h = a[2] + (b[2] - a[2]) * t; } } return { d, h };
}
/** The footbridge over the penstock and its stair down to the yard. */
export const BRIDGE = { a: [-206.2, 51.2] as P2, b: [-203, 61.5] as P2, h: 87.85, w: 2.4, foot: [-199.6, 47.6] as P2 };
/** Trees in the yards, from the illustration plan where no house or path of ours is, and along the river, from the cover. */
export const TREES: P2[] = ([[-122.2, 20.2], [-127.5, 22.4], [-133.7, 23.9], [-144.6, -2.9], [-143.9, 1], [-144, -9], [-144, -13.4], [-145.2, 28.4], [-149.4, 29.4], [-155, 27.4], [-154.5, 31.3], [-161.7, -36.2], [-160.4, -32.7], [-157.7, -35.2], [-176.5, 14.3], [-179.6, -33.8], [-176.2, -35.1], [-185.1, 1.5], [-182.4, 4], [-182.4, 18], [-184.3, 13.4],
  [-187.8, -49.8], [-191.6, 6.5], [-187, 8.3], [-194.4, 3.6], [-193.1, -49.3], [-191.5, -46.5], [-193.4, -3.9], [-199, -35.6], [-194.2, -36.6], [-196.4, -7.3], [-200.7, -47.8], [-196.5, -46.5], [-200.8, -43.9], [-204.4, 24.1], [-204.6, 19.5], [-208.1, -30.6], [-212.9, -28.6], [-212.6, -31.8], [-214.3, 24.3], [-215, 20.9], [-225.6, -37.4], [-219.6, -41.5], [-222.3, -38.3],
  [-241.6, 32.2], [-253, 21.9], [-243, 29], [-247.4, 27], [-257.8, 45.4], [-261.3, 48.2], [-262.4, 44.5]] as P2[]).filter(([x, n]) => !plateAt(x, n, 2.2) && ![-1, 0, 1].some(d => inside(x, n + d, WALK)));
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
