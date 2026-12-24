import { paint } from '../world/atlas'; import { type Job, type Result, run } from './jobs';
/** The page's side of loading: gives jobs to workers, and keeps its own work in short pieces so that the page never stands still. */

const waiting: (() => void)[] = [], turn = new MessageChannel(); turn.port1.onmessage = () => { since = performance.now(); waiting.shift()?.(); }; let since = performance.now();
/** Between two pieces of work: lets the page draw and answer if this one has gone on for more than a few milliseconds. Unlike a timer it does not wait longer than needed. */
export const breathe = (ms = 8) => performance.now() - since < ms ? undefined : new Promise<void>(r => { waiting.push(r); turn.port2.postMessage(0); });
/** Does a piece of work that has natural breaks in it. */
export async function steps<T>(work: Generator<unknown, T>): Promise<T> { for (;;) { const o = work.next(); if (o.done) return o.value; await breathe(); } }

/** Waits for something, and paints walls in the meantime. */
export async function meanwhile<T>(p: Promise<T>): Promise<T> { let wait = true; const stop = () => { wait = false; }; p.then(stop, stop); while (wait && !paint(8)) await breathe(0); return p; }

/** Someone who can take one job. The worker starts right away, while the data is still on its way. Without workers the job is done here, piece by piece. */
export function hire() {
  let w: Worker | null = null; const ready = new Promise<boolean>(r => { try { w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); w.onmessage = () => r(true); w.onerror = e => { e.preventDefault(); r(false); }; } catch { r(false); } });
  /** own: buffers nobody else needs, which are handed over instead of copied. */
  return async (job: Job, on: (r: Result) => void, own: ArrayBuffer[] = []) => {
    if (!await ready || !w) { await steps((function* () { for (const r of run(job)) { on(r); yield; } })()); return; }
    const W = w as Worker; await new Promise<void>((done, fail) => { W.onmessage = (e: MessageEvent<Result | 'done'>) => { if (e.data === 'done') { W.terminate(); done(); } else on(e.data); }; W.onerror = e => fail(new Error(e.message)); W.postMessage(job, own); });
  };
}
