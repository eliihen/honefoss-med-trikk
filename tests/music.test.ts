import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { before, Order, TRACKS } from '../src/actors/music';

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

test('without shuffle the tracks go down the list and round again', () => {
  const o = new Order(4), seen: number[] = []; for (let i = 0; i < 6; i++) { seen.push(o.at); o.next(); } expect(seen).toEqual([0, 1, 2, 3, 0, 1]); o.pick(0); o.prev(); expect(o.at).toBe(3);
});

test('shuffled, every track plays once in a round, and never twice in a row', () => {
  for (let k = 0; k < 300; k++) {
    const o = new Order(5, true); let last = -1;
    for (let r = 0; r < 4; r++) { const round: number[] = []; for (let i = 0; i < 5; i++) { expect(o.at).not.toBe(last); last = o.at; round.push(o.at); o.next(); } expect(round.sort()).toEqual([0, 1, 2, 3, 4]); }
  }
});

test('turning shuffle on or off keeps the track, a pick keeps the rest of the round, and previous goes back', () => {
  const o = new Order(6); o.pick(3); o.shuffle(true); expect(o.at).toBe(3); o.next(); const second = o.at, left = [0, 1, 2, 4, 5].filter(i => i !== second), pick = left[2];
  o.pick(pick); expect(o.at).toBe(pick); o.prev(); expect(o.at).toBe(second); o.next(); const rest: number[] = []; for (let i = 0; i < 3; i++) { o.next(); rest.push(o.at); }
  expect(rest.sort()).toEqual(left.filter(i => i !== pick)); const now = o.at; o.shuffle(false); expect(o.at).toBe(now); o.next(); expect(o.at).toBe((now + 1) % 6);
});
