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
] as const;

/** What the button for the previous track does: back to the start of this one, or to the one before if it has only just begun. */
export const before = (at: number, time: number, n: number = TRACKS.length) => time > 3 ? at : (at + n - 1) % n;

/** Background music, off until the visitor plays it. Nothing is fetched before the player is used, and then one track at a time. Independent of the sound from the trams. `level.on` is playing, off is paused. */
export class Music {
  level = new Level('music', false); at = 0;
  private el: HTMLAudioElement | null = null; private ctx!: AudioContext; private gain!: GainNode; private failed = 0; private whole = '';
  /** Called when the track or play/pause changes, and `ticked` as the time moves on. */
  changed = () => {}; ticked = () => {};
  get track() { return TRACKS[this.at]; }
  get time() { return this.el?.currentTime ?? 0; }
  get length() { const d = this.el?.duration; return d && isFinite(d) ? d : this.track.s; }

  /** Call from a user gesture: browsers only start audio after one. */
  wake() { if (!this.level.on || document.hidden) return; const el = this.build(); if (el.paused || this.ctx.state !== 'running') this.start(); }
  /** After a change in `level`. */
  apply() { if (this.level.on) { this.failed = 0; this.wake(); } else this.el?.pause(); this.gain?.gain.setTargetAtTime(this.loud(), this.ctx.currentTime, .03); }
  play(on: boolean) { this.level.turn(on); this.apply(); this.changed(); }
  /** Plays a track from the list. */
  pick(i: number) { this.level.turn(true); this.failed = 0; this.go(i); }
  /** The next and previous track keep playing, or stay paused. */
  next() { this.go((this.at + 1) % TRACKS.length); }
  prev() { const i = before(this.at, this.time); if (i === this.at && this.el) { this.seek(0); this.ticked(); } else this.go(i); }
  seek(t: number) {
    const el = this.build(), r = el.seekable; el.currentTime = t;
    // some servers only send a file from the start, and then there is nothing to jump to: fetch all of it first
    if (el.readyState && t && !(r.length && r.end(r.length - 1) >= t)) { const i = this.at; void fetch(this.url).then(q => q.blob()).then(b => { if (i !== this.at || this.el !== el) return; this.load(URL.createObjectURL(b)); el.currentTime = t; if (this.level.on && !document.hidden) this.start(); }, () => {}); }
  }
  hide(hidden: boolean) { if (!this.el) return; if (hidden) this.el.pause(); else this.wake(); }

  private get url() { return `music/${this.track.file}.mp3`; }
  private loud() { return .5 * this.level.gain; }
  private go(i: number) { this.at = i; if (this.el) this.load(this.url); this.wake(); this.changed(); }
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
