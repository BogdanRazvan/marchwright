import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Grand Carnival has a body to each line, and the show grows with each star (spec 0151). */
const units = characters.filter((c) => c.faction === 'circus');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  [['clown', 'wheel', 'ball'], 'juggler', 'knife_juggler', 'master_of_blades'],
  [['strong', 'strong', 'strong'], 'strongman', 'iron_strongman', 'titan_of_the_ring'],
  [['flyer', 'trapeze', 'comet'], 'acrobat', 'trapeze_artist', 'flying_star'],
  [['fire', 'fire', 'fire'], 'fire_eater', 'flamebreather', 'inferno_showman'],
  [['tamer', 'tamer', 'tamer'], 'lion_tamer', 'beast_tamer', 'master_of_beasts'],
  [['master', 'master', 'stage'], 'ringmaster', 'grand_ringmaster', 'master_of_ceremonies'],
] as const;
const ANIMALS = ['circus_lion', 'great_lion', 'circus_bear'];

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Grand Carnival', () => {
  it('each line has its body, and every performer is in a line', () => {
    for (const [bodies, ...ids] of LINES)
      ids.forEach((id, i) => expect(def(id).kit?.build, id).toBe(bodies[i]));
    expect([...LINES.flatMap(([, ...ids]) => ids), ...ANIMALS].sort()).toEqual(units.map((u) => u.id).sort());
  });

  it('no two share a body: they differ with their weapons left out', () => {
    // The columns of the trunk: these frames keep more room on the left for what is held there.
    const people = LINES.flatMap(([, ...ids]) => ids);
    for (const h of new Set(people.map((id) => def(id).size.h)))
      expect(
        sameBodies(
          people.filter((id) => def(id).size.h === h),
          28,
        ),
      ).toEqual([]);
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
