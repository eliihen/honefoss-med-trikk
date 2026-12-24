import * as THREE from 'three';
import { frame, Kit, type P2, type P3, type Paint } from './kit';
import { Foliage, leafMaterial } from './plants';
import type { Ground } from './terrain';

// Plan 387 (Øya), ETRS89 / UTM 32N. Coordinates are metres relative to the
// model origin (569786, 6670830), traced from the grid on slide 9 of the proposal.
const OYA: P2[] = [[-296, 49], [-276, 53], [-240, 60], [-216, 63], [-182, 69], [-159, 73],
  [-156, 44], [-122, 35], [-123, -43], [-151, -52], [-181, -57], [-207, -55],
  [-233, -44], [-255, -24], [-274, 2], [-287, 27]];
const LLOYDS: P2[] = [[-118, 27], [-96, 25], [-89, 88], [-108, 91], [-125, 77], [-127, 49]];
const inPolygon = (x: number, n: number, poly: P2[]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > n) !== (b[1] > n) && x < (b[0] - a[0]) * (n - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
};
export const developmentClear = (x: number, z: number) => inPolygon(x, -z, OYA) || inPolygon(x, -z, LLOYDS);

type SiteFrame = ReturnType<typeof frame>;
type Style = 'housing' | 'office' | 'hall' | 'corner';
type Storeys = { x: number; n: number; w: number; d: number; floors: number; color: string };
const xy = (p: P3): P2 => [p[0], p[1]];
const outline = (F: SiteFrame, x: number, n: number, w: number, d: number) =>
  [F(x, n, 0), F(x + w, n, 0), F(x + w, n + d, 0), F(x, n + d, 0)].map(xy);

/** A terrain-conforming surface, subdivided so that it sits above the surveyed ground. */
/** smooth: radius in metres over which the ground is averaged, for decks that should not follow every bump. */
export function surface(K: Kit, G: Ground, points: P2[], color: string, material = 'pavers', lift = .13, smooth = 0) {
  const tint = new THREE.Color(color);
  const ground = (x: number, n: number) => { if (!smooth) return G.h(x, -n); let s = 0, c = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { s += G.h(x + i * smooth / 2, -(n + j * smooth / 2)); c++; } return s / c; };
  const point = (p: P2): P3 => [p[0], p[1], ground(p[0], p[1]) + lift];
  const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const ab = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const triangle = (a: P2, b: P2, c: P2) => {
    if (Math.max(ab(a, b), ab(b, c), ab(c, a)) > 3) {
      const m = mid(a, b), n = mid(b, c), p = mid(c, a);
      triangle(a, m, p); triangle(m, b, n); triangle(p, n, c); triangle(m, n, p);
    } else K.tri(material, point(a), point(b), point(c), tint);
  };
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(...p)), [])) {
    const A = points[a], B = points[b], C = points[c];
    const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0;
    triangle(A, ccw ? B : C, ccw ? C : B);
  }
}

