import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { playlist, TRACKS } from '../src/actors/music';

const dir = new URL('../public/music/', import.meta.url), text = readFileSync(new URL('../src/ui/text.ts', import.meta.url), 'utf8'), readme = readFileSync(new URL('README.txt', dir), 'utf8');

test('every track is published with its source and credit, as the GPL asks', () => {
  expect(existsSync(new URL('LICENSE.txt', dir))).toBe(true);
  for (const { file, title, by } of TRACKS) {
    expect(existsSync(new URL(`${file}.mp3`, dir)), file).toBe(true); expect(existsSync(new URL(`src/${file}.mid`, dir)), file).toBe(true);
    expect(readme).toContain(`src/${file}.mid\n      ${title}, by ${by}`); expect(text.split(by).length - 1, `${by} in both languages`).toBe(2);
  }
  expect(readdirSync(dir).filter(f => f.endsWith('.mp3')).length).toBe(TRACKS.length);
});

test('the theme comes first, then every other track once', () => {
  for (const r of [() => 0, () => .5, () => .999, Math.random]) { const o = playlist(r); expect(o[0]).toBe(0); expect([...o].sort((a, b) => a - b)).toEqual(TRACKS.map((_, i) => i)); }
});
