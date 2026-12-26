/** Kristine Petlund's proposal for Tippen (Ringerikes Blad, 14 August 2026): the car park becomes a neighbourhood and the water comes back in a canal.
 *
 *  Traced from the isometric drawing in the article: u = 1180.2 + 5.072 (x + n), v = 1020.7 + 2.919 (x − n) − 5.85 (h − 78.3) in its 2000 px picture, fitted to the Lloyds halls, the houses in the south and the pump house.
 *  The bridge and its pavement are wider here than in the drawing, so the houses along the main road stand 3 to 7 m further east. Colours are from the pictures where they show the house, and otherwise our own choice.
 *  Local metres, [east, north]. Outlines run counter-clockwise. No drawing here. */
export type EN = [number, number];
export interface House {
  id: string; ring: EN[];
  /** Level of the ground floor, height of the eaves above it, and how far down the walls go. */
  z: number; eave: number; foot: number; floors: number; color: string; brick?: boolean;
  /** Ends of the ridge. Left out for a ring of four, where it runs between the middles of the second and the fourth side; `hip` then pulls its first end in. */
  ridge?: [EN, EN]; hip?: number;
  /** Sides with dormers, sides against a neighbour that need no wall, and sides with shop windows and what is written over them. */
  dorm?: number[]; blind?: number[]; shop?: Record<number, string>; }
