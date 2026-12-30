import * as THREE from 'three'; import { lean } from '../load/lean';
/** Painted walls share a few large pictures, so that a whole street is drawn in one go, and all painting waits in a queue that can be worked off a little at a time. */

const jobs: (() => void)[] = []; let next = 0;
/** Puts off some painting. Everything is painted in the order it was asked for, so the random numbers it uses come out the same however the work is divided. */
export const later = (job: () => void) => { jobs.push(job); };
/** Paints for about this many milliseconds. True when nothing is left. */
export function paint(ms: number) { const t = performance.now(); while (next < jobs.length) { jobs[next++](); if (performance.now() - t >= ms) break; } if (next < jobs.length) return false; if (next && lean) for (const f of tidy) f(); jobs.length = next = 0; return true; }
/** What to clear away on phones when the painting is done for now. */
export const tidy: (() => void)[] = [];

/** A wall that waits for its place: its size in pixels, its triangles with the picture's own coordinates (0 to 1), and what paints it. */
export interface Panel { w: number; h: number; pos: number[]; nor: number[]; uv: number[]; /** Returns the picture and what glows in it at night, which may be reused for the next wall. */ draw: () => [HTMLCanvasElement, HTMLCanvasElement]; put?: (a: HTMLCanvasElement, b: HTMLCanvasElement) => void; /** Its turn to be painted came before it had a page. */ early?: boolean; /** On a page that is painted in the background, see behind(). */ rest?: boolean }
/** Puts a wall in the queue. What is built after loading is built between pictures, while the queue is being worked off, so the turn may come before the kit is finished: then the wall waits for mount(). */
export const ask = (p: Panel) => later(() => { if (p.rest) return; if (p.put) p.put(...p.draw()); else if (p.pos.length) p.early = true; else p.draw(); });
/** The edge of every picture is repeated this many pixels outwards, so that the neighbour does not shine through when the wall is seen from afar. */
export const PAD = 4; export const PAGE = 2048;
/** Places boxes, the tallest first, each as low as it can go on top of those already there. Gives the corner of each and the height used; corners are even, since the glow has half the size. */
export function shelves(box: { w: number; h: number }[], width: number) {
  const at: [number, number][] = []; let top: { x: number; y: number; w: number }[] = [{ x: 0, y: 0, w: width }], height = 0;
  for (const i of box.map((_, i) => i).sort((a, b) => box[b].h - box[a].h || a - b)) {
    const w = even(box[i].w + 2 * PAD), h = even(box[i].h + 2 * PAD); let y = Infinity, k = -1;
    for (let a = 0; a < top.length && top[a].x + w <= width; a++) { let m = 0; for (let b = a, left = w; left > 0; left -= top[b++].w) m = Math.max(m, top[b].y); if (m < y) { y = m; k = a; } }
    const x = top[k].x, next = top.slice(0, k); next.push({ x, y: y + h, w }); for (const t of top.slice(k)) { const r = t.x + t.w; if (r > x + w) next.push({ x: Math.max(t.x, x + w), y: t.y, w: r - Math.max(t.x, x + w) }); }
    top = next; at[i] = [x, y]; height = Math.max(height, y + h);
  }
  return { at, height };
}
/** On phones the pages are painted at half the size, which is a quarter of the memory. */
const K = lean ? .5 : 1, STEP = 2 / K, even = (v: number) => Math.ceil(v / STEP) * STEP;
/** Divides walls into pages, in the order they come, so that neighbours end up together. */
export function pages<T extends { w: number; h: number }>(all: T[]) {
  const o: { l: T[]; width: number }[] = []; for (const p of all) { const last = o[o.length - 1], width = Math.max(PAGE, even(p.w + 2 * PAD)); if (last && width <= last.width && shelves([...last.l, p], last.width).height <= PAGE) last.l.push(p); else o.push({ l: [p], width }); } return o;
}
/** The width that wastes least for these walls. */
export function fit(box: { w: number; h: number }[], width: number) {
  const least = Math.max(...box.map(b => even(b.w + 2 * PAD))); let best = width, area = Infinity; for (let w = width; w >= least; w -= 128) { const h = shelves(box, w).height; if (h <= Math.max(PAGE, shelves(box, width).height) && w * h < area) { best = w; area = w * h; } } return best;
}
/** The picture with its edges and corners drawn out into the border. */
function stamp(g: CanvasRenderingContext2D, c: HTMLCanvasElement, x: number, y: number, w: number, h: number, pad: number) {
  const W = c.width, H = c.height; g.drawImage(c, 0, 0, W, H, x + pad, y + pad, w, h);
  g.drawImage(c, 0, 0, 1, H, x, y + pad, pad, h); g.drawImage(c, W - 1, 0, 1, H, x + pad + w, y + pad, pad, h); g.drawImage(c, 0, 0, W, 1, x + pad, y, w, pad); g.drawImage(c, 0, H - 1, W, 1, x + pad, y + pad + h, w, pad);
  for (const [a, b, X, Y] of [[0, 0, x, y], [W - 1, 0, x + pad + w, y], [0, H - 1, x, y + pad + h], [W - 1, H - 1, x + pad + w, y + pad + h]]) g.drawImage(c, a, b, 1, 1, X, Y, pad, pad);
}
/** Middle and radius of a wall. */
export const ball = (pos: number[]): THREE.Sphere => { const b = new THREE.Box3(); for (let i = 0; i < pos.length; i += 3) b.expandByPoint(P.set(pos[i], pos[i + 1], pos[i + 2])); return b.getBoundingSphere(new THREE.Sphere()); }; const P = new THREE.Vector3();
let view: ((s: THREE.Sphere) => boolean) | null = null;
/** While the page loads: which walls are in the opening picture. The others go on pages of their own, which are painted in the background once the page has opened. With null every wall is painted at once. */
export const opening = (f: typeof view) => { view = f; };
/** A page for the background. Until it is painted its walls have the colour of plain plaster, so that nobody sees through the houses. */
interface Rest { l: Panel[]; n: number; balls: THREE.Sphere[]; mesh: THREE.Mesh; show: () => THREE.Texture[] }
/** Pages that are not painted yet. */
export const left = () => rest.length + (now ? 1 : 0);
const rest: Rest[] = []; let now: Rest | null = null;
/** How soon a page is wanted: the nearest first, and FAR is added if none of its walls is in the picture. */
export const FAR = 1e6; export type Want = (mesh: THREE.Mesh, balls: THREE.Sphere[]) => number;
/** Paints pages for the background for about this many milliseconds, twice as long while one of them is in the picture. True when nothing is left; with only, when nothing in the picture is left. Hands finished pictures to upload. */
export function behind(ms: number, want: Want, upload: (t: THREE.Texture) => void, only = false) {
  const t = performance.now(); let any = false;
  while (now || rest.length) {
    if (!now) { let best = Infinity, k = 0; rest.forEach((r, i) => { const w = want(r.mesh, r.balls); if (w < best) { best = w; k = i; } }); if (only && best >= FAR) return true; if (best < FAR) ms *= any ? 1 : 2; any = true; now = rest.splice(k, 1)[0]; }
    const r = now, p = r.l[r.n++]; p.put!(...p.draw()); if (r.n === r.l.length) { now = null; for (const o of r.show()) upload(o); if (!rest.length && lean) for (const f of tidy) f(); }
    if (performance.now() - t >= ms) break;
  }
  return !now && !rest.length;
}
let plaster: [THREE.Texture, THREE.Texture] | null = null; const plain = () => plaster ??= [dot(206, 200, 188), dot(0, 0, 0)];
function dot(...c: number[]): THREE.Texture { const t = new THREE.DataTexture(new Uint8Array([...c, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
const again: (() => void)[] = [];
/** Paints every page anew, for when the browser has thrown away what was on the graphics card. */
export const repaint = () => { for (const f of again) f(); };
/** Meshes for the walls of one kit. A mesh stays hidden until everything on its page is painted, except those painted in the background. shown: whether the kit is there in the opening picture. */
export function mount(all: Panel[], shown = true): THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] {
  const see = view; if (!see) return sheets(all, false); const first = new Set(shown ? all.filter(p => see(ball(p.pos))) : []); return [...sheets(all.filter(p => first.has(p)), false), ...sheets(all.filter(p => !first.has(p)), true)];
}
function sheets(all: Panel[], wait: boolean): THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] {
  return pages(all).map(({ l, width: full }) => {
    const width = fit(l, full), { at, height } = shelves(l, width), a = sheet(width * K, height * K), b = sheet(width * K / 2, height * K / 2), pos: number[] = [], nor: number[] = [], uv: number[] = []; let left = l.length;
    const m = new THREE.MeshLambertMaterial({ map: wait ? plain()[0] : a.t, emissiveMap: wait ? plain()[1] : b.t, emissive: '#fff', emissiveIntensity: 0, side: THREE.DoubleSide }), g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = wait;
    l.forEach((p, i) => {
      const [x, y] = at[i]; for (const v of p.pos) pos.push(v); for (const v of p.nor) nor.push(v); for (let k = 0; k < p.uv.length; k += 2) uv.push((x + PAD + p.uv[k] * p.w) / width, 1 - (y + PAD + (1 - p.uv[k + 1]) * p.h) / height);
      p.put = (c, d) => { if (left === l.length) { a.open(); b.open(); } const s = K / 2; stamp(a.g, c, x * K, y * K, p.w * K, p.h * K, PAD * K); stamp(b.g, d, x * s, y * s, p.w * s, p.h * s, PAD * s); if (!--left) { a.t.needsUpdate = b.t.needsUpdate = true; mesh.visible = true; } };
      p.rest = wait; if (p.early && !wait) { p.early = false; ask(p); }
    });
    if (wait) rest.push({ l, n: 0, balls: l.map(p => ball(p.pos)), mesh, show: () => { m.map = a.t; m.emissiveMap = b.t; return [a.t, b.t]; } });
    again.push(() => { if (left) return; left = l.length; mesh.visible = false; for (const p of l) later(() => p.put!(...p.draw())); });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); return mesh;
  });
}
/** A page. The canvas gets its size when the first wall is painted. Once the picture is on the graphics card the canvas is emptied: together they would take some hundred megabytes. */
function sheet(w: number, h: number) { const c = document.createElement('canvas'), open = () => { c.width = w; c.height = h; }; c.width = c.height = 0; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.onUpdate = () => { c.width = c.height = 0; }; return { g: c.getContext('2d')!, t, open }; }
