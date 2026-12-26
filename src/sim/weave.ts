/** «Å veve sammen», SAAHA's winning proposal for Petersøya: two bridges on one long curve, and the two squares that go with them. Lines and levels only, no drawing here (see world/weave.ts).
 *  Traced from their site plan, which was laid over our map with the outlines of the houses: about half a metre off on average. Places are model metres, east and north. */
type EN = [number, number];
/** The middle of the deck from Hovsgårds gate by the church, over the island and on to Ole Thorkelsens vei, with a point about every nine metres. */
export const WEAVE: EN[] = [[289.2, -179.3], [295.2, -172.3], [301.7, -165.9], [308.8, -160.1], [316.4, -155.1], [324.4, -150.7], [332.8, -147.2], [341.5, -144.4], [350.4, -142.4], [359.5, -141.2], [368.5, -140.7], [377.5, -140.9], [386.5, -141.7], [395.4, -143], [404.2, -144.8], [413.1, -146.9], [421.9, -149.1], [430.7, -151.5], [439.6, -153.9], [448.5, -156.2], [457.4, -158.2], [466.3, -159.9], [475.4, -161.2], [484.5, -162.1], [493.6, -162.4], [502.7, -162.3], [511.8, -161.8], [520.9, -160.8], [529.9, -159.3], [538.9, -157.4], [547.7, -155.1], [556.4, -152.3], [564.9, -149.1], [573.2, -145.5], [581.4, -141.5], [589.3, -137.2], [597.1, -132.5], [604.7, -127.5], [612.1, -122.2], [619.4, -116.7], [626.5, -110.9], [633.5, -105], [640.3, -98.9], [647, -92.7], [653.6, -86.5]];
/** Sørsida bru, the short one, and Petersøybrua, the long one. Between them the path lies on the island. */
export const SHORT = WEAVE.slice(0, 18), LONG = WEAVE.slice(20, 42);
/** Width of the deck. The half to the north is red, for bikes, and the other one grey, for people on foot. */
export const DECK_W = 5.8, BIKES = 1.4;
/** Level of the deck over the short bridge and where the long one leaves the island, in metres above the sea (C+71.5 on their plan). The square in the east lies at about 76. */
export const LEVEL = 71.5;
/** The short bridge starts on a bank of earth. The railings begin after the river path has crossed. */
export const BANK = 46;
/** Line beside the middle of the deck, to the left when you go east. */
export const beside = (p: readonly EN[], v: number): EN[] => p.map(([x, n], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / L * v, n + (b[0] - a[0]) / L * v]; });
/** Petersplassen, the meeting place on the island: a round square with a pavilion in the middle and a ring of benches, open towards the path. */
export const PLASS = { c: [418.6, -166.1] as EN, r: 12.5, house: 3.3, roof: 5.6 };
const round = (c: EN, r: number, a: number, b: number, k: number): EN[] => Array.from({ length: k + 1 }, (_, i) => { const t = (a + (b - a) * i / k) * Math.PI / 180; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
export const PLASS_EDGE: EN[] = [...round(PLASS.c, PLASS.r, 80, 340, 26), [438.5, -156.2], [429.5, -153.4]];
/** The ring of benches in two arcs, in degrees from east, counterclockwise. */
export const RING: [number, number][] = [[92, 178], [200, 325]];
/** Ground the steps need, kept free of trees. */
export const STEPS_AREA: EN[] = [[633, -103.5], [642.5, -113], [635, -122], [623, -110]];
/** The square where the long bridge lands: a tree in a round bench, three round seats, a long bench towards the road and steps down the bank. */
export const TORG = { edge: [[633.9, -105.2], [640.5, -99.1], [647.2, -92.9], [653.8, -86.7], [662.6, -78.2], [666, -83.5], [664.5, -96.5], [656.5, -103], [647.5, -110.5], [640, -111.8], [636, -107.6]] as EN[], tree: [653.4, -94.5] as EN, seats: [[645.2, -100.4], [648.6, -98.7], [647.7, -103]] as EN[], bench: [[660.2, -83.8], [666.7, -92.6]] as [EN, EN], steps: [[635.6, -107.4], [639.8, -111.9]] as [EN, EN] };
