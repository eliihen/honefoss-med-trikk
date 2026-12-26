import * as THREE from 'three'; import type { Patch } from './terrain'; import { cell, normals } from './ribbon';
/** The measured water: points in decimetres, their heights in fiftieths of a metre, and triangles. */
const read = (buf: ArrayBuffer) => { const dv = new DataView(buf), n = dv.getUint32(0, true), ni = dv.getUint32(4, true); return { n, xy: new Int32Array(buf, 8, n * 2), h: new Uint16Array(buf, 8 + n * 8, n), ix: new Uint32Array(buf, 8 + n * 8 + n * 2 + (n % 2 ? 2 : 0), ni) }; };
/** Water level lookup on a 16 m hash, for bridge piers and cameras. */
export class Levels {
  private cells = new Map<number, number>();
  constructor(buf: ArrayBuffer, private patch: Patch | null = null) { const { n, xy, h } = read(buf); for (let i = 0; i < n; i++) this.cells.set(cell(Math.round(xy[i * 2] / 160), Math.round(-xy[i * 2 + 1] / 160)), h[i] / 50); }
  level(x: number, z: number) { if (this.patch?.has(x, z)) return this.patch.level(x, z); const i = Math.round(x / 16), j = Math.round(z / 16); for (let r = 0; r < 2; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const v = this.cells.get(cell(i + a, j + b)); if (v !== undefined) return v; } return null; }
}
/** River and lakes. Colour and foam follow the slope of the measured water surface, so the falls whiten by themselves. */
export class Water extends Levels {
  mesh: THREE.Group = new THREE.Group(); mist: THREE.Points; uniforms = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uSky: { value: new THREE.Color('#9fc4d8') }, uAmb: { value: 1 }, uGain: { value: 1.9 }, uNoise: { value: null as THREE.Texture | null }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, uCut: { value: new THREE.Vector4(1e9, 1e9, 1e9, 1e9) } };
  falls = new THREE.Vector3(-120, 80, 0);
  constructor(buf: ArrayBuffer, noise: THREE.Texture, patch: Patch | null = null) {
    super(buf, patch); const { n, xy, h, ix } = read(buf);
    const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = xy[i * 2] / 10; p[i * 3 + 1] = h[i] / 50; p[i * 3 + 2] = -xy[i * 2 + 1] / 10; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setAttribute('normal', new THREE.BufferAttribute(normals(p, ix), 3)); this.uniforms.uNoise.value = noise;
    if (patch) this.uniforms.uCut.value.copy(patch.box()); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(n).fill(-1), 1)); const make = (hero: boolean) => new THREE.ShaderMaterial({ defines: hero ? { HERO: 1 } : {}, uniforms: this.uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: `attribute float aF; varying float vF; varying vec3 vP; varying vec3 vN; void main(){ vF=aF; vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying float vF; uniform vec4 uCut; varying vec3 vP; varying vec3 vN; uniform float uTime,uAmb,fogDensity; uniform float uGain; uniform vec3 uSun,uSunCol,uSky,fogColor; uniform sampler2D uNoise;
      void main(){
      #ifndef HERO
      if(vP.x>uCut.x&&vP.x<uCut.z&&vP.z>uCut.y&&vP.z<uCut.w) discard;
      #endif
      vec3 n=normalize(vN); if(n.y<0.)n=-n; float s=length(n.xz); vec2 dir=s>.004?n.xz/s:vec2(.6,-.3), F=vec2(.91,.41); float sp=mix(.35,5.,smoothstep(.02,.5,s)); float d=length(cameraPosition-vP);
        float a=fract(uTime*.25),b=fract(uTime*.25+.5); vec2 q=vP.xz; vec2 ro=vec2(dot(q,F),dot(q,vec2(-F.y,F.x))*1.9);
        float na=texture2D(uNoise,(q-dir*sp*(a-.5)*4.)/7.).r, nb=texture2D(uNoise,(q-dir*sp*(b-.5)*4.)/7.+.37).r; float nz=mix(nb,na,1.-abs(2.*a-1.));
        vec2 fl=vec2(dot(dir,F),dot(dir,vec2(-F.y,F.x)))*sp*3.; float nc=mix(texture2D(uNoise,(ro-fl*(b-.5))/11.+.61).r,texture2D(uNoise,(ro-fl*(a-.5))/11.).r,1.-abs(2.*a-1.)); vec2 r2=vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6); float n4=texture2D(uNoise,(r2-dir*uTime*sp*.25)/43.).r, n5=texture2D(uNoise,(r2.yx+vec2(uTime*.3,0.))/17.3).r; nc=.5+(nc*.34+n4*.36+n5*.30-.5)*2.1; float big=texture2D(uNoise,(q-dir*uTime*.4)/61.).r;
        float near=smoothstep(900.,40.,d); float f1=texture2D(uNoise,q/1.9+vec2(uTime*.11,uTime*.07)).r, f2=texture2D(uNoise,q.yx/2.7-vec2(uTime*.09,-uTime*.05)).r, nr=smoothstep(420.,60.,d); vec3 wn=normalize(vec3((nz-.5)*.34*near+(big-.5)*.16+(f1-.5)*.85*nr,1.,(nb-.5)*.30*near+(big-.5)*.12+(f2-.5)*.85*nr)+vec3(n.x,0.,n.z)); vec3 v=normalize(cameraPosition-vP);
        float fr=.04+.96*pow(1.-max(dot(wn,v),0.),5.); vec3 deep=vec3(.011,.010,.008); float shade=.42; 
        #if defined(HERO) && !defined(CALM)
        shade=mix(.30,1.,max(smoothstep(20.,42.,q.x)*mix(.5,1.25,smoothstep(62.,40.,q.x)),.5*smoothstep(-215.,-240.,q.x)))*mix(.03,1.,smoothstep(0.,16.,max(q.x-47.,-q.y-3.)));
        #endif
        float ra=texture2D(uNoise,vec2(q.x/2.9+uTime*.035,q.y/8.+uTime*.02)).r*.5+texture2D(uNoise,vec2(q.x/1.2-uTime*.06,q.y/3.4)).r*.3+big*.2, rk=smoothstep(.40,.61,ra); vec3 col=mix(deep*uAmb,uSky*uAmb*shade*uGain,clamp(fr*mix(1.1,.50+1.75*rk,nr)+.004,0.,.95));
        vec3 hv=normalize(v+uSun); col+=uSunCol*pow(max(dot(wn,hv),0.),220.)*1.6*step(0.,uSun.y);
        float foam=smoothstep(.045,.30,s+(nc-.5)*.22)*smoothstep(.36,.62,nc+s*.75); foam=max(foam,smoothstep(.34,.8,s)*(.38+1.0*(nc-.3)));
        
        #ifdef HERO
        vec2 fd=s>.004?n.xz/s:vec2(.9,.1); vec2 st=vec2(dot(q,vec2(-fd.y,fd.x)),dot(q,fd)); float w1=texture2D(uNoise,vec2(st.x/3.1,(st.y-uTime*3.4)/15.)).r, w2=texture2D(uNoise,(q-fd*uTime*2.2)/6.3).r, w3=texture2D(uNoise,(q-fd*uTime*1.1)/23.).r; float t=w1*.40+w2*.34+w3*.26; foam=smoothstep(.30,.74,vF*1.16+(t-.5)*1.25*smoothstep(0.,.3,vF)); foam=max(foam,smoothstep(.62,.70,t)*.20*smoothstep(.02,.2,vF)); foam*=.50+1.25*(w2-.26); foam*=.42+1.1*smoothstep(.36,.58,w1); foam*=smoothstep(.02,.45,vF+(w3-.42)*.9);
        #endif
        vec3 white=vec3(1.75,1.72,1.56)*(uAmb*.62+uSunCol*.42*max(dot(n,uSun),.25)*step(0.,uSun.y)); col=mix(col,white,clamp(foam,0.,1.)*.95);
        float f=1.-exp(-fogDensity*fogDensity*d*d); gl_FragColor=vec4(mix(col,fogColor,f),1.); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(g, make(false)); o.frustumCulled = false; o.renderOrder = 1; this.mesh.add(o);
    if (patch) { const { w, n: N, wy, foam } = patch, id = new Int32Array(w * N).fill(-1), P: number[] = [], F: number[] = [], I: number[] = [], v = (k: number) => { if (id[k] < 0) { id[k] = F.length; P.push(patch.x0 + k % w, wy[k], patch.z0 + Math.floor(k / w)); F.push(foam[k] / 255); } return id[k]; }; for (let r = 0; r + 1 < N; r++) for (let c = 0; c + 1 < w; c++) { const a = r * w + c, b = a + 1, d = a + w, e = d + 1; if (wy[a] > 1 && wy[b] > 1 && wy[d] > 1 && wy[e] > 1) { const A = v(a), B = v(b), D = v(d), E = v(e); I.push(A, D, B, B, D, E); } }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1)); h.setIndex(I); h.setAttribute('normal', new THREE.BufferAttribute(normals(h.getAttribute('position').array as Float32Array, h.getIndex()!.array as Uint32Array), 3)); const q = new THREE.Mesh(h, make(true)); q.renderOrder = 1; this.mesh.add(q); }
    // spray where the drop is steepest near the town falls
    const nn = g.getAttribute('normal'), spots: number[] = []; for (let i = 0; i < n; i++) if (Math.abs(p[i * 3] + 90) < 130 && Math.abs(p[i * 3 + 2] + 75) < 130 && Math.abs(nn.getY(i)) < .93) spots.push(i);
    if (spots.length) { this.falls.set(0, 0, 0); for (const i of spots) this.falls.add(new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); this.falls.divideScalar(spots.length); }
    const M = 260, mp = new Float32Array(M * 3), ms = new Float32Array(M); for (let k = 0; k < M; k++) { const i = spots.length ? spots[(k * 7919) % spots.length] : 0; mp[k * 3] = p[i * 3] + Math.sin(k * 5.1) * 7; mp[k * 3 + 1] = p[i * 3 + 1] - 1; mp[k * 3 + 2] = p[i * 3 + 2] + Math.cos(k * 3.7) * 7; ms[k] = (k * .618) % 1; }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('seed', new THREE.BufferAttribute(ms, 1));
    this.mist = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: this.uniforms.uTime, uAmb: this.uniforms.uAmb, uH: { value: 800 } },
      vertexShader: `attribute float seed; uniform float uTime,uH; varying float vA; void main(){ float t=fract(uTime*.16+seed); vec3 p=position+vec3(sin(seed*40.)*4.*t,t*(5.+6.*seed),cos(seed*60.)*4.*t+1.5*t); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(220.,uH*(2.+7.*t)/-m.z); vA=t*(1.-t)*.5*smoothstep(4.,30.,-m.z); }`,
      fragmentShader: `varying float vA; uniform float uAmb; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.92,.95,.97)*(.25+.75*uAmb),vA*smoothstep(1.,0.,r)); }` })); this.mist.frustumCulled = false; this.mist.renderOrder = 5;
  }
}
