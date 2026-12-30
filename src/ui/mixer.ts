import { type Music, TRACKS } from '../actors/music';
import type { Sound } from '../actors/sound';
import { quick } from '../actors/volume';
import { type Key, t } from './text';

/**
 * The sound button and its pulldown: a slider for the town, one for the music, and the music player.
 * Mouse: hovering opens the pulldown, and a click switches between silence and only the town. Touch: a tap opens it, and everything is done there.
 * Keyboard: the pulldown opens when the button has focus, Tab goes into it, Enter does the same as a click.
 */
export function mixer(sound: Sound, music: Music) {
  const el = document.createElement('div'); el.className = 'snd';
  const range = 'type="range" min="0" max="100" step="1"', icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, PLAY = 'M7 4v16l13-8z', PAUSE = 'M6 4h4v16H6zM14 4h4v16h-4z';
  el.innerHTML = `<button data-snd aria-expanded="false" aria-controls="mix"><span class="ic"></span><span class="st2"></span></button><div class="p mix" id="mix" role="group" hidden><div class="ch"><label><input type="checkbox"><span></span></label><input data-town ${range}></div><div class="ch"><span class="nm"></span><input data-music ${range}></div>
    <div class="player"><p><b></b> <span></span></p><div class="line"><span></span><input data-seek type="range" min="0" step="1" value="0"><span></span></div>
    <div class="keys"><button data-shuffle>${icon('M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4zm.3 9.4-1.4 1.4 3.1 3.1-2 2.1H20v-5.5l-2 2z')}</button><button data-prev>${icon('M5 4h3v16H5zM20 4v16L9 12z')}</button><button data-play>${icon(PLAY)}</button><button data-next>${icon('M16 4h3v16h-3zM4 4v16l11-8z')}</button></div>
    <ol>${TRACKS.map((k, i) => `<li><button data-i="${i}"><span>${k.title}<small>${k.by}</small></span><span>${clock(k.s)}</span></button></li>`).join('')}</ol></div></div>`;
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => el.querySelector<T>(q)!, btn = $('[data-snd]'), box = $('.mix'), touchOnly = matchMedia('(hover: none)');
  const townOn = $<HTMLInputElement>('[type=checkbox]'), town = $<HTMLInputElement>('[data-town]'), loud = $<HTMLInputElement>('[data-music]'), seek = $<HTMLInputElement>('[data-seek]'), play = $('[data-play]'), shuffle = $('[data-shuffle]'), list = $('ol'), items = [...list.querySelectorAll('button')];

  let scrub = false, shown = -1;
  const tick = () => { const s = scrub ? +seek.value : music.time, all = music.length; seek.max = String(Math.floor(all)); if (!scrub) seek.value = String(s); seek.previousElementSibling!.textContent = clock(s); seek.nextElementSibling!.textContent = clock(all); seek.setAttribute('aria-valuetext', `${clock(s)} / ${clock(all)}`); };
  /** Scrolls the list, and only the list, to the track that is on. */
  const reveal = () => { const b = items[music.at]; list.scrollTop = b.offsetTop - (list.clientHeight - b.offsetHeight) / 2; };
  const name = (b: HTMLElement, k: Key) => { b.title = b.ariaLabel = t(k); };
  const draw = () => {
    const quiet = !sound.level.heard && !music.level.heard, on = music.level.on;
    btn.querySelector('.ic')!.textContent = quiet ? '🔇' : '🔊'; btn.querySelector('.st2')!.textContent = box.ariaLabel = t('sound'); btn.ariaLabel = touchOnly.matches ? t('sound') : t(quiet ? 'soundon' : 'soundoff');
    townOn.nextElementSibling!.textContent = t('ambient'); $('.nm').textContent = t('music'); town.ariaLabel = `${t('ambient')}, ${t('volume')}`; loud.ariaLabel = `${t('music')}, ${t('volume')}`;
    townOn.checked = sound.level.on; town.value = String(Math.round(sound.level.vol * 100)); town.classList.toggle('off', !sound.level.on); loud.value = String(Math.round(music.level.vol * 100));
    $('.player b').textContent = music.track.title; $('.player p span').textContent = music.track.by; play.querySelector('path')!.setAttribute('d', on ? PAUSE : PLAY); name(play, on ? 'musicpause' : 'musicplay'); name($('[data-prev]'), 'musicprev'); name(shuffle, 'musicshuffle'); shuffle.setAttribute('aria-pressed', String(music.shuffled)); name($('[data-next]'), 'musicnext'); seek.ariaLabel = t('musicseek'); list.ariaLabel = t('musiclist');
    items.forEach((b, i) => { if (i === music.at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); if (shown !== music.at) { shown = music.at; scrub = false; reveal(); } tick();
  };
  townOn.onchange = () => { sound.level.turn(townOn.checked); sound.apply(); draw(); }; town.oninput = () => { sound.level.slide(+town.value / 100); sound.apply(); draw(); };
  loud.oninput = () => { music.level.set(+loud.value / 100); music.apply(); draw(); };
  // the time follows the finger, and the music jumps when it is lifted
  seek.oninput = () => { scrub = true; tick(); }; seek.onchange = () => { scrub = false; music.seek(+seek.value); tick(); };
  play.onclick = () => music.play(!music.level.on); shuffle.onclick = () => music.shuffle(!music.shuffled); $('[data-prev]').onclick = () => music.prev(); $('[data-next]').onclick = () => music.next();
  list.onclick = e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) music.pick(+b.dataset.i!); };
  music.changed = draw; music.ticked = () => { if (!box.hidden) tick(); };

  let timer = 0, last = 'mouse';
  const show = (on: boolean) => { clearTimeout(timer); if (box.hidden === !on) return; box.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) { tick(); reveal(); box.scrollIntoView({ block: 'nearest' }); } };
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
