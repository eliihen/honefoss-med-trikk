/** The three P+R garages: where each one's middle is ([east, north], and turned by `deg`), and the first phase it shows in. Drawn by `garage` in world/tramway.ts; the question mark over each is in ui/asks.ts and its window in ui/parkride.ts. The places show the principle and are our own. */
export const GARAGES = [
  { id: 'prsor', x: 90, n: -2601, deg: 150, phase: 1 },     // Hvervenmoen
  { id: 'prgummi', x: 757, n: 1608, deg: 75, phase: 1 },    // Gummikrysset
  { id: 'prhensmoen', x: -846, n: 6924, deg: 240, phase: 4 },
] as const;
export type GarageId = typeof GARAGES[number]['id'];
/** Floors with cars (the ground included), and the spaces on each: four rows of fourteen. */
export const FLOORS = 5, BAYS = 14, ROWS = 4, SPACES = FLOORS * BAYS * ROWS;
/** Top of the stair tower with the P+R signs, in metres above the highest ground under the garage. */
export const TOWER = 15.5;
/** Length and depth in metres. */
export const LONG = 46, DEEP = 32;
/** The highest ground under a garage, which its floors are built from. `h` takes scene coordinates. */
export const footing = (g: { x: number; n: number; deg: number }, h: (x: number, z: number) => number) => { const a = g.deg * Math.PI / 180; return Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => h(g.x + (u * LONG * Math.cos(a) - v * DEEP * Math.sin(a)) / 2, -g.n - (u * LONG * Math.sin(a) + v * DEEP * Math.cos(a)) / 2))); };
