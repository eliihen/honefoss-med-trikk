import type { P2 } from './kit';
/** The rear of Kuben Senter, towards the west, in the centre's own axes: u = north along Norderhovsgata from the corner of Stangs gate, v = in from that street. Outline from the map (OSM way 300732964), roof heights from the laser scan (1 m).
 *  The long wall is measured in one photo, "Kuben Senter (vestsiden).jpg" on Wikimedia Commons (27 April 2015), with the camera worked out from corners in the map and the scan (about 0.2 m off; it sees u up to 114). */
export const O: P2 = [-128.6, -476], D: P2 = [-.28, .96], EAVE = 87.1;
/** Corners walked with the outside on the right: the red side by Kong Rings gate, the corner, the car park, the long wall and the cut corner at Stangs gate. */
export const RED0: P2 = [161.6, 27.9], RED1: P2 = [147.3, 48.3], CORNER: P2 = [144, 53], BEND: P2 = [122.3, 59.2], SEAM: [P2, P2, P2, P2] = [[71.3, 59.1], [71.2, 57.8], [68.6, 57.8], [68.6, 59]], CUT0: P2 = [.2, 59], CUT1: P2 = [-2.1, 56.7];
/** Roof levels: the deck, the top of the slatted wall, of the grey one and of the red one, and the silver tower. */
export const DECK = 93.5, SLATS = 93.8, GREY = 93.55, RED = 94.6, TOWER = 98.7, LINE = 87;
/** Entrance to the car park, metres from CORNER towards BEND. Eline says that it is at the rear and the map has its drive meet the wall here; no photo shows it, so width, height and signs are guesses. */
export const GATE = { a: 8.5, b: 14.9, h: 2.7, deep: 7 };
const along = (p: P2, q: P2, s: number, inwards = 0): P2 => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, y = (q[1] - p[1]) / L; return [p[0] + x * s - y * inwards, p[1] + y * s + x * inwards]; };
export const gate = (s: number, inwards = 0) => along(CORNER, BEND, s, inwards);
/** Round the gate: a notch in every floor it passes. */
export const NOTCH: P2[] = [gate(GATE.a), gate(GATE.a, GATE.deep), gate(GATE.b, GATE.deep), gate(GATE.b)];
/** The side towards Kong Rings gate, measured in two photos of the entrance (Commons 2022, and a street picture from May 2026) in the same way as the long wall: s = metres along it from the cut corner at Norderhovsgata, w = inwards. */
export const TURN: [P2, P2] = [[165.8, -.8], [167, 1.5]], north = (s: number, w = 0) => along(TURN[1], RED0, s, w);
/** Along it: yellow boards to 13.1, a silver strip, and red boards from 14.5 to the bend. Roof of the yellow corner, and the sign over the entrance from bottom to top. */
export const STRIP = 13.1, RED_S = 14.5, YELLOW_TOP = 91.6, SIGN = [86, 88.45] as const, SIGN_E = 160, SIGN_N = 12;
/** Behind the posts: the black wall, the glass bay, the doors and the black end wall. */
export const PORCH: P2[] = [[160.8, -.78], [160.8, .5], [165.1, .5], north(.6, 1.1), north(3.6, 1.1), north(4.8, 3), north(11.8, 3), north(11.8)];
/** The yellow corner with the red bay beside it: u from PIER to the cut corner, back to the silver tower. */
export const PIER = [127.9, 130.8] as const, PIER2 = [144.4, 147.3] as const, FRONT_V = -.78, CORNER_BLOCK: P2[] = [[PIER[1], FRONT_V], ...TURN, north(12.75), [PIER[1], 14]];
/** The silver tower reaches the street at the yellow corner and then stands back behind a sloping roof. */
export const SLOPE: [P2, P2, P2] = [[160, 19], [158.5, 25.7], [144.2, 46.1]], BACK = north(18.6), SILVER: P2[] = [[138, 14], north(12.75), BACK, ...SLOPE, [138, 50]];
/** The body above the lower storeys, without the front (which keeps its own, lower roof north of u = 61). */
export const BODY = (notch: boolean): P2[] => [[7, 8], [61, 8], [61, 21], [138, 21], [158, 25], RED0, RED1, CORNER, ...(notch ? NOTCH : []), BEND, ...SEAM, [7, 59]];
/** Silver box on the corner at Stangs gate. */
export const BOX: P2[] = [[-2, 47.5], [7, 47.5], [7, 59], CUT0, CUT1];
/** On the roof, [u0, u1, v0, v1, top]: flats in a horseshoe, the glass street, plant rooms and lift tower. All from the scan. */
export const FLATS = { u: [8.5, 19, 49.5, 60], v: [14, 41, 54], top: 99.7, floor: 96.3 } as const;
export const STREET = [66.5, 74.5, 10, 59, 96.2] as const, PLANT = [[83, 106, 47, 53.5, 96.25], [106, 122, 47, 52, 96.25], [83, 89, 47, 51.5, 100.8], [104, 122, 21, 29, 96.6]] as const;
