import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Bramble Pact has a body to each line, and the briar grows with each star (spec 0143). */
const units = characters.filter((c) => c.faction === 'bramble');
const def = (id: string) => SPRITE_DEFS[id]!;

/** The letters drawn in the first idle frame. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

const LINES = [
  ['imp', 'bramble_imp', 'briar_imp', 'thornwarden'],
  ['dryad', 'bramble_archer', 'thornstalker', 'thorn_marksman'],
  ['crone', 'briar_crone', 'thorn_matriarch', 'mother_of_brambles'],
  ['stalker', 'bramble_stalker', 'thorn_stalker', 'bramble_reaper'],
  ['lord', 'thorncaller', 'briar_lord', 'briar_crown'],
  ['hedge', 'bramble_heart', 'briar_colossus', 'thicket_that_walks'],
] as const;

describe('the Bramble Pact', () => {
  it('every line has a body of its own', () => {
    expect(units.map((u) => u.id).sort()).toEqual(LINES.flatMap(([, ...ids]) => ids).sort());
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
  });

  it('no two share a body: they differ with their weapons left out', () => {
    expect(sameBodies(units.map((u) => u.id))).toEqual([]);
  });

  it('a third star fills more of the field than the first', () => {
    for (const [, first, , third] of LINES)
      expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units) {
      const team = new Set(
        Object.entries(def(u.id).keys)
          .filter(([, k]) => k.ramp === 'team')
          .map(([ch]) => ch),
      );
      expect(letters(u.id).filter((ch) => team.has(ch)).length, u.id).toBeGreaterThan(20);
    }
  });
});
