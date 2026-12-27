import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Dragon Cult has a body to each line, and the dragon comes through with each star (spec 0154). */
const units = characters.filter((c) => c.faction === 'cult');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  [['votary', 'votary', 'votary'], 'acolyte', 'zealot', 'dragon_priest'],
  [['scale', 'scale', 'scale'], 'scale_guard', 'wyrm_guard', 'dragon_knight'],
  [['breath', 'breath', 'breath'], 'ember_monk', 'flame_tongue', 'dragon_breath'],
  [['kobold', 'kobold', 'cart'], 'kobold_digger', 'kobold_chief', 'kobold_king'],
  [['hoard', 'hoard', 'hoard'], 'hoard_keeper', 'gold_warden', 'treasurer'],
  [['rider', 'rider', 'rider'], 'wyvern_rider', 'sky_lancer', 'wyrm_lord'],
] as const;
/** What the egg can hatch into, smallest first. */
const DRAGONS = ['dragon_whelp', 'drake', 'great_dragon'] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Dragon Cult', () => {
  it('each line has its body, and everyone but the hatchery is in a line', () => {
    for (const [bodies, ...ids] of LINES)
      ids.forEach((id, i) => expect(def(id).kit?.build, id).toBe(bodies[i]));
    expect([...LINES.flatMap(([, ...ids]) => ids), 'kobold', 'dragon_egg', ...DRAGONS].sort()).toEqual(
      units.map((u) => u.id).sort(),
    );
  });

  it('no two share a body: they differ with their weapons left out', () => {
    const people = [...LINES.flatMap(([, ...ids]) => ids), 'kobold'];
    const frameOf = (id: string): string => `${def(id).size.w}x${def(id).size.h}`;
    for (const size of new Set(people.map(frameOf)))
      expect(
        sameBodies(
          people.filter((id) => frameOf(id) === size),
          size.startsWith('142') ? 44 : 26,
        ),
      ).toEqual([]);
  }, 60_000);

  it('a third star is drawn larger than its first', () => {
    for (const [, first, , third] of LINES)
      expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('a better hatching is a bigger dragon, by a long way', () => {
    const [whelp, drake, great] = DRAGONS.map((id) => letters(id).length) as [number, number, number];
    expect(drake).toBeGreaterThan(whelp * 1.8);
    expect(great).toBeGreaterThan(drake * 1.8);
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units)
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        20,
      );
  });
});
