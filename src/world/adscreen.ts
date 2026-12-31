import * as THREE from 'three';
import { type Ad, HOLD, showing } from '../sim/ads';
import type { P3 } from './kit';
import { lean } from '../load/lean';
/** The screen on Alles kulturhus with made-up advertisements that take turns, all of them about the town in the model. None is for a real company. */
type G = CanvasRenderingContext2D; type Draw = (g: G, t: number) => void;
/** The ads are drawn 1320 by 730, a hundred to the metre. */
export const AD_W = 1320, AD_H = 730;
/** Seconds between two pictures while something moves, and how near the camera must be for that, metres. */
const STEP = .1, NEAR = 170;
const TAU = Math.PI * 2, ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const text = (g: G, s: string, x: number, y: number, size: number, c: string, align: CanvasTextAlign = 'center', max = 1240, bold = true) => { g.font = `${bold ? 700 : 400} ${size}px "PT Sans", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y, max); };
const fill = (g: G, c: string, x = 0, y = 0, w = AD_W, h = AD_H) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const shape = (g: G, c: string, p: [number, number][]) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill(); };
const oval = (g: G, c: string, x: number, y: number, a: number, b = a, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, TAU); g.fill(); };
const line = (g: G, c: string, w: number, p: [number, number][]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.stroke(); };
const card = (g: G, c: string, x: number, y: number, w: number, h: number, r: number) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const at = (g: G, x: number, y: number, turn: number, f: () => void, s = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, Math.abs(s)); f(); g.restore(); };

/** Low-floor tram seen from the side, its front to the right and its wheels at y = 0. */
const tram = (g: G) => {
  for (const x of [-250, -190, 190, 250]) oval(g, '#23282b', x, -8, 20);
  g.fillStyle = '#1f5fa8'; g.beginPath(); g.moveTo(-330, -20); g.lineTo(-330, -165); g.quadraticCurveTo(-328, -185, -305, -185); g.lineTo(265, -185); g.quadraticCurveTo(315, -180, 340, -70); g.quadraticCurveTo(345, -20, 325, -20); g.fill();
  card(g, '#15202b', -315, -158, 570, 72, 10); shape(g, '#15202b', [[268, -158], [292, -152], [318, -86], [268, -86]]); for (const x of [-215, -20, 170]) { card(g, '#d8e4ee', x, -160, 64, 134, 6); card(g, '#25384a', x + 6, -152, 24, 108, 4); card(g, '#25384a', x + 34, -152, 24, 108, 4); }
  ['#f0c8a4', '#a56c48', '#f0c8a4', '#e6b48e'].forEach((c, i) => oval(g, c, [-265, -110, 85, 125][i], -112, 17)); fill(g, '#f2c230', -330, -46, 655, 9); oval(g, '#fff3b0', 328, -44, 9); line(g, '#4a5257', 6, [[-40, -185], [-5, -212], [30, -240]]);
};
/** An elk standing, facing right, hooves at y = 0. */
const elk = (g: G) => {
  const B = '#6b4a32', D = '#4f3524'; for (const x of [-78, -48, 52, 80]) { line(g, D, 15, [[x, -100], [x - 2, -8]]); } oval(g, B, 0, -138, 112, 56); oval(g, B, 62, -168, 58, 50); shape(g, B, [[80, -200], [140, -262], [168, -225], [110, -140]]); oval(g, B, 172, -240, 52, 27, .45); oval(g, D, 212, -218, 21, 19); shape(g, D, [[150, -215], [172, -210], [156, -168]]); oval(g, '#111', 168, -252, 5); shape(g, B, [[128, -262], [104, -290], [142, -276]]);
  for (const s of [-1, 1]) { const x = 142 + s * 10; line(g, '#c9a878', 12, [[x, -268], [x + s * 28, -306]]); shape(g, '#c9a878', [[x + s * 18, -296], [x + s * 86, -302], [x + s * 112, -346], [x + s * 84, -330], [x + s * 78, -364], [x + s * 56, -334], [x + s * 42, -362], [x + s * 24, -326]]); }
};
const DRAW: Record<Ad, Draw> = {
  tram(g, t) {
    fill(g, '#ffd23f'); oval(g, '#ffe37e', 1080, 170, 250); fill(g, '#2f3b40', 0, 640, AD_W, 90); fill(g, '#aab4b8', 0, 636, AD_W, 8); line(g, '#4a5257', 4, [[0, 394], [AD_W, 394]]);
    text(g, 'TA TRIKKEN!', 70, 128, 170, '#17324d', 'left'); text(g, 'Den kan ikke kjøre seg bort.', 74, 256, 74, '#17324d', 'left', 1200, false); at(g, -400 + 2150 * Math.min(1, t / HOLD), 634, 0, () => tram(g));
  },
  elk(g, t) {
    fill(g, '#2f8f5b'); const x = 990, y = 430; oval(g, '#50585c', x, y, 320, 215); oval(g, '#f4f4ee', x, y, 214, 128); oval(g, '#59b56f', x, y, 204, 120);
    // the car goes round and round behind and in front of him
    const a = t * 1.7, cx = x + 268 * Math.cos(a), cy = y - 172 * Math.sin(a), car = () => at(g, cx, cy, 0, () => { card(g, '#d3302a', -58, -40, 116, 36, 12); card(g, '#bfe0ee', -34, -68, 66, 34, 12); for (const u of [-32, 32]) oval(g, '#16191b', u, -5, 13); shape(g, '#fff', [[-13, -74], [13, -74], [13, -98], [-13, -98]]); text(g, 'L', 0, -85, 24, '#1f7a48'); }), behind = Math.sin(a) > 0;
    if (behind) car(); at(g, x - 40, y + 50, .03 * Math.sin(t * 3.4), () => elk(g), .92); if (!behind) car();
    text(g, 'ELGENS', 60, 120, 138, '#fff', 'left', 600); text(g, 'KJØRESKOLE', 60, 250, 106, '#ffe37e', 'left', 600); text(g, 'Vi er best på', 62, 420, 60, '#fff', 'left', 560, false); text(g, 'rundkjøringer.', 62, 490, 60, '#fff', 'left', 560, false); if (t > 3) text(g, 'Vi tar én runde til.', 62, 620, 60, '#ffe37e', 'left', 560);
  },
  helmet(g, t) {
    fill(g, '#7c1f2b'); for (let i = 0; i < 12; i++) shape(g, '#8b2935', [[960, 420], [960 + 1400 * Math.cos(i * TAU / 12), 420 + 1400 * Math.sin(i * TAU / 12)], [960 + 1400 * Math.cos((i + .5) * TAU / 12), 420 + 1400 * Math.sin((i + .5) * TAU / 12)]]);
    // the horns come loose, for Vikings had none
    const fall = Math.max(0, t - 4.2); for (const s of [-1, 1]) at(g, 965 + s * (205 + 60 * fall), 330 + (s < 0 ? 1 : 1.15) * 620 * fall * fall, s * fall * 1.6 + (t > 3.4 && !fall ? .09 * Math.sin(t * 40) : 0), () => { g.fillStyle = '#f0e6cf'; g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(105, 25, 104, -150); g.quadraticCurveTo(50, -42, 0, -38); g.fill(); }, s);
    g.fillStyle = '#aeb7bf'; g.beginPath(); g.moveTo(745, 440); g.bezierCurveTo(745, 90, 1185, 90, 1185, 440); g.fill(); g.fillStyle = '#ccd4da'; g.beginPath(); g.moveTo(800, 400); g.bezierCurveTo(810, 200, 890, 180, 930, 180); g.bezierCurveTo(870, 240, 850, 320, 850, 400); g.fill(); shape(g, '#7f8a93', [[948, 178], [982, 178], [990, 440], [940, 440]]); card(g, '#7f8a93', 730, 410, 470, 44, 12); for (let i = 0; i < 9; i++) oval(g, '#dfe5e9', 762 + i * 51, 432, 8);
    for (const s of [-1, 1]) { g.strokeStyle = '#7f8a93'; g.lineWidth = 26; g.beginPath(); g.ellipse(965 + s * 88, 498, 66, 48, 0, 0, TAU); g.stroke(); } shape(g, '#7f8a93', [[945, 440], [985, 440], [978, 590], [952, 590]]);
    text(g, 'HJELM TIL SALGS', 60, 110, 128, '#fff', 'left', 1200); text(g, 'Str. 16 meter.', 64, 290, 78, '#ffd98a', 'left', 600); text(g, 'Passer de fleste.', 64, 385, 70, '#fff', 'left', 600, false); if (t > 4.6) text(g, 'Horn følger ikke med.', 64, 640, 70, '#ffd98a', 'left', 760);
  },
  driver(g, t) {
    fill(g, '#f3ead7'); fill(g, '#1f5fa8', 0, 0, AD_W, 205); text(g, 'TRIKKEFØRER SØKES', AD_W / 2, 108, 136, '#fff'); text(g, 'Må like å kjøre rett fram.', 60, 290, 72, '#17324d', 'left', 740); fill(g, '#c9bfa8', 0, 668, AD_W, 62); fill(g, '#8d979f', 0, 668, AD_W, 7);
    // the steering wheel goes in the bin, where it stays
    const T = 2, k = Math.min(1, Math.max(0, (t - T) / 1.1)), rest = k >= 1, thud = rest ? Math.exp(-(t - T - 1.1) * 5) * Math.sin((t - T - 1.1) * 26) : 0, wheel = (x: number, y: number, a: number) => at(g, x, y, a, () => { g.strokeStyle = '#23282b'; g.lineWidth = 19; g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.stroke(); for (const r of [0, 2.1, 4.2]) line(g, '#23282b', 15, [[0, 0], [70 * Math.sin(r + Math.PI), 70 * Math.cos(r + Math.PI)]]); oval(g, '#4a5257', 0, 0, 21); });
    const hx = 862, hy = 462, bx = 1165; wheel(hx + (bx - hx) * k, hy - 8 * k - 4 * 150 * k * (1 - k) + (rest ? 6 * thud : 0), k * 8.2 + .06 * thud);
    at(g, bx, 668, .05 * thud, () => { shape(g, '#5c6a63', [[-98, -205], [98, -205], [78, 0], [-78, 0]]); card(g, '#4a5751', -108, -222, 216, 26, 8); for (const x of [-46, 0, 46]) line(g, '#4a5751', 8, [[x, -175], [x * .82, -24]]); text(g, 'RATT', 0, -104, 50, '#fff', 'center', 130); });
    // the new driver, with both arms up until the wheel is gone and then a salute
    const up = 1 - ss(t, T, T + .35), sal = ss(t, T + 1.2, T + 1.6); at(g, 775, 668, 0, () => { for (const x of [-26, 26]) { line(g, '#1d2b4a', 32, [[x, -120], [x, -14]]); card(g, '#16191b', x - 19, -17, 50, 17, 7); } card(g, '#1f5fa8', -56, -262, 112, 156, 26); fill(g, '#f2c230', -5, -250, 10, 138);
      line(g, '#1f5fa8', 26, [[42, -236], [88 - 20 * (1 - up), -205 - 20 * up + 60 * (1 - up)], [100 - 26 * (1 - up), -250 * up - 118 * (1 - up)]]); const ax = -88 + 22 * (1 - sal), ay = -165 - 60 * sal; line(g, '#1f5fa8', 26, [[-42, -236], [ax - 14 * sal, ay], [-74 + 40 * sal, -112 - 212 * sal]]); oval(g, '#ecc3a5', 0, -312, 47); oval(g, '#ecc3a5', -74 + 40 * sal, -108 - 224 * sal, 15); oval(g, '#ecc3a5', 100 - 26 * (1 - up), -254 * up - 110 * (1 - up), 15); card(g, '#1d2b4a', -50, -372, 104, 40, 14); shape(g, '#10182b', [[34, -340], [80, -330], [34, -328]]); oval(g, '#111', 22, -314, 5); line(g, '#9c5a44', 5, [[10, -288], [22, -284], [34, -290]]); }, .8);
    if (t > T + 1.3) text(g, 'Ratt trengs ikke.', 60, 480, 80, '#c22a34', 'left', 580);
  },
  rail(g, t) {
    fill(g, '#f6d9a8'); oval(g, '#fbe9c8', 300, 520, 330, 330); fill(g, '#8fa07a', 0, 640, AD_W, 90); fill(g, '#6f6a62', 0, 652, AD_W, 40); for (let x = 12; x < AD_W; x += 62) fill(g, '#6b5240', x, 652, 34, 26); fill(g, '#aab4b8', 0, 643, AD_W, 10);
    // the train looks out from behind the house, sees us and backs away, and nearly does it again
    const C = 860, shake = t > 3.4 && t < 4 ? 5 * Math.sin(t * 34) : 0, out = 330 * ss(t, .9, 2.1) * (1 - ss(t, 5.9, 6.35)) + 95 * ss(t, 7, 7.3) * (1 - ss(t, 7.55, 7.8));
    at(g, C + 25 - out + shake, 640, 0, () => { g.fillStyle = '#c8202c'; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(4, -120, 74, -196); g.quadraticCurveTo(112, -232, 190, -234); g.lineTo(700, -234); g.lineTo(700, -12); g.lineTo(26, -12); g.quadraticCurveTo(0, -14, 0, -30); g.fill(); shape(g, '#15202b', [[52, -138], [98, -196], [170, -206], [170, -128]]); fill(g, '#15202b', 206, -206, 494, 78); fill(g, '#e9ecee', 14, -72, 690, 12); for (const x of [120, 210]) oval(g, '#23282b', x, -8, 20);
      // eyes in the windscreen, looking at the visitor and then away
      const look = t < 3.4 ? -6 : 0, shut = t > 4.6 && t < 4.75 || t > 5 && t < 5.12; for (const x of [106, 146]) { oval(g, '#fff', x, -164, 17, shut ? 2 : 20); if (!shut) oval(g, '#111', x + look, -161, 8); } oval(g, '#fff3b0', 24, -52, 12); });
    // the house, whose corner it never gets round
    fill(g, '#a5543c', C, 250, AD_W - C, 402); for (let y = 262, r = 0; y < 640; y += 26, r++) for (let x = C + (r % 2 ? 0 : -28); x < AD_W; x += 56) fill(g, r * 7 % 3 ? '#b05f46' : '#9b4c35', Math.max(C, x + 2), y, Math.min(52, x + 54 - C), 22); fill(g, '#5d2f22', C, 250, 12, 402); shape(g, '#3b4146', [[C - 36, 262], [C + 60, 196], [AD_W, 196], [AD_W, 262]]); for (const x of [C + 80, C + 270]) { fill(g, '#f3ead7', x, 330, 120, 160); fill(g, '#2f4147', x + 10, 340, 46, 140); fill(g, '#2f4147', x + 64, 340, 46, 140); }
    text(g, '168 år med midlertidig løsning.', AD_W / 2, 92, 92, '#17324d', 'center', 1240); if (t > 1.6) text(g, 'Rett rundt hjørnet!', 60, 250, 88, '#c8202c', 'left', 725);
  },
  screen(g, t) {
    fill(g, '#111417'); text(g, 'DENNE SKJERMEN', AD_W / 2, 135, 140, '#fff'); text(g, 'ER 96 KVADRATMETER', AD_W / 2, 280, 118, '#ff5c8a'); if (t > 2.2) text(g, 'og du så rett på den', AD_W / 2, 425, 86, '#fff', 'center', 1240, false); if (t > 4.4) { fill(g, '#ff5c8a', 0, 540, AD_W, 190); text(g, 'mens trikken din gikk.', AD_W / 2, 638, 104, '#111417'); }
  },
};
/** One ad as it looks t seconds in. */
export const drawAd = (g: G, ad: Ad, t: number) => { g.save(); g.beginPath(); g.rect(0, 0, AD_W, AD_H); g.clip(); DRAW[ad](g, t); g.restore(); };

export class AdScreen {
  readonly mesh: THREE.Mesh; private g: G; private map: THREE.CanvasTexture; private mat: THREE.MeshBasicMaterial; private time = 0; private drawn = ''; private mid: THREE.Vector3;
  /** The corners from lower left, counter-clockwise as seen from the street: x east, y north and height. */
  constructor(c: [P3, P3, P3, P3]) {
    const e = document.createElement('canvas'), s = lean ? .5 : .8; e.width = AD_W * s; e.height = AD_H * s; this.g = e.getContext('2d')!; this.g.scale(e.width / AD_W, e.height / AD_H); this.map = new THREE.CanvasTexture(e); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8;
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap(([x, n, h]) => [x, h, -n]), 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); o.setIndex([0, 1, 2, 0, 2, 3]); o.computeBoundingSphere(); this.mid = o.boundingSphere!.center.clone();
    this.mat = new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false }); this.mesh = new THREE.Mesh(o, this.mat); this.mesh.matrixAutoUpdate = false; this.at(0);
  }
  /** Jump to a moment, for checking it. */
  at(time: number) { this.time = time; this.draw(true); }
  /** Far away, or for a visitor who wants less motion, each ad stands still as it looks near its end. */
  private draw(live: boolean) {
    const o = showing(this.time), t = live ? Math.floor(o.t / STEP) * STEP : HOLD * .7, key = `${o.ad} ${t.toFixed(1)}`; if (key === this.drawn) return; this.drawn = key; const { g } = this;
    if (live && o.out) { const x = Math.round(AD_W * o.k); g.save(); g.translate(-x, 0); drawAd(g, o.out, HOLD); g.translate(AD_W, 0); drawAd(g, o.ad, t); g.restore(); } else drawAd(g, o.ad, t); this.map.needsUpdate = true;
  }
  /** Lit by itself, so it skips the exposure of the picture as a whole; a little dimmer at night. */
  update(night: number, dt: number, cam: THREE.Vector3, reduced: boolean) { this.mat.color.setScalar(.92 - .14 * night); if (!(dt > 0)) return; this.time += dt; const d = cam.distanceTo(this.mid); if (d < 900) this.draw(d < NEAR && !reduced); }
}
