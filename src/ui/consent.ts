import { t } from './text';

// Google Analytics loads only after the visitor says yes in the banner, and never on a local dev server.
const GA = 'G-PL1W8HX2KB', KEY = 'ga', local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void } & Record<string, unknown>;
let loaded = false;

function load() {
  const w = window as unknown as W; w[`ga-disable-${GA}`] = false;
  if (loaded || local) return; loaded = true;
  const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`; document.head.append(s);
  w.dataLayer = w.dataLayer || []; w.gtag = function () { w.dataLayer!.push(arguments); };
  w.gtag('js', new Date()); w.gtag('config', GA);
}

/** Stops tracking and removes the cookies Google Analytics set. */
function stop() {
  (window as unknown as W)[`ga-disable-${GA}`] = true;
  const host = location.hostname.split('.'), domains = [''];
  for (let i = 0; i < host.length - 1; i++) domains.push(`; domain=.${host.slice(i).join('.')}`);
  for (const c of document.cookie.split(';')) { const n = c.split('=')[0].trim(); if (n === '_ga' || n.startsWith('_ga_')) for (const d of domains) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`; }
}

/** True once the visitor has said yes. YouTube players load only then; a 'consent' event on window tells of a new choice. */
export const allowed = () => localStorage.getItem(KEY) === '1';

/** Shows the banner at the bottom of the page. */
export function askConsent() {
  document.querySelector('.ck')?.remove();
  const el = document.createElement('div'); el.className = 'ck p'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', t('cookies'));
  el.innerHTML = `<p>${t('cookietext')}</p><div><button class="no">${t('cookieno')}</button><button class="yes">${t('cookieyes')}</button></div>`;
  const choose = (yes: boolean) => { localStorage.setItem(KEY, yes ? '1' : '0'); if (yes) load(); else stop(); el.remove(); dispatchEvent(new Event('consent')); };
  el.querySelector<HTMLElement>('.yes')!.onclick = () => choose(true); el.querySelector<HTMLElement>('.no')!.onclick = () => choose(false);
  document.body.append(el);
}

/** Starts analytics if the visitor already said yes, or asks if they have not chosen. */
export function consent() { const v = localStorage.getItem(KEY); if (v === '1') load(); else if (v !== '0') askConsent(); }
