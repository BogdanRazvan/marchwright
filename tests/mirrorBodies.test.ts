import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Mirror Order has a body to each line, and the glass gets in with each star (spec 0155). */
const units = characters.filter((c) => c.faction === 'mirror');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['ward', 'glass_novice', 'mirror_monk', 'speculum'],
  ['shard', 'shard_thrower', 'glass_archer', 'prism_archer'],
  ['lens', 'lens_grinder', 'lantern_lens', 'sun_lens'],
  ['sister', 'silvered_sister', 'mirror_saint', 'looking_glass_abbess'],
  ['echo', 'echo', 'doppel', 'perfect_copy'],
  ['glass', 'kaleidoscope_child', 'kaleidoscope', 'the_shattered_one'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Mirror Order', () => {
  it('each line has its body, and everyone but the shard is in a line', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(def('glass_shard').kit?.build).toBe('sliver');
    expect([...LINES.flatMap(([, ...ids]) => ids), 'glass_shard'].sort()).toEqual(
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

  it('shows its side in cloth on every unit', () => {
    for (const u of units)
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        20,
      );
  });
});
