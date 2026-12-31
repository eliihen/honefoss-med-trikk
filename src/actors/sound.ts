import * as THREE from 'three';
import { Level } from './volume';
import type { Sim, Tram } from '../sim/sim';

/**
 * Synthesised, positional sound: nearby trams (rolling, motor whine, flange squeal in curves,
 * bell on departure, door beeps). No sound files.
 */
const TRAMS = 4, HEAR = 320;
interface TramVoice { id: number; pan: PannerNode; roll: GainNode; rollF: BiquadFilterNode; whine: GainNode; wo: OscillatorNode[]; squeal: GainNode; so: OscillatorNode; hum: GainNode }

export class Sound {
  level = new Level('sound', true);
  private ctx: AudioContext | null = null; private master!: GainNode; private brown!: AudioBuffer;
  private trams: TramVoice[] = []; private seen = new Map<number, { state: string; doors: number; ring: number }>();
  private real = 0; private ear = new THREE.Vector3(); private fwd = new THREE.Vector3(); private up = new THREE.Vector3();
  private a = { x: 0, y: 0, z: 0 }; private b = { x: 0, y: 0, z: 0 };

  /** Call from a user gesture: browsers only start audio after one. */
  wake() { if (!this.level.on) return; if (!this.ctx) this.build(); else if (this.ctx.state === 'suspended') void this.ctx.resume(); }
  /** After a change in `level`. How loud is read every frame. */
  apply() { if (this.level.on) this.wake(); else void this.ctx?.suspend(); }
  /** Silence while another page covers the town. */
  mute() { if (this.ctx?.state === 'running') this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .15); }
  hide(hidden: boolean) { if (!this.ctx) return; if (hidden || !this.level.on) void this.ctx.suspend(); else void this.ctx.resume(); }

  private build() {
    const C = this.ctx = new AudioContext(); this.master = C.createGain(); this.master.gain.value = 0;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; this.master.connect(comp).connect(C.destination);
    const n = C.sampleRate * 4; this.brown = C.createBuffer(1, n, C.sampleRate);
    const bd = this.brown.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; bd[i] = l * 3.5; }
    const loop = (buf: AudioBuffer) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = 0; s.start(0, Math.random() * 3); return s; };
    const panner = (ref: number) => { const p = C.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.1; p.maxDistance = 5000; p.connect(this.master); return p; };
    for (let i = 0; i < TRAMS; i++) {
      const pan = panner(10), roll = C.createGain(), rollF = C.createBiquadFilter(), whine = C.createGain(), wf = C.createBiquadFilter(), squeal = C.createGain(), hum = C.createGain();
      rollF.type = 'lowpass'; rollF.Q.value = .7; loop(this.brown).connect(rollF).connect(roll).connect(pan); roll.gain.value = 0;
      wf.type = 'bandpass'; wf.Q.value = 3; wf.connect(whine).connect(pan); whine.gain.value = 0;
      const wo = [1, 2.01, 3.02].map((k, j) => { const o = C.createOscillator(); o.type = j ? 'sine' : 'triangle'; o.frequency.value = 200 * k; const g = C.createGain(); g.gain.value = [1, .45, .2][j]; o.connect(g).connect(wf); o.start(); return o; });
      const so = C.createOscillator(); so.frequency.value = 2900 + i * 170; const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = 5 + i; lg.gain.value = 45; lfo.connect(lg).connect(so.frequency); lfo.start(); so.connect(squeal).connect(pan); so.start(); squeal.gain.value = 0;
      [100, 200, 300].forEach((f, j) => { const o = C.createOscillator(); o.frequency.value = f; const g = C.createGain(); g.gain.value = [.5, .3, .12][j]; o.connect(g).connect(hum); o.start(); }); hum.connect(pan); hum.gain.value = 0;
      this.trams.push({ id: 0, pan, roll, rollF, whine, wo, squeal, so, hum });
    }
  }

  private place(p: PannerNode, x: number, y: number, z: number, t: number, jump = false) { for (const [q, v] of [[p.positionX, x], [p.positionY, y], [p.positionZ, z]] as const) { q.cancelScheduledValues(t); if (jump) q.setValueAtTime(v, t); else q.setTargetAtTime(v, t, .05); } }

  /** Bell (two strikes) or door beeps at a point. */
  private shot(kind: 'bell' | 'doors', x: number, y: number, z: number) {
    const C = this.ctx!, t = C.currentTime, p = C.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 10; p.rolloffFactor = 1.1; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(this.master);
    const strike = (t0: number, f: number, parts: [number, number, number][], amp: number) => { for (const [k, a, d] of parts) { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(amp * a, t0 + .004); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g).connect(p); o.start(t0); o.stop(t0 + d + .05); } };
    if (kind === 'bell') { const B: [number, number, number][] = [[1, 1, 1.4], [2.76, .45, .7], [5.4, .25, .35], [8.9, .1, .2]]; strike(t, 980, B, .28); strike(t + .32, 980, B, .24); }
    else for (let i = 0; i < 3; i++) strike(t + i * .26, 1480, [[1, 1, .16], [2, .2, .1]], .09);
    setTimeout(() => p.disconnect(), 3000);
  }

  /** Never lets an audio hiccup stop the frame loop. */
  update(dt: number, sim: Sim, cam: THREE.Camera, focus: THREE.Vector3, D: number, running: boolean, mute: boolean) { try { this.run(dt, sim, cam, focus, D, running, mute); } catch (err) { console.warn('sound', err); this.level.on = false; void this.ctx?.suspend(); } }
  private run(dt: number, sim: Sim, cam: THREE.Camera, focus: THREE.Vector3, D: number, running: boolean, mute: boolean) {
    const C = this.ctx; if (!C || C.state !== 'running') return; const t = C.currentTime; this.real += dt;
    // the ear sits between the focus and the camera, at most 45 m from the focus; far-out views fade to silence
    const e = this.ear.copy(cam.position).sub(focus), L = e.length(); e.multiplyScalar(Math.min(1, 45 / (L || 1))).add(focus);
    cam.getWorldDirection(this.fwd); this.up.set(0, 1, 0).applyQuaternion(cam.quaternion); const li = C.listener;
    if (li.positionX) { li.positionX.setTargetAtTime(e.x, t, .05); li.positionY.setTargetAtTime(e.y, t, .05); li.positionZ.setTargetAtTime(e.z, t, .05); li.forwardX.setTargetAtTime(this.fwd.x, t, .05); li.forwardY.setTargetAtTime(this.fwd.y, t, .05); li.forwardZ.setTargetAtTime(this.fwd.z, t, .05); li.upX.setTargetAtTime(this.up.x, t, .05); li.upY.setTargetAtTime(this.up.y, t, .05); li.upZ.setTargetAtTime(this.up.z, t, .05); }
    else { li.setPosition(e.x, e.y, e.z); li.setOrientation(this.fwd.x, this.fwd.y, this.fwd.z, this.up.x, this.up.y, this.up.z); }
    this.master.gain.setTargetAtTime(mute ? 0 : .9 * this.level.gain * THREE.MathUtils.clamp((1100 - D) / 800, 0, 1), t, .25);

    // trams: the nearest few get a voice; a voice keeps its tram while it stays in range
    const near = sim.trams.map(tr => { tr.path.at(tr.s - 16, this.a); return { tr, x: this.a.x, y: this.a.y + 1, z: this.a.z, d: Math.hypot(this.a.x - e.x, this.a.y - e.y, this.a.z - e.z) }; }).filter(o => o.d < HEAR && o.tr.state !== 'idle').sort((p, q) => p.d - q.d).slice(0, TRAMS);
    const ids = new Set(near.map(o => o.tr.id)); for (const v of this.trams) if (v.id && !ids.has(v.id)) v.id = 0;
    for (const o of near) { let v = this.trams.find(w => w.id === o.tr.id); if (!v) { v = this.trams.find(w => !w.id)!; v.id = o.tr.id; this.place(v.pan, o.x, o.y, o.z, t, true); } this.voiceTram(v, o.tr, o.x, o.y, o.z, t, running); }
    for (const v of this.trams) if (!v.id) for (const g of [v.roll, v.whine, v.squeal, v.hum]) g.gain.setTargetAtTime(0, t, .3);
    for (const o of near) this.events(o.tr, o.x, o.y, o.z, o.d, running);

  }

  private voiceTram(v: TramVoice, tr: Tram, x: number, y: number, z: number, t: number, running: boolean) {
    this.place(v.pan, x, y, z, t); const sp = running ? tr.v : 0, k = Math.min(1, sp / 14), push = running ? Math.min(1, Math.abs(tr.acc) / .9) : 0;
    v.rollF.frequency.setTargetAtTime(160 + sp * 32, t, .2); v.roll.gain.setTargetAtTime(.55 * k * (.6 + .4 * k), t, .2);
    const f = 140 + sp * 48; v.wo.forEach((o, j) => o.frequency.setTargetAtTime(f * [1, 2.01, 3.02][j], t, .1)); v.whine.gain.setTargetAtTime(sp > .3 ? .05 * push * (1 - .5 * k) + .012 * k : 0, t, .15);
    v.hum.gain.setTargetAtTime(.02, t, .5);
    // flange squeal in tight curves, and the last moment of braking; it comes and goes
    tr.path.at(tr.s - 6, this.a); tr.path.at(tr.s + 6, this.b); const h1 = Math.atan2(this.b.z - this.a.z, this.b.x - this.a.x); tr.path.at(tr.s - 18, this.b); const h0 = Math.atan2(this.a.z - this.b.z, this.a.x - this.b.x);
    let dh = Math.abs(h1 - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh; const curv = dh / 12, wob = Math.max(0, Math.sin(this.real * .9 + tr.id * 1.7) * .5 + Math.sin(this.real * 2.3 + tr.id) * .5);
    const sq = (curv > 1 / 60 && sp > 1.5 ? Math.min(1, (curv - 1 / 60) * 70) * Math.min(1, sp / 5) * wob : 0) + (running && tr.acc < -.4 && sp < 2.5 && sp > .15 ? .5 : 0);
    v.squeal.gain.setTargetAtTime(.035 * Math.min(1, sq), t, .08); v.so.detune.setTargetAtTime(sp * 8, t, .3);
  }

  private events(tr: Tram, x: number, y: number, z: number, d: number, running: boolean) {
    const p = this.seen.get(tr.id) ?? { state: tr.state, doors: tr.doors, ring: -9 }; this.seen.set(tr.id, p);
    if (running && d < 220) {
      if (p.doors >= .999 && tr.doors < .999 && tr.state === 'dwell') this.shot('doors', x, y, z);
      if (p.state === 'dwell' && tr.state === 'run' && this.real - p.ring > 6) { p.ring = this.real; this.shot('bell', x, y + 1.5, z); }
    }
    p.state = tr.state; p.doors = tr.doors; if (this.seen.size > 400) this.seen.clear();
  }

}