/** Make a complete tier with painted elevations, actual roof and balcony geometry. */
function tier(K: Kit, F: SiteFrame, s: Storeys, base: number, style: Style, floor: number) {
  const { x, n, w, d, floors, color } = s;
  const top = base + floor * floors;
  const corners = outline(F, x, n, w, d);
  const brick = style === 'corner' || color === '#9e5744' || color === '#995c49' || color === '#b0775b';
  const roof = style === 'hall' ? '#626e62' : '#a3a49c';
  K.flat('plain', corners, top, roof);
  for (let side = 0; side < corners.length; side++) {
    const a = corners[side], b = corners[(side + 1) % corners.length];
    const direction: P2 = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(...direction), wall = frame(a, direction);
    const bays = Math.max(2, Math.round(length / (style === 'hall' ? 2.05 : style === 'office' ? 3.2 : 3.6)));
    const bay = length / bays;
    K.wall(a, direction, [[0, base], [length, base], [length, top], [0, top]], g => {
      if (brick) g.brick(color); else { g.rect(0, 0, length, top - base, color); g.stain(0, 0, length, top - base, .055); }
      for (let level = 0; level < floors; level++) {
        const y = level * floor;
        const tall = style === 'office' || style === 'hall';
        const margin = style === 'hall' ? .17 : tall ? .36 : .48;
        for (let i = 0; i < bays; i++) {
          const h = style === 'corner' ? floor - .9 : tall ? floor - .68 : floor - 1.0;
          const low = style === 'housing' ? .65 : .35;
          g.win(i * bay + margin, y + low, bay - margin * 2, h,
            { arch: style === 'corner' ? .32 : 0, frame: style === 'hall' ? '#5b6258' : brick ? '#715549' : '#9c9990',
              fw: .085, glass: style === 'hall' ? '#495b59' : '#43515b', bar: tall ? '#6e7372' : '#a49d92',
              cols: tall ? 1 : 2, rows: 1, lit: .68, sill: style === 'housing' });
        }
        g.rect(0, y + floor - .19, length, .14, brick ? '#8b5545' : '#b5b1a5');
      }
    }, 13);

    // Recessed glazing framed by projecting pilasters and actual slab edges.
    if (style === 'office' || style === 'hall') {
      const trim = style === 'hall' ? '#55635a' : color;
      for (let i = 0; i <= bays; i++) {
        const u = i * bay;
        K.bx(wall, Math.max(0, u - .14), Math.min(length, u + .14), -.23, .015, base, top, 'plain', trim, null);
      }
      for (let level = 1; level <= floors; level++) {
        K.bx(wall, 0, length, -.22, .025, base + level * floor - .17, base + level * floor + .04, 'plain', trim, null);
      }
    }
    if (style === 'housing' && (side === 0 || side === 2)) {
      for (let level = 1; level < floors; level++) {
        const y = base + level * floor;
        for (let i = 0; i < bays; i++) {
          if (i % 2 === 1) continue;
          const l = i * bay + .23, r = Math.min(length - .15, l + bay - .46);
          K.bx(wall, l, r, -1.65, .03, y, y + .21, 'plain', '#d1ccc1', 'plain', '#c5c3b7');
          K.rail([wall(l, 0, y + .21), wall(l, -1.62, y + .21), wall(r, -1.62, y + .21), wall(r, 0, y + .21)], .95, 1.65, '#686e6d');
        }
      }
    }
    K.bx(wall, 0, length, -.015, .13, top, top + .36, 'plain', color, null);
  }
  return top;
}

export function mass(K: Kit, G: Ground, F: SiteFrame, tiers: Storeys[], style: Style, floor: number, start?: number) {
  const first = tiers[0], corners = outline(F, first.x, first.n, first.w, first.d);
  const heights = corners.map(([x, n]) => G.h(x, -n));
  const middle = F(first.x + first.w / 2, first.n + first.d / 2, 0);
  const base = start ?? Math.max(G.h(middle[0], -middle[1]), ...heights) + .14;
  K.block(corners, Math.min(...heights, base) - .45, base, 'plain', '#a69d90', null);
  let h = base;
  for (const s of tiers) h = tier(K, F, s, h, style, floor);
  // Screen the rooftop technical equipment; setbacks form accessible terraces.
  const last = tiers[tiers.length - 1];
  K.bx(F, last.x + last.w * .35, last.x + last.w * .62, last.n + last.d * .36, last.n + last.d * .66,
    h, h + 1.2, 'plain', '#9b9990', 'plain', '#858780');
}

function plantedCourt(K: Kit, G: Ground, foliage: Foliage, center: P2, rx: number, rn: number, tree = true) {
  const [x, n] = center;
  const ring = Array.from({ length: 16 }, (_, i): P2 => [x + rx * Math.cos(i * Math.PI / 8), n + rn * Math.sin(i * Math.PI / 8)]);
  surface(K, G, ring, '#71845d', 'plain', .24);
  const y = G.h(x, -n) + .15;
  if (tree) foliage.tree(x, y, -n, 7.6, Math.min(3.6, rx * .88), 1000, { leaf: '#8a9b66', clusters: 18, card: .5 });
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7, px = x + Math.cos(a) * rx * .62, pn = n + Math.sin(a) * rn * .62;
    foliage.bush(px, G.h(px, -pn) + .16, -pn, .7, .7, i % 2 ? '#677c49' : '#9b9c66');
  }
}

export function bench(K: Kit, G: Ground, x: number, n: number, angle = 0) {
  const F = frame([x, n], [Math.cos(angle), Math.sin(angle)]), y = G.h(x, -n) + .12;
  K.bx(F, -1, 1, -.23, .25, y + .42, y + .53, 'wood', '#a7794b');
  for (const u of [-.77, .77]) K.bx(F, u - .09, u + .09, -.17, .17, y, y + .44, 'plain', '#514c45', null);
}

