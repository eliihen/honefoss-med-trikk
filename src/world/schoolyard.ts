import type { Ground } from './terrain'; import { Place } from './place'; import { RussPrank } from '../actors/russ';
/** The raised square at Ringerike videregående, only for what happens there; the buildings are in school.ts and oldschool.ts. */
export class Schoolyard extends Place { constructor(G: Ground) { super(G, [72, -482], [8, 21], 60); this.open(new RussPrank(G), [72, -482]); } }
