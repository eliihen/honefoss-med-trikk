/** Kirkegata torg: the end of Kirkegata by Søndre torv, as a square with a water mirror. Outlines and levels, no drawing (world/kirkegata.ts draws it).
 *  Traced from the municipality's sketch (Ringerikes Blad, 17 September 2025, and the presentation «Helhetlig utvikling av Hønefoss», October 2025). The sketch was fitted to the
 *  outline of Kirkegata 1 in the map: 32 pixels to a metre, north up. The corner of Bryggerigården then lands within 0.3 m. Widths noted in the sketch (2, 2.5, 3 and 5 m) agree.
 *  The square is zoned in plan 463 (2022). The council has put off this design until Citygården gets its building permit (February 2026). In the sketch the water is ice in winter; the model has summer. */
export type P = [number, number];
export { inside } from './torget';
/** From pixels in the sketch to metres east and north. */
export const px = (x: number, y: number): P => [(x - 475) / 32 - 72.2, -286.5 - (y - 1259) / 32];
const all = (...p: P[]) => p.map(q => px(...q));
const way = (x: number, y: number): P => { const l = Math.hypot(x, y); return [x / l, -y / l]; };
/** Along the two sides: the north side runs with Bryggerigården, the south side with Kirkegata 1. */
export const NORTH = way(740, -198), SOUTH = way(870, -345), WEST = way(33, 92);

/** In the west the outline follows the paving of Søndre torv in the model, a little outside the sketch, so that no grass is left between them. */
export const TORG: P[] = [...all([475, 1259], [1822, 750], [1607, 187], [895, 460], [252, 632]), [-79.5, -268.4], [-80.5, -274.8], [-76.1, -286.6]];
/** Where today's street is left out: the square, and the tip of the street that runs in over the paving of Søndre torv. */
export const STREET: P[] = TORG.map((p, i): P => i > 3 ? [p[0] - 2.5, p[1]] : p);
/** Height of the paving over today's ground, and of the planting and gravel over the paving. */
export const LIFT = .2, BED = .1;
export const RIM = all([613, 1072], [1222, 838], [1112, 533], [480, 708]), BASIN = all([621, 1050], [1200, 832], [1103, 557], [502, 715]);
/** The basin is in two halves: water in the south, and stone with a pattern of waves in the north. */
export const WATER = [BASIN[0], BASIN[1], ...all([1157, 707], [555, 866])], STONE = [WATER[3], WATER[2], BASIN[2], BASIN[3]];
/** The lines in the stone, each from north to south. */
export const WAVES = [
  all([532, 707], [526, 770], [535, 795], [590, 805], [597, 822], [585, 842], [560, 855], [566, 863]),
  all([610, 687], [570, 730], [570, 758], [610, 765], [690, 772], [692, 795], [650, 815], [610, 840], [600, 854]),
  all([687, 667], [680, 700], [740, 730], [750, 760], [740, 790], [720, 823]),
  all([788, 641], [758, 685], [775, 703], [830, 708], [838, 730], [828, 765], [868, 783]),
  all([850, 625], [845, 665], [930, 675], [932, 705], [895, 740], [935, 764]),
  all([940, 601], [1000, 640], [998, 670], [962, 700], [985, 722], [1060, 731]),
  all([1052, 572], [1042, 622], [1062, 655], [1115, 658], [1132, 690], [1132, 712])];

/** Low flower beds (deep green in the sketch), and the long strip of grasses in front of Kirkegata 1, with an opening to the accessible parking. */
export const BEDS = [all([357, 920], [372, 970], [450, 950], [507, 1110], [613, 1072], [540, 872]), all([1222, 838], [1307, 793], [1265, 678], [1170, 704]), all([1637, 668], [1688, 648], [1622, 475], [1570, 490])];
export const STRIPS = [all([450, 1184], [1327, 853], [1307, 793], [437, 1138]), all([1390, 828], [1711, 708], [1687, 650], [1368, 769])];
/** Gravel: along the north side of the basin, and a small place to sit facing Søndre torv. */
export const GRAVEL = [all([373, 733], [1113, 535], [1097, 490], [357, 688]), all([437, 1138], [507, 1110], [450, 950], [372, 970])];
/** Trees in the sketch: new ones, and the ones it takes as there today. None of those are in the map data. */
export const NEW_TREES = all([398, 695], [550, 652], [705, 612], [857, 570], [1010, 530], [978, 433], [1125, 377], [1302, 860], [1447, 800], [1597, 743]);
export const OLD_TREES = all([560, 1150], [708, 1092], [855, 1034], [1003, 975], [1152, 917], [1561, 232]);
export interface Thing { at: P; /** Along its long side. */ d: P }
export const BENCHES: Thing[] = [{ at: px(475, 680), d: NORTH }, { at: px(628, 640), d: NORTH }, { at: px(448, 1065), d: WEST }];
/** Two groups of slanted bicycle stands between the trees: centre of each stand. */
export const RACKS = [[752, 604], [774, 598], [796, 592], [818, 586], [908, 563], [930, 557], [952, 551], [974, 545]].map(([x, y]) => px(x, y)), RACK_WAY = way(48, -76);
/** A grey square with a circle in it. The sketch does not say what it is; drawn as a round planter on a slab (our guess). */
export const PLINTH: Thing = { at: px(423, 998), d: WEST };
/** Two accessible parking spaces, moved here from the other end, and room for a fire engine for Bryggerigården. */
export const SPACES = [all([1368, 769], [1502, 718], [1432, 527], [1292, 565]), all([1502, 718], [1637, 668], [1570, 490], [1432, 527])];
export const FIRE = all([1265, 558], [1622, 425], [1545, 215], [1188, 350]);
/** Lamps are not in the sketch. These are ours, in the gravel and the beds. */
export const LAMPS = all([1085, 515], [520, 1000], [1250, 765], [1615, 580]);

type Height = (x: number, n: number) => number;
/** Top of the rim: level all round, a hand above the paving where that is highest. */
export const rim = (h: Height) => { let m = -1e9; RIM.forEach((a, i) => { const b = RIM[(i + 1) % RIM.length]; for (let t = 0; t < 1; t += .05) m = Math.max(m, h(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); }); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 6; j++) m = Math.max(m, h(RIM[0][0] + (RIM[1][0] - RIM[0][0]) * i / 12 + (RIM[3][0] - RIM[0][0]) * j / 6, RIM[0][1] + (RIM[1][1] - RIM[0][1]) * i / 12 + (RIM[3][1] - RIM[0][1]) * j / 6)); return m + LIFT + .1; };
