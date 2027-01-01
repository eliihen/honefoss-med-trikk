import { createHash } from 'node:crypto'; import { readdirSync, readFileSync } from 'node:fs'; import { defineConfig } from 'vite';
/** A fingerprint of every file in public/data. src/data.ts puts it in the address, so a page never gets a file its browser kept from before the last update: GitHub Pages lets browsers keep files for ten minutes. */
const dir = new URL('./public/data/', import.meta.url), prints = Object.fromEntries(readdirSync(dir).sort().map(n => [n, createHash('sha256').update(readFileSync(new URL(n, dir))).digest('hex').slice(0, 8)]));
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 }, define: { __PRINTS__: JSON.stringify(prints) },
  // the files index.html asks for early need the same address, or they are fetched twice
  plugins: [{ name: 'prints', transformIndexHtml: { order: 'post', handler: h => h.replace(/(data\/([\w.]+))(?=")/g, (_, a: string, n: string) => `${a}?v=${prints[n]}`) } }] });
