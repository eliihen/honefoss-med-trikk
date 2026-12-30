/** The tracks from OpenMSX, the free music set for OpenTTD, in `public/music/`. The first one always opens the show. */
export const TRACKS = [
  { file: 'tttheme2', title: 'OpenTTD journey', by: '-lucas-' },
  { file: 'keep_on_rolling', title: 'Keep on Rolling', by: 'Trolley Trev' },
  { file: 'ttsong_iv_imuh3', title: 'Downtown cab ride', by: 'imuh3' },
  { file: 'modern_motion', title: 'Modern Motion', by: 'Kyle Timmerman (Mr.Ksoft)' },
  { file: 'busy_schedule', title: 'Busy Schedule', by: 'mimm' },
  { file: 'the_fast_route', title: 'The Fast Route', by: 'mimm' },
  { file: 'train_filled_with_cash', title: 'Train filled with cash', by: 'imuh3' },
  { file: 'the_hobo_redfarn', title: 'The Hobo', by: 'Jim Redfarn' },
  { file: 'city_blues_redfarn', title: 'City Blues', by: 'Jim Redfarn' },
  { file: 'midnight_snow_run', title: 'Midnight snow run', by: 'Tistou Blomberg' },
  { file: 'wood_whistles', title: 'Wood whistles', by: 'Tistou Blomberg' },
] as const;

/** The theme first, then the others in random order. */
export function playlist(random = Math.random) { const o = TRACKS.map((_, i) => i); for (let i = o.length - 1; i > 1; i--) { const j = 1 + Math.floor(random() * i); [o[i], o[j]] = [o[j], o[i]]; } return o; }

/** Background music, off until the visitor turns it on. Nothing is fetched before that, and then one track at a time. Independent of the sound from the trams. */
export class Music {
  on = localStorage.getItem('music') === 'on';
  private el: HTMLAudioElement | null = null; private order = playlist(); private at = 0; private failed = 0;
  /** `changed` is called when another track starts, or when the music gives up. */
  constructor(private changed: () => void) {}
  get track() { return TRACKS[this.order[this.at]]; }

  /** Call from a user gesture: browsers only start audio after one. */
  wake() { if (!this.on || document.hidden) return; if (!this.el) this.build(); if (this.el!.paused) this.start(); }
  toggle() { this.set(!this.on); if (this.on) { this.failed = 0; this.wake(); } else this.el?.pause(); }
  next() { this.at = (this.at + 1) % this.order.length; if (this.el) { this.el.src = `music/${this.track.file}.mp3`; if (this.on && !document.hidden) this.start(); } this.changed(); }
  hide(hidden: boolean) { if (!this.el) return; if (hidden) this.el.pause(); else this.wake(); }

  private set(on: boolean) { this.on = on; localStorage.setItem('music', on ? 'on' : 'off'); }
  private build() {
    const el = this.el = new Audio(`music/${this.track.file}.mp3`); el.volume = .5;
    el.onended = () => this.next(); el.onplaying = () => { this.failed = 0; };
    // a track that cannot be fetched is skipped; when none can, the button goes back to off
    el.onerror = () => { if (!this.on) return; if (++this.failed < TRACKS.length) this.next(); else { this.on = false; this.el = null; this.changed(); } };
  }
  /** A refused start is no error: the next click or key press tries again. */
  private start() { this.el!.play().catch(() => {}); }
}
