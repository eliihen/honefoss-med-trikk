import * as THREE from 'three'; import { breathe } from './crew';
/** Gets the graphics card ready behind the loading screen. Three.js otherwise does all of it in the first picture, which then stands still for a second or two. */

type Drawn = THREE.Mesh & { isInstancedMesh?: boolean; instanceColor?: unknown };
const drawn = (o: THREE.Object3D): o is Drawn => !!((o as THREE.Mesh).isMesh || (o as unknown as THREE.Line).isLine || (o as unknown as THREE.Points).isPoints);
const materials = (o: Drawn) => Array.isArray(o.material) ? o.material : [o.material];
/** What a material's shader depends on. */
const kind = (o: Drawn, m: THREE.Material) => `${m.uuid} ${!!o.isInstancedMesh} ${!!o.instanceColor} ${Object.keys(o.geometry.attributes)}`;
const size = (o: Drawn) => { let n = 0; for (const a of Object.values(o.geometry.attributes)) n += (a as THREE.BufferAttribute).array?.byteLength ?? 0; return n + (o.geometry.index?.array?.byteLength ?? 0) + (o.isInstancedMesh ? (o as THREE.InstancedMesh).instanceMatrix.array.byteLength : 0); };
/** Waits until the graphics card has done what it was asked so far, without holding up the page: the next request would otherwise have to stand in line. */
async function settle(R: THREE.WebGLRenderer) { const gl = R.getContext() as WebGL2RenderingContext, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return; gl.flush(); for (let i = 0; i < 500 && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost(); i++) await new Promise(r => setTimeout(r, 1)); gl.deleteSync(s); }
const seen = new Set<string>(), ready: Promise<unknown>[] = [];
/** Hands over the shaders of what is visible so far, one for each kind of use of a material. The driver translates them in the background, so the sooner the better. */
export async function translate(R: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
  const all: Drawn[] = []; scene.traverseVisible(o => { if (drawn(o)) all.push(o); });
  for (const o of all) for (const m of materials(o)) { const k = kind(o, m); if (seen.has(k)) continue; seen.add(k); ready.push(R.compileAsync(o, cam, scene)); await breathe(); }
}
/** The scene must be as in the first picture: what is hidden now is left for when it is shown. */
export async function warmUp(R: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, bytes = 2e6, count = 60) {
  await settle(R); await translate(R, scene, cam); const all: Drawn[] = [], pictures = new Set<THREE.Texture>(); scene.traverseVisible(o => { if (drawn(o)) all.push(o); });
  for (const o of all) for (const m of materials(o)) { for (const v of Object.values(m)) if (v instanceof THREE.Texture) pictures.add(v); for (const u of Object.values((m as THREE.ShaderMaterial).uniforms ?? {})) if (u?.value instanceof THREE.Texture) pictures.add(u.value); }
  for (const t of pictures) { const i = t.image as { width: number; height: number } | null; if (!i) continue; R.initTexture(t); if (i.width * i.height > 2e6) await settle(R); else await breathe(); }
  await Promise.all(ready); ready.length = 0; seen.clear();
  // shapes, a few megabytes at a time: the real picture is drawn with only some of the objects in it
  // and one object for each shader is drawn even if it is out of view: the first use of a shader has to wait for the graphics card
  const used = new Set<string>(), odd = all.filter(o => { let first = false; for (const m of materials(o)) { const k = `${kind(o, m)} ${o.castShadow}`; if (!used.has(k)) { used.add(k); first = true; } } return first && o.frustumCulled; }); for (const o of odd) o.frustumCulled = false;
  const was = all.map(o => o.layers.mask); for (const o of all) o.layers.mask = 0;
  try { for (let i = 0; i < all.length;) { const from = i; for (let b = 0; i < all.length && i - from < count && b < bytes; i++) { b += size(all[i]); all[i].layers.mask = was[i]; } R.render(scene, cam); for (let k = from; k < i; k++) all[k].layers.mask = 0; await breathe(); } }
  finally { all.forEach((o, i) => { o.layers.mask = was[i]; }); for (const o of odd) o.frustumCulled = true; }
}
/** The rest, a little with every picture after the first: what is behind the camera, and the shaders of what is not shown yet. Call what it returns before drawing, and what that returns afterwards. */
export function trickle(R: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, bytes = 4e5) {
  const all: Drawn[] = [], hidden: [Drawn, THREE.Material][] = [], pictures = new Set<unknown>(), known = new Set<string>(); scene.traverseVisible(o => { if (drawn(o) && o.frustumCulled) all.push(o); });
  scene.traverse(o => { if (drawn(o)) for (const m of materials(o)) { const k = kind(o, m); if (!known.has(k)) { known.add(k); hidden.push([o, m]); } } });
  const out: Drawn[] = [], back = () => { for (const o of out) o.frustumCulled = true; out.length = 0; }; let i = 0, h = 0, busy = 0;
  return () => {
    if (h < hidden.length) { const t = performance.now(); while (h < hidden.length && performance.now() - t < 2) { const o = hidden[h++][0]; busy++; const done = () => { busy--; }; R.compileAsync(o, cam, scene).then(done, done); } return back; }
    if (busy) return back;   // using a shader before it is ready would hold up the picture
    for (let b = 0; i < all.length && b < bytes; i++) { const o = all[i]; b += size(o); for (const m of materials(o)) { const p = (m as THREE.MeshLambertMaterial).map; if (p && !pictures.has(p)) { pictures.add(p); const c = p.image as { width: number; height: number } | null; if (c) b += c.width * c.height / 4; } } o.frustumCulled = false; out.push(o); }
    return back;
  };
}
