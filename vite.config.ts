import { createHash } from 'node:crypto'; import { readdirSync, readFileSync } from 'node:fs'; import { defineConfig } from 'vite';
/** A short name for what public/data holds. It goes in the addresses of the files, because a browser may keep a file for ten minutes: after an update of the site it would otherwise show the new town on the old map, or the other way round. */
const dir = new URL('./public/data/', import.meta.url), hash = createHash('sha256'); for (const f of readdirSync(dir).sort()) hash.update(f).update(readFileSync(new URL(f, dir))); const version = hash.digest('hex').slice(0, 10);
export default defineConfig({
  base: './', build: { chunkSizeWarningLimit: 900 }, define: { 'import.meta.env.DATA_VERSION': JSON.stringify(version) },
  plugins: [{ name: 'data-version', transformIndexHtml: html => html.replace(/(\/data\/[\w-]+\.\w+)"/g, `$1?v=${version}"`) }],
});
