import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { sameBodies } from './spriteBodies';

/** The Elves have a body to each line, and the wild answers with each star (spec 0144). */
const LINES = [
  ['archer', 'swiftbow', 'galebow', 'stormbow'],
  ['ranger', 'stalker', 'manhunter', 'pale_hunter'],
  ['dancer', 'bladedancer', 'swordsinger', 'moonblade'],
  ['weaver', 'thornweaver', 'briarmage', 'thornking'],
  ['hunter', 'boarcaller', 'beastcaller', 'lord_of_the_hunt'],
] as const;
const people = LINES.flatMap(([, ...ids]) => ids);
const def = (id: string) => SPRITE_DEFS[id]!;

/** The letters drawn in the first idle frame. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Elves', () => {
  it('every line has a body of its own, and the stag of the Hunt another', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(def('great_stag').kit?.build).toBe('stag');
  });

  it('no two share a body: they differ with their weapons left out', () => {
    expect(sameBodies(people)).toEqual([]);
  });

  it('a third star fills more of the field than the first', () => {
    for (const [, first, , third] of LINES)
      expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('shows its side in cloth on every unit', () => {
    for (const id of [...people, 'great_stag']) {
      const team = new Set(
        Object.entries(def(id).keys)
          .filter(([, k]) => k.ramp === 'team')
          .map(([ch]) => ch),
      );
      expect(letters(id).filter((ch) => team.has(ch)).length, id).toBeGreaterThan(20);
    }
  });
});
