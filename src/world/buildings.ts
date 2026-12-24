import * as THREE from 'three';
import type { RawBuilding } from '../data'; import { baked } from './still';
const hex = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b].map(v => Math.round(Math.sqrt(v) * 255)); };   // stored as square root, unpacked in the shader
const WALL = ['#e9e4d8', '#ece9e1', '#dcd6c6', '#c9b98f', '#d8c592', '#8f3f34', '#7c3a30', '#a8a59b', '#8d9690', '#6d6257', '#b7a88c', '#e4ddcb', '#59524c', '#9aa8ad'].map(hex);
const TOWN = ['#cfc5b2', '#b98a6c', '#a9654e', '#d9cfb8', '#c2b08a', '#e2dccd', '#94655a', '#b9b3a6'].map(hex), BIG = ['#c4c6c4', '#aeb3b5', '#d5d3cb', '#92989b', '#b5a893', '#8b7d70'].map(hex), PUB = ['#b77f62', '#c9beab', '#ddd6c8', '#a8694f'].map(hex);
const ROOF = ['#4a4746', '#5a4a42', '#6e4a3d', '#3e4044', '#7d5444', '#56524e'].map(hex), FLAT = ['#77787a', '#6a6b6d', '#8a8a88', '#5f6163'].map(hex);
type P = [number, number];
class Out {
  pos: number[] = []; nor: number[] = []; col: number[] = []; w: number[] = []; ix: number[] = []; n = 0;
  v(x: number, y: number, z: number, n: number[], c: number[], u: number, h: number, top: number, kind: number) { this.pos.push(x, y, z); this.nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.col.push(c[0], c[1], c[2], c[3] ?? 0); this.w.push(u, h, top, kind); return this.n++; }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.nor), 4, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.col), 4, true)); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(this.w), 4)); g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.ix), 1) : new THREE.BufferAttribute(new Uint16Array(this.ix), 1)); g.computeBoundingSphere(); return g;
  }
}
/** Wall kinds in aW.w: 0 roof, 1 house, 2 shop or office, 3 industrial hall, 4 blank, 5 church glass */
function add(o: Out, b: RawBuilding) {
  const [id, cls, roof, gz, lz, ez, rz, an, cx, cy, rings] = b, g0 = gz / 20, lo = lz / 20, h0 = g0 + ez / 20, h1 = g0 + rz / 20, rnd = (k: number) => { const s = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  const church = id === 206371586, pal = cls === 1 ? WALL : cls === 2 ? BIG : cls === 3 ? (rnd(7) < .7 ? TOWN : BIG) : cls === 4 || cls === 7 ? PUB : cls === 5 ? [WALL[1]] : cls === 6 ? TOWN : WALL;
  const seed = Math.floor(rnd(3) * 255), wc = [...(id === 707085318 ? hex('#a96a5a') : id === 188693685 ? hex('#c8b48c') : church ? hex('#e8e2d4') : pal[Math.floor(rnd(1) * pal.length)]), seed], rp = church ? [hex('#7d7a74')] : roof ? ROOF : FLAT, rc = [...rp[Math.floor(rnd(2) * rp.length)], seed];
  const kind = church ? 5 : cls === 1 ? 4 : cls === 2 ? 3 : cls === 3 ? 2 : cls === 5 ? 4 : 1, dx = Math.cos(an / 1000), dy = Math.sin(an / 1000), X = cx / 10, Y = cy / 10, R = rings.map(r => { const p: P[] = []; for (let i = 0; i < r.length; i += 2) p.push([r[i] / 10, r[i + 1] / 10]); return p; });
  const side = (p: P) => -(p[0] - X) * dy + (p[1] - Y) * dx; let half = 0; for (const p of R[0]) half = Math.max(half, Math.abs(side(p)));
  const slope = roof ? Math.max(.05, (h1 - h0) / Math.max(half, .5)) : 0, along = (p: P) => (p[0] - X) * dx + (p[1] - Y) * dy;
  let A0 = 1e9, A1 = -1e9, E0 = 1e9, E1 = -1e9; if (church) for (const p of R[0]) { E0 = Math.min(E0, p[0]); E1 = Math.max(E1, p[0]); }
  if (cls === 5) for (const p of R[0]) { A0 = Math.min(A0, along(p)); A1 = Math.max(A1, along(p)); }
  const top = (p: P) => church ? g0 + 7 + 11 * ((p[0] - E0) / (E1 - E0)) : roof ? h1 - Math.abs(side(p)) * slope : h0 + (cls === 2 || cls === 3 ? .5 : .15);
  // walls, with an extra point where the ridge crosses so that gables get their peak
  R.forEach((r, ri) => {
    let area = 0; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; area += a[0] * c[1] - c[0] * a[1]; } const ccw = area > 0 !== ri > 0, q = ccw ? r : [...r].reverse(); let run = 0;
    for (let i = 0; i < q.length; i++) {
      const a = q[i], c = q[(i + 1) % q.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .05) continue; const n = [(c[1] - a[1]) / L, 0, (c[0] - a[0]) / L], pts: P[] = [a], sa = side(a), sc = side(c); if (roof && sa * sc < 0) { const t = sa / (sa - sc); pts.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } pts.push(c);
      let u = 0; const s0 = o.n; pts.forEach((p, k) => { if (k) u += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); const t = top(p), uu = (u - L / 2), ref = Math.min(h0, t); o.v(p[0], lo, -p[1], n, wc, uu + Math.floor(run) * 40, lo - g0, ref - g0, L < 2.2 ? 4 : kind); o.v(p[0], t, -p[1], n, wc, uu + Math.floor(run) * 40, t - g0, ref - g0, L < 2.2 ? 4 : kind); if (k) o.ix.push(s0 + k * 2 - 2, s0 + k * 2, s0 + k * 2 - 1, s0 + k * 2 - 1, s0 + k * 2, s0 + k * 2 + 1); }); run++;
    }
  });
  // roof: cut along the ridge, each half is a plane; a small overhang makes houses read as houses
  const over = roof && cls !== 1 ? .45 : roof ? .25 : 0;
  const halves: P[][] = !roof || R.length > 1 ? [R[0]] : [1, -1].map(sg => { const out: P[] = []; const r = R[0]; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], sa = side(a) * sg, sc = side(c) * sg; if (sa >= 0) out.push(a); if (sa * sc < 0) { const t = sa / (sa - sc); out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } } return out; }).filter(p => p.length > 2);
  halves.forEach((poly, hi) => {
    const sg = roof && R.length === 1 ? (halves.length > 1 ? (hi ? -1 : 1) : Math.sign(poly.reduce((s, p) => s + side(p), 0)) || 1) : 0, m = Math.hypot(slope, 1);
    // away from the ridge the surface falls: normal leans outwards
    let n = sg ? [-dy * sg * slope / m, 1 / m, -dx * sg * slope / m] : [0, 1, 0]; if (church) { const k = 11 / (E1 - E0), l = Math.hypot(k, 1); n = [-k / l, 1 / l, 0]; }
    const tri = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), sg ? [] : R.slice(1).map(h => h.map(p => new THREE.Vector2(p[0], p[1])))), all = sg ? poly : R.flat(), s0 = o.n; const c = [all.reduce((s, p) => s + p[0], 0) / all.length, all.reduce((s, p) => s + p[1], 0) / all.length];
    for (const p of all) { let q = p; if (over && sg) { const sd = side(p), al = along(p), ac = along(c as P), e: P = [0, 0]; if (Math.abs(sd) > half * .55) { e[0] -= dy * sg * over; e[1] += dx * sg * over; } const s = Math.sign(al - ac); e[0] += dx * s * over * .8; e[1] += dy * s * over * .8; q = [p[0] + e[0], p[1] + e[1]]; } o.v(q[0], top(q) + (sg ? .06 : -.0), -q[1], n, rc, 0, 0, 0, 0); }
    for (const t of tri) { const [a, b2, d] = t.map(i => all[i]); const cr = (b2[0] - a[0]) * (d[1] - a[1]) - (b2[1] - a[1]) * (d[0] - a[0]); if (cr > 0) o.ix.push(s0 + t[0], s0 + t[1], s0 + t[2]); else o.ix.push(s0 + t[0], s0 + t[2], s0 + t[1]); }
  });
  const box = (x: number, y: number, w: number, d: number, z0: number, z1: number, c: number[]) => {
    const cs: P[] = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b2]) => [x + (a * dx - b2 * dy) / 2, y + (a * dy + b2 * dx) / 2]); for (let i = 0; i < 4; i++) { const a = cs[i], e = cs[(i + 1) % 4], L = Math.hypot(e[0] - a[0], e[1] - a[1]), n = [(e[1] - a[1]) / L, 0, (e[0] - a[0]) / L], s = o.n; o.v(a[0], z0, -a[1], n, c, 0, 0, 0, 4); o.v(e[0], z0, -e[1], n, c, 0, 0, 0, 4); o.v(e[0], z1, -e[1], n, c, 0, 0, 0, 4); o.v(a[0], z1, -a[1], n, c, 0, 0, 0, 4); o.ix.push(s, s + 1, s + 2, s, s + 2, s + 3); }
    const s = o.n; for (const p of cs) o.v(p[0], z1, -p[1], [0, 1, 0], c, 0, 0, 0, 0); o.ix.push(s, s + 1, s + 2, s, s + 2, s + 3); return cs;
  };
  if (roof && cls === 0 && rnd(5) < .75) box(X + dx * half * .4, Y + dy * half * .4, .75, .75, h1 - .6, h1 + .9, [...hex('#7b5d50'), seed]);          // chimney
  if ((cls === 2 || cls === 3 || cls === 4) && !roof && half > 7) for (let k = 0; k < 3; k++) if (rnd(20 + k) < .7) { const s = half * .5 * (rnd(30 + k) - .5) * 1.4, t = half * (rnd(40 + k) - .5) * 1.2; box(X + dx * t - dy * s, Y + dy * t + dx * s, 2 + 3 * rnd(50 + k), 1.8 + 2 * rnd(60 + k), h0 - .1, h0 + 1 + 1.4 * rnd(70 + k), [...hex('#8b8f91'), seed]); } // plant on flat roofs
  if (cls === 5 && !church && roof) { // older churches: tower with spire over the west end
    const w = Math.min(6, half * 1.3), a = A0 + w * .6, x = X + dx * a, y = Y + dy * a, z = h1 + 5, cs = box(x, y, w, w, lo, z, wc), s = o.n; for (let i = 0; i < 4; i++) { const p = cs[i], q = cs[(i + 1) % 4], n = [(q[1] - p[1]) / w, .4, (q[0] - p[0]) / w]; const k = o.n; o.v(p[0], z, -p[1], n, rc, 0, 0, 0, 0); o.v(q[0], z, -q[1], n, rc, 0, 0, 0, 0); o.v(x, z + w * 2.1, -y, n, rc, 0, 0, 0, 0); o.ix.push(k, k + 1, k + 2); } void s;
  }
}
export class Buildings {
  group = baked(new THREE.Group()); uniforms = { uNight: { value: 0 }, uHour: { value: 12 } }; material: THREE.MeshLambertMaterial; done = false; private todo: [string, RawBuilding[]][] = [];
  constructor(private tile = 512) {
    const m = this.material = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; attribute vec4 aW; varying vec4 vC; varying vec4 vF; varying vec3 vW; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aCol; vF=aW; vW=position; vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vC; varying vec4 vF; varying vec3 vW; varying vec3 vNw; uniform float uNight,uHour; float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
        float bx(vec2 p,vec2 c,vec2 r,vec2 f){ vec2 d=abs(p-c)-r; vec2 a=1.-smoothstep(-f,f,d); return a.x*a.y; }`).replace('#include <map_fragment>', `vec3 base=vC.rgb*vC.rgb; float kind=floor(vF.w+.5); float seed=vC.a*255.; vec3 glow=vec3(0.); float gloss=0.;
        if(kind<.5){ float d=length(cameraPosition-vW); base*=.92+.16*hs(floor(vW.xz*vec2(1.6))+seed)*smoothstep(160.,30.,d); }
        else if(kind<3.5||kind>4.5){ float house=step(kind,1.5), shop=step(1.5,kind)*step(kind,2.5), hall=step(2.5,kind)*step(kind,3.5), ch=step(4.5,kind);
          float cw=house>0.?2.7:shop>0.?2.5:ch>0.?1.6:5.; float fh=hall>0.?4.6:ch>0.?30.:shop>0.?3.3:2.85; vec2 p=vec2(vF.x,vF.y-.35); vec2 f=max(fwidth(p),vec2(.004)); vec2 id=vec2(floor(p.x/cw+.5),floor(p.y/fh)); vec2 q=vec2(p.x-id.x*cw,p.y-id.y*fh);
          float top=vF.z-.35; float ok=step((id.y+.80)*fh,top+.9)*step(0.,p.y); if(ch>0.) ok=1.; float r=hs(id+seed); vec2 c=vec2(0.,fh*.55), hw=house>0.?vec2(.52,.62):shop>0.?vec2(.85,.75):vec2(1.7,.6);
          if(shop>0.&&id.y<.5){ c.y=1.5; hw=vec2(1.12,1.25); r=1.; } if(ch>0.){ c=vec2(0.,0.); hw=vec2(.34,30.); ok=step(mod(id.x,5.),2.); }
          if(house>0.){ ok*=step(.13,r); } if(hall>0.) ok*=step(.45,hs(vec2(id.y,seed)))*step(.5,id.y+step(8.,top)*.0+.0);
          float fade=1.-smoothstep(.5,1.6,max(f.x,f.y)); float win=bx(q,c,hw,f)*ok, frame=bx(q,c,hw+vec2(.11),f)*ok; float mull=house>0.?(1.-smoothstep(.02,.02+f.x,abs(q.x-c.x)-.02))*win:0.;
          float board=(house>0.&&seed>70.)?(.965+.035*step(.12,fract(vF.x*5.5)))*mix(1.,1.,fade):1.; base*=mix(1.,board,smoothstep(.12,.03,f.x)); base=mix(base,base*.55+.02,smoothstep(.45,.25,vF.y)*step(-.5,vF.y)*.7);
          float lit=step(hs(id*3.1+seed*1.7),uNight*(house>0.?.62:.42)*(uHour>1.&&uHour<5.5?.12:1.)); vec3 gl=mix(vec3(.07,.09,.11),vec3(.16,.2,.23),hs(id+seed+4.)); 
          vec3 warm=mix(vec3(1.,.72,.38),vec3(1.,.86,.62),hs(id+9.+seed)); vec3 fr=dot(base,vec3(.33))>.62&&house>0.?base*.72:vec3(.80,.79,.76); if(shop>0.||hall>0.||ch>0.) fr=base*.5; 
          vec3 near=mix(mix(base,fr,frame),gl,win*(1.-mull*.9)); vec3 far=mix(base,mix(base,gl,.32),ok); base=mix(far,near,fade); glow=warm*lit*ok*mix(.26,win,fade)*uNight*.85; gloss=win*fade; }
        diffuseColor.rgb=base;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=glow; if(gloss>0.){ vec3 v=normalize(vW-cameraPosition), r=reflect(v,normalize(vNw)); float fr=.12+.7*pow(1.-abs(dot(v,normalize(vNw))),4.); totalEmissiveRadiance+=gloss*fr*mix(vec3(.36,.42,.46),vec3(.62,.74,.82),clamp(r.y*2.,0.,1.))*(1.-uNight)*.75; }`);
    };
  }
  start(list: RawBuilding[], cam: THREE.Vector3) {
    const t = new Map<string, RawBuilding[]>(); for (const b of list) { const k = `${Math.floor(b[8] / 10 / this.tile)},${Math.floor(b[9] / 10 / this.tile)}`; if (!t.has(k)) t.set(k, []); t.get(k)!.push(b); }
    const d = (k: string) => { const [a, b] = k.split(',').map(Number); return Math.hypot((a + .5) * this.tile - cam.x, (b + .5) * this.tile + cam.z); }; this.todo = [...t].sort((a, b) => d(b[0]) - d(a[0]));
  }
  /** Build a few tiles per frame, nearest first. */
  work(ms: number) {
    const t = performance.now(); while (this.todo.length && performance.now() - t < ms) { const [, l] = this.todo.pop()!, o = new Out(); for (const b of l) add(o, b); const m = new THREE.Mesh(o.geometry(), this.material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
    this.done = !this.todo.length; return this.done;
  }
  update(cam: THREE.Vector3, shadowR: number) { for (const m of this.group.children as THREE.Mesh[]) { const s = m.geometry.boundingSphere!; m.castShadow = s.center.distanceTo(cam) - s.radius < shadowR * 2 + 400; m.visible = s.center.distanceTo(cam) - s.radius < 9000; } }
}
