/** Where a pinch may enlarge the page itself: windows and subpages with text and pictures, but not the tram model you turn around. */
const readable = (t: EventTarget | null) => t instanceof Element && !!t.closest('.veil, .fq') && !t.closest('canvas');
/** Keeps the browser from zooming the page instead of the town. style.css (`touch-action`) does most of it; Safari also needs its own gesture events stopped.
 *  A page that is already enlarged, from a window with text, can be pinched back from anywhere: `zoomed` opens for it in style.css. */
export function holdPage() {
  const v = window.visualViewport, zoomed = () => !!v && v.scale > 1.01, mark = () => document.documentElement.classList.toggle('zoomed', zoomed());
  v?.addEventListener('resize', mark); mark();
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => { if (!zoomed() && !readable(e.target)) e.preventDefault(); }, { passive: false });
}
