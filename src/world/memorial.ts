import * as THREE from 'three'; import { frame, type P2, type P3 } from './kit'; import { LIFT } from './roads'; import { col, Mesher } from './ribbon'; import type { Ground } from './terrain';
/** Flowers and candles laid along the inner edge of the pavement in front of Torvgata 2 (OSM building 1041651504). */
const A: P2 = [68.9, 261.7], B: P2 = [80.6, 267.1], F = frame(A, [B[0] - A[0], B[1] - A[1]]);   // u along the front, v into the building, so the pavement has v < 0: it runs from about -1.9 to -3.8, with grass inside it
const MID = 6.4, EDGE = -2.05, PAVED = .1, BLOOMS = ['#ebe7dd', '#d9b3b6', '#ebe7dd', '#9c4650', '#ddcfa0'], PAPER = ['#dedacf', '#c9b896', '#cdd2c6'];
/** The pavement is drawn pulled towards the camera, so what lies on it has to be pulled a little further. */
const raised = <T extends THREE.Material>(m: T) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', LIFT('.42')); }; return m; };
export class Memorial {
  group = new THREE.Group(); private glow: THREE.PointsMaterial;
  constructor(G: Ground) {
    const K = new Mesher(), pt = (p: P3) => ({ x: p[0], y: p[2], z: -p[1] }), tube = (a: P3, b: P3, r: number, c: string, r2 = r) => K.tube(pt(a), pt(b), r, col(c), r2);
    let r = 41; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, at = (u: number, v: number, h = 0) => { const p = F(u, v, 0); return F(u, v, G.h(p[0], -p[1]) + PAVED + h); };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), C = new THREE.Color(), blooms: [THREE.Vector3, number, string][] = [], flames: THREE.Vector3[] = [];
    // bouquets in paper, lying on the paving
    const bouquet = (u: number, v: number, du: number, dv: number, rise: number, i: number) => {
      const L = .42, foot = at(u, v, .05), top = at(u + du * L, v + dv * L, .09 + rise), mix = (t: number) => foot.map((c, k) => c + (top[k] - c) * t) as typeof foot;
      tube(foot, mix(.3), .022, '#4d7040', .03); tube(mix(.22), top, .03, PAPER[i % PAPER.length], .12); tube(mix(.8), mix(1.06), .1, '#55793f', .085);
      const c = BLOOMS[i % BLOOMS.length], n = 9 + Math.floor(rnd() * 4), e = mix(1.12); for (let k = 0; k < n; k++) { const a = k * 2.4, d = .115 * Math.sqrt(k / n); blooms.push([new THREE.Vector3(e[0] + Math.cos(a) * d, e[2] + (rnd() - .3) * .07, -e[1] + Math.sin(a) * d), .032 + rnd() * .018, rnd() < .8 ? c : '#f4f1ea']); }
    };
    for (const [i, [du, dv, a]] of [[-.5, -.42, .25], [-.08, -.46, -.1], [.36, -.4, .2], [-.2, -.86, -.45], [.22, -.84, .5]].entries()) bouquet(MID + du, EDGE + dv, Math.sin(a), Math.cos(a), .05, i);
    // a few grave candles and tealight glasses in front and at the ends
    for (const [i, [du, dv]] of ([[-.8, -.1], [-.72, -.4], [-.5, -.8], [.02, -.98], [.6, -.72], [.74, -.2]] as P2[]).entries()) {
      const u = MID + du, v = EDGE + dv, tall = i % 3 !== 1, h = tall ? .17 : .08, w = tall ? .042 : .035;
      tube(at(u, v, -.01), at(u, v, h), w, tall ? (i % 2 ? '#7d2a30' : '#e2dccd') : '#c9d2d4', w * .92); tube(at(u, v, h - .012), at(u, v, h), .001, '#f6efdc', w * .9); const p = at(u, v, h + .025); flames.push(new THREE.Vector3(p[0], p[2], -p[1]));
    }
    const heads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), raised(new THREE.MeshLambertMaterial()), blooms.length); blooms.forEach(([p, s, c], i) => { heads.setMatrixAt(i, M.compose(p, Q, S.set(s, s * .75, s))); heads.setColorAt(i, C.set(c)); }); heads.castShadow = heads.receiveShadow = true;
    const fire = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), raised(new THREE.MeshBasicMaterial({ color: '#ffd486' })), flames.length); flames.forEach((p, i) => fire.setMatrixAt(i, M.compose(p, Q, S.set(.011, .028, .011))));
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,140,.9)'); q.addColorStop(.25, 'rgba(255,170,80,.35)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    this.glow = raised(new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(flames), this.glow); halo.renderOrder = 6; const body = new THREE.Mesh(K.geometry(), raised(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); body.castShadow = body.receiveShadow = true; this.group.add(body, heads, fire, halo);
  }
  update(night: number) { this.glow.opacity = .05 + .4 * night; }
}
