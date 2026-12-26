import { createHash } from 'node:crypto'; import { readdirSync, readFileSync } from 'node:fs'; import { defineConfig, type Plugin } from 'vite';
/** The switch for the service worker (src/load/keep.js). Set it to false and deploy, and visitors' browsers throw the worker and everything it has kept away. */
const KEEP = true;
/** The data files and what is in them: name -> the start of its SHA-256. The page asks for `name?v=hash`, so new code can never be given old data. */
const hashes = () => Object.fromEntries(readdirSync('public/data').filter(n => !n.startsWith('.')).sort().map(n => [n, createHash('sha256').update(readFileSync(`public/data/${n}`)).digest('hex').slice(0, 12)]));
const keep = (H: Record<string, string>): Plugin => ({
  name: 'keep', apply: 'build',
  transformIndexHtml: { order: 'post', handler: html => html.replace(/(href="[^"]*\/data\/)([\w.]+)"/g, (all, a: string, n: string) => H[n] ? `${a}${n}?v=${H[n]}"` : all) },
  generateBundle(_, bundle) {
    const files = [...Object.keys(bundle).filter(n => n.startsWith('assets/')), ...Object.entries(H).map(([n, h]) => `data/${n}?v=${h}`)];
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const KEEP = ${KEEP}, FILES = ${JSON.stringify(files)};\n` + readFileSync('src/load/keep.js', 'utf8') });
  },
});
export default defineConfig(({ command, mode }) => { const H = command === 'build' && mode !== 'test' ? hashes() : {}; return { base: './', build: { chunkSizeWarningLimit: 900 }, define: { __HASHES__: JSON.stringify(H), __KEEP__: JSON.stringify(KEEP) }, plugins: [keep(H)] }; });