/** Øyaparken's adopted site limits and the 2026 concept massing. */
function oya(K: Kit, G: Ground, greenery: Foliage) {
  surface(K, G, OYA, '#bcb5a7');
  // The western commercial building is the taller, gridded volume behind A7.
  const west = frame([-286, 21], [1, -.12]);
  mass(K, G, west, [{ x: 0, n: 0, w: 30, d: 25, floors: 2, color: '#d2c4ad' },
    { x: 2, n: 2, w: 26, d: 23, floors: 7, color: '#ddd4c4' }], 'office', 3.55);

  // Residential blocks graduate towards the street. Each has a lower street wing,
  // upper setbacks, balconies and a shared planted passage between the neighbours.
  const row = frame([-239, 0], [1, -.075]);
  const housing: { tiers: Storeys[] }[] = [
    { tiers: [{ x: 0, n: 18, w: 19, d: 24, floors: 4, color: '#dfd5c5' }, { x: 2, n: 25, w: 16, d: 17, floors: 3, color: '#e2d9cb' }] },
    { tiers: [{ x: 25, n: 3, w: 21, d: 22, floors: 4, color: '#cbb99e' }, { x: 29, n: 12, w: 17, d: 13, floors: 3, color: '#ded7c7' }] },
    { tiers: [{ x: 25, n: 32, w: 21, d: 15, floors: 4, color: '#d9cebc' }, { x: 29, n: 34, w: 17, d: 13, floors: 3, color: '#e1d8c8' }] },
    { tiers: [{ x: 53, n: -6, w: 24, d: 23, floors: 4, color: '#d4c4b3' }, { x: 56, n: 2, w: 20, d: 15, floors: 3, color: '#e4d9ca' }] },
    { tiers: [{ x: 54, n: 24, w: 23, d: 16, floors: 5, color: '#b0775b' }, { x: 58, n: 27, w: 19, d: 13, floors: 2, color: '#dbcbbb' }] },
    { tiers: [{ x: 85, n: -18, w: 23, d: 22, floors: 3, color: '#dfd8ca' }, { x: 87, n: -9, w: 21, d: 13, floors: 2, color: '#c9c2b2' }, { x: 92, n: -6, w: 16, d: 10, floors: 2, color: '#e3d9c9' }] },
    { tiers: [{ x: 84, n: 11, w: 24, d: 17, floors: 4, color: '#d1bc9f' }, { x: 90, n: 14, w: 18, d: 14, floors: 3, color: '#dacdbc' }] },
  ];
  for (const block of housing) mass(K, G, row, block.tiers, 'housing', 3.15);

  // Smaller riverside service/office volume in the F/K/T3 area of the plan.
  const river = frame([-186, 54], [1, -.07]);
  mass(K, G, river, [{ x: 0, n: 0, w: 22, d: 16, floors: 2, color: '#b0775b' }], 'office', 3.65);

  // The conserved A7 and chimney building sit in open, pedestrian-oriented squares.
  // Slide 17 depicts a shallow water channel, cobbles, planting and a public meeting place.
  const court: P2[] = [[-203, -47], [-188, -51], [-151, -47], [-132, -39], [-133, -29], [-162, -28], [-191, -32]];
  surface(K, G, court, '#a49c91', 'pavers', .21);
  const path: P2[] = [[-197, -45], [-192, -46], [-183, -39], [-177, -32], [-178, -30], [-185, -37]];
  surface(K, G, path, '#79979a', 'plain', .27);
  for (const [x, n, w, d] of [[-273, 7, 4, 3], [-263, -4, 4, 3], [-247, -26, 4, 3], [-235, -34, 4, 3], [-224, -42, 4, 3],
    [-209, -48, 4, 3], [-190, -47, 4, 3], [-150, -45, 4, 3], [-136, -37, 3, 3], [-130, -19, 3, 4],
    [-218, 26, 2.6, 4], [-192, 8, 2.6, 4], [-190, 29, 2.6, 4], [-162, 3, 2.6, 4], [-161, 22, 2.6, 4],
    [-211, -16, 3, 3], [-192, -23, 3, 3], [-155, -30, 3, 3]]) {
    plantedCourt(K, G, greenery, [x, n], w, d);
    bench(K, G, x + 1.2, n - d - .65);
  }
}

/** Lloyds, after the render seen from Hønefoss bru: a slender terracotta-framed tower by the falls,
 *  a long glass hall with bronze fins and a copper edge running through it, a brick arcade under the hall
 *  and a brick base on columns over the rocks. Frame F: u runs north along the old gable facade, v runs west. */
