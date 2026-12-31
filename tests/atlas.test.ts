import { expect, test, vi } from 'vitest'; import * as THREE from 'three'; import { ask, behind, FAR, fit, later, left, mount, opening, PAD, PAGE, type Panel, pages, paint, shelves } from '../src/world/atlas';
let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, walls = Array.from({ length: 400 }, () => ({ w: Math.ceil(20 + rnd() * rnd() * 1500), h: Math.ceil(20 + rnd() * rnd() * 900) }));
test('walls on a page never overlap and stay inside it', () => {
  for (const { l, width } of pages(walls)) {
    const W = fit(l, width), { at, height } = shelves(l, W); expect(height).toBeLessThanOrEqual(PAGE); expect(W).toBeLessThanOrEqual(width);
    const box = l.map((p, i) => ({ x: at[i][0], y: at[i][1], X: at[i][0] + p.w + 2 * PAD, Y: at[i][1] + p.h + 2 * PAD }));
    box.forEach((a, i) => { expect(a.X <= W && a.Y <= height && a.x % 2 === 0 && a.y % 2 === 0).toBe(true); for (const b of box.slice(i + 1)) expect(a.X <= b.x || b.X <= a.x || a.Y <= b.y || b.Y <= a.y).toBe(true); });
  }
});
test('every wall gets a page, in order, and little is wasted', () => {
  const p = pages(walls); expect(p.flatMap(o => o.l)).toEqual(walls); const used = walls.reduce((a, b) => a + b.w * b.h, 0), taken = p.reduce((a, o) => { const w = fit(o.l, o.width); return a + w * shelves(o.l, w).height; }, 0); expect(used / taken).toBeGreaterThan(.7);
});
test('a wall wider than a page gets one of its own width', () => { const [p] = pages([{ w: 3420, h: 280 }]); expect(p.width).toBeGreaterThanOrEqual(3420 + 2 * PAD); expect(fit(p.l, p.width)).toBeGreaterThanOrEqual(3420 + 2 * PAD); });
test('painting keeps its order however it is divided', () => { const o: number[] = []; for (let i = 0; i < 50; i++) later(() => o.push(i)); let n = 0; while (!paint(0)) n++; expect(n).toBeGreaterThan(5); expect(o).toEqual(Array.from({ length: 50 }, (_, i) => i)); expect(paint(5)).toBe(true); });
test('walls are painted and shown also when their turn comes before the kit is finished, as when Tippen is switched on after loading', () => {
  const canvas = () => ({ width: 8, height: 8, getContext: () => ({ drawImage() {} }) }) as unknown as HTMLCanvasElement; vi.stubGlobal('document', { createElement: canvas });
  try {
    let drawn = 0; const wall = (): Panel => ({ w: 100, h: 50, pos: [0, 0, 0, 1, 0, 0, 1, 1, 0], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1], uv: [0, 0, 1, 0, 1, 1], draw: () => { drawn++; return [canvas(), canvas()]; } });
    const early = [wall(), wall()], late = [wall()]; for (const p of early) ask(p); while (!paint(5)); for (const p of late) ask(p);
    const meshes = mount([...early, ...late]); expect(meshes.some(m => m.visible)).toBe(false); while (!paint(5)); expect(meshes.every(m => m.visible)).toBe(true); expect(drawn).toBe(3);
  } finally { vi.unstubAllGlobals(); }
});
test('walls out of the opening picture wait for the background, have a colour meanwhile, and the ones wanted first are painted first', () => {
  const canvas = () => ({ width: 8, height: 8, getContext: () => ({ drawImage() {} }) }) as unknown as HTMLCanvasElement; vi.stubGlobal('document', { createElement: canvas });
  try {
    const drawn: number[] = [], wall = (x: number): Panel => ({ w: 1500, h: 1500, pos: [x, 0, 0, x + 1, 0, 0, x + 1, 1, 0], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1], uv: [0, 0, 1, 0, 1, 1], draw: () => { drawn.push(x); return [canvas(), canvas()]; } });
    opening(s => s.center.x < 10); const all = [900, 0, 500, 5].map(wall); for (const p of all) ask(p); const meshes = mount(all), hidden = [wall(1)]; hidden.forEach(ask); mount(hidden, false); opening(null);
    while (!paint(5)); expect(drawn).toEqual([0, 5]); expect(left()).toBe(3); expect(meshes.every(m => m.visible)).toBe(true); const plain = meshes[3].material.map; expect((plain!.image as { width: number }).width).toBe(1);
    // before the page opens only what is in the picture after all
    const sent: THREE.Texture[] = [], want = (seen: number) => (_: THREE.Mesh, b: THREE.Sphere[]) => b[0].center.x + (Math.abs(b[0].center.x - seen) < 2 ? 0 : FAR); while (!behind(5, want(500), t => sent.push(t), true)); expect(drawn).toEqual([0, 5, 500]); expect(sent.length).toBe(2);
    while (!behind(5, want(-99), t => sent.push(t))); expect(drawn).toEqual([0, 5, 500, 1, 900]); expect(left()).toBe(0); expect(meshes.some(m => m.material.map === plain)).toBe(false); expect(sent.length).toBe(6);
  } finally { opening(null); vi.unstubAllGlobals(); }
});
