import { frame, Kit, P2 } from './kit';
/** Rough coastlines in degrees east and north, for the globe in the emblem. */
const LAND: P2[][] = [
  [[-17, 15], [-16, 21], [-10, 30], [-6, 35], [10, 37], [11, 33], [20, 31], [31, 31], [34, 27], [43, 12], [51, 12], [41, -2], [40, -11], [35, -20], [33, -26], [27, -34], [18, -34], [12, -17], [13, -5], [9, 4], [-5, 5], [-9, 5]],
  [[-9, 37], [-9, 43], [-1, 44], [-4, 48], [3, 51], [9, 54], [8, 57], [12, 56], [14, 54], [21, 55], [24, 59], [22, 61], [25, 65], [21, 64], [17, 60], [16, 56], [12, 58], [5, 59], [5, 62], [14, 67], [25, 71], [41, 67], [60, 69], [80, 73], [105, 77], [140, 73], [160, 60], [140, 55], [130, 43], [127, 37], [121, 38], [122, 30], [110, 20], [107, 11], [103, 2], [99, 9], [97, 17], [90, 22], [80, 15], [78, 8], [73, 19], [67, 25], [57, 26], [51, 29], [48, 30], [51, 25], [56, 25], [59, 22], [52, 16], [43, 13], [39, 21], [35, 28], [36, 36], [27, 37], [26, 41], [22, 37], [19, 42], [13, 45], [18, 40], [16, 38], [9, 44], [3, 42], [-1, 37]],
  [[-5, 50], [1, 51], [0, 54], [-3, 58], [-6, 57], [-3, 54]], [[44, -25], [47, -25], [50, -15], [44, -17]], [[95, 5], [105, -5], [104, -1]], [[114, -22], [115, -34], [130, -32], [130, -12], [122, -18]],
];
/** The banner of the show "Handlingens Menn": a winged globe above the title, which is read from the foot upwards. o is the lower left corner on the wall, d the direction along it. */
export function handlingensMenn(K: Kit, o: P2, d: P2, y0: number) {
  const W = 2.6, H = 9.4, F = frame(o, d);
  K.wall(o, d, [[0, y0], [W, y0], [W, y0 + H], [0, y0 + H]], p => {
    const g = p.g, bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b2229'); bg.addColorStop(.55, '#36424d'); bg.addColorStop(1, '#222a32'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // stage lights from below
    for (const [x, t, w] of [[.2, 1.0, .5], [.9, .3, .45], [1.7, 2.3, .45], [2.4, 1.6, .5]]) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(190,220,240,.34)'); q.addColorStop(1, 'rgba(190,220,240,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - .04, 0); g.lineTo(x + .04, 0); g.lineTo(t + w, H); g.lineTo(t - w, H); g.closePath(); g.fill(); }
    p.e.fillStyle = '#10151a'; p.e.fillRect(0, 0, W, H);
    for (const [c, ink, sea] of [[g, '#ffffff', '#232c35'], [p.e, '#a9b0b8', '#10151a']] as [CanvasRenderingContext2D, string, string][]) {
      const cx = W / 2, cy = 7.95, r = .47;
      // three feathers on each side
      for (const s of [-1, 1]) { const X = (x: number) => cx + s * (.4 + (-x - 62) * .0034), Y = (y: number) => cy + y * .0062, b = (...a: number[]) => c.bezierCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5]));
        c.beginPath(); c.moveTo(X(-62), Y(-14)); b(-90, 2, -150, 2, -193, 15); b(-185, 24, -170, 27, -150, 29); b(-185, 28, -215, 32, -238, 47); b(-220, 54, -190, 55, -160, 55); b(-210, 56, -265, 64, -293, 85); b(-230, 80, -180, 84, -125, 74); b(-95, 66, -94, 42, -90, 25); b(-86, 12, -75, 6, -62, 2); c.closePath(); c.fillStyle = ink; c.fill(); }
      c.beginPath(); c.arc(cx, cy, r + .035, 0, 7); c.fillStyle = ink; c.fill(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = sea; c.fill();
      const D = Math.PI / 180, l0 = 45 * D, b0 = 12 * D; c.fillStyle = ink;
      for (const land of LAND) { c.beginPath(); land.forEach(([lon, lat], i) => { const l = lon * D - l0, f = lat * D; let x = Math.cos(f) * Math.sin(l), y = Math.cos(b0) * Math.sin(f) - Math.sin(b0) * Math.cos(f) * Math.cos(l); if (Math.sin(b0) * Math.sin(f) + Math.cos(b0) * Math.cos(f) * Math.cos(l) < 0) { const n = Math.hypot(x, y); x /= n; y /= n; } i ? c.lineTo(cx + x * r, cy + y * r) : c.moveTo(cx + x * r, cy + y * r); }); c.closePath(); c.fill(); }
      // each line is stretched to the same length, as in the logo
      const line = (s: string, x: number, cap: number) => { const y = .45, L = 6.35; c.save(); c.font = '700 100px "PT Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(s), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, k = L / w, q = cap / c.measureText('E').actualBoundingBoxAscent; c.transform(0, k, q, 0, x + cap, y + m.actualBoundingBoxLeft * k); c.fillStyle = c.strokeStyle = ink; c.lineWidth = 4; c.lineJoin = 'miter'; c.miterLimit = 2; c.fillText(s, 0, 0); c.strokeText(s, 0, 0); c.restore(); };
      line('HANDLINGENS', .24, .72); line('MENN', 1.14, 1.2);
    }
  }, 90, .05, '#1b2229');
  for (const h of [y0, y0 + H]) { K.beam([F(-.08, .02, h), F(W + .08, .02, h)], -.05, .05, -.05, .05, '#2c3034'); for (const u of [.2, W - .2]) K.beam([F(u, 0, h), F(u, .2, h)], -.03, .03, -.03, .03, '#2c3034'); }
}
