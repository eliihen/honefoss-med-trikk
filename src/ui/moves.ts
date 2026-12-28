import { t } from './text';
const KEY = 'moves';
/** A bit of town seen from above: ground, river, streets, a tram line and houses. It is wider than its frame, so it can slide and turn without showing an edge. */
const TOWN = `<rect x="-160" y="-160" width="320" height="320" fill="#cfe0bd"/><path d="M-160-38C-90-70-40-10 20-34S110-60 160-30" fill="none" stroke="#9fcbd9" stroke-width="20"/><path d="M-160 16H160M-34-160V160M44-160V160" stroke="#fff" stroke-width="9"/><path d="M-160 16H160" stroke="#2E4DFD" stroke-width="3"/>${[[-20, -6], [2, -8], [22, -4], [-22, 28], [4, 30], [24, 27], [-62, -2], [-60, 30], [58, -6], [60, 28], [-18, 54], [14, 56], [60, 58], [-64, 58], [-14, -72], [16, -70], [62, -72], [-66, -74]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="15" height="13" fill="${['#c96f4a', '#f3ead7', '#8d5a44'][i % 3]}" stroke="#0b14643d"/>`).join('')}`;
/** The mouse is drawn with its left button, right button and wheel apart, so the one in use can light up. */
const MOUSE = '<g class="mo"><rect x="-10" y="-15" width="20" height="30" rx="10" fill="#fff"/><path class="lb" d="M-10-2V-5A10 10 0 0 1 0-15V-2Z"/><path class="rb" d="M10-2V-5A10 10 0 0 0 0-15V-2Z"/><path d="M-10-2H10M0-15V-2" stroke="#0B1464" stroke-width="1.4"/><rect x="-10" y="-15" width="20" height="30" rx="10" fill="none" stroke="#0B1464" stroke-width="2"/><rect class="wl" x="-2.6" y="-12" width="5.2" height="9" rx="2.6" stroke="#0B1464" stroke-width="1.4"/><path class="wh" d="M0-9V-6" stroke="#0B1464" stroke-width="2" stroke-linecap="round"/></g>';
const WAYS = [['pan', 'movepan', 'movepanhow', '← ↑ ↓ →'], ['turn', 'moveturn', 'moveturnhow', 'Q E R F'], ['zoom', 'movezoom', 'movezoomhow', '+ −']] as const;

/** The box at the bottom that shows how to move around with a mouse, until the visitor closes it for good. Null if that is done already. */
export function moves(closed: () => void) {
  if (localStorage.getItem(KEY) === '0') return null;
  const el = document.createElement('section'); el.className = 'p moves';
  const draw = () => {
    el.setAttribute('aria-label', t('moves'));
    el.innerHTML = `<button class="x" aria-label="${t('close')}">×</button><ul>${WAYS.map(([c, what, how, keys]) => `<li class="${c}"><svg viewBox="-60 -34 120 68" aria-hidden="true"><g class="tilt"><g class="town">${TOWN}</g></g><g transform="translate(34 12)">${MOUSE}</g></svg><b>${t(what)}</b><span>${t(how)}</span><small>${keys.split(' ').map(k => `<kbd>${k}</kbd>`).join('')}</small></li>`).join('')}</ul>`;
    el.querySelector<HTMLElement>('.x')!.onclick = () => { localStorage.setItem(KEY, '0'); el.remove(); closed(); };
  };
  draw(); return { el, draw };
}
