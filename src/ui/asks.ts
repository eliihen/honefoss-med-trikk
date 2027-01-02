import { GARAGES, type GarageId } from '../sim/parkride';
/** Everything from the plans that has a question mark over it: the bridges, our own roundabout, and streets, squares and paths. `over` is the Norwegian name on the map each one hangs over. Petersøya has two bridges but one mark, over the long one.
 *  The texts are in bridges.ts and places.ts, which are fetched when the first of them is opened. */
export const PLAN_ASKS = [
  { id: 'honefoss', over: 'Hønefoss bru' }, { id: 'petersoya', over: 'Petersøya bru øst' }, { id: 'kvernbergsund', over: 'Kvernbergsund sykkelbru' },
  { id: 'eikli', over: 'Eiklibrua' }, { id: 'krakstad', over: 'Krakstadbrua' }, { id: 'tangent', over: 'Nordre tangent' }, { id: 'rundkjoring', over: 'Nederlandsk rundkjøring' },
  { id: 'sykkelrute', over: 'Sykkelveien i Kongens gate' }, { id: 'stasjon', over: 'Stasjonstorget' }, { id: 'eiklisida', over: 'Nye Eikli' }, { id: 'elvelangs', over: 'Elvelangs' }, { id: 'gatetun', over: 'Norderhovsgata gatetun' }, { id: 'nordretorg', over: 'Torget på Nordre torg' }, { id: 'sondretorv', over: 'Søndre torv' }, { id: 'sagdammen', over: 'Elvelangs opp fossen' }, { id: 'oya', over: 'Øya' }, { id: 'e16', over: 'Styggedalskrysset' }, { id: 'begna', over: 'Begna bru' },
] as const;
/** The P+R garages have a question mark too, but no name on the map, so each mark hangs over the garage itself (`GARAGES`). */
export const PARK_ASKS: readonly GarageId[] = GARAGES.map(g => g.id);
export type AskId = typeof PLAN_ASKS[number]['id'] | GarageId;
const garage = (id: AskId) => GARAGES.find(g => g.id === id);
/** Eiklibrua carries trams from phase 2, with or without the rest of the plan, and the houses by it come with it. The pavilion on Søndre torv is a gift to the town and not part of the plan, so it shows from phase 1 whatever the checkbox says, and so do Øya and the path on Sagdammen, which has a plan of its own. The junction on E16 comes with Ringeriksbanen (`rail`: is it shown?). Begna bru is the railway bridge of today, and its mark is about sharing the tracks with trams, so it shows from phase 3, when they run there. The P+R garages are our own and show from the phase they are built in. The others follow the plan. Nothing shows today, in phase 0. */
export const askShown = (id: AskId, phase: number, plan: boolean, rail: boolean) => garage(id) ? phase >= garage(id)!.phase : id === 'e16' ? phase > 0 && rail : id === 'begna' ? phase >= 3 : id === 'eikli' || id === 'eiklisida' ? phase >= 2 : phase > 0 && (plan || id === 'sondretorv' || id === 'sagdammen' || id === 'oya');
/** How clearly a question mark shows at a distance in metres from the camera: fully up close, then fading, and gone far away. */
export const ASK_NEAR = 450, ASK_FAR = 1300;
export const askFade = (d: number) => { const t = Math.max(0, Math.min(1, (ASK_FAR - d) / (ASK_FAR - ASK_NEAR))); return t * t * (3 - 2 * t); };
