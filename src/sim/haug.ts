/** The end of the line at Haugsbygd ungdomsskole: the tram stops beside Fløytingen, between the road and the school. The path for people on foot and on bikes lies there today, and moves in behind the platform when the tram comes.
 *  East and north in metres, the same numbers as in pipeline/haug.py. No drawing here. */
type P2 = [number, number];
export const HAUG_PHASE = 3;
/** The part of today's path that makes way, as it is in the map data, and the path that takes its place. */
export const WALK_OLD: P2[] = [[3587.9, 831.3], [3590.6, 855.8], [3589.6, 897.8]];
export const WALK: P2[] = [[3587.9, 831.3], [3591.9, 833.8], [3594.4, 837.4], [3594.85, 842], [3594.85, 880.5], [3594.2, 883], [3592.4, 887.5], [3592.1, 892.5], [3591.3, 898.6]], WALK_W = 2.6;
/** On today's path where it makes way (scene x and z). */
export const walkGone = (x: number, z: number) => { const n = -z; return n > 831.2 && n < 897.9 && x > 3587 && x < 3591.5; };
/** Where the track has left the road. The masts stand on the school's side there, not in the road. */
export const besideRoad = (x: number, z: number) => x > 3575 && x < 3595 && -z < 912 && -z > 830;
/** Where the tracks cross the mouth of Harehaugveien: paved, not grass. */
export const overRoad = (x: number, z: number) => x > 3570 && x < 3595 && -z < 925 && -z > 893;
