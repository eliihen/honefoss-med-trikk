import { type Job, run } from './jobs'; import { buffers } from './pack';
const page = self as unknown as { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage(m: unknown, hand?: Transferable[]): void };
page.onmessage = e => { for (const r of run(e.data)) if (Object.keys(r).length) page.postMessage(r, r.sim ? [] : [...buffers(r)]); page.postMessage('done'); };
page.postMessage('ready');
