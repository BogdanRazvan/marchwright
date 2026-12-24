import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Legion has a body to each line, and its gold turns to light by the third star (spec 0149). */
const units = characters.filter((c) => c.faction === 'legion');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['wall', 'hastatus', 'princeps', 'triarius'],
  ['thrower', 'velite', 'pilum_hurler', 'lancer_primus'],
  ['officer', 'centurion', 'first_spear', 'tribune'],
  ['blade', 'optio', 'tesserarius', 'evocatus'],
  ['bearer', 'signifer', 'aquilifer', 'eagle_bearer'],
  ['general', 'legate', 'consul', 'imperator'],
] as const;
/** Act 3's boss (spec 0153), drawn at twice the size. */
const BOSS = 'iron_praetor';
const STANDARDS = ['legion_standard', 'aquila_standard', 'eagle_standard'];

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Legion', () => {
  it('each line has its body, and every soldier is in a line', () => {
    for (const [body, ...ids] of LINES)
      for (const id of ids) expect(def(id).kit?.build, id).toBe(id === 'imperator' ? 'borne' : body);
    expect(def(BOSS).kit?.build).toBe('general');
    expect([...LINES.flatMap(([, ...ids]) => ids), ...STANDARDS, BOSS].sort()).toEqual(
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
    for (const u of units)
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        60,
      );
  });
});
