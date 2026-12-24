import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import type { SpriteDef } from '../src/art/sprites/types';
import { WOLF_FORMS } from '../src/art/sprites/units/moonbound';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Moonbound have a body to each line, as people and as wolves, and the moon fills with each star (spec 0152). */
const units = characters.filter((c) => c.faction === 'moonbound');

const LINES = [
  ['hunter', 'cursed_hunter', 'silverbolt', 'moonhunter'],
  ['farm', 'farmhand', 'ripper', 'bloodmoon_beast'],
  ['runner', 'pack_runner', 'pack_stalker', 'packlord'],
  ['seer', 'moon_priestess', 'howling_seer', 'voice_of_the_moon'],
  ['brute', 'hulking_brute', 'ironhide', 'moon_colossus'],
  ['alpha', 'alpha', 'elder_alpha', 'wolf_king'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (d: SpriteDef): string[] => {
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Moonbound', () => {
  it('each line has its body and its wolf, and everyone is in a line', () => {
    for (const [body, ...ids] of LINES)
      for (const id of ids) {
        expect(SPRITE_DEFS[id]!.kit?.build, id).toBe(body);
        expect(WOLF_FORMS[id]!.kit?.build, id).toBe(`were_${body}`);
      }
    const all = LINES.flatMap(([, ...ids]) => ids).sort();
    expect(all).toEqual(units.map((u) => u.id).sort());
    expect(Object.keys(WOLF_FORMS).sort()).toEqual(all);
  });

  it('no two share a body: they differ with their weapons left out', () => {
    const ids = units.map((u) => u.id);
    const heightOf = (id: string): number => SPRITE_DEFS[id]!.size.h;
    for (const h of new Set(ids.map(heightOf)))
      expect(
        sameBodies(
          ids.filter((id) => heightOf(id) === h),
          24,
        ),
      ).toEqual([]);
  });

  it('a third star is drawn larger than its first, and so is its wolf', () => {
    for (const [, first, , third] of LINES)
      for (const from of [SPRITE_DEFS, WOLF_FORMS])
        expect(letters(from[third]!).length, third).toBeGreaterThan(letters(from[first]!).length);
  });

  it('a wolf is bigger than the person it was', () => {
    for (const u of units)
      expect(letters(WOLF_FORMS[u.id]!).length, u.id).toBeGreaterThan(letters(SPRITE_DEFS[u.id]!).length);
  });

  it('shows its side in cloth in both forms', () => {
    for (const u of units)
      for (const d of [SPRITE_DEFS[u.id]!, WOLF_FORMS[u.id]!])
        expect(letters(d).filter((ch) => d.keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(60);
  });
});
