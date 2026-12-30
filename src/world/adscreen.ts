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
/** A hen facing right, feet at y = 0. peck: 0 to 1. */
const hen = (g: G, peck: number) => {
  for (const x of [-12, 20]) line(g, '#e08a1e', 8, [[x, -50], [x, 0], [x + 22, 0]]); shape(g, '#e9e1d2', [[-70, -90], [-140, -190], [-92, -180], [-70, -205], [-30, -120]]); oval(g, '#fbf7ee', 0, -100, 92, 66); oval(g, '#e9e1d2', -16, -98, 50, 34, .25);
  at(g, 48, -122, peck * .9, () => { shape(g, '#fbf7ee', [[-28, 20], [8, -92], [52, -88], [40, 30]]); oval(g, '#fbf7ee', 30, -92, 30); for (let i = 0; i < 3; i++) oval(g, '#d3302a', 14 + i * 16, -124 - (i === 1 ? 6 : 0), 12); shape(g, '#f0a020', [[56, -100], [88, -88], [56, -80]]); oval(g, '#d3302a', 54, -66, 8, 14); oval(g, '#111', 38, -98, 5); });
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
  hen(g, t) {
    fill(g, '#bfe6f2'); fill(g, '#6d7a72', 860, 0, 460, AD_H); fill(g, '#eefaff', 915, 60, 350, 600); for (let i = 0; i < 30; i++) { const y = (i * 97 + t * 420) % 640; fill(g, i % 2 ? '#a9dcee' : '#cfeef8', 925 + (i * 53) % 325, 60 + y * .92, 9, 62); } fill(g, '#3a9cc0', 0, 640, AD_W, 90); for (let i = 0; i < 9; i++) oval(g, '#fff', 910 + i * 45, 648 + 7 * Math.sin(t * 6 + i * 2), 36, 22);
    shape(g, '#7f8d84', [[560, 730], [590, 610], [850, 596], [880, 730]]); at(g, 700, 606, 0, () => hen(g, ss(Math.sin(t * 2.2), .5, .9)));
    text(g, 'HØNEFOSS', 60, 120, 160, '#17324d', 'left', 780); text(g, 'Foss: 1', 64, 300, 88, '#17324d', 'left'); text(g, `Høner: ${t < 4 ? 0 : 1}`, 64, 405, 88, t < 4 ? '#17324d' : '#c22a34', 'left'); text(g, t < 4 ? 'Vi leter fortsatt.' : 'Endelig!', 64, 520, 64, '#17324d', 'left', 480, false);
  },
  helmet(g, t) {
    fill(g, '#7c1f2b'); for (let i = 0; i < 12; i++) shape(g, '#8b2935', [[960, 420], [960 + 1400 * Math.cos(i * TAU / 12), 420 + 1400 * Math.sin(i * TAU / 12)], [960 + 1400 * Math.cos((i + .5) * TAU / 12), 420 + 1400 * Math.sin((i + .5) * TAU / 12)]]);
    // the horns come loose, for Vikings had none
    const fall = Math.max(0, t - 4.2); for (const s of [-1, 1]) at(g, 965 + s * (205 + 60 * fall), 330 + (s < 0 ? 1 : 1.15) * 620 * fall * fall, s * fall * 1.6 + (t > 3.4 && !fall ? .09 * Math.sin(t * 40) : 0), () => { g.fillStyle = '#f0e6cf'; g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(105, 25, 104, -150); g.quadraticCurveTo(50, -42, 0, -38); g.fill(); }, s);
    g.fillStyle = '#aeb7bf'; g.beginPath(); g.moveTo(745, 440); g.bezierCurveTo(745, 90, 1185, 90, 1185, 440); g.fill(); g.fillStyle = '#ccd4da'; g.beginPath(); g.moveTo(800, 400); g.bezierCurveTo(810, 200, 890, 180, 930, 180); g.bezierCurveTo(870, 240, 850, 320, 850, 400); g.fill(); shape(g, '#7f8a93', [[948, 178], [982, 178], [990, 440], [940, 440]]); card(g, '#7f8a93', 730, 410, 470, 44, 12); for (let i = 0; i < 9; i++) oval(g, '#dfe5e9', 762 + i * 51, 432, 8);
    for (const s of [-1, 1]) { g.strokeStyle = '#7f8a93'; g.lineWidth = 26; g.beginPath(); g.ellipse(965 + s * 88, 498, 66, 48, 0, 0, TAU); g.stroke(); } shape(g, '#7f8a93', [[945, 440], [985, 440], [978, 590], [952, 590]]);
    text(g, 'HJELM TIL SALGS', 60, 110, 128, '#fff', 'left', 1200); text(g, 'Str. 16 meter.', 64, 290, 78, '#ffd98a', 'left', 600); text(g, 'Passer de fleste.', 64, 385, 70, '#fff', 'left', 600, false); if (t > 4.6) text(g, 'Horn følger ikke med.', 64, 640, 70, '#ffd98a', 'left', 760);
  },
  bed(g, t) {
    fill(g, '#dfe9ee'); const drift = (x: number, y: number, s: number) => { for (const [a, b, r] of [[0, 0, 46], [52, -20, 58], [112, 0, 44]]) oval(g, '#fff', x + a * s, y + b * s, r * s, r * s * .72); }; for (let i = 0; i < 4; i++) drift((i * 430 + t * -90 + 1720 * 2) % 1720 - 200, 270 + (i * 97) % 260, 1 + (i % 2) * .5);
    fill(g, '#c22a34', 0, 0, AD_W, 190); text(g, 'SAVNET: SYKEHUSSENG', AD_W / 2, 100, 128, '#fff');
    at(g, 850 + 40 * Math.sin(t * 1.1), 430 + 34 * Math.sin(t * 2.1), -.16 + .1 * Math.sin(t * 1.7), () => { line(g, '#8d979f', 14, [[-210, -110], [-210, 70]]); line(g, '#8d979f', 14, [[210, -60], [210, 70]]); card(g, '#8d979f', -215, 20, 430, 20, 8); card(g, '#fff', -200, -26, 400, 50, 16); card(g, '#5fa8c9', -70, -46, 275, 66, 18); card(g, '#fff', -196, -58, 104, 40, 18); for (const x of [-196, 196]) oval(g, '#2a2f32', x, 84, 18); for (let i = 0; i < 3; i++) line(g, '#9fb4bf', 9, [[262 + i * 14, -60 + i * 50], [350 + i * 14, -60 + i * 50]]); });
    text(g, 'Sist sett i lufta', 60, 330, 66, '#17324d', 'left', 520); text(g, 'over Ringerike', 60, 405, 66, '#17324d', 'left', 520); text(g, 'sykehus.', 60, 480, 66, '#17324d', 'left', 520); fill(g, '#17324d', 0, 628, AD_W, 102); text(g, 'Finnerlønn: én natts god søvn', AD_W / 2, 680, 66, '#ffe37e');
  },
  rail(g, t) {
    fill(g, '#14213d'); for (let i = 0; i < 40; i++) oval(g, '#8fa3cf', (i * 211) % AD_W, 20 + (i * 83) % 330, 2.5); text(g, 'TOGET TIL OSLO', AD_W / 2, 110, 150, '#fff'); text(g, t < 4.4 ? 'Snart framme!*' : '* «Snart» er ikke et klokkeslett.', AD_W / 2, 245, t < 4.4 ? 96 : 72, '#ffd23f');
    fill(g, '#0c1426', 0, 622, AD_W, 108); for (let x = 20; x < AD_W; x += 74) fill(g, '#6b5240', x, 626, 46, 16); fill(g, '#aab4b8', 0, 614, AD_W, 9);
    // a snail in a conductor's cap
    const x = 420 + 34 * t, w = 9 * Math.sin(t * 3.5); at(g, x, 612, 0, () => { g.fillStyle = '#d9b27c'; g.beginPath(); g.moveTo(-190 - w, 0); g.quadraticCurveTo(-60, -60, 90, -50); g.quadraticCurveTo(120, -170, 176, -176); g.quadraticCurveTo(236, -170, 224, -110); g.quadraticCurveTo(200, -10, 150 + w, 0); g.fill(); for (const u of [168, 204]) { line(g, '#d9b27c', 11, [[u, -165], [u + 26, -232]]); oval(g, '#fff', u + 28, -238, 15); oval(g, '#111', u + 33, -238, 6); } oval(g, '#c8472f', -20, -132, 118, 112); g.strokeStyle = '#8f2c1d'; g.lineWidth = 13; g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU * 2.3, r = 8 + i * 1.12; g.lineTo(-20 + r * Math.cos(a), -132 + r * Math.sin(a)); } g.stroke(); card(g, '#1d2b4a', 128, -204, 74, 34, 8); fill(g, '#d3302a', 128, -180, 74, 9); shape(g, '#10182b', [[196, -174], [226, -168], [196, -166]]); line(g, '#e6cf9f', 8, [[196, -122], [208, -112], [221, -118]]); });
  },
  screen(g, t) {
    fill(g, '#111417'); text(g, 'DENNE SKJERMEN', AD_W / 2, 135, 140, '#fff'); text(g, 'ER 96 KVADRATMETER', AD_W / 2, 280, 118, '#ff5c8a'); if (t > 2.2) text(g, 'og du så rett på den', AD_W / 2, 425, 86, '#fff', 'center', 1240, false); if (t > 4.4) { fill(g, '#ff5c8a', 0, 540, AD_W, 190); text(g, 'mens trikken din gikk.', AD_W / 2, 638, 104, '#111417'); }
  },
  alles(g, t) {
    const q = g.createLinearGradient(0, 0, AD_W, AD_H); q.addColorStop(0, '#125a78'); q.addColorStop(.55, '#2397b0'); q.addColorStop(1, '#5cc0c4'); g.fillStyle = q; g.fillRect(0, 0, AD_W, AD_H);
    // stage light and an audience
    for (let i = 0; i < 5; i++) { const s = 60 * Math.sin(t * 1.3 + i * 1.9); shape(g, ['rgba(255,226,150,.3)', 'rgba(255,150,120,.26)', 'rgba(190,240,255,.28)'][i % 3], [[180 + i * 240, 0], [60 + i * 250 + s, 580], [240 + i * 250 + s, 580]]); }
    text(g, 'ALLES', AD_W / 2, 190, 230, '#fff'); text(g, 'Også din.', AD_W / 2, 375, 100, '#ffe37e'); text(g, '(Ja, din også, du bakerst.)', AD_W / 2, 480, 56, '#fff', 'center', 1200, false);
    for (let i = 0; i < 26; i++) { const x = 25 + i * 51, h = 60 + (i * 37) % 48 + 12 * Math.abs(Math.sin(t * 4 + i * 1.3)); oval(g, '#0b2a38', x, AD_H - h, 24); fill(g, '#0b2a38', x - 28, AD_H - h + 18, 56, h); if (i === 13) line(g, '#0b2a38', 13, [[x + 20, AD_H - h + 26], [x + 34, AD_H - h - 62 + 10 * Math.sin(t * 8)]]); }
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
