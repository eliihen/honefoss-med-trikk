import type { P2 } from './kit';
/** The houses round Nordre torv and along Hammerbrogate: outlines, heights and which map buildings they replace. No drawing here, so it can be tested on its own.
 *  Heights are from Kartverket's laser scan (1 m). Outlines are from the map, except the three houses the map lacks: Nordre torv 2, Strandgata 1 and Strandgata 2 are traced from the scan. */
export interface Lot { /** OSM buildings it replaces */ ids: number[]; /** outline, counterclockwise from above */ p: P2[]; eave: number; ridge: number; /** not in the map data */ traced?: boolean; /** only in phase 0: the northbound track is drawn through it */ today?: boolean }
export const LOTS = {
  /** Nordre torv 1, Peppes Pizza */ torv1: { ids: [707085338], p: [[68.9, 228.3], [66.9, 212.8], [68.4, 209.9], [77.3, 205.7], [80.2, 227.1]], eave: 85.7, ridge: 89.4 },
  /** Nordre torv 2, Gilhuusgården from 1907, known as Kooperativen */ torv2: { ids: [], p: [[69, 228.4], [80.3, 227.2], [82, 241], [88.5, 244.6], [83, 255.3], [74.2, 250.6], [71.2, 246.6]], eave: 87.5, ridge: 90.8, traced: true },
  /** Nordre torv 3, LO-senteret */ torv3: { ids: [691025479], p: [[57.4, 256.4], [67.3, 260.6], [63.2, 270.2], [53.3, 266]], eave: 84.6, ridge: 88.4 },
  /** Nordre torv 4, Røssenggården */ torv4: { ids: [1041651506], p: [[39, 248.8], [54.3, 255.2], [49.8, 265.9], [34.5, 259.5]], eave: 86.9, ridge: 91.2 },
  /** Nordre torv 5 */ torv5: { ids: [1041651505], p: [[27.3, 243.7], [37, 247.9], [32.7, 258], [23, 253.6]], eave: 88.2, ridge: 90.3 },
  /** Nordre torv 6 */ torv6: { ids: [691025483], p: [[17.3, 237.2], [17, 231], [11.6, 231.3], [12.6, 221.5], [23.4, 220.9], [26.2, 223.3], [27.1, 236.5]], eave: 84.2, ridge: 87.3 },
  /** The blank-walled wing between numbers 5 and 6 */ wing: { ids: [691025482], p: [[9.9, 245.7], [25.1, 248.7], [23, 254], [18.8, 253.2], [8.7, 253.2]], eave: 85.3, ridge: 86.2 },
  garages: { ids: [1041638876], p: [[-6.2, 242.1], [9.9, 244], [9.2, 250], [-6.1, 248.3]], eave: 80.6, ridge: 81 },
  torvgata2: { ids: [1041651504], p: [[68.9, 261.7], [80.6, 267.1], [77.2, 275], [65.5, 270]], eave: 80.9, ridge: 85.9 },
  annex: { ids: [1041651574], p: [[66.4, 293.6], [64.6, 279.2], [63.4, 278.8], [65.7, 273.2], [65, 272.9], [66, 270.2], [77.2, 275], [73.9, 283.1], [74.7, 293]], eave: 80.8, ridge: 80.8 },
  torvgata4: { ids: [1041651573], p: [[82.8, 267.3], [93.6, 272.1], [89.7, 280.7], [79.3, 276.1]], eave: 83.9, ridge: 87.6 },
  /** Norsia: the street front, the low hall behind it and the wing along the yard */ norsia: { ids: [707085339, 1041657561], p: [[77.3, 205.7], [92.6, 197.9], [103.1, 221], [98.8, 225.1], [82.5, 226.7], [80.2, 227.1]], eave: 81.4, ridge: 84.9 },
  strandgata1: { ids: [], p: [[55.4, 183.2], [64.7, 178.6], [69.2, 187.9], [74.3, 185.2], [77.7, 191.9], [66.6, 197.8], [62, 196.7]], eave: 83.4, ridge: 86.1, traced: true },
  strandgata2: { ids: [], p: [[92.7, 197.8], [103.4, 192.3], [107.8, 193.5], [110.4, 198.7], [96.7, 205.6]], eave: 82.8, ridge: 86.1, traced: true, today: true },
  hammerbro1: { ids: [1041651513], p: [[-7.3, 223.2], [9, 221.9], [9, 233.1], [-6.5, 234.4]], eave: 83.6, ridge: 87 },
  hammerbro3: { ids: [691025484], p: [[-18.1, 224], [-7.3, 223.1], [-6.6, 233.4], [-17.4, 234.3]], eave: 83, ridge: 85.7 },
  hammerbro5: { ids: [1041651514], p: [[-34.9, 225.1], [-20.1, 224.1], [-19.3, 235.3], [-20.5, 235.4], [-20.3, 238.4], [-30.3, 239.1], [-30.5, 236.1], [-34.1, 236.4]], eave: 86, ridge: 89.9 },
  hammerbro7: { ids: [1041651516], p: [[-46.4, 226], [-37.9, 225.4], [-37.5, 232.4], [-45.9, 233]], eave: 81.5, ridge: 84 },
  hammerbro9: { ids: [1041638874], p: [[-67.4, 238.4], [-63.6, 228.9], [-61.4, 227.3], [-46.5, 226.1], [-45.6, 236.6]], eave: 85.9, ridge: 89.5 },
  /** Hammerbrogate 9A */ hammerbro9a: { ids: [691025485], p: [[-53.4, 237.2], [-45.6, 236.6], [-43.2, 270.9], [-79.7, 272], [-79.9, 269.4], [-76.3, 261.3], [-52.3, 260.5]], eave: 82.6, ridge: 87.6 },
} satisfies Record<string, Lot>;
export const NORDRETORV_BUILDINGS = Object.values(LOTS).flatMap(l => l.ids as number[]);
const near = (x: number, n: number, p: P2[], r: number) => { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, an] = p[j], [bx, bn] = p[i], dx = bx - ax, dn = bn - an, t = Math.max(0, Math.min(1, ((x - ax) * dx + (n - an) * dn) / (dx * dx + dn * dn))); if (Math.hypot(x - ax - dx * t, n - an - dn * t) < r) return true; if ((bn > n) !== (an > n) && x < (ax - bx) * (n - bn) / (an - bn) + bx) inside = !inside; } return inside; };
/** No automatic trees or parked cars in the houses. */
export const nordretorvClear = (x: number, z: number) => x > -82 && x < 113 && -z > 176 && -z < 296 && Object.values(LOTS).some(l => near(x, -z, l.p as P2[], 1));
