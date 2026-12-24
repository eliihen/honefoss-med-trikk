import * as THREE from 'three';
/** Pictures unpacked in the background. An ordinary image element is only unpacked when it goes to the graphics card, and the page stands still for that: a fifth of a second for the largest one. */
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, old = /^((?!chrome|android).)*safari/i.test(ua) && +(/Version\/(\d+)/.exec(ua)?.[1] ?? 0) < 17 || typeof createImageBitmap === 'undefined';   // Safari could not turn them the right way up before 17
const loader = old ? null : new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), plain = new THREE.TextureLoader();
export async function picture(url: string): Promise<THREE.Texture> {
  if (!loader) return plain.loadAsync(url); const t = new THREE.Texture(await loader.loadAsync(url) as unknown as HTMLImageElement); t.flipY = false; t.needsUpdate = true; return t;
}
