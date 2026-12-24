import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Sun Sultanate has a body to each line, and the desert answers more with each star (spec 0147). */
const units = characters.filter((c) => c.faction === 'sultanate');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['rider', 'camel_archer', 'dune_rider', 'horse_lord'],
  ['runner', 'dune_runner', 'dune_stalker', 'sand_wraith'],
  ['warden', 'sand_warden', 'dune_warden', 'sandstorm_lord'],
  ['priestess', 'sun_priestess', 'solar_oracle', 'high_priestess'],
  ['binder', 'djinn_binder', 'lamp_keeper', 'master_of_djinn'],
  ['vizier', 'grand_vizier', 'shadow_vizier', 'vizier_of_night'],
  ['djinn', 'djinn', 'lamp_djinn', 'grand_djinn'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Sun Sultanate', () => {
  it('each line has its body, and every unit is in a line', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(LINES.flatMap(([, ...ids]) => ids).sort()).toEqual(units.map((u) => u.id).sort());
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
