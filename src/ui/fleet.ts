import * as THREE from 'three'; import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { boardTexture, halfAt, profile } from '../trams/build'; import { Kit, leaves, makeKit, straight } from '../trams/kit'; import { ModelId, MODELS, modelOf, simLayout } from '../trams/models';
import { legacyTram } from '../actors/trams'; import { layoutPlaces } from '../sim/sim'; import { getLang, t, tramInfo, tramVideos } from './text'; import { allowed } from './consent';
/** The subpage (#trikker) where the tram model for the map is chosen, with a 3D view of each model and its figures. */
interface Ctx { current: () => ModelId; choose: (id: ModelId) => void; close: () => void }
const num = (n: number, d = 1) => n.toLocaleString(getLang() === 'nb' ? 'nb-NO' : 'en-GB', { maximumFractionDigits: d });
export function fleet(c: Ctx) {
  const el = document.createElement('section'); el.className = 'fq tk'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  let pick: ModelId = c.current(), R: THREE.WebGLRenderer | null = null, ctl: OrbitControls | null = null, raf = 0, open = 0, opening = 0, shown: { g: THREE.Group; kit: Kit | null; doors: THREE.InstancedMesh[] } | null = null;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 400); scene.background = new THREE.Color('#eef2f4');
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9c2c0', 1.6)); const sun = new THREE.DirectionalLight('#fff6e8', 2.2); sun.position.set(-14, 22, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 10, bottom: -10, far: 80 }); scene.add(sun);
  { // ground, track and a person for scale
    const g = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d5dbd6' })); g.position.y = -.18; g.receiveShadow = true; scene.add(g);
    const rail = new THREE.MeshPhongMaterial({ color: '#8b9095', shininess: 80 }), slp = new THREE.MeshLambertMaterial({ color: '#77736b' });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(46, .16, .07), rail); r.position.set(0, -.08, s * .7525); r.receiveShadow = true; scene.add(r); }
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(.24, .1, 2.5), slp, 70); for (let i = 0; i < 70; i++) sl.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-23 + i * .66, -.17, 0)); sl.receiveShadow = true; scene.add(sl);
    const p = new THREE.Group(), cloth = new THREE.MeshLambertMaterial({ color: '#2b3a55' }), skin = new THREE.MeshLambertMaterial({ color: '#d9a98a' });
    const part = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); };
    for (const s of [-1, 1]) part(new THREE.CylinderGeometry(.07, .06, .86, 8), cloth, 0, .43, s * .1); part(new THREE.CylinderGeometry(.2, .16, .62, 10), cloth, 0, 1.16, 0); part(new THREE.SphereGeometry(.11, 12, 10), skin, 0, 1.64, 0);
    for (const s of [-1, 1]) part(new THREE.CylinderGeometry(.05, .045, .6, 8), cloth, 0, 1.14, s * .25);
    p.position.set(9, -.18, 3.2); scene.add(p);
  }
  const mats = { body: new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 70, specular: '#3a3a3a' }), glass: new THREE.MeshPhongMaterial({ color: '#141b22', transparent: true, opacity: .45, shininess: 120, specular: '#8899aa', depthWrite: false, side: THREE.DoubleSide }), inner: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lamp: new THREE.MeshBasicMaterial({ color: '#fff6da' }), red: new THREE.MeshBasicMaterial({ color: '#d01818' }), sign: new THREE.MeshBasicMaterial(), acc: new THREE.MeshLambertMaterial({ color: '#cb0000', side: THREE.DoubleSide }) };
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const x = cv.getContext('2d')!; x.fillStyle = '#07090c'; x.fillRect(0, 0, 512, 64); x.font = '700 42px "PT Sans",sans-serif'; x.textBaseline = 'middle'; x.fillStyle = '#ffb43a'; x.textAlign = 'center'; x.fillText('Hønefoss stasjon', 256, 34); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; mats.sign.map = tx; }
  function show(id: ModelId) {
    if (shown) { scene.remove(shown.g); shown.g.traverse(o => { if (o instanceof THREE.Mesh && o.userData.own) { o.geometry.dispose(); if (o.userData.mat) { o.userData.mat.map?.dispose(); o.userData.mat.dispose(); } } }); }
    const m = modelOf(id), g = new THREE.Group(), doors: THREE.InstancedMesh[] = [];
    if (!m.look) { const parts = legacyTram(); for (const [geo, k, mx] of parts) { const o = new THREE.Mesh(geo, k === 'glass' ? mats.glass : k === 'inner' ? mats.inner : k === 'lamp' ? mats.lamp : k === 'lampr' ? mats.red : k === 'acc' ? mats.acc : mats.body); o.applyMatrix4(mx); o.castShadow = k === 'body'; g.add(o); } scene.add(g); shown = { g, kit: null, doors }; return; }
    const { doors: dU, room, wide } = simLayout(m), places = layoutPlaces(dU, room, wide).places, kit = makeKit(m, places), M = straight(kit);
    const add = (geo: THREE.BufferGeometry, mt: THREE.Material, mx: THREE.Matrix4, shadow = false) => { const o = new THREE.Mesh(geo, mt); o.applyMatrix4(mx); o.castShadow = shadow; o.userData.own = true; g.add(o); return o; };
    kit.mods.forEach((d, i) => { add(d.geo.body, mats.body, M.mod[i], true); add(d.geo.glass, mats.glass, M.mod[i]).renderOrder = 4; add(d.geo.inner, mats.inner, M.mod[i]); if (d.geo.board && m.board) { const bm = new THREE.MeshLambertMaterial({ map: boardTexture(m.board) }); add(d.geo.board, bm, M.mod[i]).userData.mat = bm; } if (d.geo.sign) add(d.geo.sign, mats.sign, M.mod[i]);
      for (const l of d.geo.lamps) { const b = add(new THREE.BoxGeometry(.03, .1, .24), (l.front !== d.flip) ? mats.lamp : mats.red, M.mod[i]); b.position.add(new THREE.Vector3(...l.pos).applyMatrix4(new THREE.Matrix4().extractRotation(M.mod[i]))); } });
    kit.bogies.forEach((b, i) => add(b.geo, mats.body, M.bogie[i], true)); kit.joints.forEach((j, i) => add(j.geo, mats.body, M.joint[i]));
    kit.panto.forEach(p => add(p.geo, mats.body, M.mod[p.mod].clone().multiply(new THREE.Matrix4().makeTranslation(p.x, 0, 0)), true));
    const n = kit.doors.length * 2; for (const [geo, mt] of [[kit.leaf.frame, mats.body], [kit.leaf.glass, mats.glass]] as const) { const o = new THREE.InstancedMesh(geo, mt, n); o.castShadow = mt === mats.body; o.userData.own = true; doors.push(o); g.add(o); }
    scene.add(g); shown = { g, kit, doors }; place();
  }
  /** Door leaves for the current opening. */
  function place() {
    if (!shown?.kit) return; const k = shown.kit, M = straight(k), z = halfAt(profile(k.m.look!), 1.2) - .03, tmp: THREE.Matrix4[] = [];
    for (const d of k.doors) for (const l of leaves(d, z, opening, [])) tmp.push(M.mod[d.mod].clone().multiply(l));
    for (const o of shown.doors) { tmp.forEach((m, i) => o.setMatrixAt(i, m)); o.count = tmp.length; o.instanceMatrix.needsUpdate = true; }
  }
  function view() {
    const box = el.querySelector<HTMLElement>('.tv')!, w = box.clientWidth, h = box.clientHeight;
    if (!R) { R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.outputColorSpace = THREE.SRGBColorSpace; ctl = new OrbitControls(cam, R.domElement); ctl.enableDamping = true; ctl.minDistance = 8; ctl.maxDistance = 70; ctl.maxPolarAngle = Math.PI * .49; ctl.target.set(0, 1.6, 0); ctl.autoRotate = true; ctl.autoRotateSpeed = .6; ctl.addEventListener('start', () => { ctl!.autoRotate = false; }); if (w < 600) { cam.position.set(19, 4.5, 13); ctl.target.set(7, 1.6, 0); } else cam.position.set(24, 7, 26); R.domElement.setAttribute('aria-label', t('drag')); }
    if (R.domElement.parentElement !== box) box.prepend(R.domElement);
    R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.fov = w < 600 ? 44 : 32; cam.updateProjectionMatrix();
  }
  const loop = () => { raf = requestAnimationFrame(loop); if (!R || !ctl) return; const want = open ? 1 : 0; if (opening !== want) { opening = Math.max(0, Math.min(1, opening + (want ? .025 : -.03))); place(); } ctl.update(); R.render(scene, cam); };
  function info() {
    const m = modelOf(pick), i = tramInfo(pick), row = (k: string, v: string) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, inUse = c.current() === pick;
    const stats = m.look ? [row(t('cap'), `${num(m.cap, 0)} ${t('pax')}${m.seats ? `, ${num(m.seats, 0)} ${t('seated')}` : ''}`), row(t('vmax'), `${m.kmh} ${t('kmh')}`), row(t('lw'), `${num(m.len, 2)} × ${num(m.width, 2)} m`), row(t('mods'), i.mods), row(t('lowf'), m.low ? `${m.low} %` : t('none0')), row(t('maker'), i.maker), row(t('years'), m.built), row(t(m.ordered ? 'numo' : 'numb'), m.count), row(t('cities'), i.cities)]
      : [row(t('vmax'), `${m.kmh} ${t('kmh')}`), row(t('lw'), `32 × 2,65 m`), row(t('mods'), i.mods), row(t('lowf'), '100 %'), row(t('maker'), i.maker), row(t('cities'), i.cities)];
    el.querySelector('.ti')!.innerHTML = `<h2>${i.name}</h2><p class="kd">${i.kind}</p><div class="ta">${inUse ? `<span class="iu">✓ ${t('inuse')}</span>` : `<button class="go" data-use>${t('use')}</button>`}${m.look ? `<button class="rs" data-doors aria-pressed="${!!open}">${open ? t('shutd') : t('opend')}</button>` : ''}</div><dl>${stats.join('')}</dl><h3>${t('facts')}</h3><ul>${i.facts.map(f => `<li>${f}</li>`).join('')}</ul><p class="sn">${t('simnote')} ${t('person')}</p><div class="vs">${video(pick)}</div>`;
  }
  /** A YouTube player at the bottom of the page, with YouTube's standard embed code (not youtube-nocookie.com), so viewers who are logged in get their own account, e.g. Premium without ads. It loads only when scrolled to, and only if the visitor has accepted cookies; otherwise a link to the video stands in its place. */
  function video(id: ModelId) { const vs = tramVideos(id); if (!vs.length) return '';
    return `<h3>${t(vs.length > 1 ? 'videos' : 'video')}</h3>` + vs.map(v => {
      if (!allowed()) return `<div class="yt"><a href="https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ''}" target="_blank" rel="noopener"><b>${v.title}</b><span>${t('ytopen')}</span><small>${t('ytoff')}</small></a></div>`;
      const q = new URLSearchParams({ rel: '0', hl: getLang() === 'nb' ? 'no' : 'en', ...(v.start ? { start: String(v.start) } : {}) });
      return `<div class="yt"><iframe width="560" height="315" src="https://www.youtube.com/embed/${v.id}?${q}" title="${v.title}" frameborder="0" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`; }).join(''); }
  addEventListener('consent', () => { const vs = el.querySelector('.vs'); if (vs) vs.innerHTML = video(pick); });
  function list() { el.querySelector('.tl')!.innerHTML = MODELS.map(m => { const i = tramInfo(m.id); return `<button data-m="${m.id}" aria-pressed="${m.id === pick}"><i style="background:${m.swatch}"></i><span><b>${i.name}</b><small>${i.kind}</small></span>${m.id === c.current() ? '<em>✓</em>' : ''}</button>`; }).join(''); }
  function draw() { el.innerHTML = `<header><button data-close>${t('back')}</button><h1>${t('fleett')}</h1></header><div class="tb"><nav class="tl" aria-label="${t('fleett')}"></nav><main><div class="tv"><p class="hint2">${t('drag')}</p></div><div class="ti"></div></main></div>`; list(); info(); }
  const select = (id: ModelId) => { const sl = el.querySelector('.tl')!.scrollLeft; pick = id; open = 0; opening = 0; list(); el.querySelector('.tl')!.scrollLeft = sl; info(); show(id); el.querySelector<HTMLElement>(`[data-m="${id}"]`)?.focus({ preventScroll: true }); };
  el.addEventListener('click', e => { const x = (e.target as Element).closest<HTMLElement>('[data-close],[data-m],[data-use],[data-doors]'); if (!x) return; const d = x.dataset;
    if ('close' in d) c.close(); else if (d.m) select(d.m as ModelId); else if ('use' in d) { c.choose(pick); list(); const u = el.querySelector<HTMLElement>('[data-use]')!, s = document.createElement('span'); s.className = 'iu'; s.tabIndex = -1; s.textContent = `✓ ${t('inuse')}`; u.replaceWith(s); s.focus(); } else if ('doors' in d) { open = open ? 0 : 1; x.textContent = open ? t('shutd') : t('opend'); x.setAttribute('aria-pressed', String(!!open)); } });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') c.close(); if (e.key === 'Tab') { const f = [...el.querySelectorAll<HTMLElement>('button,a,iframe')], i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } e.stopPropagation(); });
  const onResize = () => { if (!el.hidden) view(); };
  return { el,
    open() { pick = c.current(); open = 0; opening = 0; draw(); el.hidden = false; el.scrollTop = 0; view(); show(pick); addEventListener('resize', onResize); cancelAnimationFrame(raf); loop(); el.querySelector('.tl [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); el.querySelector<HTMLElement>('[data-close]')!.focus(); },
    hide() { el.hidden = true; cancelAnimationFrame(raf); removeEventListener('resize', onResize); if (R) { R.dispose(); R.forceContextLoss(); R.domElement.remove(); R = null; ctl?.dispose(); ctl = null; } },
    redraw() { if (!el.hidden) { draw(); view(); } }, get isOpen() { return !el.hidden; },
    /** For checking the models: put the camera at p looking at q, and stop the turning. */
    look(p: [number, number, number], q: [number, number, number] = [0, 1.6, 0]) { if (!ctl) return; ctl.autoRotate = false; cam.position.set(...p); ctl.target.set(...q); ctl.update(); } };
}
