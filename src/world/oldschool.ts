import { House, type Spec, type Wing } from './blockkit'; import { frame, type Kit, type P2, type Paint } from './kit'; import type { Ground } from './terrain'; import { surface } from './developments'; import { inPoly } from './gable'; import type { Block } from './blockplan';
// Ringerike videregående skole, the older wings round the yard: the middle wing of 1886 and 1919 with its cornice and turret, the north wing of 1957 along Stangs gate, the south wing of 1978, and the glass hall in the yard from 2020 (entrances D1 and D2). The black building of 2020 is in school.ts.
// Outlines from the map, straightened; heights from the laser scan; facades from photos on Wikimedia Commons (Category:Ringerike videregående skole, 2015-2024). What no photo shows is marked "guess".
type H = (x: number, n: number) => number;
/** u runs west along Stangs gate from the corner of the middle wing, v south into the yard. */
const F = frame([43.4, -444.1], [-66.1, -18.3]), at = (u: number, v: number): P2 => { const q = F(u, v, 0); return [q[0], q[1]]; }, box = (u0: number, u1: number, v0: number, v1: number): P2[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
export const SCHOOL_PLAN: Record<'middle' | 'north' | 'south' | 'link', Block> = {
  middle: { at: 'Midtfløyen', p: ([[0, 0], [15.2, 0], [15.2, 10.4], [13.9, 10.4], [13.9, 26.2], [15.2, 26.2], [15.2, 40.4], [13.9, 40.4], [13.9, 60.5], [9, 60.5], [9, 63.5], [4.8, 63.5], [4.8, 60.5], [-2, 60.5], [-2, 30.4], [3.6, 30.4], [3.6, 10.4], [0, 10.4]] as P2[]).map(q => at(...q)), party: [1] },
  north: { at: 'Nordfløyen', p: ([[15.2, 0], [68.6, 0], [68.6, 12], [58.1, 12], [58.1, 10.4], [15.2, 10.4]] as P2[]).map(q => at(...q)), party: [5] },
  south: { at: 'Sørfløyen', p: box(17.4, 58.1, 53, 66.9), party: [] },
  link: { at: 'Link to the south wing', p: box(13.9, 17.4, 54.2, 60.5), party: [1, 3] },
};
const PAVED: P2[] = box(47.1, 58.5, 12.2, 29);
export const oldSchoolClear = (x: number, z: number) => inPoly(x, -z, PAVED);

const WHITE = '#e6e3db', BRICK = '#936355', ROOF = '#45464a', NEWER = '#926254';
/** Dark green glass in tall sheets, almost black in the shade. */
const greenGlass = (g: Paint, L: number, T: number, step = 1.25) => { const n = Math.max(1, Math.round(L / step)), b = L / n; g.rect(0, 0, L, T, '#0f1c18'); for (let i = 0; i < n; i++) { const q = g.g.createLinearGradient(0, 0, 0, T); q.addColorStop(0, ['#1a3a2c', '#1d4031', '#173428'][i % 3]); q.addColorStop(1, ['#0f2a20', '#12261f', '#143025'][(i * 2) % 3]); g.g.fillStyle = q; g.g.fillRect(i * b + .02, .05, b - .04, T - .1); g.poly([[i * b + b * .1, T * .45], [i * b + b * .5, T - .1], [i * b + b * .85, T - .1], [i * b + b * .3, T * .45]], 'rgba(170,205,190,.05)'); } };

/** The middle wing: pairs of arched windows in two storeys, white bands, an arched cornice, and cellar windows in the plinth. */
const heritage = (g: Paint, i: number, L: number, y: (h: number) => number) => {
  g.brick(BRICK); const eave = 86.9, street = i === 0, bay = i === 10, w = street ? 1.9 : 1.45, n = street ? 3 : Math.max(1, Math.floor((L - .8) / 2.65)), xs = street ? [2.7, 7.6, 12.4] : Array.from({ length: n }, (_, k) => L * (k + .5) / n);
  g.rect(0, 0, L, y(78.75), WHITE); g.rect(0, y(78.55), L, .07, 'rgba(60,50,45,.35)');
  if (bay) { // guess: after the architects' drawing of 2018, the only picture of the south front: a door under one tall arched window
    g.win(L / 2 - .8, y(77), 1.6, 2.5, { frame: WHITE, fw: .2, cols: 2, rows: 1, glass: '#33291f', lit: 1 }); g.win(L / 2 - .95, y(80.6), 1.9, 3.7, { arch: .9, frame: WHITE, fw: .2, cols: 2, rows: 4, bar: WHITE, glass: '#4a585e' }); return;
  }
  g.rect(0, y(82.3), L, .62, WHITE); g.rect(0, y(82.3), L, .06, 'rgba(60,50,45,.3)');
  g.rect(0, y(eave) - .5, L, 1.2, WHITE); for (let x = .32; x < L - .15; x += .62) { g.rect(x - .13, y(eave) - .86, .26, .4, WHITE); g.circle(x + .31, y(eave) - .62, .15, '#a99f94'); } g.rect(0, y(eave) - .5, L, .06, 'rgba(60,50,45,.35)');
  if (L > 2) for (const x of xs) { if (x - w / 2 < .2 || x + w / 2 > L - .2) continue;
    for (const [h, t] of [[79.05, 2.4], [83.2, 2.45]]) { g.path(g.g, x - w / 2 - .22, y(h), w + .44, t + .34, .42); g.g.fillStyle = '#7c4437'; g.g.fill(); g.win(x - w / 2, y(h), w, t, { arch: .2, frame: WHITE, fw: .12, cols: 2, rows: 1, bar: WHITE, glass: '#4d5b60', sill: true, lit: .45 }); g.rect(x - w / 2, y(h) + t * .66, w, .09, WHITE); }
    g.win(x - w / 2 + .1, y(77.25), w - .2, .75, { frame: '#cfcac0', fw: .06, cols: 2, rows: 1, glass: '#3a3f41', bar: '#8d8a84', lit: .2 }); }
};

/** The north wing: glazed stair, white pier and the school's name towards the street; wide windows with white blind boxes over a white ground floor towards the yard. */
const postwar = (g: Paint, i: number, L: number, y: (h: number) => number) => {
  g.brick(NEWER); const LEV = [78.75, 81.65, 84.95];
  if (i === 0) {
    g.rect(0, 0, L, y(78.35), '#a39e95');
    // stair, 15.2 to 21 along the street: a glass wall over the door marked D3
    g.rect(0, 0, 5.9, y(87.1), '#23282a'); g.win(.25, y(80.6), 5.3, 6.1, { frame: '#1c2224', fw: .1, cols: 6, rows: 3, glass: '#33453f', bar: '#1b2123', lit: .8 }); g.rect(0, y(79.95), 5.9, .6, '#d9d6cd'); g.win(1.2, y(77.1), 3.4, 2.7, { frame: '#1c2224', cols: 3, rows: 1, glass: '#25433a', lit: 1 }); g.rect(4.6, y(80), 1.05, .5, '#15191a'); g.text('D3', 5.12, y(80.25), .4, '#eceeea');
    g.rect(5.9, 0, 1.5, y(87.1), '#dedbd2');
    for (const h of [78.5, 82, 85.6]) g.win(7.7, y(h), 2, .75, { frame: '#cfcabf', fw: .08, cols: 1, rows: 1, glass: '#667277' });
    for (const [a, b] of [[79.4, 81.8], [82.9, 85.4]]) for (let x = 7.7; x < 9.7; x += .25) for (let h = a; h < b; h += .3) g.rect(x + .03, y(h), .17, .2, Math.round((x + h) * 4) % 2 ? '#7c4438' : '#965e4e');
    // the name in three lines beside the county shield
    g.poly([[12.2, y(82.1)], [13.1, y(82.1)], [13.05, y(81.4)], [12.65, y(80.85)], [12.25, y(81.4)]], '#ecebe6'); g.poly([[12.33, y(81.65)], [12.65, y(81.95)], [12.97, y(81.65)], [12.85, y(81.45)], [12.45, y(81.45)]], '#2e3a3d');
    g.text('RINGERIKE', 16.1, y(82.1), .62, '#ecebe6', 4, '700'); g.text('VIDEREGÅENDE', 16.1, y(81.4), .62, '#ecebe6', 5.2, '700'); g.text('SKOLE', 16.1, y(80.7), .62, '#ecebe6', 2.6, '700');
    for (const u of [38.8, 46.2, 53.6, 61]) { const x = u - 15.2; for (const [k, h] of LEV.entries()) { g.win(x - 1.6, y(h), 3.2, k ? 1.65 : 1.15, { frame: '#dcd9d0', fw: .12, cols: 3, rows: 1, bar: '#dcd9d0', glass: '#5b686d', lit: .5 }); if (k) for (let a = -1.6; a < 1.55; a += .25) for (let b = 0; b < 1.1; b += .27) g.rect(x + a + .03, y(h) - 1.35 + b, .17, .18, Math.round(a * 4 + b * 4) % 2 ? '#7c4438' : '#a16755'); } }
    return;
  }
  if (i === 1) { g.rect(0, 0, L, y(78.1), '#b3ada3'); for (const [h, t] of [[78.4, 1.2], [81.4, 1.75], [84.7, 1.75]]) g.win(3.7, y(h), 2.9, t, { frame: WHITE, fw: .13, cols: 2, rows: 1, bar: WHITE, glass: '#58666b' }); g.rect(4.75, y(87.9), .9, 1.1, '#8b9194'); g.rect(10.5, y(86.1), 1.5, .5, WHITE); return; }
  g.rect(0, 0, L, y(80.5), '#dcdad3');
  if (i === 2) { g.rect(0, 0, 3, y(80.5), NEWER); g.brick(NEWER, 0, 0, L, y(80.5)); g.rect(0, 0, L, y(78.1), '#dcdad3'); g.rect(0, y(86.05), L, .55, WHITE); for (const h of [78.9, 82.9]) for (const x of [.75, 2.15]) g.win(x, y(h), 1.05, 3, { frame: WHITE, fw: .16, cols: 1, rows: 1, glass: '#707d80', lit: .6 }); return; }
  if (i !== 4 || L < 5) return;
  for (let u = 55.2; u > 17; u -= 5.3) { const x = 58.1 - u; for (const h of [81.55, 84.85]) { g.rect(x - 2.1, y(h) - .12, 4.2, 2.35, WHITE); g.win(x - 1.95, y(h), 1.05, 1.7, { frame: 'none', cols: 1, rows: 1, glass: '#64717a' }); g.win(x - .8, y(h), 2.75, 1.7, { frame: 'none', cols: 1, rows: 1, glass: Math.round(u + h) % 3 ? '#9a9d9c' : '#5c6a72', lit: .5 }); } }
  g.rect(1.6, y(76.85), 1.5, 2.2, '#2b3234');
};

/** The south wing: three storeys of brick with wide windows in white frames. The panorama shows its west end and the north side; the south side is a guess after them. */
const seventies = (g: Paint, i: number, L: number, y: (h: number) => number) => {
  g.brick('#8e5e50'); g.rect(0, 0, L, y(77.5), '#9d978d'); const LEV = [77.95, 81.05, 84.1];
  if (i % 2) { for (const h of LEV) g.win(L / 2 - 1.3, y(h), 2.6, 1.7, { frame: WHITE, fw: .12, cols: 2, rows: 1, bar: WHITE, glass: '#5b686d' }); return; }
  const n = 8, b = L / n; for (let k = 0; k < n; k++) for (const h of LEV) { g.rect(k * b + .55, y(h) - .1, b - 1.1, 2, WHITE); for (const [x, w] of [[.65, 1.1], [1.85, b - 2.5]]) g.win(k * b + x, y(h), w, 1.75, { frame: 'none', cols: 1, rows: 1, glass: (k + Math.round(h)) % 4 ? '#5b696f' : '#969a99', lit: .5 }); }
};

const look = (c: string, draw: Spec['look']['extra']): Spec['look'] => ({ kind: 'brick', c, f0: 77, n: 1, extra: draw });
/** Ridge along v: both long sides slope, and the ends marked with 1 too, at the same pitch. */
const along = (u: P2, v: P2, eave: number, top: number, front = 0, back = 0): Wing => { const k = front || back ? (front && back ? v[1] - v[0] : 2 * (v[1] - v[0])) / (u[1] - u[0]) : 1; return { kind: 'hip', u, v, eave, top, sides: [front * k, k, back * k, k], c: ROOF, over: .45, trim: WHITE }; };
/** Bright ventilation cowl on a roof. */
const cowl = (K: Kit, u: number, v: number, h0: number, h1: number) => { K.bx(F, u - .7, u + .7, v - .7, v + .7, h0, h1 - .35, 'plain', '#b9bfc1'); K.bx(F, u - 1, u + 1, v - 1, v + 1, h1 - .35, h1, 'plain', '#d3d7d8'); };

export function buildOldSchool(K: Kit, G: Ground) {
  const h: H = (x, n) => G.h(x, -n), S = SCHOOL_PLAN, house = (k: keyof typeof S) => new House(K, k, h, S[k]);
  house('middle').raise({ eave: 86.9, scale: 20, wings: [{ kind: 'hip', u: [0, 15.2], v: [0, 10.4], eave: 86.9, top: 90.2, sides: [1, 0, 1, 1], c: ROOF, over: .45, trim: WHITE }, along([3.6, 13.9], [5.2, 33.3], 86.9, 90), { kind: 'hip', u: [-2, 15.2], v: [26.2, 40.4], eave: 86.9, top: 92, c: ROOF, over: .45, trim: WHITE }, along([-2, 13.9], [33.3, 60.5], 86.9, 90.1, 0, 1), along([4.8, 9], [55, 63.5], 85.2, 87.2)], look: look(BRICK, heritage) });
  house('north').raise({ eave: 86.9, scale: 20, wings: [{ kind: 'gable', u: [0, 53.4], v: [0, 10.4], eave: 86.9, top: 90.2, c: ROOF, over: .45, trim: '#4a4543' }, { kind: 'flat', u: [42.9, 53.4], v: [10.4, 12], eave: 86.6, top: 86.6, c: '#55595b' }], look: look(NEWER, postwar) });
  house('south').raise({ eave: 86.8, scale: 15, wings: [{ kind: 'hip', eave: 86.8, top: 91.5, c: ROOF, over: .5, trim: '#4a4543' }], look: look('#8e5e50', seventies) });
  // guess: the narrow link between the middle and the south wing, taken to be glass like the other new parts
  house('link').raise({ eave: 85.4, wings: [{ kind: 'flat', eave: 85.4, top: 85.4, c: '#55595b' }], look: { ...look('#1a3a2c', (g, _i, L, y) => greenGlass(g, L, y(85.4))), kind: 'panels' }, cap: '#26302c' });
  // black stair tower at the west end of the south wing
  house('south').storey(box(58.1, 62, 61.3, 65.3), 75.8, 86.4, { c: '#1c2322', extra: (g, _i, L, y) => { greenGlass(g, L, y(86.4), 1); for (const f of [79.9, 83.2]) g.rect(0, y(f), L, .22, '#0c1210'); } }, { cap: '#26302c', scale: 14 });
  // turret on the ridge of the middle wing, with its spire and vane
  { const c: P2 = [2.4, 33.3], r = 1.35; K.bx(F, c[0] - r, c[0] + r, c[1] - r, c[1] + r, 90, 92.7, 'slate', '#4b4d51', null); const o = r + .3, p = [[-o, -o], [o, -o], [o, o], [-o, o]]; p.forEach((a, i) => { const b = p[(i + 1) % 4]; K.quad('slate', F(c[0] + a[0], c[1] + a[1], 92.6), F(c[0] + b[0], c[1] + b[1], 92.6), F(c[0], c[1], 94.8), F(c[0], c[1], 94.8), '#404246'); }); K.tube(F(...c, 94.7), F(...c, 96.2), .04, '#4b5256'); K.tube(F(c[0] - .35, c[1], 95.7), F(c[0] + .35, c[1], 95.7), .03, '#4b5256'); }
  for (const u of [24, 38, 46]) cowl(K, u, 5.6, 89.5, 91.2); cowl(K, 9, 9.5, 88.5, 91.3); cowl(K, 11, 32.6, 88.5, 92.2); cowl(K, 42, 58, 90, 92.6);
  yard(K, G);
}

/** The glass hall that fills the corner of the yard (drawn with the city blocks: its outline is in blockplan.ts). Wall 7 faces the yard, wall 5 is the end of the lower strip against the north wing. */
export function glassHall(b: House) {
  b.raise({ eave: 82.3, scale: 22, party: BRICK, cap: '#18211e', wings: [{ kind: 'flat', e: 0, u: [-1, 33], v: [-.5, 15.3], eave: 82.3, top: 82.3, c: '#5d6463', trim: '#16241e' }, { kind: 'flat', e: 0, u: [-6, 40], v: [15.3, 19], eave: 81.1, top: 81.1, c: '#5d6463', trim: '#16241e' }], look: { kind: 'panels', c: '#14261f', f0: 76.9, n: 1, extra: (g, i, L, y) => {
    greenGlass(g, L, y(82.3)); g.rect(0, y(76.95), L, .08, '#0b1210');
    if (i === 0) { // guess: the side towards the lawn is in no photo; clear panes low down, so that the light shows at night
      for (let x = 1.4; x + 2.3 < L; x += 5) g.win(x, y(77.05), 2.3, 3.4, { frame: '#101a17', fw: .05, cols: 2, rows: 1, glass: '#24362f', bar: '#101a17', lit: .8 }); return; }
    if (i !== 7) return;
    const top = y(80.5), low = y(77);
    for (const [x, w, s] of [[3, 1.95, ''], [10.1, 2.15, 'D1']] as const) { g.win(x, low, w, top - low, { frame: '#0d1513', fw: .06, cols: 2, rows: 1, glass: '#27332f', bar: '#0d1513', lit: 1 }); g.rect(x, y(79.05), w, .16, '#93a8a0'); g.rect(x + w / 2 - .16, low + .8, .05, .7, '#b9c2be'); g.rect(x + w / 2 + .11, low + .8, .05, .7, '#b9c2be'); if (s) { g.rect(x + w / 2 - .5, y(79.25), 1, .62, '#101514'); g.text(s, x + w / 2, y(79.56), .55, '#f0f2ee'); } }
    for (const [x, w] of [[5, 2.2], [12.3, 1.8]]) { g.rect(x, low, w, top - low, '#b9b5b0'); g.rect(x, top - .06, w, .06, '#8f8c88'); } // screens drawn down behind the glass
  } } });
}

/** Paving in front of the glass hall: red with a grey middle, six-seat tables, benches, and the canopy over D2. */
function yard(K: Kit, G: Ground) {
  const h = (u: number, v: number) => { const q = at(u, v); return G.h(q[0], -q[1]); };
  surface(K, G, PAVED, '#a9807a', 'pavers', .1); surface(K, G, box(47.9, 55, 14.2, 25), '#a5a8a6', 'pavers', .15);
  for (const [u, v] of [[49.8, 16], [53, 16.8], [50, 20.3], [53.2, 22.6]]) { const z = h(u, v) + .15; K.bx(F, u - .8, u + .8, v - .4, v + .4, z + .7, z + .77, 'wood', '#a5805c'); K.tube(F(u, v, z), F(u, v, z + .7), .05, '#23282a'); for (const a of [-.55, .55]) for (const s of [-1, 1]) { K.bx(F, u + a - .22, u + a + .22, v + s * .85 - .2, v + s * .85 + .2, z + .42, z + .47, 'wood', '#a5805c'); K.bx(F, u + a - .22, u + a + .22, v + s * 1.03 - .02, v + s * 1.03 + .02, z + .55, z + .85, 'wood', '#a5805c'); K.tube(F(u, v, z + .2), F(u + a, v + s * .85, z + .42), .03, '#23282a'); } }
  for (const v of [18, 21.4]) { const u = 56.4, z = h(u, v) + .1; K.bx(F, u - .3, u + .3, v - 1.4, v + 1.4, z + .38, z + .46, 'wood', '#8a6f56'); K.bx(F, u + .24, u + .32, v - 1.4, v + 1.4, z + .46, z + .95, 'wood', '#8a6f56'); for (const s of [-1.2, 1.2]) K.bx(F, u - .28, u + .28, v + s - .05, v + s + .05, z, z + .38, 'wood', '#6f5a47'); }
  { const z = h(55.8, 11.6); K.bx(F, 54.2, 57.6, 10.4, 12.5, z + 2.75, z + 2.95, 'plain', '#7f888c'); for (const u of [54.35, 57.45]) K.tube(F(u, 12.35, z - .1), F(u, 12.35, z + 2.75), .07, '#8a9296'); const a = at(56.5, 12.56), d = F(1, 0, 0), o = F(0, 0, 0); K.wall(a, [o[0] - d[0], o[1] - d[1]], [[0, z + 2.6], [.9, z + 2.6], [.9, z + 3.15], [0, z + 3.15]], g => { g.rect(0, 0, .9, .55, '#101514'); g.text('D2', .45, .27, .42, '#f0f2ee'); }, 60); }
}