function lloyds(K: Kit, G: Ground, greenery: Foliage) {
  const F = frame([-48, 16.9], [6.1, 77.6]), at = (u: number, v: number) => xy(F(u, v, 0));
  const TERRA = '#9b5139', TERRA2 = '#8a4532', BRICK = '#7f4331', COPPER = '#6f9c88', FIN = '#2f2a27';
  const T0 = 77.0, A1 = 80.6, H0 = 81.2, H1 = 89.6, TOP = 121.5;   // terrace at street level, arcade top, hall floor (just behind the gable roofs) and roof, tower top (lowered from kote 128.5 in the plan)
  /** One painted face of a box in F, from (u0,v0) to (u1,v1), outward to the right. Returns the face's own frame (v < 0 is outside). */
  const face = (u0: number, v0: number, u1: number, v1: number, h0: number, h1: number, draw: (g: Paint, L: number) => void, s = 14) => {
    const a = at(u0, v0), b = at(u1, v1), d: P2 = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d);
    K.wall(a, d, [[0, h0], [L, h0], [L, h1], [0, h1]], g => draw(g, L), s); return { W: frame(a, d), L };
  };
  const box = (u0: number, u1: number, v0: number, v1: number) => [[u0, v0, u1, v0], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]] as const;

  // ---- brick base on the river: narrow tall windows, open columns underneath where the rock falls away
  surface(K, G, LLOYDS, '#ada69c');
  for (const [a0, b0, a1, b1] of [[61.2, 0, 78, 0], [78, 0, 78, 50]] as const) {
    face(a0, b0, a1, b1, 68.8, T0, (g, L) => { const y = (h: number) => h - 68.8; g.brick(BRICK); g.rect(0, y(T0 - .45), L, .45, '#6a382a');
      for (let x = 1.1; x < L - .8; x += 1.55) g.win(x, y(71.2), .62, 3.6, { frame: '#5b3326', fw: .06, cols: 1, rows: 2, glass: '#2d3236', lit: .55 }); }, 16);
    const { W, L } = face(a0, b0, a1, b1, 60, 68.85, (g, L) => { g.rect(0, 0, L, 16, '#3b3936'); g.rect(0, 15.2, L, .7, '#7a7772'); }, 6);
    void W; void L;
  }
  for (let v = 1.5; v < 49; v += 4.6) { const [x, n] = at(78.6, v), g0 = G.h(x, -n); if (g0 < 68.4) K.bx(F, 77.6, 78.4, v - .4, v + .4, g0 - .6, 68.8, 'plain', '#8f8c86', null); }
  for (let u = 64; u < 78; u += 4.6) { const [x, n] = at(u, -.6), g0 = G.h(x, -n); if (g0 < 68.4) K.bx(F, u - .4, u + .4, -.8, 0, g0 - .6, 68.8, 'plain', '#8f8c86', null); }
  K.flat('plain', [at(61.2, 0), at(78, 0), at(78, 50), at(61.2, 50)], T0, '#a8a197');
  K.rail([F(77.75, .25, T0), F(77.75, 3.8, T0)], 1.1, 1.6, '#34383a');   // the courtyard side is open: a low step down to the boardwalk instead
  K.bx(F, 61.4, 77.75, -.7, .05, T0 - .7, T0 - .3, 'plain', '#cfc9bd');
  // black figure sculpture on the terrace
  for (const [u, v, s, k] of [[62.4, 1.6, 1.25, 0], [63.6, 2.4, 1.4, 1], [64.9, 1.4, 1.3, 2], [66.1, 2.6, 1.5, 3], [67.5, 1.7, 1.2, 4], [68.6, 2.3, 1.35, 5]]) {
    const p = (du: number, dv: number, h: number): P3 => { const q = F(u + du * s, v + dv * s, 0); return [q[0], q[1], T0 + h * s]; }, c = '#211e1c', sw = Math.sin(k * 1.9) * .35;
    K.tube(p(0, 0, 1.0), p(.1, 0, 1.75), .09 * s, c); K.tube(p(0, 0, 1.0), p(-.25 + sw * .3, 0, 0), .06 * s, c); K.tube(p(0, 0, 1.0), p(.3, 0, 0), .06 * s, c);
    K.tube(p(.05, 0, 1.6), p(-.45, sw, 1.95 + sw), .05 * s, c); K.tube(p(.05, 0, 1.6), p(.5, -sw, 1.3 - sw * .5), .05 * s, c); K.tube(p(.12, 0, 1.82), p(.12, 0, 2.05), .12 * s, c);
  }

  // ---- under the north end of the hall: a colonnade of white round columns in front of a glazed ground floor, as in the courtyard render
  face(62.6, 0, 62.6, 8.5, T0 - .6, H0 - .5, (g, L) => { g.brick(BRICK); g.path(g.g, L * .25, .6, L * .5, 3.2, L * .25); g.g.fillStyle = '#26221f'; g.g.fill(); }, 16);
  face(62.6, 8.5, 78, 8.5, T0 - .6, H0 - .5, (g, L) => { const H = H0 - .5 - (T0 - .6); g.rect(0, 0, L, H, '#3a4246'); g.rect(0, 0, L, .6, '#2b2f31'); for (let k = 0; k < 10; k++) g.rect(0, .6 + (H - .6) * k / 10, L, (H - .6) / 10 + .02, `rgba(170,190,205,${k * .025})`);
    for (let x = .6; x < L; x += 1.25) { g.rect(x, .6, .07, H, '#22272a'); if (Math.sin(x * 7.7) > -.3) { g.e.fillStyle = '#f0d4a0'; g.e.fillRect(x + .1, .7, 1.05, H - 1.2); } } g.rect(0, 3.4, L, .08, '#22272a'); }, 16);
  face(78, 4, 78, 8.5, T0 - .6, H0 - .5, (g, L) => { g.brick(BRICK); g.path(g.g, .6, .6, L - 1.2, 3.2, (L - 1.2) / 2); g.g.fillStyle = '#26221f'; g.g.fill(); }, 16);
  for (const u of [64.6, 69.8, 75.0]) { const [x, n] = at(u, 4.6), g0 = G.h(x, -n) + .1; K.tube([x, n, g0], [x, n, H0 - .5], .27, '#f1f0eb'); K.tube([x, n, g0 - .05], [x, n, g0 + .12], .34, '#e2e0d8'); }

  // ---- the glass hall: pale glass that takes the sky, set behind loose diagonal timber fins in three tiers, on a white soffit
  const hu0 = 8, hu1 = 81, hv0 = 4, hv1 = 24, TIER = 3, SLAT = ['#5c4130', '#6e4d35', '#4d3727', '#7a5a3f'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  box(hu0, hu1, hv0, hv1).forEach(([u0, v0, u1, v1], side) => {
    const H = H1 - H0, th = (H - .3) / TIER;
    const { W, L } = face(u0, v0, u1, v1, H0, H1, (g, L) => { g.rect(0, 0, L, H, '#7c9fbf'); for (let k = 0; k < 16; k++) g.rect(0, H * k / 16, L, H / 16 + .02, `rgba(214,230,242,${(k / 16) * .55})`);
      for (let x = -H; x < L; x += 9 + 5 * Math.sin(x)) { g.poly([[x, 0], [x + 2.2, 0], [x + 2.2 + H * .7, H], [x + H * .7, H]], 'rgba(235,244,250,.16)'); }
      for (let k = 0; k <= TIER; k++) g.rect(0, .15 + k * th - .09, L, .18, '#3f3a35');
      for (let x = 0; x < L; x += 2.6) { g.rect(x, 0, .08, H, '#4c4339'); if (Math.sin(x * 2.3 + side * 1.7) > .1) { g.e.fillStyle = '#e8cf9c'; for (let k = 0; k < TIER; k++) g.e.fillRect(x + .2, .3 + k * th, 2.2, th - .45); } } }, 12);
    K.pane(W(0, -.04, H0 + .05), W(L, -.04, H0 + .05), W(L, -.04, H1 - .12), W(0, -.04, H1 - .12), '#a9c4da');
    // timber slats stand 0.35 m off the glass, leaning both ways so that they cross in Xs and Vs; now and then one runs over two tiers
    const slat = (xb: number, yb: number, xt: number, yt: number, w: number, c: string) => { const o = -.33 - rnd() * .08, a = W(xb - w, o, yb), b = W(xb + w, o, yb), cc = W(xt + w, o, yt), d = W(xt - w, o, yt); K.quad('plain', a, b, cc, d, c); K.quad('plain', b, a, d, cc, c); };
    for (let k = 0; k < TIER; k++) { const y0 = H0 + .15 + k * th, y1 = y0 + th; for (let x = .3; x < L - .3; x += 2.6) { const n = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < n; i++) { const lean = (rnd() < .5 ? -1 : 1) * (.1 + rnd() * .42), two = k < TIER - 1 && rnd() < .12, top = two ? y1 + th : y1, xb = x + rnd() * 2.6, xt = xb + Math.tan(lean) * (top - y0);
        if (Math.max(xb, xt) > L - .15 || Math.min(xb, xt) < .15) continue; slat(xb, y0, xt, top, .15 + rnd() * .08, SLAT[Math.floor(rnd() * SLAT.length)]); } } }
    for (let x = 0; x <= L + .01; x += L / Math.max(1, Math.round(L / 7.8))) K.bx(W, x - .06, x + .06, -.42, 0, H0, H1 - .05, 'plain', '#3d3128', null);   // posts that carry the slats
  });
  K.flat('plain', [at(hu0, hv0), at(hu1, hv0), at(hu1, hv1), at(hu0, hv1)], H1 - .05, '#3c4140');
  K.bx(F, hu0 - .5, hu1 + .5, hv0 - .5, hv1 + .5, H1 - .1, H1 + .3, 'plain', '#3e342c', 'plain', '#56605b');
  // a thick white soffit band wraps the underside, and the soffit itself is white where the hall overhangs the colonnade and the falls
  // over the gables the hall comes down into the old roofs: the glass and its fins carry on to below the roof valleys, so no sky shows between them
  { const lo = 76.4, { W, L } = face(hu0, hv0, 62.6, hv0, lo, H0 + .02, (g, L) => { const h = H0 - lo; g.rect(0, 0, L, h, '#6f92b2'); for (let k = 0; k < 8; k++) g.rect(0, h * k / 8, L, h / 8 + .02, `rgba(200,220,236,${k * .04})`); for (let x = 0; x < L; x += 2.6) g.rect(x, 0, .08, h, '#4c4339'); g.rect(0, h - .9, L, .14, '#3f3a35'); }, 12);
    K.pane(W(0, -.04, lo + .05), W(L, -.04, lo + .05), W(L, -.04, H0), W(0, -.04, H0), '#a9c4da');
    const slat = (xb: number, xt: number, w: number, c: string) => { const a = W(xb - w, -.36, lo), b = W(xb + w, -.36, lo), cc = W(xt + w, -.36, H0 + .2), d = W(xt - w, -.36, H0 + .2); K.quad('plain', a, b, cc, d, c); K.quad('plain', b, a, d, cc, c); };
    for (let x = .3; x < L - .3; x += 2.6) for (let i = 0; i < 2; i++) { const xb = x + rnd() * 2.6, xt = xb + (rnd() < .5 ? -1 : 1) * (.4 + rnd() * 1.6); if (Math.max(xb, xt) < L - .15 && Math.min(xb, xt) > .15) slat(xb, xt, .15 + rnd() * .08, SLAT[Math.floor(rnd() * SLAT.length)]); } }
  // the white soffit band only where the hall is lifted clear: over the colonnade, the north end and the river side
  for (const [u0, u1, v0, v1] of [[62.6, hu1 + .5, hv0 - .5, hv0], [hu1, hu1 + .5, hv0 - .5, hv1 + .5], [hu0 - .5, hu1 + .5, hv1, hv1 + .5], [hu0 - .5, hu0, hv0 - .5, hv1 + .5]]) K.bx(F, u0, u1, v0, v1, H0 - .55, H0 + .12, 'plain', '#efeee9', null);
  K.quad('plain', F(56, hv0 - .5, H0 - .56), F(56, hv1 + .5, H0 - .56), F(hu1 + .5, hv1 + .5, H0 - .56), F(hu1 + .5, hv0 - .5, H0 - .56), '#e9e8e2');

  // ---- the courtyard in front of the gables: timber boardwalks between beds of meadow grass, birches, block benches and a café by the colonnade
  const poly = (q: [number, number][]) => q.map(([u, v]) => at(u, v)), yard = (u: number, v: number) => { const [x, n] = at(u, v); return [x, G.h(x, -n), n] as const; };
  surface(K, G, poly([[14, -11], [62.6, -11], [62.6, -.3], [14, -.3]]), '#7d9152', 'plain', .14);
  const DECK = '#bba98e';
  surface(K, G, poly([[14, -4.4], [62.6, -4.4], [62.6, -.3], [14, -.3]]), DECK, 'wood', .26, 3);
  surface(K, G, poly([[60, -12], [80, -12], [80, 8.5], [62.6, 8.5], [62.6, -.3], [60, -.3]]), DECK, 'wood', .26, 3);
  surface(K, G, poly([[37.5, -12], [41.5, -12], [51, -4.4], [47, -4.4]]), DECK, 'wood', .27, 3);
  surface(K, G, poly([[17, -12], [19.6, -12], [25, -4.4], [22.4, -4.4]]), DECK, 'wood', .27, 3);
  // meadow grass in tufts, straw and green, and a few birches
  for (let i = 0; i < 320; i++) { const u = 14.5 + rnd() * 47.5, v = -10.6 + rnd() * 6; const pv = (u0: number, u1: number) => { const f = (v + 12) / 7.6; return u > u0 + (u1 - u0) * f - 1.9 && u < u0 + (u1 - u0) * f + 1.9; };
    if (pv(39.5, 49) || pv(18.3, 23.7)) continue; const [x, y, n] = yard(u, v); greenery.bush(x, y + .1, -n, .18 + rnd() * .16, .45 + rnd() * .4, ['#a7ad6a', '#8ea05a', '#bcb07a', '#7f9450'][i % 4], .6); }
  for (const [u, v] of [[16, -8.5], [30, -9.6], [34, -6.3], [55, -9.2], [58.5, -6.2]] as const) { const [x, y, n] = yard(u, v); greenery.tree(x, y, -n, 7.5 + rnd() * 2, 2.1, 600, { leaf: '#9bb36a', bark: '#e6e2d8', clusters: 12, card: .45 }); }
  // long blocks of pale concrete with a timber seat to sit on along the walks
  for (const [u, v, l] of [[27, -4.9, 2.6], [44, -5.1, 2.2], [56, -4.9, 2.8], [33, -1.0, 2.4]] as const) { const [, y] = yard(u, v); K.bx(F, u - l / 2, u + l / 2, v - .35, v + .35, y + .1, y + .55, 'plain', '#d9d2c2', 'wood', '#c9b48f'); }
  // café tables and white parasols in front of the colonnade
  for (const [u, v] of [[66, -3], [70, -6.5], [73.5, -2.6], [76.5, -7]] as const) { const [x, y, n] = yard(u, v), z = y + .26;
    K.tube([x, n, z], [x, n, z + .74], .04, '#d8d8d4'); K.bx(frame([x, n], [1, 0]), -.4, .4, -.4, .4, z + .72, z + .76, 'plain', '#f2f2ee');
    for (const [du, dv] of [[.75, 0], [-.75, 0], [0, .75], [0, -.75]]) { const c = F(u + du, v + dv, 0); K.bx(frame([c[0], c[1]], [1, 0]), -.22, .22, -.22, .22, z, z + .46, 'plain', '#f4f4f0', null); }
    if (u !== 73.5) { K.tube([x, n, z], [x, n, z + 2.5], .035, '#e8e8e4'); K.tube([x, n, z + 2.05], [x, n, z + 2.55], 1.6, '#f6f4ee', .03); } }

  // ---- the tower: a terracotta grid, four wide bays to the east and six to the falls, tall glass on top
  const tu0 = 61.2, tu1 = 78, tv0 = 8, tv1 = 35.6, FL = 3.5, NF = Math.round((TOP - 4.8 - H0) / FL), TG = H0 + NF * FL;   // office floors up to a double-height top
  box(tu0, tu1, tv0, tv1).forEach(([u0, v0, u1, v1], side) => {
    const narrow = side % 2 === 0, base = side === 0 ? H1 - .3 : T0 - .05;   // only the east face starts inside the hall; the west face goes down to the terrace
    const { W, L } = face(u0, v0, u1, v1, base, TOP, (g, L) => { const y = (h: number) => h - base, n = narrow ? 4 : 6, w = L / n; g.rect(0, 0, L, TOP - base, TERRA);
      if (base < H0) { g.brick(BRICK, 0, 0, L, H0 - base); for (let x = .8; x < L - .6; x += 1.7) g.win(x, y(T0 + .5), .9, 3, { frame: '#5b3326', cols: 1, rows: 1, glass: '#2b2f33', lit: .6 }); }
      for (let f = 0; f < NF; f++) { const h = H0 + f * FL; if (h + FL < base) continue;
        for (let i = 0; i < n; i++) { const x = i * w;
          if (narrow) { g.rect(x + .45, y(h + .55), w - .9, FL - .85, '#86a6c6'); g.rect(x + .45, y(h + .55), w - .9, (FL - .85) * .45, '#6f8fb2'); g.rect(x + w / 2 - .06, y(h + .55), .12, FL - .85, TERRA2); g.rect(x + .45, y(h + 2.1), w - .9, .08, '#5c6f80');
            g.e.fillStyle = '#ecd29c'; if (Math.sin(i * 7.1 + f * 3.3 + side) > .2) g.e.fillRect(x + .6, y(h + .7), w - 1.2, FL - 1.2); }
          else { g.rect(x + .4, y(h + .45), w - .8, FL - .7, '#3a2a25'); for (const k of [0, 1]) { const ww = (w - 1.6) / 2; g.rect(x + .7 + k * (ww + .2), y(h + .6), ww, FL - 1.0, '#2c333d'); g.rect(x + .7 + k * (ww + .2), y(h + .6 + (FL - 1) * .55), ww, (FL - 1) * .45, '#465566');
            g.e.fillStyle = '#ecd29c'; if (Math.sin(i * 5.3 + k * 2.1 + f * 4.7 + side) > .25) g.e.fillRect(x + .8 + k * (ww + .2), y(h + .7), ww - .2, FL - 1.2); } } } }
      for (let i = 0; i < n; i++) { const x = i * w; g.rect(x + .35, y(TG + .4), w - .7, TOP - TG - 1.1, '#9cbad8'); g.rect(x + .35, y(TG + .4), w - .7, (TOP - TG - 1.1) * .4, '#86a4c4'); g.rect(x + w / 2 - .05, y(TG + .4), .1, TOP - TG - 1.1, '#5e7186');
        g.e.fillStyle = '#f0dcae'; g.e.fillRect(x + .5, y(TG + .5), w - 1, TOP - TG - 1.4); } }, 12);
    const n = narrow ? 4 : 6, w = L / n;
    for (let i = 0; i <= n; i++) { const c = i === 0 || i === n ? .45 : .32, l = Math.max(0, i * w - c), r = Math.min(L, i * w + c); K.bx(W, l, r, -.42, .02, base, TOP + .3, 'plain', TERRA, 'plain', TERRA2); }
    for (let f = 0; f <= NF; f++) { const h = H0 + f * FL; if (h < base) continue; K.bx(W, 0, L, -.3, .02, h - .1, h + .45, 'plain', TERRA, 'plain', TERRA2); }
    K.bx(W, 0, L, -.3, .02, TOP - .55, TOP + .3, 'plain', TERRA, 'plain', TERRA2);
    const P = (x0: number, x1: number, h0: number, h1: number, c: string) => K.pane(W(x0, -.06, h0), W(x1, -.06, h0), W(x1, -.06, h1), W(x0, -.06, h1), c);
    for (let f = 0; f < NF; f++) { const h = H0 + f * FL; if (h < base) continue;
      for (let i = 0; i < n; i++) { const x = i * w; if (narrow) P(x + .45, x + w - .45, h + .55, h + FL - .3, '#7fa4cf'); else { const ww = (w - 1.6) / 2; for (const k of [0, 1]) P(x + .7 + k * (ww + .2), x + .7 + k * (ww + .2) + ww, h + .6, h + FL - .4, '#5f7898'); } } }
    for (let i = 0; i < n; i++) P(i * w + .35, i * w + w - .35, TG + .4, TOP - .7, '#a3c2e6');
  });
  K.flat('plain', [at(tu0, tv0), at(tu1, tv0), at(tu1, tv1), at(tu0, tv1)], TOP - .2, '#5a5d5c');
  K.bx(F, 66, 72, 18, 25, TOP - .2, TOP + 1.2, 'plain', '#6b6e6d', 'plain', '#4f5251');

  // Sliperiet/Hjørnebygget with dark brick and industrial arch-headed windows.
  mass(K, G, F, [{ x: 2, n: 26, w: 25, d: 19, floors: 3, color: '#51453f' }], 'corner', 3.6, 76.5);
  for (const [x, n, r] of [[-117, 37, 3.2], [-115, 50, 2.8], [-113, 64, 3.1], [-116, 84, 3.2], [-101, 79, 2.6]]) {
    plantedCourt(K, G, greenery, [x, n], r, r * .82);
    bench(K, G, x + 3.2, n - 1.2, Math.PI / 2);
  }
}

/** Øya goes into K; Lloyds into L, so it can be swapped for the buildings standing there today. */
export function* buildDevelopments(K: Kit, G: Ground, L: Kit) {
  for (const [kit, build] of [[K, oya], [L, lloyds]] as const) {
    const foliage = new Foliage(); build(kit, G, foliage); yield;
    const trees = new THREE.Mesh(foliage.geometry(), leafMaterial()); trees.castShadow = true; kit.group.add(trees); yield;
  }
}
