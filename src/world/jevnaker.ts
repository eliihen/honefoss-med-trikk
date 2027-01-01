import { Place } from './place'; import type { P2 } from './kit'; import type { Ground } from './terrain'; import { DogWalk } from '../actors/dogs';
/** The park between Jevnaker sentrum's stop and the community centre: no buildings, only the couple who walk their seven pinschers there from morning to late evening. */
const PARK: P2 = [7003, 8148];
export class Jevnaker extends Place { constructor(G: Ground) { super(G, PARK, [6, 23], 60); this.open(new DogWalk(G, PARK), PARK); } }
