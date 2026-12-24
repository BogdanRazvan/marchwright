import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Living Library has a body to each line, and the book takes over with each star (spec 0156). */
const units = characters.filter((c) => c.faction === 'library');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  [['quill', 'quill', 'quill'], 'scribe', 'copyist', 'illuminator'],
  [['stacks', 'stacks', 'stacks'], 'librarian', 'archivist', 'keeper_of_the_closed_stacks'],
  [['note', 'snail', 'errata'], 'footnote', 'marginalia', 'errata'],
  [['worm', 'wyrm', 'dragon'], 'bookworm', 'bookwyrm', 'index_dragon'],
  [['ink', 'ink', 'ink'], 'ink_blot', 'ink_golem', 'ink_colossus'],
  [['tale', 'tale', 'tale'], 'reader', 'storyteller', 'the_last_chapter'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Living Library', () => {
  it('each line has its body, and everyone but the paper worm is in a line', () => {
    for (const [bodies, ...ids] of LINES)
      for (const [i, id] of ids.entries()) expect(def(id).kit?.build, id).toBe(bodies[i]);
    expect(def('paper_worm').kit?.build).toBe('paper');
    expect([...LINES.flatMap(([, ...ids]) => ids), 'paper_worm'].sort()).toEqual(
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
