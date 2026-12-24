import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Dreamwalkers have a body to each line, and the dream gets deeper with each star (spec 0159). */
const units = characters.filter((c) => c.faction === 'dream');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['drowser', 'sleeper', 'lucid', 'oneiromancer'],
  ['waker', 'dream_knight', 'somnambulist', 'waking_lord'],
  ['mare', 'nightmare', 'night_hag', 'mare_queen'],
  ['flock', 'counting_sheep', 'ram_of_dreams', 'golden_fleece'],
  ['dune', 'sandman', 'dustman', 'the_sandman'],
  ['vigil', 'insomniac', 'watcher', 'the_unsleeping'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Dreamwalkers', () => {
  it('each line has its body, and everyone but the sheep is in a line', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(def('dream_sheep').kit?.build).toBe('woolly');
    expect([...LINES.flatMap(([, ...ids]) => ids), 'dream_sheep'].sort()).toEqual(
      units.map((u) => u.id).sort(),
    );
  });

  it('no two share a body: they differ with their weapons left out', () => {
    const frameOf = (id: string): string => `${def(id).size.w}x${def(id).size.h}`;
    for (const size of new Set(units.map((u) => frameOf(u.id)))) {
      const ids = units.map((u) => u.id).filter((id) => frameOf(id) === size);
      expect(sameBodies(ids, def(ids[0]!).anchor.x - 10)).toEqual([]);
    }
  });

  it('a third star is drawn larger than its first', () => {
    for (const [, first, , third] of LINES)
      expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('every unit wears the nightcap with the moon on it', () => {
    for (const u of units)
      expect(
        def(u.id).anims.idle.frames[0]!.parts.map((p) => p.part),
        u.id,
      ).toContain('sig_dream_cap');
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units)
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        20,
      );
  });
});