const OCHRE = '#c08f2c', RED = '#8c3d31', GREEN = '#6f7547', BRICK = '#a4604d', PALE = '#c9b58f', DARK = '#7f4a3c', GREY = '#8d958f';
const house = (id: string, color: string, z: number, eave: number, floors: number, ring: EN[], o: Partial<House> = {}): House => ({ id, color, z, eave, floors, ring, foot: z - 1.6, ...o });
const N = 70, W = 70.9, S = 70.8;
export const HOUSES: House[] = [
  // north: student homes round a courtyard, the café by the square and the commons towards the river
  house('student-bridge', BRICK, N, 12.1, 4, [[-11.4, 38], [1.4, 67.4], [-6.4, 70.8], [-19.2, 41.4]], { brick: true, dorm: [0] }),
  house('student-street', BRICK, N, 6.9, 2, [[-11, 27.3], [8, 27], [8, 35.3], [-11, 35.5]], { brick: true, dorm: [0, 2], blind: [3] }),
  house('student-corner', BRICK, N, 6.9, 2, [[-17.5, 31], [-11, 27.3], [-11, 35.5], [-14.5, 37]], { brick: true, blind: [1] }),
  house('cafe', OCHRE, N, 7.2, 2, [[10.6, 34.8], [16.2, 27.8], [21.9, 31.4], [23.4, 37.9], [17, 47.7], [8.5, 42.6]], { ridge: [[16.4, 36], [12.75, 45.15]], dorm: [3], blind: [4], shop: { 0: '', 1: 'STUDIEKAFÉ', 2: '', 3: 'GALAXY GRILL' } }),
  house('kayak', RED, N, 7.2, 2, [[15.6, 46.9], [10.7, 54.4], [4, 50], [8.9, 42.5]], { dorm: [0], blind: [1, 3], shop: { 0: 'KAJAKK' } }),
  house('commons', GREEN, N, 7.2, 2, [[10.7, 54.4], [6.3, 61.1], [-.4, 56.7], [4, 50]], { dorm: [0], blind: [3], shop: { 0: 'FELLESHUS' } }),
  house('office-north', PALE, N, 7, 2, [[-23.8, 10.7], [-20.6, 18.1], [-27.5, 21.1], [-30.7, 13.7]], { foot: 66 }),
  // between the main road and the new street: flats and offices round a garden, terraced houses with their gables in the canal
  house('road-north', PALE, W, 13.3, 4, [[-33.5, -29.5], [-33.5, -14], [-44, -14], [-44, -29.5]], { brick: true, blind: [3], dorm: [2] }),
  house('road-bend', PALE, W, 13.3, 4, [[-44, -29.5], [-42, -40], [-22, -53], [-16, -43.5], [-33.5, -29.5]], { brick: true, ridge: [[-38.75, -29.5], [-19, -48.25]], blind: [4], dorm: [1, 3] }),
  house('road-low', GREY, W, 9.8, 3, [[-22, -53], [-13, -60], [-6.5, -53.5], [-16, -43.5]], { blind: [3] }),
  house('office-road', DARK, W, 10.3, 3, [[-9.5, -61], [9.5, -87.5], [9.5, -67], [-2.5, -55.5]], { brick: true, blind: [1], dorm: [0] }),
  house('office-corner', DARK, W, 10.3, 3, [[24, -86], [20.8, -66.5], [9.5, -67], [9.5, -88]], { brick: true, hip: 6, blind: [2], dorm: [0] }),
  house('street-1', BRICK, W, 10.3, 3, [[20.6, -66.4], [19.3, -52], [9.3, -52], [10, -66.4]], { brick: true, dorm: [0, 2] }),
  house('street-2', GREEN, W, 10.3, 3, [[20.1, -52], [18.8, -38], [8.8, -38], [9.3, -52]], { dorm: [0, 2] }),
  house('street-3', OCHRE, W, 9.9, 3, [[18.3, -38], [17, -24], [8, -24], [8.5, -38]], { dorm: [0, 2], blind: [1] }),
  house('canal-corner', RED, W, 11, 3, [[-4.6, -24], [17.5, -24], [17.5, -12.6], [-4.6, -12.6]], { foot: 65, dorm: [2] }),
  ...[0, 1, 2, 3].map(k => { const a = -33.4 + k * 7.2, b = a + 7.2; return house(`terrace-${k + 1}`, [RED, OCHRE, GREEN, PALE][k], 70.7, 6, 2, [[b, -21.5], [b, -12.6], [a, -12.6], [a, -21.5]], { foot: 65, blind: [0, 2] }); }),
  // south of the canal, east of the street
  house('south-canal', OCHRE, S, 9, 3, [[36, -36.5], [53.6, -40.3], [57, -31.2], [40, -25], [35.3, -28]], { ridge: [[40.5, -31.5], [55.3, -35.75]], dorm: [2] }),
  house('south-street', RED, S, 6.5, 2, [[49, -62.3], [46.2, -39.8], [36.4, -38], [39, -61.5]], { dorm: [0, 2], blind: [1] }),
  house('south-river', GREEN, S, 6, 2, [[54.3, -40.2], [79, -48.8], [82.4, -40], [57.7, -31.4]], { dorm: [0, 2] }),
  house('south-corner', BRICK, S, 9, 3, [[46, -84.5], [60, -79.4], [55.6, -69], [41.5, -74.2]], { brick: true, dorm: [0] }),
  house('south-path', OCHRE, S, 6.1, 2, [[60.3, -79.3], [87.5, -68], [84.3, -59], [56.6, -69.3]], { dorm: [0, 2], blind: [3] }),
  // the corner by the main road
  house('gate', BRICK, 73.6, 10.2, 3, [[34, -149], [27.5, -125.5], [18.5, -128.5], [25, -151.5]], { brick: true, foot: 70, dorm: [0, 2] }),
  house('gate-low', PALE, 71.9, 8.6, 3, [[28, -125.4], [41, -116.5], [37.5, -110.5], [24.5, -119.5]], { foot: 69.5, blind: [3] }),
];
/** The opening picture must have a tram on the bridge, and `student-bridge` hides the first part of it from there. When the proposal is shown, the tram is therefore this much further on (metres) and the view is turned this much to the right (radians), so that an upright phone sees enough of the bridge past that house. */
export const TIPPEN_LATER = 29, TIPPEN_TURN = .1;
/** Slope of the roofs. */
export const PITCH = .82;
const mid = (a: EN, b: EN): EN => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export function ridge(o: House): [EN, EN] {
  if (o.ridge) return o.ridge; const [a, b, c, d] = o.ring, p = mid(d, a), q = mid(b, c), L = Math.hypot(q[0] - p[0], q[1] - p[1]), f = (o.hip ?? 0) / L; return [[p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], q];
}
/** Height of the ridge above the eaves: from the longest side that runs along it. */
export function rise(o: House) {
  const [p, q] = ridge(o), L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = o.ring.map(c => Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / L); return Math.min(5.4, PITCH * d.reduce((a, b) => a + b, 0) / d.length);
}

/** Water level in the river here. */
export const WATER = 66.2;
/** The canal: from the culvert under the main road, where the tailrace comes out today, to the river. The steps are inside it. */
export const CANAL: EN[] = [[-43.2, -11.9], [18.5, -11.9], [20, -13.6], [45, -13.6], [45, 5.5], [14, 5.5], [14, 12.8], [-10, 12.8], [-22, 15.5], [-22.5, 9], [-30.5, 9.2], [-35.6, 8.6]];
/** Sides of the canal that are walls: from one corner of the outline to the next. The rest is steps, or open. */
export const CANAL_WALLS = [0, 1, 2, 4, 5, 8, 9, 10];
/** Top of the wide steps down to the water. Each step is 1 m further south; the walk along the water lies at the foot. */
export const STEPS: EN[] = [[-22, 15.5], [-10, 12.8], [14, 12.8]];
export const STEP = { n: 5, rise: .48, walk: 2, top: 69.8 };
/** The wooden quay by the river: its inner edge from south to north, and its depth. Steps along the first part. */
export const QUAY = { from: [39.5, 24] as EN, to: [12.1, 65.9] as EN, deep: 9.5, top: 70.1, low: 67.4, steps: [3, 19] as EN };
const qd = (() => { const x = QUAY.to[0] - QUAY.from[0], n = QUAY.to[1] - QUAY.from[1], L = Math.hypot(x, n); return { x: x / L, n: n / L, L }; })();
export const QUAY_LENGTH = qd.L;
/** u metres along the quay, v metres out towards the river. */
export const quay = (u: number, v: number): EN => [QUAY.from[0] + qd.x * u + qd.n * v, QUAY.from[1] + qd.n * u - qd.x * v];
export const QUAY_RING: EN[] = [quay(0, 0), quay(0, QUAY.deep), quay(qd.L, QUAY.deep), quay(qd.L, 0)];
/** Bridges over the canal: the street, and the footbridge where one stands today. */
export const STREET_BRIDGE: EN[] = [[20, -13.7], [31.8, -13.7], [30.5, 5.6], [18.6, 5.6]], FOOTBRIDGE: EN[] = [[36.2, -13.7], [41.8, -13.7], [41.8, 5.6], [36.2, 5.6]];

