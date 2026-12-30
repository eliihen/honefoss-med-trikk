import { Level } from './volume';

/** The tracks from OpenMSX, the free music set for OpenTTD, in `public/music/`, in the order they play. `s` is the length in seconds, so that the player can show it before anything is fetched. */
export const TRACKS = [
  { file: 'tttheme2', title: 'OpenTTD journey', by: '-lucas-', s: 105 },
  { file: 'keep_on_rolling', title: 'Keep on Rolling', by: 'Trolley Trev', s: 204 },
  { file: 'ttsong_iv_imuh3', title: 'Downtown cab ride', by: 'imuh3', s: 118 },
  { file: 'modern_motion', title: 'Modern Motion', by: 'Kyle Timmerman (Mr.Ksoft)', s: 156 },
  { file: 'busy_schedule', title: 'Busy Schedule', by: 'mimm', s: 134 },
  { file: 'the_fast_route', title: 'The Fast Route', by: 'mimm', s: 166 },
  { file: 'train_filled_with_cash', title: 'Train filled with cash', by: 'imuh3', s: 74 },
  { file: 'the_hobo_redfarn', title: 'The Hobo', by: 'Jim Redfarn', s: 163 },
  { file: 'city_blues_redfarn', title: 'City Blues', by: 'Jim Redfarn', s: 102 },
  { file: 'midnight_snow_run', title: 'Midnight snow run', by: 'Tistou Blomberg', s: 143 },
  { file: 'wood_whistles', title: 'Wood whistles', by: 'Tistou Blomberg', s: 131 },
  { file: 'ttsong_iii_imuh3', title: 'Skydive', by: 'imuh3', s: 68 },
  { file: 'flying_scotsman', title: 'Unidentified Flying Scotsman', by: 'imuh3', s: 96 },
  { file: 'chuggachugga', title: 'Chugga Chugga Cha-ching', by: 'imuh3', s: 88 },
  { file: 'ultimate_run', title: 'Ultimate run', by: 'Tistou Blomberg', s: 82 },
  { file: 'run_for_your_life', title: 'Excitement! Run for your life', by: 'Tistou Blomberg', s: 247 },
  { file: 'coconut_run2', title: 'Coconut run 2', by: 'Tistou Blomberg', s: 70 },
  { file: 'harp_harmony', title: "Harp harmony 'n humor", by: 'Tistou Blomberg', s: 143 },
  { file: 'mighty_giant_run', title: 'Mighty giant run', by: 'Tistou Blomberg', s: 116 },
  { file: 'linns_basket', title: "Linn's basket of treats", by: 'Tistou Blomberg', s: 251 },
  { file: 'relax_song', title: 'Plain simple relax song', by: 'Tistou Blomberg', s: 203 },
  { file: 'chemistry_lab', title: 'Deep down chemistry lab', by: 'Tistou Blomberg', s: 136 },
  { file: 'boogi_marabi_redfarn', title: 'Boogie Marabi', by: 'Jim Redfarn', s: 120 },
  { file: '5432gone_redfarn', title: '5 4 3 2 .. Gone', by: 'Jim Redfarn', s: 64 },
  { file: 'moo_redfarn', title: 'Moo Moo Boogie', by: 'Jim Redfarn', s: 150 },
  { file: 'say_what_redfarn', title: 'Say What', by: 'Jim Redfarn', s: 90 },
  { file: 'be_sharp_bw_redfarn', title: 'Be Sharp Boogie', by: 'Jim Redfarn', s: 152 },
  { file: 'careless_perc_redfarn', title: 'Careless Love', by: 'Jim Redfarn', s: 160 },
  { file: 'mosey_along_redfarn', title: 'Mosey Along', by: 'Jim Redfarn', s: 80 },
  { file: 'slow_neasy_redfarn', title: 'Slow and Easy', by: 'Jim Redfarn', s: 83 },
  { file: 'no_work_song_redfarn', title: 'No Work Song', by: 'Jim Redfarn', s: 136 },
] as const;

/** What the button for the previous track does: back to the start of this one, or to the one before if it has only just begun. */
export const before = (at: number, time: number, n: number = TRACKS.length) => time > 3 ? at : (at + n - 1) % n;

