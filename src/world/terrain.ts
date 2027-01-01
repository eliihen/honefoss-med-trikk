import * as THREE from 'three';
import { Meta, url } from '../data'; import { baked } from './still'; import { cut, uHaze, uSouth } from './cut'; import { pack, type Packed, unpack } from '../load/pack'; import { drop, picture } from '../load/picture'; import { lean, once } from '../load/lean';
/** Heights on the baked grid, shared by everything that stands on the ground. y = height, z = -north. */
/** The detailed centre: 1 m heights of ground and water, and how white the water is. */
export class Patch {
  w: number; n: number; x0: number; z0: number; y: Float32Array; wy: Float32Array; foam: Uint8Array;
  constructor(b: ArrayBuffer) {
    const [w, n, x0, y1] = new Int32Array(b, 0, 4); this.w = w; this.n = n; this.x0 = x0; this.z0 = -y1; const un = (o: number) => { const d = new Int16Array(b, o, w * n), f = new Float32Array(w * n); let a = 0; for (let r = 0; r < n; r++) { a += d[r * w]; let v = a; f[r * w] = v / 100; for (let c = 1; c < w; c++) { v += d[r * w + c]; f[r * w + c] = v / 100; } } return f; };
    this.y = un(16); this.wy = un(16 + w * n * 2); this.foam = new Uint8Array(b, 16 + w * n * 4, w * n);
  }
  has(x: number, z: number) { return x >= this.x0 && x <= this.x0 + this.w - 1 && z >= this.z0 && z <= this.z0 + this.n - 1; }
  at(a: Float32Array, x: number, z: number) { const u = Math.min(this.w - 1.001, Math.max(0, x - this.x0)), v = Math.min(this.n - 1.001, Math.max(0, z - this.z0)), c = Math.floor(u), r = Math.floor(v), p = u - c, q = v - r, k = r * this.w + c, nw = a[k], ne = a[k + 1], sw = a[k + this.w], se = a[k + this.w + 1]; return p + q < 1 ? nw + (ne - nw) * p + (sw - nw) * q : se + (sw - se) * (1 - p) + (ne - se) * (1 - q); }
  level(x: number, z: number) { const c = Math.round(x - this.x0), r = Math.round(z - this.z0), v = this.wy[r * this.w + c]; return v > 1 ? v : null; }
  /** Fill the ground up to `top` inside a polygon of [east, north] points, where the scan saw an open drop; higher ground is kept. */
  fill(p: [number, number][], top: (e: number, n: number) => number) {
    const es = p.map(q => q[0]), ns = p.map(q => q[1]);
    for (let n = Math.ceil(Math.min(...ns)); n <= Math.max(...ns); n++) for (let e = Math.ceil(Math.min(...es)); e <= Math.max(...es); e++) {
      let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && e < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
      const k = Math.round(-n - this.z0) * this.w + Math.round(e - this.x0); if (hit) this.y[k] = Math.max(this.y[k], top(e, n));
    }
  }
  /** The other way round: cut the ground down to `top` inside a polygon, where the scan has a soft slope instead of a wall; lower ground is kept. */
  dig(p: [number, number][], top: (e: number, n: number) => number) {
    const es = p.map(q => q[0]), ns = p.map(q => q[1]);
    for (let n = Math.ceil(Math.min(...ns)); n <= Math.max(...ns); n++) for (let e = Math.ceil(Math.min(...es)); e <= Math.max(...es); e++) {
      let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && e < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
      const k = Math.round(-n - this.z0) * this.w + Math.round(e - this.x0); if (hit) this.y[k] = Math.min(this.y[k], top(e, n));
    }
  }
  box() { return new THREE.Vector4(this.x0, this.z0, this.x0 + this.w - 1, this.z0 + this.n - 1); }
}
export class Ground {
  patch: Patch | null = null;
  tiles: Float32Array[] = []; res: number[] = [];
  constructor(public m: Meta, buf: ArrayBuffer) {
    const d = new Int16Array(buf); let o = 0;
    for (let t = 0; t < m.nt * (m.ny ?? m.nt); t++) {
      const res = m.fine[t] ? 4 : 16, n = m.tile / res + 1, z = new Float32Array(n * n); let first = 0;
      for (let r = 0; r < n; r++) { first = r ? first + d[o] : d[o]; let v = first; z[r * n] = v / 20; for (let c = 1; c < n; c++) { v += d[o + c]; z[r * n + c] = v / 20; } o += n; }
      this.tiles.push(z); this.res.push(res);
    }
  }
  /** Lowers the ground within r of a point [east, north] to what `top` says there; null leaves it alone. Only before the terrain is drawn. */
  carve(e: number, n: number, r: number, top: (e: number, n: number) => number | null) { const m = this.m; this.tiles.forEach((a, t) => { const res = this.res[t], k = m.tile / res + 1, x0 = m.x0 + (t % m.nt) * m.tile, y1 = m.y0 + (Math.floor(t / m.nt) + 1) * m.tile; if (e + r < x0 || e - r > x0 + m.tile || n - r > y1 || n + r < y1 - m.tile) return; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const x = x0 + j * res, y = y1 - i * res; if (Math.hypot(x - e, y - n) > r) continue; const h = top(x, y); if (h !== null) a[i * k + j] = Math.min(a[i * k + j], h); } }); }
  /** Exact height of the drawn surface (same triangle split as the mesh). coarse: of the tiles, also where the detailed centre covers them. */
  h(x: number, z: number, coarse = false) {
    if (!coarse && this.patch?.has(x, z)) return this.patch.at(this.patch.y, x, z); const m = this.m, fx = x - m.x0, fy = -z - m.y0; const i = Math.max(0, Math.min(m.nt - 1, Math.floor(fx / m.tile))), j = Math.max(0, Math.min((m.ny ?? m.nt) - 1, Math.floor(fy / m.tile))), t = j * m.nt + i, res = this.res[t], n = m.tile / res + 1, a = this.tiles[t];
    const u = Math.max(0, Math.min(n - 1.001, (fx - i * m.tile) / res)), v = Math.max(0, Math.min(n - 1.001, ((j + 1) * m.tile - fy) / res)), c = Math.floor(u), r = Math.floor(v), p = u - c, q = v - r, k = r * n + c;
    const nw = a[k], ne = a[k + 1], sw = a[k + n], se = a[k + n + 1];
    return p + q < 1 ? nw + (ne - nw) * p + (sw - nw) * q : se + (sw - se) * (1 - p) + (ne - se) * (1 - q);
  }
}
/** Index list for a grid of n x n vertices at a stride, with a skirt that hides cracks between levels of detail. */
function gridIndex(n: number, st: number) {
  const ix: number[] = [], N = n * n, row = (r: number, c: number) => r * n + c;
  for (let r = 0; r + st < n; r += st) for (let c = 0; c + st < n; c += st) { const a = row(r, c), b = row(r, c + st), d = row(r + st, c), e = row(r + st, c + st); ix.push(a, d, b, b, d, e); }
  for (let k = 0; k + st < n; k += st) {   // skirt vertices follow the grid: top, bottom, left, right
    const T = N, B = N + n, L = N + 2 * n, R = N + 3 * n;
    ix.push(row(0, k), row(0, k + st), T + k, T + k, row(0, k + st), T + k + st, row(n - 1, k), B + k, row(n - 1, k + st), B + k, B + k + st, row(n - 1, k + st));
    ix.push(row(k, 0), L + k, row(k + st, 0), L + k, L + k + st, row(k + st, 0), row(k, n - 1), row(k + st, n - 1), R + k, R + k, row(k + st, n - 1), R + k + st);
  }
  return new THREE.BufferAttribute(new Uint16Array(ix), 1);
}
export function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const f = new Float32Array(n * n); for (const [cell, amp] of [[64, .5], [16, .3], [4, .25], [1, .22]]) { const g = Float32Array.from({ length: (n / cell) ** 2 }, rnd), m = n / cell; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, G = (p: number, q: number) => g[(q % m) * m + (p % m)]; f[y * n + x] += amp * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b - .5); } }
  for (let i = 0; i < n * n; i++) { const v = Math.max(0, Math.min(255, 128 + f[i] * 150)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** The ground as geometry: every tile close up, blocks of 4 x 4 tiles for the distance, and the detailed centre. Takes a while, so it runs in a worker. */
export interface TerrainData { near: { g: Packed | null; lo: number; hi: number }[]; far: Packed[]; centre: Packed | null }
/** beyond: the height of the ground anywhere. The slope along the border comes from it over the same distance (EVEN) for every resolution, so that two sheets agree there and the light does not jump. */
const EVEN = 16;
function sheet(m: Meta, n: number, x0: number, z0: number, res: number, H: (r: number, c: number) => number, rows = n, beyond?: (x: number, z: number) => number) {
  const pt = rows !== n || n > 300, N = n * rows + (pt ? 0 : 4 * n), p = new Float32Array(N * 3), nor = new Int8Array(N * 4), uv = new Float32Array(N * 2), S = m.nt * m.tile, SY = (m.ny ?? m.nt) * m.tile; let lo = 1e9, hi = -1e9;
  const put = (k: number, r: number, c: number, dy: number) => {
    const x = x0 + c * res, z = z0 + r * res, y = H(r, c); p[k * 3] = x; p[k * 3 + 1] = y - dy; p[k * 3 + 2] = z; lo = Math.min(lo, y); hi = Math.max(hi, y);
    const c0 = Math.max(0, c - 1), c1 = Math.min(n - 1, c + 1), r0 = Math.max(0, r - 1), r1 = Math.min(rows - 1, r + 1), even = beyond && (!r || !c || r === rows - 1 || c === n - 1), nx = even ? (beyond(x - EVEN, z) - beyond(x + EVEN, z)) / (2 * EVEN) : -(H(r, c1) - H(r, c0)) / ((c1 - c0) * res), nz = even ? (beyond(x, z - EVEN) - beyond(x, z + EVEN)) / (2 * EVEN) : -(H(r1, c) - H(r0, c)) / ((r1 - r0) * res), L = Math.hypot(nx, 1, nz);
    nor[k * 4] = nx / L * 127; nor[k * 4 + 1] = 127 / L; nor[k * 4 + 2] = nz / L * 127; uv[k * 2] = pt ? c / (n - 1) : (x - m.x0) / S; uv[k * 2 + 1] = pt ? 1 - r / (rows - 1) : (-z - m.y0) / SY;
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) put(r * n + c, r, c, 0);
  const N0 = n * n, sk = res * 1.2 + 4; if (!pt) for (let k = 0; k < n; k++) { put(N0 + k, 0, k, sk); put(N0 + n + k, n - 1, k, sk); put(N0 + 2 * n + k, k, 0, sk); put(N0 + 3 * n + k, k, n - 1, sk); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const w = (n - 1) * res, wz = (rows - 1) * res; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + w / 2, (lo + hi) / 2, z0 + wz / 2), Math.hypot(w * .71, (hi - lo) / 2 + sk)); return { g, lo, hi };
}
/** One tile close up, with every st-th point of the grid. */
export function tileSheet(G: Ground, t: number, st = 1) { const m = G.m, i = t % m.nt, j = Math.floor(t / m.nt), res = G.res[t], n = m.tile / res + 1, a = G.tiles[t]; return sheet(m, (n - 1) / st + 1, m.x0 + i * m.tile, -(m.y0 + (j + 1) * m.tile), res * st, (r, c) => a[r * st * n + c * st], undefined, (x, z) => G.h(x, z, true)); }
/** few: leave out the tiles close up, which the page then makes where the camera is. All of them together take 90 MB. */
export function terrainData(G: Ground, few = false): TerrainData {
  const m = G.m, near: TerrainData['near'] = [], far: Packed[] = [], p = G.patch;
  for (let j = 0; j < (m.ny ?? m.nt); j++) for (let i = 0; i < m.nt; i++) { const t = j * m.nt + i; if (few) { let lo = 1e9, hi = -1e9; for (const h of G.tiles[t]) { lo = Math.min(lo, h); hi = Math.max(hi, h); } near.push({ g: null, lo, hi }); } else { const { g, lo, hi } = tileSheet(G, t); near.push({ g: pack(g), lo, hi }); } }
  for (let J = 0; J < (m.ny ?? m.nt); J += 4) for (let I = 0; I < m.nt; I += 4) { const x0 = m.x0 + I * m.tile, z0 = -(m.y0 + (J + 4) * m.tile); far.push(pack(sheet(m, 33, x0, z0, 64, (r, c) => { const x = x0 + c * 64, y = -(z0 + r * 64) - m.y0, i = Math.min(I + 3, Math.floor((x - m.x0) / m.tile)), j = Math.max(J, Math.min(J + 3, Math.ceil(y / m.tile) - 1)), t = j * m.nt + i, res = G.res[t], n = m.tile / res + 1; return G.tiles[t][Math.round(((j + 1) * m.tile - y) / res) * n + Math.round((x - m.x0 - i * m.tile) / res)]; }, undefined, (x, z) => G.h(x, z, true)).g)); }
  return { near, far, centre: p && pack(sheet(m, p.w, p.x0, p.z0, 1, (r, c) => p.y[r * p.w + c], p.n).g) };
}
interface Near { mesh: THREE.Mesh; i: number; j: number; fine: boolean; /** Every how many points are drawn; 0 when the tile is not made yet. */ lod: number; tex: 0 | 1 | 2; /** Its own picture. */ pic: THREE.Texture | null; min: number; max: number }
const NONE = new THREE.BufferGeometry(); NONE.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); NONE.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(4), 4, true)); NONE.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2), 2)); NONE.boundingSphere = new THREE.Sphere();
export class Terrain {
  group = baked(new THREE.Group()); haze = uHaze; private near: Near[] = []; private far: THREE.Mesh[] = [];
  private ix = new Map<string, THREE.BufferAttribute>(); private base: THREE.MeshLambertMaterial; /** The same for the rows in the south, which have a picture of their own. */ private below: THREE.MeshLambertMaterial | null = null; loading = 0;
  night = { value: 0 }; private hero: { mesh: THREE.Mesh; lod: number } | null = null;
  constructor(private g: Ground, public noise: THREE.Texture, ground: THREE.Texture, centre: THREE.Texture, data = terrainData(g, lean), southern: THREE.Texture | null = null) {
    const m = g.m, ny = m.ny ?? m.nt, S = m.south ?? 0; uSouth.value = -m.y0; const over = (t: THREE.Texture, from: number, rows: number) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1, ny / rows); t.offset.set(0, -from / rows); return this.mat(t); }; const rows = (t: THREE.Texture, own: number) => { const i = t.image as { width: number; height: number }; return i?.width ? Math.round(i.height / i.width * m.nt) : own; };   // each picture goes a row of tiles into the other, or the blur that distance gives would stop at the border and show it. How far is read from the picture itself, so that it always lies in place
    const up = rows(ground, ny - S); this.base = over(ground, ny - up, up); if (southern) this.below = over(southern, 0, rows(southern, S));
    data.near.forEach((d, t) => { const q = d.g ? unpack(d.g) : NONE; if (d.g) q.setIndex(this.index(m.tile / g.res[t] + 1, 1)); const mesh = this.show(q, this.plainOf(Math.floor(t / m.nt))); mesh.receiveShadow = true; mesh.visible = false; this.near.push({ mesh, i: t % m.nt, j: Math.floor(t / m.nt), fine: !!m.fine[t], lod: d.g ? 1 : 0, tex: 0, pic: null, min: d.lo, max: d.hi }); });
    data.far.forEach((d, k) => { const q = unpack(d); q.setIndex(this.index(33, 1)); const n = Math.ceil(m.nt / 4), mesh = this.show(q, this.plainOf(Math.floor(k / n) * 4)); mesh.userData = { I: k % n * 4, J: Math.floor(k / n) * 4 }; this.far.push(mesh); });
    const p = g.patch; if (p && data.centre) { centre.colorSpace = THREE.SRGBColorSpace; centre.anisotropy = 8; const q = unpack(data.centre); q.setIndex(this.rect(p.w, p.n, 1)); const mesh = this.show(q, this.mat(centre, true)); mesh.receiveShadow = true; this.hero = { mesh, lod: 1 }; }
  }
  private grids = new Map<number, THREE.BufferAttribute>();
  /** Triangles of the centre at a level of detail, kept once made. */
  private rect(w: number, n: number, st: number) { const old = this.grids.get(st); if (old) return old; const ix = new Uint32Array(Math.floor((w - 1) / st) * Math.floor((n - 1) / st) * 6); let k = 0; for (let r = 0; r + st < n; r += st) for (let c = 0; c + st < w; c += st) { const a = r * w + c, b = a + st, d = a + st * w, e = d + st; ix[k++] = a; ix[k++] = d; ix[k++] = b; ix[k++] = b; ix[k++] = d; ix[k++] = e; } const o = new THREE.BufferAttribute(ix, 1); this.grids.set(st, o); return o; }
  /** The same ground for earth that is moved. aD: how far it is from a wall it ends at, nothing is drawn below 0; and how much of the corner's own colour shows instead of the picture, 0 to 1. south: it lies on the rows with a picture of their own. */
  earth(south = false) { return this.mat((south && this.below || this.base).map!, false, true); }
  private mat(map: THREE.Texture, hero = false, own = false) {
    const mt = new THREE.MeshLambertMaterial({ map, vertexColors: own }), noise = { value: this.noise };
    mt.onBeforeCompile = s => {
      s.uniforms.uNoise = noise; s.uniforms.uNight = this.night; s.uniforms.uCut = { value: this.g.patch && !hero ? this.g.patch.box() : new THREE.Vector4(1e9, 1e9, 1e9, 1e9) }; s.uniforms.uHaze = this.haze; s.uniforms.uBox = { value: new THREE.Vector4(this.g.m.x0, -(this.g.m.y0 + (this.g.m.ny ?? this.g.m.nt) * this.g.m.tile), this.g.m.x0 + this.g.m.nt * this.g.m.tile, -this.g.m.y0) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uNoise; uniform vec3 uHaze; uniform vec4 uBox,uCut; uniform float uNight;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vW.x>uCut.x&&vW.x<uCut.z&&vW.z>uCut.y&&vW.z<uCut.w) discard;').replace('#include <emissivemap_fragment>', hero ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.45)*uNight*.34*smoothstep(.05,.02,abs(diffuseColor.r-diffuseColor.b));' : '#include <emissivemap_fragment>').replace('#include <tonemapping_fragment>', `{ vec2 e=min(vW.xz-uBox.xy,uBox.zw-vW.xz); gl_FragColor.rgb=mix(uHaze,gl_FragColor.rgb,smoothstep(20.,1500.,min(e.x,e.y))); }\n#include <tonemapping_fragment>`).replace('#include <map_fragment>', `#include <map_fragment>
        // Eggemoen ENEG, runway 04/22. Published dimensions: 1765 x 45 m.
        // World-space mask keeps the asphalt consistent across all terrain LODs and textures.
        { vec2 runwayAxis=normalize(vec2(1127.65,-1359.34));
          vec2 runwayOffset=vW.xz-vec2(3290.39,-5218.50);
          vec2 runwayLocal=vec2(dot(runwayOffset,runwayAxis),dot(runwayOffset,vec2(-runwayAxis.y,runwayAxis.x)));
          float edge=max(abs(runwayLocal.x)-882.5,abs(runwayLocal.y)-22.5);
          float feather=max(fwidth(edge),.15);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.17,.18),1.-smoothstep(-feather,feather,edge));
          // white paint: edge lines, centre dashes, piano keys and the numbers 04 and 22, each read by a pilot coming in
          if(edge<0.){ vec2 q=runwayLocal; float side=q.x<0.?1.:-1.; vec2 a=vec2(q.x*side+882.5,q.y*side); float w=max(fwidth(q.x),fwidth(q.y))*.7+.02;
            #define BOX(cx,cy,hx,hy) (1.-smoothstep(-w,w,max(abs(a.x-(cx))-(hx),abs(a.y-(cy))-(hy))))
            float m=1.-smoothstep(-w,w,abs(abs(q.y)-21.6)-.45);
            m=max(m,(1.-smoothstep(-w,w,abs(q.y)-.45))*(1.-smoothstep(-w,w,abs(mod(q.x+25.,50.)-25.)-15.))*step(abs(q.x),800.));
            m=max(m,BOX(21.,0.,15.,19.5)*(1.-smoothstep(-w,w,abs(mod(abs(a.y)-1.6,3.6)-1.8)-.9))*step(1.6,abs(a.y)));
            if(side>0.){ m=max(m,BOX(54.,-3.6,9.,2.7)*(1.-BOX(54.,-3.6,7.2,1.3))); m=max(m,max(BOX(54.,5.,9.,.75),max(BOX(51.,3.3,.8,3.1),BOX(57.,1.,6.,.75)))); }
            else for(int i=0;i<2;i++){ float c=i==0?-3.6:3.6; m=max(m,max(max(BOX(46.,c,.9,2.7),BOX(54.,c,.9,2.7)),max(BOX(62.,c,.9,2.7),max(BOX(50.,c-2.,4.,.7),BOX(58.,c+2.,4.,.7))))); }
            #undef BOX
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.8,.77),clamp(m,0.,1.)*.9); } }
        { float d=length(cameraPosition-vW), g=diffuseColor.g-max(diffuseColor.r,diffuseColor.b)*.93; // green ground is grass; snow is not
          float k=smoothstep(-.02,.06,g)*(1.-smoothstep(.45,.65,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))));
          float n1=texture2D(uNoise,vW.xz/2.3).r-.5, n2=texture2D(uNoise,vW.xz/19.).r-.5, n3=texture2D(uNoise,vW.xz/170.).r-.5;
          diffuseColor.rgb*=1.+(n1*(.25+.75*k)*smoothstep(160.,20.,d)*.9+n2*(${hero ? '.05' : '.12'}+.5*k)*smoothstep(1500.,150.,d)+n3*.22*k); ${hero ? '' : 'diffuseColor.rgb*=mix(vec3(1.),vec3(.37,.44,.33),k);'} }`);
      if (own) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aD; varying vec2 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=aD;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vD;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vD.x<0.) discard;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb,vD.y);').replace('#include <color_fragment>', ''); }
    };
    mt.customProgramCacheKey = () => `terrain${hero}${own}`; return own ? mt : cut(mt);
  }
  private plainOf(j: number) { return this.below && j < (this.g.m.south ?? 0) ? this.below : this.base; }
  private first = true;
  /** Makes a tile with this much detail, in place of the one that is there. */
  private make(k: number, st: number) { const t = this.near[k], { g } = tileSheet(this.g, k, st); for (const a of Object.values(g.attributes)) once(a as THREE.BufferAttribute); this.unmake(t); g.setIndex(this.index(this.g.m.tile / this.g.res[k] / st + 1, 1)); t.mesh.geometry = g; t.lod = st; }
  private unmake(t: Near) { const g = t.mesh.geometry; if (g === NONE) return; t.mesh.geometry = NONE; t.lod = 0; g.setIndex(null); g.dispose(); }   // the index is shared, so it must not go with the tile
  /** Lets go of the picture of a tile that is far away again. */
  private plain(t: Near) { if (!t.pic) return; (t.mesh.material as THREE.Material).dispose(); t.mesh.material = this.plainOf(t.j); drop(t.pic); t.pic = null; t.tex = 0; }
  private index(n: number, st: number) { const k = n + '/' + st; if (!this.ix.has(k)) this.ix.set(k, gridIndex(n, st)); return this.ix.get(k)!; }
  private show(g: THREE.BufferGeometry, mat: THREE.Material) { const mesh = new THREE.Mesh(g, mat); mesh.matrixAutoUpdate = false; this.group.add(mesh); return mesh; }
  update(cam: THREE.Vector3, detail: number) {
    const m = this.g.m, T = m.tile; if (this.hero && this.g.patch) { const p = this.g.patch, d = Math.hypot(Math.max(p.x0 - cam.x, 0, cam.x - p.x0 - p.w), Math.max(p.z0 - cam.z, 0, cam.z - p.z0 - p.n), Math.max(0, cam.y - 120)), st = d < 260 * detail ? 1 : d < 700 * detail ? 2 : d < 2000 ? 4 : 8; if (st !== this.hero.lod) { this.hero.lod = st; this.hero.mesh.geometry.setIndex(this.rect(p.w, p.n, st)); } }
    for (const f of this.far) {
      const { I, J } = f.userData as { I: number; J: number }, x = m.x0 + I * T, y = m.y0 + J * T, d = Math.hypot(Math.max(x - cam.x, 0, cam.x - x - 4 * T), Math.max(y + cam.z, 0, -cam.z - y - 4 * T), Math.max(0, cam.y - 200)); f.visible = d > 3600 * detail;
      for (let j = J; j < J + 4; j++) for (let i = I; i < I + 4; i++) { const t = this.near[j * m.nt + i]; t.mesh.visible = !f.visible; if (f.visible) { this.plain(t); if (lean && d > 4000 * detail) this.unmake(t); } }
    }
    const t0 = performance.now(), all = this.first; this.first = false; for (const [k, t] of this.near.entries()) {
      if (!t.mesh.visible) continue; const x = m.x0 + t.i * T, y = m.y0 + t.j * T, d = Math.hypot(Math.max(x - cam.x, 0, cam.x - x - T), Math.max(y + cam.z, 0, -cam.z - y - T), Math.max(0, cam.y - t.max));
      const st = t.fine ? (d < 420 * detail ? 1 : d < 1100 * detail ? 2 : d < 2400 * detail ? 4 : 8) : d < 1800 * detail ? 1 : 2; if (st !== t.lod) { if (lean) { if (all || performance.now() - t0 < 4) this.make(k, st); else if (!t.lod) this.make(k, t.fine ? 8 : 2); } else { t.lod = st; t.mesh.geometry.setIndex(this.index(t.fine ? 129 : 33, st)); } } if (d > 2100 * detail) this.plain(t);
      if (t.fine && t.tex === 0 && d < 1500 * detail && this.loading < 6) {
        t.tex = 1; this.loading++; picture(url(`g_${t.i}_${t.j - (m.south ?? 0)}.webp`)).then(x => { this.loading--; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.repeat.set(m.nt, m.ny ?? m.nt); x.offset.set(-t.i, -t.j); t.mesh.material = this.mat(x); t.pic = x; t.tex = 2; }, () => { this.loading--; });
      }
    }
  }
}
