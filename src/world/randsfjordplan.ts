import { frame, type P2 } from './kit'; import { inPoly } from './gable';
/** Outlines and levels of Randsfjord kirke and its chapel at Jevnaker (no drawing). Outlines are from the map, levels from Kartverket's laser scan (1 m), in metres above the sea. The scan loses thin spires: the tops of the two are worked out from photos, against the measured ridge. */
export const RANDSFJORD_BUILDINGS = [443251310, 443251325];
export interface Part { u: [number, number]; v: [number, number]; eave: number; ridge: number }
const along = (o: P2, a: number) => { const F = frame(o, [Math.cos(a), Math.sin(a)]); return (u: number, v: number): P2 => { const p = F(u, v, 0); return [p[0], p[1]]; }; };
/** The church: u from the middle towards the tower in the north-east, v to the north-west. AXIS is the v of the ridge. */
export const CHURCH_AT: P2 = [6728, 7889], CHURCH_DIR = .9388, church = along(CHURCH_AT, CHURCH_DIR), AXIS = .3;
export const NAVE: Part = { u: [-7.6, 10], v: [-5.35, 5.95], eave: 162.1, ridge: 168.1 }, PORCH: Part = { u: [10, 13.4], v: [-4.4, 5], eave: 161.35, ridge: 166.2 }, CHANCEL: Part = { u: [-11, -7.6], v: [-3.35, 3.95], eave: 161.9, ridge: 166.1 };
/** The end of the chancel behind the altar, counterclockwise from the north side, and the low rooms on both sides of it. */
export const APSE: P2[] = [[-11, 3.95], [-12.3, 3.75], [-14, 1.75], [-14, -1.6], [-12.2, -3.35], [-11, -3.35]], SIDE = { u: [-10.95, -7.6] as [number, number], out: 5.65, eave: 159.5, top: 160.9 };
export const TOWER = { u: 10.95, half: 2.05, belfry: 168.7, eave: 172.1, tip: 180.8, cross: 182 };
/** The chapel: u towards its door in the south-east, v to the north-east. */
export const CHAPEL_AT: P2 = [6692, 7932], CHAPEL_DIR = -.625, chapel = along(CHAPEL_AT, CHAPEL_DIR);
export const CHAPEL: Part = { u: [-4.5, 5.2], v: [-3.3, 3.8], eave: 159.3, ridge: 163 }, VESTRY: Part = { u: [-7.35, -4.5], v: [-1.6, 2.4], eave: 157.5, ridge: 159.2 }, TURRET = { u: .35, half: .56, top: 163.9, tip: 168.3, cross: 169 };
/** The white fence, along the top of the bank down to the car park. Its line by the chapel shows in the scan; the rest follows the edge of the bank. */
export const FENCE: P2[] = [[6700, 7924.4], [6686.4, 7925], [6680.6, 7915], [6674, 7905.6], [6681.6, 7897.4], [6693.5, 7885], [6700.4, 7876.8]];
/** Where gravestones stand, and the paths, houses and trees they keep clear of. The rows themselves are not in any source. */
export const YARD: P2[][] = [[[6729, 7873], [6741, 7871], [6749, 7878], [6757, 7889], [6763, 7908], [6765, 7932], [6758, 7950], [6741, 7969], [6722, 7955], [6705, 7943], [6699, 7936], [6705, 7929], [6715, 7919], [6731, 7907]], [[6682, 7941], [6687, 7942.5], [6699, 7956], [6719, 7979], [6698, 7988], [6674, 7976], [6658, 7964]]];
/** Paths through the churchyard, from the map. */
export const PATHS: P2[][] = [[[6688.9, 7942.4], [6698, 7934], [6700.9, 7927.2], [6704.7, 7923.1], [6731, 7905.5], [6737.9, 7904.1], [6752.7, 7924.1], [6761.5, 7932.5], [6771.5, 7939.9]], [[6676.8, 7927.3], [6683.2, 7936], [6688.9, 7942.4], [6703.9, 7960.7], [6726.7, 7986.9]], [[6685.6, 7938.7], [6651.8, 7968.3]]];
const off = (p: P2, a: P2, b: P2) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]); };
/** Metres to the middle of the nearest path. */
export const toPath = (p: P2) => Math.min(...PATHS.flatMap(l => l.slice(1).map((b, i) => off(p, l[i], b))));
const box = (p: Part, m: number): P2[] => [[p.u[0] - m, p.v[0] - m], [p.u[1] + m, p.v[0] - m], [p.u[1] + m, p.v[1] + m], [p.u[0] - m, p.v[1] + m]];
export const CLEAR = [box({ ...NAVE, u: [-14, 18.5] }, 1).map(p => church(...p)), box({ ...CHAPEL, u: [-7.4, 7] }, 1).map(p => chapel(...p))];
/** Ground without automatic trees and parked cars: under and close to the two houses. */
export const randsfjordClear = (x: number, z: number) => x > 6670 && x < 6755 && z < -7860 && z > -7950 && CLEAR.some(p => inPoly(x, -z, p));
/** Deterministic rows of graves, facing the same way as the church: place, and a number from 0 to 1 that decides what the stone looks like. */
export const graves = () => { const out: [number, number, number][] = []; for (let i = -40; i < 40; i++) for (let j = -60; j < 60; j++) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, r = s - Math.floor(s); if (r < .3) continue; const p = church(j * 1.7 + (r - .5) * .2, i * 3.6); if (YARD.some(y => inPoly(...p, y)) && !randsfjordClear(p[0], -p[1]) && toPath(p) > 2) out.push([...p, (r - .3) / .7]); } return out; };
