import { beforeEach, expect, test, vi } from 'vitest';
import { Level, quick, USUAL } from '../src/actors/volume';

let kept: Map<string, string>;
beforeEach(() => { kept = new Map(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) }); });
const pair = () => [new Level('sound', true), new Level('music', false, false)] as const;

test('a click on the sound button goes between silence and only the town', () => {
  const [town, music] = pair(); expect([town.on, music.on]).toEqual([true, false]);
  quick(town, music); expect([town.on, music.on]).toEqual([false, false]); quick(town, music); expect([town.on, music.on]).toEqual([true, false]);
  music.turn(true); quick(town, music); expect([town.on, music.on]).toEqual([false, false]);
  // music alone is also sound: the first click silences it, the next brings back the town only
  music.turn(true); quick(town, music); expect([town.on, music.on]).toEqual([false, false]); quick(town, music); expect([town.on, music.on]).toEqual([true, false]);
});

test('the slider turns a channel off at the bottom, and turning it on again makes it heard', () => {
  const [town] = pair(); expect(town.gain).toBe(1); town.slide(0); expect([town.on, town.gain]).toEqual([false, 0]);
  town.turn(true); expect([town.vol, town.gain]).toEqual([USUAL, 1]); town.slide(1); expect(town.gain).toBeGreaterThan(2);
});

test('choices are remembered, and a mute keeps the volume', () => {
  const [town, music] = pair(); town.slide(.3); music.slide(.9); quick(town, music);
  const [t2, m2] = pair(); expect([t2.on, t2.vol, m2.on, m2.vol]).toEqual([false, .3, false, .9]);
  kept.set('soundVolume', 'rubbish'); expect(pair()[0].vol).toBe(USUAL);
});

test('music never starts by itself on a new visit, whatever was playing on the last one', () => {
  kept.set('music', 'on'); const [, music] = pair(); expect(music.on).toBe(false); music.set(.4); music.turn(true); const [, next] = pair(); expect([next.on, next.vol]).toEqual([false, .4]);
});

test('the music slider neither starts nor pauses, and music turned all the way down counts as silence', () => {
  const [town, music] = pair(); music.set(.4); expect(music.on).toBe(false); music.turn(true); music.set(0); expect([music.on, music.heard]).toEqual([true, false]);
  town.turn(false); quick(town, music); expect([town.on, music.on]).toEqual([true, false]);
});
