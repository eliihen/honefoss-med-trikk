/** Where the sliders start. They can go up to 1, about twice as loud. */
export const USUAL = .7;

/** One channel in the mixer: on or off, and how loud. Remembered in localStorage as `key` and `keyVolume`; with `keep` false only the volume is, and it is always `on` as given when the page opens. */
export class Level {
  on: boolean; vol: number;
  constructor(private key: string, on: boolean, private keep = true) {
    const o = localStorage.getItem(key), v = parseFloat(localStorage.getItem(`${key}Volume`) ?? ''); this.on = keep && o ? o === 'on' : on; this.vol = v > 0 && v <= 1 ? v : USUAL;
  }
  /** What to multiply the sound by; 1 at the usual place on the slider. Squared, since that is closer to how loudness is heard. */
  get gain() { return this.on ? (this.vol / USUAL) ** 2 : 0; }
  get heard() { return this.on && this.vol > 0; }
  turn(on: boolean) { this.on = on; if (on && !this.vol) this.vol = USUAL; this.save(); }
  /** The slider: all the way down is off, and up from there is on again. */
  slide(v: number) { this.vol = v; this.on = v > 0; this.save(); }
  /** Only how loud, for the music: the slider neither starts nor pauses it. */
  set(v: number) { this.vol = v; this.save(); }
  private save() { if (this.keep) localStorage.setItem(this.key, this.on ? 'on' : 'off'); if (this.vol) localStorage.setItem(`${this.key}Volume`, String(this.vol)); }
}

/** A click on the sound button: everything off, or, from silence, only the sound of the town. Music is never turned on this way. */
export function quick(town: Level, music: Level) { const quiet = !town.heard && !music.heard; music.turn(false); town.turn(quiet); }
