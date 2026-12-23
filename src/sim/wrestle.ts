/** Arm wrestling in the back yard of Steinliveien 9: the challenger hauls the bodybuilder's arm almost to the table, and is then put down in a third of a second. */
export const BOUT = 13, GO = 1.2, SLAM = 6.8, PIN = 7.12, LET_GO = 9.8, READY = 11.6;
/** The middle of the table, [east, north], and the way the bodybuilder faces: along the back of the house, level with the slope. */
export const TABLE: [number, number] = [-3605.3, 2399.5], FACING: [number, number] = [.49, -.87];
/** Height of the table top and of the elbows on it, and from each elbow to the middle; hands meet over the middle. */
export const TOP = 1.04, ELBOW = 1.09, REACH = .16, FOREARM = .3, SWING = Math.sqrt(FOREARM ** 2 - REACH ** 2);
const KEYS: [number, number][] = [[0, 0], [GO, 0], [2, .12], [3, -.2], [3.7, -.1], [5.6, -.95], [SLAM, -1], [PIN, 1.36], [LET_GO, 1.36], [READY, 0], [BOUT, 0]];
const ss = (x: number, a: number, b: number) => { const f = Math.min(1, Math.max(0, (x - a) / (b - a))); return f * f * (3 - 2 * f); };
/** angle: the clasped hands from upright, in radians, positive when the bodybuilder is winning; strain: how hard they shake; cheer: the winner's free fist in the air. */
export function wrestle(time: number) {
  const t = ((time % BOUT) + BOUT) % BOUT; let i = 1; while (KEYS[i][0] < t) i++;
  const [a, p] = KEYS[i - 1], [b, q] = KEYS[i];
  return { t, angle: p + (q - p) * ss(t, a, b), strain: ss(t, GO, GO + .4) * (1 - ss(t, SLAM, PIN)), cheer: ss(t, PIN + .2, PIN + .7) * (1 - ss(t, LET_GO - .6, LET_GO)) };
}
/** The clasped hands over the table: across it and up. */
export const hands = (angle: number): [number, number] => [Math.sin(angle) * SWING, ELBOW + Math.cos(angle) * SWING];
