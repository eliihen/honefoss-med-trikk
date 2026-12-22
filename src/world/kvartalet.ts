import { frame, Kit, type P2, type P3, type Paint } from './kit';
import { surface } from './developments';
import { Foliage, leafMaterial } from './plants';
import type { Ground } from './terrain';
import * as THREE from 'three';

/** Sentrumskvartalet, OSM way 1041653930: light flats in a U on a brick podium, a brick block along Kongens gate,
 *  the round glass entrance and the library and cinema by the square. Heights are from Kartverket's 1 m surface model,
 *  elevations and signs from two photographs (the square, and the junction in Kongens gate). */
export const KVARTALET_BUILDINGS = [1041653930];
const DECK = 85.7, FLOOR = 2.95, TERRACE = DECK + 4 * FLOOR, PENT = 100.35, BLOCK = 94.6;
const BRICK = '#a58a68', PLASTER = '#e9e1d1', CREAM = '#e8e2d0', STEEL = '#3d474c', FRAME = '#343b40', RED = '#c8262c', GLASS = '#c3d2d2';
/** The flats: u along the southern front from the corner at the square, v northwards. */
const O: P2 = [-84.6, -152.8], U = frame(O, [.9755, -.2198]);
const flat = (p: P3): P2 => [p[0], p[1]], at = (u: number, v: number) => flat(U(u, v, 0));
const INSET = 1.7;
type Bay = ['white' | 'open', number, number?];

