import * as THREE from 'three';
import { frame, type Kit, type P2, type P3, type Paint } from './kit';
import { at, CEILING, COLUMNS, F, HALF, PASSAGE, passageFloor, WAY } from './lloydsWay';
/** The passage under the tower and the hall, and the light cobbles that show the way from Hønefoss bru to Øya. Cells: cuts a polygon to a convex one, both in (u, v). */
export function passage(K: Kit, cut: (poly: P2[], cell: P2[]) => P2[], top: (x: number, n: number) => number) {
  const lamps: P3[] = [], bulbs: P3[] = [], GROUND = new THREE.Color('#8d857b');
  const P = (q: P2): P3 => F(q[0], q[1], passageFloor(q[1]));
  for (let v = 8; v < 36; v++) { const p = cut(PASSAGE, [[57, v], [57, v + 1], [76, v + 1], [76, v]].reverse() as P2[]); if (p.length < 3) continue; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), [])) { const A = P(p[a]), B = P(p[b]), C = P(p[c]), ccw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; K.tri('pavers', A, ccw ? B : C, ccw ? C : B, GROUND); } }

  // glass from floor to ceiling on both sides, with a café and shops behind it
  const glass = (a: P2, b: P2, mood: number) => {
    const p = at(...a), q = at(...b), d: P2 = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d), lo = 75.9, H = CEILING - lo, n = Math.max(1, Math.round(L / 2.3)), w = L / n, W = frame(p, d), zero = (x: number) => passageFloor(a[1] + (b[1] - a[1]) * x / L) - lo;
    K.wall(p, d, [[0, lo], [L, lo], [L, CEILING], [0, CEILING]], (g: Paint) => {
      // what stands behind the glass is drawn in the light layer too, or it would vanish at night
      const put = (x: number, y: number, w: number, h: number, c: string) => { g.rect(x, y, w, h, c); g.e.fillStyle = `#${new THREE.Color(c).multiplyScalar(.45).getHexString()}`; g.e.fillRect(x, y, w, h); };
      g.e.fillStyle = '#a97f45'; g.e.fillRect(0, 0, L, H); g.rect(0, 0, L, H, '#8a6d48'); for (let k = 0; k < 10; k++) g.rect(0, H * (1 - k / 14), L, H / 14 + .02, `rgba(255,226,170,${.32 - k * .03})`);
      for (let i = 0; i < n; i++) { const x = i * w, f = zero(x + w / 2);
        if ((i + mood) % 3 === 0) for (let r = 0; r < 4; r++) { put(x + .2, f + .7 + r * .5, w - .4, .04, '#5b4028'); for (let k = 0; k < 9; k++) put(x + .26 + k * (w - .55) / 9, f + .74 + r * .5, .13, .2 + .12 * ((k * 5 + r) % 3) / 2, ['#a8472f', '#e8dcc0', '#3f5f4e', '#d9a23c', '#41596b'][(k * 3 + r + i) % 5]); }
        if ((i + mood) % 3 === 1) { put(x + .2, f, w - .2, 1, '#4a3524'); put(x + .15, f + 1, w - .1, .07, '#d8c29a'); for (let k = 0; k < 3; k++) { put(x + .5 + k * .5, f + 1.07, .3, .2, '#c98d4e'); } g.circle(x + w * .6, f + 1.62, .13, '#e0b08c'); put(x + w * .6 - .2, f + 1.07, .4, .42, '#efe9dd'); }
        if ((i + mood) % 3 === 2) { for (const k of [.3, .7]) { g.circle(x + w * k, f + 1.2, .12, '#d9a784'); put(x + w * k - .19, f + .5, .38, .58, k < .5 ? '#3d6a94' : '#b5483f'); } put(x + .4, f + .72, w - .8, .05, '#e6d3ad'); }
        put(x + w / 2 - .01, H - 1, .02, 1, '#2a2622'); g.circle(x + w / 2, H - 1.05, .14, '#fff0c6'); g.e.beginPath(); g.e.arc(x + w / 2, H - 1.05, .2, 0, 7); g.e.fillStyle = '#fff0c6'; g.e.fill();
      }
      g.rect(0, 0, L, H, 'rgba(120,150,165,.20)'); for (let x = -3; x < L; x += 4.7) g.poly([[x, 0], [x + .9, 0], [x + 2.9, H], [x + 2, H]], 'rgba(235,244,250,.13)');
      for (let i = 0; i <= n; i++) { const x = i * w; g.rect(x - .04, 0, .08, H, '#23292a'); g.e.fillStyle = '#000'; g.e.fillRect(x - .04, 0, .08, H); } g.rect(0, H - .16, L, .16, '#23292a');
      g.poly([[0, 0], [L, 0], [L, zero(L) + .14], [0, zero(0) + .14]], '#23292a');
    }, 30);
    void W;
  };
  const [A, B, C, D, E, , G, M] = PASSAGE; glass(A, M, 0); glass(M, G, 1); glass(G, [58, 24], 2); glass(C, B, 1); glass(D, C, 0); glass(E, D, 2);
  // timber slats along the side of the stair
  { const p = at(58.04, 24), q = at(58.04, 32.9), d: P2 = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(...d); K.wall(p, d, [[0, 75.9], [L, 75.9], [L, 80.72], [0, 80.72]], g => { g.rect(0, 0, L, 5, '#4d3727'); for (let x = .04; x < L; x += .16) g.rect(x, 0, .1, 5, ['#a8794d', '#b58a5a', '#9a6d44'][Math.round(x * 50) % 3]); g.rect(0, 0, L, .25, '#2b2f31'); g.rect(0, 4.5, L, .1, '#fff1d0'); g.e.fillStyle = '#c08a4a'; g.e.fillRect(0, .3, L, 4.6); }, 24); }
  // the corner of the tower comes down to the ground, and round columns carry the rest
  K.bx(F, 61.18, 61.9, 34.9, 35.75, 75.9, CEILING + .3, 'brick', '#9b5139', null);
  for (const q of COLUMNS) { const [x, n] = at(...q), z = passageFloor(q[1]); K.tube([x, n, z - .1], [x, n, CEILING], .3, '#f1f0eb'); K.tube([x, n, z - .02], [x, n, z + .14], .38, '#d9d2c2'); }
  // a light ceiling that is as bright by night as by day, with lines of light along the way
  { const g = new THREE.ShapeGeometry(new THREE.Shape(PASSAGE.map(q => new THREE.Vector2(...at(...q))))).rotateX(-Math.PI / 2).translate(0, CEILING - .012, 0); K.group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#b7ad9b', side: THREE.DoubleSide }))); }
  const lit = new THREE.BufferGeometry(), pos: number[] = []; const inside = WAY.filter(([x, n]) => { const v = (n - 16.9) * .0784 - (x + 48) * .9969; return v > 9 && v < 32; });
  for (const o of [-1.5, 1.5]) for (let i = 0; i + 2 < inside.length; i += 5) { const a = inside[i], b = inside[Math.min(inside.length - 1, i + 4)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nn = (b[0] - a[0]) / L, y = CEILING - .03, c = (p: readonly number[], s: number) => [p[0] + nx * (o + s), y, -(p[1] + nn * (o + s))]; const q = [c(a, -.07), c(b, -.07), c(b, .07), c(a, .07)]; pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); if (i % 10 === 0) { const m = inside[Math.min(inside.length - 1, i + 2)]; lamps.push([m[0] + nx * o, m[1] + nn * o, y]); } }
  lit.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); K.group.add(new THREE.Mesh(lit, new THREE.MeshBasicMaterial({ color: '#fff1d0', side: THREE.DoubleSide })));

  // the way itself: light cobbles between two darker rows
  const side = (i: number, d: number): P3 => { const a = WAY[Math.max(0, i - 1)], b = WAY[Math.min(WAY.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = WAY[i][0] - (b[1] - a[1]) / L * d, n = WAY[i][1] + (b[0] - a[0]) / L * d; return [x, n, top(x, n) + .045]; };
  const rows = [-HALF, -HALF + .25, -.6, 0, .6, HALF - .25, HALF]; for (let i = 0; i + 1 < WAY.length; i++) for (let j = 0; j + 1 < rows.length; j++) K.quad(j === 0 || j === 5 ? 'brick' : 'cobbles', side(i, rows[j + 1]), side(i, rows[j]), side(i + 1, rows[j]), side(i + 1, rows[j + 1]), j === 0 || j === 5 ? '#7d6a5c' : '#e3dccd');
  return { lamps, bulbs };
}