/** The wall by the river from the canal to the quay. It stands in the water, so that today's bank lies behind it. */
export const SHORE: EN[] = [[45, 5.5], [50.4, 5.5], [52.4, 9.5], [52, 15.5], [49.6, 22.5], quay(0, 7.6)];
/** Paved ground north and south of the canal. */
export const NORTH: EN[] = [[-34.1, 9.7], [-35.6, 8.6], [-30.5, 9.2], [-22.5, 9], [-22, 15.5], [-10, 12.8], [14, 12.8], [14, 5.5], ...SHORE, [39.5, 24], [12.1, 65.9], [9, 68], [5, 70], [1.5, 68], [-7.3, 71.1]];
export const SOUTH: EN[] = [[-43.2, -11.9], [-43.6, -13.2], [-46.5, -20], [-47.6, -30], [-45.8, -37], [-41.5, -43], [-35, -48.6], [-19.3, -57.8], [-12, -64], [-2.8, -73], [9.2, -94], [11, -98.5], [8.7, -101], [9.5, -110], [12.5, -113], [16.8, -128], [23.6, -152.5], [35, -150.5], [42, -128], [43, -116], [40, -104], [46, -92.6], [90, -72.8], [113, -62.5], [112, -57.3], [79.3, -36.6], [43.4, -23.4], [44, -13.6], [20, -13.6], [18.5, -11.9]];
/** Middle of the street, from the main road over the canal to the car park under the bridge, and its width. */
export const STREET: EN[] = [[8.5, -105.5], [17, -103.5], [25, -98], [29.5, -90], [31.2, -80], [30.2, -66], [28.6, -45], [27, -25], [25.4, -8], [24.2, 6], [23, 13], [18, 18.6], [9, 20.6], [-4, 20.8], [-12, 21.4], [-19, 24.4], [-22, 26.5]], STREET_W = 5.6;
/** Lawns and gardens. */
export const GREENS: EN[][] = [[[-8.6, 38], [6.8, 37.5], [6.3, 43.4], [-1.6, 54.6]], [[-31.5, -24.5], [6.3, -26], [7, -50], [6, -64], [-4, -53], [-14, -42]], [[50, -43], [56, -44], [79, -52], [82, -57], [58, -66.5], [51.5, -63]], [[86, -50], [92, -46.6], [110, -58], [110.5, -62], [90, -71.5]], [[31, -127], [41, -119], [41.3, -128], [35.8, -147]], [[42.5, 6.5], [48.1, 6.5], [50.7, 10], [50.9, 15.2], [48.6, 22], [45.6, 26.2], [41.5, 22.4]]];
export const KIOSK: EN = [35, 15];
/** Trees: east, north, height. */
export const TREES: [number, number, number][] = [[-5, 41, 8], [2.6, 41, 7], [-1.5, 48, 7.5], [-26, -28, 7], [-18, -27.5, 8], [-9, -28.5, 7], [1, -30, 8], [3, -42, 7.5], [-10, -40, 8], [1, -54, 7], [53, -48, 7], [61, -50, 8], [70, -53, 7], [75, -56, 7.5], [57, -61, 7], [88, -53, 8], [106, -59, 8], [98, -66, 7], [91, -68, 7], [36, -124, 7], [38, -132, 8], [36.5, -141, 7.5], [43.6, 9.5, 8], [45.5, 15, 9], [43.8, 20, 7], [29.6, 24.8, 7.5], [-6, 15.2, 5.5], [4, 15.4, 6], [-15, 17, 5.5], [-6, 24.4, 5.5], [3, 24.4, 6]];

export const within = (p: EN[], x: number, n: number) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && x < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** Ground the proposal takes over: today's trees, parked cars and footpaths there go when it is shown. */
export const tippenSite = (x: number, n: number) => [NORTH, SOUTH, CANAL, QUAY_RING].some(p => within(p, x, n));
