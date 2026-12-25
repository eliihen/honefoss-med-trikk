import * as THREE from 'three';
/** Pictures unpacked in the background. An ordinary image element is only unpacked when it goes to the graphics card, and the page stands still for that: a fifth of a second for the largest one. */
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, old = /^((?!chrome|android).)*safari/i.test(ua) && +(/Version\/(\d+)/.exec(ua)?.[1] ?? 0) < 17 || typeof createImageBitmap === 'undefined';   // Safari could not turn them the right way up before 17
const loader = old ? null : new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), plain = new THREE.TextureLoader();
/** Pictures in use, and where they came from. */
const live = new Map<THREE.Texture, string>();
const close = (t: THREE.Texture) => { (t.image as Partial<ImageBitmap> | null)?.close?.(); };
/** The unpacked picture is let go as soon as the graphics card has it: otherwise it takes its full size once more (4 bytes for each pixel). */
export async function picture(url: string): Promise<THREE.Texture> {
  if (!loader) return plain.loadAsync(url); const t = new THREE.Texture(await loader.loadAsync(url) as unknown as HTMLImageElement); t.flipY = false; t.onUpdate = () => close(t); live.set(t, url); t.needsUpdate = true; return t;
}
/** Throws a picture away, on the graphics card too. */
export function drop(t: THREE.Texture) { live.delete(t); close(t); t.dispose(); }
/** Fetches the pictures anew, for when the browser has thrown away what was on the graphics card. Version 0 tells three.js that there is nothing to send yet. */
export function refetch() { if (loader) for (const [t, url] of live) { t.version = 0; void loader.loadAsync(url).then(i => { if (!live.has(t)) { i.close(); return; } t.dispose(); t.image = i as unknown as HTMLImageElement; t.needsUpdate = true; }, () => { /* the ground stays plain */ }); } }
