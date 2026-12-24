import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Coven has a body to each line, and the hex grows with each star (spec 0148). */
const units = characters.filter((c) => c.faction === 'coven');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['broom', 'hedge_witch', 'cunning_woman', 'wise_woman'],
  ['crow', 'crow_witch', 'rook_witch', 'raven_mother'],
  ['hag', 'bog_crone', 'mire_hag', 'fen_mother'],
  ['cats', 'hearth_witch', 'hollow_witch', 'mother_of_cats'],
  ['cauldron', 'cauldron_crone', 'witch_queen', 'queen_of_hollows'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Coven', () => {
  it('each line has its body, and every witch is in a line', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect([...LINES.flatMap(([, ...ids]) => ids), 'black_cat'].sort()).toEqual(
      units.map((u) => u.id).sort(),
    );
  });

  it('no two share a body: they differ with their weapons left out', () => {
    for (const w of new Set(units.map((u) => def(u.id).size.w)))
      expect(sameBodies(units.filter((u) => def(u.id).size.w === w).map((u) => u.id))).toEqual([]);
  });

  it('a third star is drawn larger than its first', () => {
    for (const [, first, , third] of LINES)
      expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units.filter((c) => c.id !== 'black_cat'))
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        60,
      );
  });
});