const mix = (a: number[], random: () => number) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Which track comes next: down the list, or shuffled, where every track plays once before any comes again. */
export class Order {
  private list: number[]; private pos = 0;
  constructor(private n: number, public shuffled = false, private random = Math.random) { this.list = [...Array(n).keys()]; if (shuffled) mix(this.list, random); }
  get at() { return this.list[this.pos]; }
  /** The track that is on stays on; only what follows changes. */
  shuffle(on: boolean) { const now = this.at, all = [...Array(this.n).keys()]; this.shuffled = on; this.list = on ? [now, ...mix(all.filter(i => i !== now), this.random)] : all; this.pos = on ? 0 : now; }
  next() {
    if (++this.pos < this.n) return; this.pos = 0; if (!this.shuffled) return;
    const last = this.list[this.n - 1]; mix(this.list, this.random); if (this.list[0] === last) this.list.push(this.list.shift()!);   // a new round, but not the same track twice in a row
  }
  prev() { this.pos = before(this.pos, 0, this.n); }
  /** A track from the list. When shuffled it is moved up to now, so the rest of the round is as before. */
  pick(i: number) { if (i === this.at) return; if (!this.shuffled) { this.pos = i; return; } const now = this.at; this.list = this.list.filter(k => k !== i); this.pos = this.list.indexOf(now) + 1; this.list.splice(this.pos, 0, i); }
}

/** Background music, silent until the visitor presses play, also on the next visit: only the volume and the choice of shuffling are remembered. Nothing is fetched before the player is used, and then one track at a time. Independent of the sound from the trams. `level.on` is playing, off is paused. */
export class Music {
  level = new Level('music', false, false); private order = new Order(TRACKS.length, localStorage.getItem('musicShuffle') === '1');
  private el: HTMLAudioElement | null = null; private ctx!: AudioContext; private gain!: GainNode; private failed = 0; private whole = '';
  /** Called when the track or play/pause changes, and `ticked` as the time moves on. */
  changed = () => {}; ticked = () => {};
  get at() { return this.order.at; }
  get shuffled() { return this.order.shuffled; }
  shuffle(on: boolean) { this.order.shuffle(on); localStorage.setItem('musicShuffle', on ? '1' : '0'); this.changed(); }
  get track() { return TRACKS[this.at]; }
  get time() { return this.el?.currentTime ?? 0; }
  get length() { const d = this.el?.duration; return d && isFinite(d) ? d : this.track.s; }

  /** Call from a user gesture: browsers only start audio after one. */
  wake() { if (!this.level.on || document.hidden) return; const el = this.build(); if (el.paused || this.ctx.state !== 'running') this.start(); }
  /** After a change in `level`. */
  apply() { if (this.level.on) { this.failed = 0; this.wake(); } else this.el?.pause(); this.gain?.gain.setTargetAtTime(this.loud(), this.ctx.currentTime, .03); }
  play(on: boolean) { this.level.turn(on); this.apply(); this.changed(); }
  /** Plays a track from the list. */
  pick(i: number) { this.level.turn(true); this.failed = 0; this.order.pick(i); this.go(); }
  /** The next and previous track keep playing, or stay paused. */
  next() { this.order.next(); this.go(); }
  prev() { if (before(this.at, this.time) === this.at) { this.seek(0); this.ticked(); } else { this.order.prev(); this.go(); } }
  seek(t: number) {
    const el = this.build(), r = el.seekable; el.currentTime = t;
    // some servers only send a file from the start, and then there is nothing to jump to: fetch all of it first
    if (el.readyState && t && !(r.length && r.end(r.length - 1) >= t)) { const i = this.at; void fetch(this.url).then(q => q.blob()).then(b => { if (i !== this.at || this.el !== el) return; this.load(URL.createObjectURL(b)); el.currentTime = t; if (this.level.on && !document.hidden) this.start(); }, () => {}); }
  }
  hide(hidden: boolean) { if (!this.el) return; if (hidden) this.el.pause(); else this.wake(); }

  private get url() { return `music/${this.track.file}.mp3`; }
  private loud() { return .5 * this.level.gain; }
  private go() { if (this.el) this.load(this.url); this.wake(); this.changed(); }
  private load(src: string) { if (this.whole) URL.revokeObjectURL(this.whole); this.whole = src.startsWith('blob:') ? src : ''; this.el!.src = src; }
  private build() {
    if (this.el) return this.el; const el = this.el = new Audio(this.url);
    // through a gain node, since iPhones ignore the volume of the element itself
    const C = this.ctx = new AudioContext(); this.gain = C.createGain(); this.gain.gain.value = this.loud(); C.createMediaElementSource(el).connect(this.gain).connect(C.destination);
    el.onended = () => this.next(); el.onplaying = () => { this.failed = 0; }; el.ontimeupdate = el.ondurationchange = () => this.ticked();
    // a track that cannot be fetched is skipped; when none can, the player goes back to paused
    el.onerror = () => { if (!this.level.on) return; if (++this.failed < TRACKS.length) this.next(); else { this.level.on = false; this.el = null; void C.close(); this.changed(); } };
    return el;
  }
  /** A refused start is no error: the next click or key press tries again. */
  private start() { const el = this.el!; if (el.error) el.load(); this.ctx.resume().catch(() => {}); el.play().catch(() => {}); }
}
