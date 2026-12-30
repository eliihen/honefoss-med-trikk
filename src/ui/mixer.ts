import type { Music } from '../actors/music';
import type { Sound } from '../actors/sound';
import { quick } from '../actors/volume';
import { t } from './text';

/**
 * The sound button and its pulldown with a slider for the town and one for the music.
 * Mouse: hovering opens the pulldown, and a click switches between silence and only the town. Touch: a tap opens it, and everything is done there.
 * Keyboard: the pulldown opens when the button has focus, Tab goes into it, Enter does the same as a click.
 */
export function mixer(sound: Sound, music: Music) {
  const el = document.createElement('div'); el.className = 'snd';
  const row = (k: string) => `<div class="ch" data-ch="${k}"><label><input type="checkbox"><span></span></label><input type="range" min="0" max="100" step="1"></div>`;
  el.innerHTML = `<button data-snd aria-expanded="false" aria-controls="mix"><span class="ic"></span><span class="st2"></span></button><div class="p mix" id="mix" role="group" hidden>${row('town')}${row('music')}<div class="song"><span></span><button data-nxt>⏭</button></div></div>`;
  const btn = el.querySelector<HTMLElement>('[data-snd]')!, box = el.querySelector<HTMLElement>('.mix')!, song = el.querySelector<HTMLElement>('.song')!, nxt = el.querySelector<HTMLElement>('[data-nxt]')!, touchOnly = matchMedia('(hover: none)');
  const rows = ([['town', 'ambient', sound], ['music', 'music', music]] as const).map(([k, name, ch]) => { const r = el.querySelector(`[data-ch=${k}]`)!; return { name, ch, label: r.querySelector('span')!, box: r.querySelector<HTMLInputElement>('[type=checkbox]')!, range: r.querySelector<HTMLInputElement>('[type=range]')! }; });

  const draw = () => {
    const quiet = !sound.level.on && !music.level.on;
    btn.querySelector('.ic')!.textContent = quiet ? '🔇' : '🔊'; btn.querySelector('.st2')!.textContent = box.ariaLabel = t('sound'); btn.ariaLabel = touchOnly.matches ? t('sound') : t(quiet ? 'soundon' : 'soundoff');
    for (const r of rows) { r.label.textContent = t(r.name); r.box.checked = r.ch.level.on; r.range.value = String(Math.round(r.ch.level.vol * 100)); r.range.ariaLabel = `${t(r.name)}, ${t('volume')}`; r.range.classList.toggle('off', !r.ch.level.on); }
    song.hidden = !music.level.on; song.firstElementChild!.textContent = `${music.track.title} – ${music.track.by}`; nxt.title = nxt.ariaLabel = t('musicnext');
  };
  for (const r of rows) { r.box.onchange = () => { r.ch.level.turn(r.box.checked); r.ch.apply(); draw(); }; r.range.oninput = () => { r.ch.level.slide(+r.range.value / 100); r.ch.apply(); draw(); }; }
  nxt.onclick = () => music.next();

  let timer = 0, last = 'mouse';
  const show = (on: boolean) => { clearTimeout(timer); if (box.hidden === !on) return; box.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) box.scrollIntoView({ block: 'nearest' }); };
  /** A short wait, so the mouse can cross the gap between the button and the pulldown. */
  const leave = () => { clearTimeout(timer); timer = window.setTimeout(() => show(false), 300); };
  el.onpointerenter = e => { if (e.pointerType === 'mouse') show(true); };
  el.onpointerleave = e => { if (e.pointerType !== 'mouse') return; if (e.buttons) addEventListener('pointerup', () => { if (!el.matches(':hover')) leave(); }, { once: true }); else leave(); };
  btn.addEventListener('pointerdown', e => { last = e.pointerType; });
  btn.onclick = e => { if (e.detail ? last !== 'mouse' : touchOnly.matches) { show(!!box.hidden); return; } quick(sound.level, music.level); sound.apply(); music.apply(); draw(); };
  btn.onfocus = () => { if (btn.matches(':focus-visible')) show(true); };
  el.addEventListener('focusout', e => { const to = e.relatedTarget as Node | null; if (to && !el.contains(to) && !el.matches(':hover')) show(false); });
  el.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { e.stopPropagation(); btn.focus(); show(false); } });
  addEventListener('pointerdown', e => { if (!el.contains(e.target as Node)) show(false); }, true);
  draw(); return { el, draw };
}
