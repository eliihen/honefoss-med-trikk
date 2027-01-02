import { STREET } from '../sim/kirkegata';
import * as THREE from 'three'; import type { P2 } from './kit'; import { DRIVE, LOT, SQUARE, TERRACE } from './stationplan'; import { CANAL, NORTH, QUAY_RING, SOUTH } from '../sim/tippen'; import { REGION, TRENCH } from './oyaplan'; import { GRID } from '../sim/styggdalen';
/** 1 while the new station stands: the ground and the roads inside its lowered square, and the slope its car park is dug into, are then left out, and the station draws its own. */
export const uCut = { value: 0 };
/** 1 while the proposal for Tippen is shown: the ground is then left out where its canal and its quay are, and roads and paths all over it. */
export const uTippen = { value: 0 };
/** 1 from phase 1: the Øya project draws its own ground, and its path is dug into the river wall. */
export const uOya = { value: 0 };
/** 1 from phase 1: Kirkegata torg lies where the end of the street is today, so the street is left out there. */
export const uTorg = { value: 0 };
/** 1 while the new E16 junction stands: today's ground and roads are then left out in the squares that are white in the map, which has one dot per square of the grid in sim/styggdalen.ts. */
export const uE16 = { value: 0 }, uE16Map = { value: new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat) as THREE.Texture };
const E16 = [GRID.x0, GRID.n0, GRID.st * GRID.w, GRID.st * GRID.h].map(v => v.toFixed(1));
const test = (name: string, p: P2[]) => `bool ${name}(vec2 p){ const vec2 q[${p.length}]=vec2[${p.length}](${p.map(([x, n]) => `vec2(${x.toFixed(2)},${n.toFixed(2)})`).join(',')}); bool r=false; for(int i=0,j=${p.length - 1};i<${p.length};j=i++){ if((q[i].y>p.y)!=(q[j].y>p.y)&&p.x<(q[j].x-q[i].x)*(p.y-q[i].y)/(q[j].y-q[i].y)+q[i].x) r=!r; } return r; }`;
/** Adds the cut to a material whose geometry is in scene coordinates. drive: also take away the end of the old drive to the car park. */
export function cut<M extends THREE.Material>(m: M, drive = false): M {
  const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  const dug = `uniform float uTippen,uOya,uTorg;\n${drive ? test('inTorg', STREET) + '\n' : ''}${test('inOya', REGION)}\n${test('inTrench', TRENCH)}\n${test('inCanal', CANAL)}\n${test('inQuay', QUAY_RING)}\n${drive ? test('inNorth', NORTH) + '\n' + test('inSouth', SOUTH) : ''}`, dig = `\nif(uTippen>.5&&vCutP.x>-48.&&vCutP.x<114.&&vCutP.y>-154.&&vCutP.y<74.&&(inCanal(vCutP)||inQuay(vCutP)${drive ? '||inNorth(vCutP)||inSouth(vCutP)' : ''})) discard;\nif(uOya>.5&&vCutP.x>-295.&&vCutP.x<-119.&&vCutP.y>-55.&&vCutP.y<75.&&(inOya(vCutP)||inTrench(vCutP))) discard;${drive ? '\nif(uTorg>.5&&vCutP.x>-84.&&vCutP.x<-29.&&vCutP.y>-288.&&vCutP.y<-252.&&inTorg(vCutP)) discard;' : ''}`;
  m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.uniforms.uCutOn = uCut; s.uniforms.uTippen = uTippen; s.uniforms.uOya = uOya; s.uniforms.uTorg = uTorg; s.uniforms.uE16 = uE16; s.uniforms.uE16Map = uE16Map;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCutP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 cw=modelMatrix*vec4(position,1.); vCutP=vec2(cw.x,-cw.z); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vCutP; uniform float uCutOn,uE16; uniform sampler2D uE16Map;\n${test('inSquare', SQUARE)}\n${test('inTerrace', TERRACE)}\n${drive ? test('inDrive', DRIVE) : ''}\n${dug}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uCutOn>.5&&vCutP.x>-450.&&vCutP.x<-380.&&vCutP.y>70.&&vCutP.y<113.&&(inSquare(vCutP)||inTerrace(vCutP)${drive ? '||inDrive(vCutP)' : ''})) discard;\nif(uCutOn>.5&&vCutP.x>${LOT.x0.toFixed(1)}&&vCutP.x<${LOT.x1.toFixed(1)}&&vCutP.y>${LOT.n0.toFixed(1)}&&vCutP.y<${LOT.n1.toFixed(1)}) discard;${dig}\nif(uE16>.5){ vec2 e=(vCutP-vec2(${E16[0]},${E16[1]}))/vec2(${E16[2]},${E16[3]}); if(e.x>0.&&e.y>0.&&e.x<1.&&e.y<1.&&texture2D(uE16Map,e).r>.5) discard; }`); };
  m.customProgramCacheKey = () => `${key}|cut${drive}`; return m;
}
/** The colour the ground fades into along the edge of the map, and where the southern edge is (scene z). Set by the terrain. */
export const uHaze = { value: new THREE.Color() }, uSouth = { value: 1e9 };
/** Lets something that runs out over the southern edge fade into the haze with the ground. */
export function mist<M extends THREE.Material>(m: M): M {
  const inner = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${key}|mist`;
  m.onBeforeCompile = (s, r) => { inner.call(m, s, r); s.uniforms.uHaze = uHaze; s.uniforms.uSouth = uSouth; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vMist;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 mistAt=vec4(position,1.);\n#ifdef USE_INSTANCING\nmistAt=instanceMatrix*mistAt;\n#endif\nvMist=(modelMatrix*mistAt).z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMist; uniform vec3 uHaze; uniform float uSouth;').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(uHaze,gl_FragColor.rgb,smoothstep(20.,1500.,uSouth-vMist));\n#include <tonemapping_fragment>'); };
  return m;
}
