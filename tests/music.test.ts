import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { before, TRACKS } from '../src/actors/music';

const dir = new URL('../public/music/', import.meta.url), text = readFileSync(new URL('../src/ui/text.ts', import.meta.url), 'utf8'), readme = readFileSync(new URL('README.txt', dir), 'utf8');

test('every track is published with its source and credit, as the GPL asks', () => {
  expect(existsSync(new URL('LICENSE.txt', dir))).toBe(true);
  for (const { file, title, by } of TRACKS) {
    expect(existsSync(new URL(`${file}.mp3`, dir)), file).toBe(true); expect(existsSync(new URL(`src/${file}.mid`, dir)), file).toBe(true);
    expect(readme).toContain(`src/${file}.mid\n      ${title}, by ${by}`); expect(text.split(by).length - 1, `${by} in both languages`).toBe(2);
  }
  expect(readdirSync(dir).filter(f => f.endsWith('.mp3')).length).toBe(TRACKS.length);
});

test('the lengths in the list are those of the files', () => { for (const { file, s } of TRACKS) expect(Math.abs(statSync(new URL(`${file}.mp3`, dir)).size / 10000 - s), file).toBeLessThan(1.2); });   // 80 kbit/s

test('previous goes to the start of the track, or to the one before right after it began', () => {
  expect(before(4, 30)).toBe(4); expect(before(4, 1)).toBe(3); expect(before(0, 1)).toBe(TRACKS.length - 1);
});