export function buildKvartalet(K: Kit, G: Ground) {
  const ground = (p: P2) => G.h(p[0], -p[1]);
  /** Painted wall between two points with the outside on the right; y in the drawing counts from h0. */
  const wall = (a: P2, b: P2, h0: number, h1: number, draw: (g: Paint, L: number, H: number) => void, s = 20) => { const d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d); K.wall(a, d, [[0, h0], [L, h0], [L, h1], [0, h1]], g => draw(g, L, h1 - h0), s); };
  const sign = (g: Paint, s: string, x: number, y: number, size: number, c: string, font: string, w?: number) => { const q = g.g; q.save(); q.translate(x, y); q.scale(.01, -.01); q.font = `${font.replace('$', `${size * 100}px`)}`; q.fillStyle = c; q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillText(s, 0, 0, w ? w * 100 : undefined); q.restore(); };
  const SANS = '700 $ "PT Sans", sans-serif', FRAKTUR = '700 $ "Old English Text MT", "UnifrakturCook", Luminari, "Lucida Blackletter", serif', ICA = 'italic 900 $ "PT Sans", sans-serif';
  const arms = (g: Paint, x: number, y: number, r: number) => { g.poly([[x - r, y + r], [x + r, y + r], [x + r, y - r * .2], [x, y - r * 1.2], [x - r, y - r * .2]], RED); g.circle(x, y + r * .15, r * .55, '#e8b64a'); g.circle(x, y + r * .15, r * .3, RED); };
  const window = (g: Paint, x: number, y: number, w: number, h: number, lit = .55) => { g.win(x, y, w, h, { frame: FRAME, fw: .09, cols: 2, rows: 1, glass: '#46626f', bar: FRAME, lit }); if ((x * 7 + y * 3) % 5 < 1.3) g.rect(x + .02, y + h * .55, w - .04, h * .43, '#9aa3a5'); };

  /** Glass balustrade on steel posts. */
  const glassRail = (p: P3[], h = 1.05) => { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.25)), up = (q: P3, y: number): P3 => [q[0], q[1], q[2] + y]; K.pane(up(a, .1), up(b, .1), up(b, h - .06), up(a, h - .06), GLASS); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, q: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]]; K.tube(up(q, -.12), up(q, h), .028, STEEL); } K.beam([up(a, 0), up(b, 0)], -.035, .035, h - .03, h + .03, STEEL); } };

  /** One outer side of the flats: white bays flush with the front, open balcony bays set back to a brick wall. */
  const side = (a: P2, b: P2, bays: Bay[]) => {
    const d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), F = frame(a, d), b0 = bays[0][0] === 'open' ? INSET : 0, b1 = bays[bays.length - 1][0] === 'open' ? L - INSET : L;
    wall(flat(F(b0, INSET - .05, 0)), flat(F(b1, INSET - .05, 0)), DECK, TERRACE, g => { g.brick('#b79c78'); g.g.translate(-b0, 0); g.e.translate(-b0, 0); let t = 0; for (const [kind, w] of bays) { if (kind === 'open') for (let f = 0; f < 4; f++) { const l = Math.max(t, b0), q = Math.min(t + w, b1), e = Math.min(q - l - .7, 4.2), x = (l + q - e) / 2; g.win(x, f * FLOOR + .2, e, 2.25, { frame: FRAME, fw: .1, cols: Math.max(2, Math.round(e / 1.1)), rows: 1, glass: '#3f5866', bar: FRAME, lit: .55 }); } t += w; } }, 18);
    let t = 0; bays.forEach(([kind, w, cols = 1], i) => {
      const t0 = t, t1 = t + w; t = t1; const first = i === 0, last = i === bays.length - 1;
      if (kind === 'white') { K.bx(F, t0, t1, 0, INSET + .1, DECK - .25, TERRACE, 'plain', PLASTER, null); const p = F(t0, -.02, 0), q = F(t1, -.02, 0); if (w > 1.5) wall(flat(p), flat(q), DECK - .25, TERRACE, (g, W, H) => { g.rect(0, 0, W, H, PLASTER); g.stain(0, 0, W, H, .03); for (let f = 0; f < 4; f++) for (let c = 0; c < cols; c++) { const ww = Math.min(1.45, W / cols * .55); window(g, W * (c + .5) / cols - ww / 2, .25 + f * FLOOR + .95, ww, 1.4); } }, 20); return; }
      const l = first ? t0 - .5 : t0 + .06, r = last ? t1 + .5 : t1 - .06, out = -.5;
      for (let f = 0; f < 4; f++) { const y = DECK + f * FLOOR; K.bx(F, l, r, out, INSET, y - .16, y + .06, 'plain', '#b9b4a8', 'plain', '#a8a59c'); K.beam([F(l, out, y), F(r, out, y)], -.05, .05, -.2, .08, STEEL); glassRail([...(first ? [] : [F(l, INSET - .05, y + .06)]), F(l, out, y + .06), F(r, out, y + .06), ...(last ? [] : [F(r, INSET - .05, y + .06)])]); }
      if (w > 4) for (const x of first ? [w * .55] : last ? [w * .45] : [w * .5]) K.tube(F(t0 + x, out + .1, DECK - .1), F(t0 + x, out + .1, TERRACE - .1), .07, STEEL); if (first) K.tube(F(l + .08, out + .08, DECK - .1), F(l + .08, out + .08, TERRACE - .1), .07, STEEL);
    });
    const e = .55; K.beam([F(-e, -e, TERRACE), F(L + e, -e, TERRACE)], -.06, .06, -.32, .14, STEEL); glassRail([F(-e, -e + .06, TERRACE + .12), F(L + e, -e + .06, TERRACE + .12)]);
  };

  const flats = () => {
    const E = 45.7, outline: P2[] = [[0, 0], [E, 0], [E, 33], [28.2, 33], [28.2, 26], [34.5, 26], [34.5, 12.5], [17.5, 12.5], [17.5, 19], [11.5, 19], [11.5, 25], [17, 25], [17, 32.3], [0, 32.3]], i = INSET;
    const core: P2[] = [[i, i], [E - i, i], [E - i, 33 - i], [28.2, 33 - i], [28.2, 26], [34.5, 26], [34.5, 12.5], [17.5, 12.5], [17.5, 19], [11.5, 19], [11.5, 25], [17, 25], [17, 32.3 - i], [i, 32.3 - i]], m = (p: P2[]) => p.map(q => at(...q));
    K.block(m(core), DECK - .1, TERRACE, 'plain', PLASTER, null);
    const e = .5, deck: P2[] = [[-e, -e], [E + e, -e], [E + e, 33 + e], [28.2, 33 + e], [28.2, 26], [34.5, 26], [34.5, 12.5], [17.5, 12.5], [17.5, 19], [11.5, 19], [11.5, 25], [17, 25], [17, 32.3 + e], [-e, 32.3 + e]]; K.block(m(deck), TERRACE - .2, TERRACE + .1, 'plain', '#aaa69c', 'plain', '#9b9890'); K.flat('plain', m(deck), TERRACE - .2, '#b3aea2');
    side(at(0, 32.3), at(0, 0), [['open', 6.2], ['white', 6.4, 2], ['open', 6.1], ['white', 6.6, 2], ['open', 7]]);
    side(at(0, 0), at(E, 0), [['open', 4.6], ['white', 2.6], ['open', 3.2], ['white', .8], ['open', 5.6], ['white', .8], ['open', 2.8], ['white', 3], ['open', 5.6], ['white', 2.6], ['open', 3], ['white', 4.6], ['open', 6.5]]);
    side(at(E, 0), at(E, 33), [['open', 6.5], ['white', 5.5, 2], ['open', 5], ['white', 8.5, 3], ['open', 7.5]]);
    side(at(E, 33), at(28.2, 33), [['open', 5.5], ['white', 12, 2]]); side(at(17, 32.3), at(0, 32.3), [['white', 12, 2], ['open', 5]]);
    // the quiet sides towards the courtyard on the podium
    const inner: P2[] = outline.slice(3, 13); for (let k = 0; k + 1 < inner.length; k++) { const a = inner[k], b = inner[k + 1], F = frame(at(...a), [at(...b)[0] - at(...a)[0], at(...b)[1] - at(...a)[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); wall(flat(F(0, -.04, 0)), flat(F(L, -.04, 0)), DECK, TERRACE, (g, W, H) => { g.rect(0, 0, W, H, PLASTER); const n = Math.floor(W / 3); for (let f = 0; f < 4; f++) for (let c = 0; c < n; c++) window(g, W * (c + .5) / n - .65, f * FLOOR + .95, 1.3, 1.4); }, 14); }
    // penthouse floor behind the roof terrace
    const s = 3.6, pent: P2[] = [[s, s], [E - s, s], [E - s, 33 - s], [30, 33 - s], [30, 26], [34.7, 26], [34.7, 12.3], [17.3, 12.3], [17.3, 18.8], [11.3, 18.8], [11.3, 25.2], [15.5, 25.2], [15.5, 32.3 - s], [s, 32.3 - s]], r = .9, roof: P2[] = [[s - r, s - r], [E - s + r, s - r], [E - s + r, 33 - s + r], [29.5, 33 - s + r], [29.5, 26], [34.6, 26], [34.6, 12.4], [17.4, 12.4], [17.4, 18.9], [11.4, 18.9], [11.4, 25.1], [16, 25.1], [16, 32.3 - s + r], [s - r, 32.3 - s + r]];
    K.block(m(pent), TERRACE, PENT, 'plain', PLASTER, null); K.block(m(roof), PENT - .12, PENT + .16, 'plain', STEEL, 'plain', '#73787b'); K.flat('plain', m(roof), PENT - .12, '#c9c4b8');
    for (const k of [0, 1, 2, 3, 12, 13]) { const a = pent[k], b = pent[(k + 1) % pent.length], F = frame(at(...a), [at(...b)[0] - at(...a)[0], at(...b)[1] - at(...a)[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 5) wall(flat(F(0, -.04, 0)), flat(F(L, -.04, 0)), TERRACE + .1, PENT - .1, (g, W, H) => { g.rect(0, 0, W, H, '#cfc5b2'); const n = Math.floor(W / 4.4); for (let c = 0; c < n; c++) g.win(W * (c + .5) / n - 1.7, .12, 3.4, 2.15, { frame: FRAME, cols: 3, rows: 1, glass: '#425965', bar: FRAME, lit: .5 }); }, 16); }
    K.bx(U, 12, 17.3, 12.8, 18.8, PENT, 101.5, 'plain', '#8b9092', 'plain', '#6f7476'); for (const [u, v] of [[8, 8], [24, 7], [38, 8], [39, 24]]) K.bx(U, u, u + 1.4, v, v + 1.4, PENT, PENT + 1.1, 'plain', '#8b9092');
  };

  // ---- podium: corners counterclockwise, the small steps in the survey left out
  const NW = at(-.1, 32.4), SW = at(-.1, -.1), entry: P2[] = [[-57.3, -160], [-58, -166.5], [-57.4, -169.9], [-56.2, -172.9], [-53.8, -175.2]], cinema: P2[] = [[-52.6, -175.5], [-57.7, -199.5], [-43.5, -202.7], [-29.9, -197.2], [-22.5, -198.9], [-18.4, -197.5]], SE: P2 = [5.5, -185], S1: P2 = [-17.5, -192.6], B0: P2 = [2.9, -178.9], B1: P2 = [-9.5, -134.7], N1: P2 = [-14.4, -136.1], N2: P2 = [-20, -134.9], N3: P2 = [-20.5, -133.4], N4: P2 = [-28.4, -133.1], M1: P2 = [-33.4, -131.4], M2: P2 = [-49.9, -127.3], M3: P2 = [-61, -125.4];
  const podium = () => {
    const LOW = 69; K.block([NW, SW, ...entry, ...cinema, S1, SE, B0, B1, N1, N2, N3, N4, M1, M2, M3], LOW, DECK, 'plain', BRICK, 'plain', '#928f87');
    const out = (a: P2, b: P2, w = .05): [P2, P2] => { const F = frame(a, [b[0] - a[0], b[1] - a[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [flat(F(0, -w, 0)), flat(F(L, -w, 0))]; };
    const brick = (a: P2, b: P2, top: number, draw: (g: Paint, L: number, y: (h: number) => number) => void, s = 20) => { const [p, q] = out(a, b), lo = Math.min(ground(p), ground(q)) - 1; wall(p, q, lo, top, (g, L) => { g.brick(BRICK); draw(g, L, h => h - lo); }, s); };
    const ribbon = (g: Paint, x: number, y: number, w: number, h: number, cols: number) => g.win(x, y, w, h, { frame: STEEL, fw: .14, cols, rows: 1, glass: '#44626a', bar: STEEL, lit: .8 });
    // towards the street in the west: the newspaper's long window band
    brick(NW, SW, DECK, (g, L, y) => { for (const [x, w] of [[1.5, 8.6], [11.6, 8.6], [21.6, 8.8]]) { ribbon(g, x, y(81), w, 2.5, 5); g.rect(x, y(81), w, .7, '#dfe4e2'); for (let k = 0; k < 3; k++) sign(g, 'Ringerikes Blad', x + .3 + k * w / 3, y(81.36), .42, '#4c5658', FRAKTUR, 2.4); } for (const x of [3, 13]) g.win(x, y(77.1), 3, 2.5, { frame: STEEL, cols: 3, rows: 1, lit: .9 }); for (const x of [11, 20.9]) g.rect(x, 0, .12, y(DECK), '#5d5142'); });
    // along the square: brick corner, dark glazed bay, then light plaster with tall windows
    brick(SW, entry[0], DECK, (g, L, y) => { g.rect(6.2, 0, L, y(DECK), PLASTER); ribbon(g, .9, y(81), 1.9, 2.8, 2); g.rect(.8, y(77), 2, 2.9, '#23282a'); g.rect(3.2, 0, 3, y(DECK) - .5, '#5a554c'); for (const h of [77.2, 81]) g.win(3.4, y(h), 2.6, h > 80 ? 3.2 : 3, { frame: STEEL, cols: 2, rows: 2, glass: '#3c5860', bar: STEEL, lit: .9 }); for (const x of [7.4, 12.2, 17, 21.8]) { g.win(x, y(77.1), 2.9, 7, { frame: STEEL, cols: 2, rows: 4, glass: '#34474d', bar: STEEL, lit: .85 }); } g.rect(10.9, 0, .1, y(DECK), '#b9ae98'); }, 24);
    // the glass entrance under its round roof
    entry.slice(0, -1).forEach((a, i) => { const b = entry[i + 1], [p, q] = out(a, b); wall(p, q, 76.1, 84.6, (g, L) => { g.rect(0, 0, L, 8.5, '#20282c'); g.win(.08, 1, L - .16, 7.3, { frame: STEEL, cols: Math.max(2, Math.round(L / 1.3)), rows: 3, glass: '#2f444c', bar: '#59646a', lit: 1 }); if (i) g.rect(0, 4.2, L, .7, '#e4e8e6'); if (i === 1) sign(g, 'sentrumskvartalet', .3, 4.55, .42, '#6b7478', SANS, L - .5); }, 28); });
    { const c: P2 = [-47, -167.5], ring = (r: number): P2[] => { const o = [[-55.6, -158.4], [-57.3, -160], ...entry.slice(1), [-52.6, -175.5]] as P2[]; return [...o.map(p => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / l * r, p[1] + (p[1] - c[1]) / l * r] as P2; }), [-48, -176], [-48, -160]]; }; K.block(ring(1.7), 84.5, 85.25, 'plain', '#4a5054', 'plain', '#666c6f'); K.block(ring(1.2), 85.25, 85.85, 'plain', '#40464a', 'plain', '#7b7f80'); for (const p of ring(1.35).slice(2, 6)) K.tube([p[0], p[1], ground(p) - .2], [p[0], p[1], 84.6], .13, '#4a5054');
      // free-standing portal with the name
      const F = frame([-59.35, -162], [.107, -1]); K.bx(F, 0, 3.6, 0, .5, 76.2, 84.4, 'plain', '#31393d', null); wall(flat(F(0, -.04, 0)), flat(F(3.6, -.04, 0)), 77, 84.4, g => { g.rect(0, 0, 3.6, 7.4, '#31393d'); g.stroke([[1.75, 4.4], [2.05, 5], [1.7, 5.7], [1.75, 6.3], [1.95, 6.8]], .16, '#c9d3d4'); g.text('sentrums', 1.8, 3.75, .55, '#aab6b8', 2.8); g.text('KVARTALET', 1.8, 3.25, .55, '#dfe6e6', 3.1); g.rect(.5, 2.45, 2.6, .48, '#aeb9bb'); g.text('INNGANG', 1.8, 2.7, .34, '#2b3336', 2.3); g.win(.5, .1, 2.6, 2.25, { frame: STEEL, cols: 2, rows: 1, lit: 1 }); }, 40); }
    // library and cinema
    K.block([...cinema.slice(0, 3), [-37.5, -200.2], [-43, -176]], DECK - .2, 88.6, 'plain', CREAM, 'plain', '#8e8f8b'); K.block([[-42.8, -177], [-43.6, -202.4], ...cinema.slice(3), [-15.6, -182.4]], DECK - .2, 90.7, 'plain', CREAM, 'plain', '#999a96');
    const cream = (a: P2, b: P2, top: number, draw: (g: Paint, L: number, y: (h: number) => number) => void, s = 20) => { const [p, q] = out(a, b), lo = Math.min(ground(p), ground(q)) - 1; wall(p, q, lo, top, (g, L) => { g.rect(0, 0, L, top - lo, CREAM); g.stain(0, 0, L, top - lo, .03); for (const h of [80.6, 83.6, 86.6]) g.rect(0, h - lo, L, .05, '#c4bda9'); g.rect(0, top - lo - .22, L, .22, STEEL); draw(g, L, h => h - lo); }, s); };
    cream(entry[4], cinema[0], 88.6, () => {}); cream(cinema[0], cinema[1], 88.6, (g, L, y) => {
      sign(g, 'ICA', 2, y(87), 1.35, RED, ICA); sign(g, 'Supermarked', 4.6, y(86.95), .8, RED, SANS, 4.6); sign(g, 'Ringerikes Blad', 2.05, y(85.55), 1.35, '#6f8790', FRAKTUR, 8); arms(g, 2.5, y(84.1), .48); sign(g, 'Bibliotek', 3.5, y(84.1), 1.05, '#30373b', SANS, 5); g.rect(2, y(82.45), 1.1, .8, '#26201c'); g.text('KINO', 2.55, y(82.85), .34, '#d9b25a', .95); sign(g, 'Kino', 3.5, y(82.85), 1.05, '#30373b', SANS, 3);
      g.g.beginPath(); g.g.ellipse(8.6, y(80.05), 1.35, .42, 0, 0, 7); g.g.fillStyle = '#d2562a'; g.g.fill(); g.text('ATHENE', 8.6, y(80.05), .46, '#fff', 2.1); for (const x of [3.6, 11.4, 18.8]) g.win(x, y(77), 6.8, 2.4, { frame: STEEL, cols: 5, rows: 1, glass: '#2d3639', bar: STEEL, lit: 1 }); g.rect(3.6, y(77), 6.8, .5, '#dfe2de'); g.text('ATHENE   ATHENE', 7, y(77.25), .34, '#3a4144', 6);
    }, 28);
    for (let k = 1; k + 1 < cinema.length; k++) cream(cinema[k], cinema[k + 1], k === 1 ? 88.6 : 90.7, (g, L, y) => { if (L > 6) for (let x = 1.6; x < L - 3; x += 4.4) { g.win(x, y(77.4), 2.8, 2.4, { frame: STEEL, cols: 2, rows: 1, lit: .7 }); if (k === 1) g.win(x, y(81.4), 2.8, 1.7, { frame: STEEL, cols: 2, rows: 1, lit: .8 }); } });
    cream(cinema[5], S1, 90.7, () => {}); brick(S1, SE, DECK, (g, L, y) => { for (let x = 2; x < L - 3; x += 4.6) { ribbon(g, x, y(81.8), 3.2, 1.8, 3); g.win(x, y(77.2), 3.2, 2.5, { frame: STEEL, cols: 3, rows: 1, lit: .8 }); } }); brick(SE, B0, DECK, (g, L, y) => { g.win(1.6, y(80.4), 3, 2.6, { frame: '#23292d', fw: .25, cols: 1, rows: 1, lit: .7 }); });
    // north side by the car park entrance
    brick(N4, M1, DECK, (g, L, y) => ribbon(g, .7, y(82.6), L - 1.4, 2, 3));
    brick(M1, M2, DECK, (g, L, y) => { for (const [x, w, c] of [[.7, 4.6, 4], [6, 4.4, 4], [11.4, 4.4, 4]]) ribbon(g, x, y(82.6), w, 2, c); for (const x of [.8, 6.5, 12.1]) { g.rect(x, 0, 4.3, y(75), '#15181a'); for (let h = .4; h < 5; h += .6) g.rect(x, y(70.3) + h, 4.3, .04, '#23282b'); } g.rect(5.4, 0, .12, y(DECK), '#6b5a43'); });
    brick(M2, M3, DECK, (g, L, y) => { ribbon(g, .8, y(82.6), 4, 2, 4); ribbon(g, 6.2, y(82.6), 4.2, 2, 4); g.rect(3, 0, 4, y(74.6), '#1c2023'); }); brick(M3, NW, DECK, (g, L, y) => { for (const x of [.9, 6.8, 12.6]) ribbon(g, x, y(82.4), 3.9, 2.1, 3); });
    // parapet with a light glass railing round the garden on the podium
    glassRail([[...N4, DECK], [...M1, DECK]]); glassRail([[...M2, DECK], [...M3, DECK]]); glassRail([[...S1, DECK], [...SE, DECK], [...B0, DECK]]);
  };

  /** The brick block along Kongens gate, with a pale top floor between two brick ends. */
  const block = () => {
    const W1: P2 = [-28.2, -135.4], W0: P2 = [-20.6, -174], SW1: P2 = [-15.4, -174.8]; K.block([B0, B1, N1, N2, N3, N4, W1, W0, SW1], DECK - .1, BLOCK, 'plain', BRICK, 'plain', '#8d8f8d');
    const d: P2 = [B1[0] - B0[0], B1[1] - B0[1]], L = Math.hypot(...d), F = frame(B0, d), lo = Math.min(ground(flat(F(0, -1, 0))), ground(flat(F(L, -1, 0)))) - 1.2, top = BLOCK + .75, P = (t: number, v: number) => flat(F(t, v, 0)), columns: [number, number][] = [[8.2, 15], [23.4, 30.6], [38, 41.6]], levels = [DECK, DECK + 3, DECK + 6];
    K.wall(P(0, -.05), d, [[0, lo], [L, lo], [L, top], [41.8, top], [41.8, BLOCK + .15], [22.8, BLOCK + .15], [22.8, BLOCK + .55], [22.2, BLOCK + .55], [22.2, BLOCK + .15], [5.6, BLOCK + .15], [5.6, top], [0, top]], g => {
      const y = (h: number) => h - lo; g.brick(BRICK); g.rect(5.6, y(DECK + 6), 36.2, 4, '#c9cfd2'); for (let x = 5.6; x < 41.8; x += .9) g.rect(x, y(DECK + 6), .035, 3.1, '#aab1b5'); g.rect(.9, 0, .5, y(top), '#23282b'); for (const x of [5.5, 11.6, 22.4, 31.4, 41.75]) g.rect(x, 0, .1, y(DECK + 6), '#6b5a43');
      for (const h of levels) { for (const x of [6.3, 16.2, 21, 32, 36]) window(g, x, y(h) + .9, 1.45, 1.5); for (const [a, b] of columns) { g.win(a + .5, y(h) + .15, Math.min(2.4, b - a - 1), 2.25, { frame: FRAME, cols: 2, rows: 1, glass: '#4a6b78', bar: FRAME, lit: .6 }); if (b - a > 5) g.win(b - 2.7, y(h) + .15, 2.2, 2.25, { frame: FRAME, cols: 2, rows: 1, glass: '#4a6b78', bar: FRAME, lit: .6 }); } }
      sign(g, 'ICA', 2.3, y(82.6), 1.15, RED, ICA); sign(g, 'Supermarked', 2, y(81.7), .55, RED, SANS, 3); sign(g, '9-21(20)', 2.3, y(80.9), .62, '#2c2c2b', SANS, 2.6);
    }, 22);
    // deep black window boxes on the shop floor
    for (const x of [7.4, 14.6, 22.8, 29.6, 36.4]) { const h0 = 80.6, h1 = 84, w = 3; K.bx(F, x, x + w, -.55, 0, h0, h1, 'plain', '#22282c'); wall(P(x + .16, -.57), P(x + w - .16, -.57), h0 + .16, h1 - .16, (g, W, H) => { g.win(0, 0, W, H, { frame: 'none', cols: 2, rows: 1, glass: '#54707c', bar: '#22282c', lit: .7 }); }, 24); }
    for (const [a, b] of columns) for (const h of levels) { K.bx(F, a, b, -1.45, 0, h - .16, h + .06, 'plain', '#a9a69d'); K.beam([F(a, -1.45, h), F(b, -1.45, h)], -.05, .05, -.2, .08, STEEL); glassRail([F(a, -.06, h + .06), F(a, -1.45, h + .06), F(b, -1.45, h + .06), F(b, -.06, h + .06)]); } for (const [a, b] of columns) K.tube(F((a + b) / 2, -1.35, DECK), F((a + b) / 2, -1.35, DECK + 8.6), .06, STEEL);
    // brick ends rise above the roof
    K.bx(F, 41.8, L, 0, 4.5, BLOCK - .2, top, 'brick', BRICK, 'plain', '#4b4f50'); K.bx(F, 0, 5.6, 0, 3.4, BLOCK - .2, top, 'brick', BRICK, 'plain', '#4b4f50');
    // northern gable with the big signs
    const north = (a: P2, b: P2, t: number, draw: (g: Paint, L: number, y: (h: number) => number) => void) => { const f = frame(a, [b[0] - a[0], b[1] - a[1]]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = flat(f(0, -.05, 0)), q = flat(f(l, -.05, 0)), lo = Math.min(ground(p), ground(q)) - 1; wall(p, q, lo, t, (g, w) => { g.brick(BRICK); draw(g, w, h => h - lo); }, 32); };
    north(B1, N1, top, (g, w, y) => { g.rect(w - .45, y(77.5), .45, 30, '#23282b'); });
    north(N1, N2, BLOCK + .4, (g, w, y) => { g.rect(0, y(82.5), .2, 13, '#23282b'); sign(g, 'ICA', .5, y(93.2), 1.05, RED, ICA); sign(g, 'Supermarked', 2.35, y(93.1), .55, RED, SANS, 3); sign(g, '9-21(20)', 1.4, y(91.7), .85, '#2c2c2b', SANS, 3.2); sign(g, 'Ringerikes Blad', .5, y(90.2), 1.05, '#f0f1ee', FRAKTUR, 4.8); arms(g, 1, y(88.9), .4); sign(g, 'Bibliotek', 1.75, y(88.9), .8, '#2c2c2b', SANS, 3.4); sign(g, 'Kino', .6, y(87.7), .5, '#2c2c2b', SANS); sign(g, 'ICA', .4, y(74.2), 1.05, RED, ICA); sign(g, 'Supermarked', 2.2, y(74.2), .6, RED, SANS, 2.9); sign(g, 'KUNDEPARKERING', .4, y(73.1), .7, RED, SANS, 4.7); });
    north(N2, N3, BLOCK + .4, () => {}); north(N3, N4, BLOCK + .4, (g, w, y) => { for (const h of levels) window(g, w - 3.6, y(h) + .9, .95, 1.5); for (const x of [.8, 4.4]) g.win(x, y(82.6), 2.8, 2, { frame: STEEL, fw: .14, cols: 3, rows: 1, glass: '#44626a', bar: STEEL, lit: .8 }); g.poly([[.3, y(74.6)], [1.3, y(73.6)], [.3, y(72.6)]], RED); });
    // western side towards the garden, and the southern end
    for (const [a, b] of [[W0, SW1], [SW1, B0]]) wall(...((f, l) => [flat(f(0, -.05, 0)), flat(f(l, -.05, 0))] as [P2, P2])(frame(a, [b[0] - a[0], b[1] - a[1]]), Math.hypot(b[0] - a[0], b[1] - a[1])), DECK, BLOCK + .15, (g, w) => { g.brick(BRICK); if (w > 8) for (const y of [0, 3, 6]) for (const x of [3.2, 8]) window(g, x, y + .8, 1.7, 1.6); }, 16);
    { const [a, b] = [W1, W0], f = frame(a, [b[0] - a[0], b[1] - a[1]]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); wall(flat(f(0, -.05, 0)), flat(f(l, -.05, 0)), DECK, BLOCK + .15, (g, w, h) => { g.brick(BRICK); g.rect(0, 6, w, h, '#c9cfd2'); for (let x = 1.4; x < w - 2.5; x += 3.9) for (const y of [0, 3, 6]) window(g, x, y + .8, 1.7, 1.6); }, 16); }
    K.bx(F, 17.5, 26.5, 11.5, 14.3, BLOCK, 96.5, 'plain', '#8b9092', 'plain', '#6f7476');
  };

  /** The forecourt with lamps, benches and café tables, flags at the junction and planting on the podium. */
  const outside = () => {
    surface(K, G, [[-86.4, -152.6], [-84.6, -153], [-58, -159.9], [-58.9, -166.6], [-58, -170.6], [-56.4, -174], [-53.6, -176.4], [-56.4, -189.6], [-64.2, -183], [-72.5, -180.8], [-72.6, -176], [-75.6, -173.6], [-79, -172.6], [-83, -173.6], [-85.6, -176.4], [-88.6, -165]], '#aba69c', 'cobbles', .12);
    for (const p of [[-76.5, -161.5], [-70, -163.2], [-63.8, -164.8]] as P2[]) { const y = ground(p) + .1; K.tube([...p, y], [...p, y + 4.3], .07, STEEL, .05); K.tube([...p, y + 4.3], [...p, y + 4.95], .1, '#d9dcd6', .34); }
    for (const [x, n] of [[-73, -165.5], [-69.5, -166.6], [-66, -167.8]]) { const y = ground([x, n]) + .1, F = frame([x, n], [.9755, -.2198]); K.bx(F, -1, 1, -.25, .25, y + .42, y + .5, 'wood', '#b08a58'); K.bx(F, -1, 1, .22, .3, y + .5, y + .95, 'wood', '#b08a58'); for (const u of [-.75, .75]) K.bx(F, u - .05, u + .05, -.2, .25, y, y + .44, 'plain', '#424544'); }
    for (const u of [5.2, 8.2, 11.2]) { const F = (a: number, b: number, h: number) => U(u + a, -2.3 + b, h), y = ground(flat(F(0, 0, 0))) + .1; K.tube(F(0, 0, y), F(0, 0, y + .72), .03, '#b9bec0'); K.tube(F(0, 0, y + .72), F(0, 0, y + .75), .4, '#dfe3e3'); for (const s of [-1, 1]) { K.tube(F(s * .8, 0, y + .43), F(s * .8, 0, y + .47), .21, '#3c4144'); for (const [i, j] of [[-.14, -.14], [.14, .14], [-.14, .14], [.14, -.14]]) K.tube(F(s * .8 + i, j, y), F(s * .8 + i, j, y + (i * s > 0 ? .85 : .43)), .014, '#b9bec0'); } }
    for (const [i, p] of ([[-17.6, -131.8], [-22, -130.9], [-26.4, -129.9], [-30.8, -129]] as P2[]).entries()) { const y = ground(p); K.tube([...p, y - .2], [...p, y + 11.5], .06, '#e6e8e8', .035); const w = .55 + (i % 2) * .12; K.quad('plain', [p[0], p[1], y + 6.9], [p[0] - w, p[1] + .35, y + 6.5], [p[0] - w * .6, p[1] + .22, y + 10.8], [p[0], p[1], y + 11.3], '#f3f2ee'); K.quad('plain', [p[0] - .03, p[1] + .05, y + 9.3], [p[0] - w * .7, p[1] + .3, y + 9.2], [p[0] - w * .65, p[1] + .28, y + 10], [p[0] - .03, p[1] + .05, y + 10.1], RED); }
    const f = new Foliage(), green = (u: number, v: number, r: number, h: number, c = '#6f8a4c') => { const [x, n] = at(u, v); f.bush(x, DECK, -n, r, h, c); }; for (const [u, v] of [[20, 16], [23, 21], [27, 17], [31, 22], [22, 28], [25, 30]]) { green(u, v, 1.1, 1.3, u % 2 ? '#7b9354' : '#5f7a42'); } for (const [u, v] of [[25, 24.5], [30, 16]]) { const [x, n] = at(u, v); f.tree(x, DECK, -n, 4.2, 1.9, 500, { leaf: '#7b9354', low: .3, clusters: 14, card: .3 }); } for (let k = 0; k < 6; k++) { const n = -140 - k * 5.4, x = -31.4 + k * 1.05; f.bush(x, DECK, -n, .9, 1.1, k % 2 ? '#6a8249' : '#8a9b66'); }
    const m = new THREE.Mesh(f.geometry(), leafMaterial()); m.castShadow = m.receiveShadow = true; K.group.add(m);
  };
  podium(); block(); flats(); outside();
}
