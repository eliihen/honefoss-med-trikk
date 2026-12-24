import * as THREE from 'three'; import { shadowView } from './still';
const C = (h: string) => new THREE.Color(h), mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Sun, sky and light for mid-May in Hønefoss (60.17° N, solar noon about 13:15 summer time). */
export class Sky {
  sun = new THREE.DirectionalLight(); hemi = new THREE.HemisphereLight(); dome: THREE.Mesh; dir = new THREE.Vector3(); night = 0; fog = new THREE.FogExp2(0xffffff, .00005); amb = 1; sky = new THREE.Color(); sunCol = new THREE.Color(); cloud = 0; hor = new THREE.Color();
  private u = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: this.dir }, uGlow: { value: new THREE.Color() }, uCloud: { value: 1 }, uNight: { value: 0 }, uTime: { value: 0 }, uNoise: { value: null as THREE.Texture | null } };
  constructor(scene: THREE.Scene, noise: THREE.Texture) {
    this.u.uNoise.value = noise;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform vec3 uTop,uHor,uSun,uGlow; uniform float uNight,uTime,uCloud; uniform sampler2D uNoise; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(uHor,uTop,1.-pow(1.-y,3.2)); float a=max(dot(v,uSun),0.); c+=uGlow*(pow(a,6.)*.30+pow(a,60.)*.4)+vec3(1.,.93,.8)*smoothstep(.9998,.99995,a)*5.*(1.-uNight)*(1.-uCloud);
        if(v.y>.015){ vec2 q=v.xz/(v.y+.16); float n=texture2D(uNoise,q*.11+uTime*.0004).r*.6+texture2D(uNoise,q*.33+vec2(uTime*.0007,0.)).r*.3+texture2D(uNoise,q*1.1).r*.12; float cl=smoothstep(.56,.76,n)*smoothstep(.015,.16,v.y); vec3 cc=mix(uHor*1.05+vec3(.10)*(1.-uNight),uGlow+uHor*.55,pow(a,3.)*.6); c=mix(c,cc,cl*.62*(1.-uNight*.7)); }
        if(uCloud>0.){ vec2 q=v.xz/(max(v.y,0.)+.11); float n=texture2D(uNoise,q*.045+vec2(uTime*.0005,0.)).r*.5+texture2D(uNoise,q*.13+uTime*.0006).r*.32+texture2D(uNoise,q*.42).r*.18; float m=mix(.92,.52+.98*smoothstep(.34,.66,n),smoothstep(0.,.10,v.y)); vec3 g=mix(vec3(dot(uHor,vec3(.3,.5,.2))),uHor,.35)*m*mix(1.,.86,smoothstep(.0,.8,v.y)); g*=mix(1.,2.7+1.5*smoothstep(.45,.62,n)*smoothstep(.0,.12,v.y),1.-uNight); c=mix(c,g,uCloud*.96); }
        if(uNight>.4){ vec2 g=floor(vec2(atan(v.x,v.z)*260.,v.y*300.)); float s=step(.9975,h(g)); c+=vec3(.8,.85,1.)*s*(uNight-.4)*y*1.4*(1.-uCloud); }
        gl_FragColor=vec4(c,1.); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10;
    this.sun.castShadow = true; shadowView.frustum = this.sun.shadow.getFrustum(); this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .12; scene.add(this.sun, this.sun.target, this.hemi, this.dome); scene.fog = this.fog;
  }
  set(hour: number, focus: THREE.Vector3, radius: number, t: number) {
    const lat = 60.17 * Math.PI / 180, dec = 19 * Math.PI / 180, H = (hour - 13.25) * Math.PI / 12, sinA = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), alt = Math.asin(sinA);
    const e = -Math.cos(dec) * Math.sin(H), n = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H); const L = Math.hypot(e, n); this.dir.set(e / L * Math.cos(alt), sinA, -n / L * Math.cos(alt));
    const deg = alt * 57.3, day = ss(-1, 14, deg), low = ss(-7, 1, deg) * (1 - ss(7, 24, deg)); this.night = 1 - ss(-8, 4, deg);
    const top = mix(mix(C('#0a1428'), C('#3f6c9c'), ss(-9, 5, deg)), C('#4f92cb'), day), hor = mix(mix(C('#1a2742'), C('#eeb98a'), ss(-9, 2, deg)), C('#cfe2ea'), ss(5, 24, deg));
    this.u.uTop.value.copy(top); this.u.uHor.value.copy(hor); this.hor.copy(hor); this.u.uGlow.value.copy(C('#ff9a4a')).multiplyScalar(low); this.u.uNight.value = this.night; this.u.uTime.value = t; this.sky.copy(top).lerp(hor, .55);
    this.sunCol.copy(mix(C('#ff9350'), C('#fff3e0'), ss(1, 22, deg))); const up = ss(-1.5, 5, deg); this.sun.color.copy(up > .02 ? this.sunCol : C('#8fa8d8')); this.sun.intensity = up > .02 ? 3.3 * up * (.62 + .38 * day) : .28;
    this.amb = .16 + .84 * ss(-7, 10, deg); this.hemi.color.copy(mix(C('#7f9ed0'), mix(C('#c3cfe0'), C('#d8e8f4'), day), 1 - this.night)); this.hemi.groundColor.copy(mix(C('#26304a'), C('#9a927e'), 1 - this.night)); this.hemi.intensity = .55 + 1.35 * (1 - this.night) * (.98 + .02 * day);
    const k = this.cloud; this.u.uCloud.value = k; if (k > 0) { const g = (c: THREE.Color, a: number, m: number) => { const l = c.r * .3 + c.g * .5 + c.b * .2; c.lerp(new THREE.Color(l * .985, l, l * 1.03), a * k).multiplyScalar(1 - (1 - m) * k); }; g(this.hor, .7, .93); g(this.sky, .85, 1.22); g(this.hemi.color, .7, 1); this.sun.intensity *= 1 - .76 * k; this.hemi.intensity *= 1 + .72 * k; g(this.sunCol, .8, .12); hor.copy(this.hor); top.copy(this.sky); this.u.uGlow.value.multiplyScalar(1 - .85 * k); }
    this.fog.color.copy(hor).lerp(top, .3); this.fog.density = .00005 + .00010 * k; const d = up > .02 ? this.dir : new THREE.Vector3(.4, .7, -.3).normalize();
    // the shadow map follows the focus in whole texels, so shadows do not crawl
    const r = Math.max(40, Math.min(1100, radius)), q = r * 2 / 2048, right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), upv = d.clone().cross(right), a = Math.round(focus.dot(right) / q) * q, b = Math.round(focus.dot(upv) / q) * q, f = right.multiplyScalar(a).add(upv.multiplyScalar(b)).add(d.clone().multiplyScalar(focus.dot(d)));
    const cam = this.sun.shadow.camera; this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(d, 900); if (cam.right !== r) { cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 50; cam.far = 1900; cam.updateProjectionMatrix(); this.sun.shadow.normalBias = Math.min(.9, .05 + r / 900); } this.sun.target.updateMatrixWorld();
  }
}
