import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Deepforge Dwarves have a body to each line, and the forge burns hotter with each star (spec 0146). */
const units = characters.filter((c) => c.faction === 'dwarves');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['smith', 'anvilguard', 'forgewarden', 'anvil_thane'],
  ['miner', 'sapper', 'blastminer', 'master_of_mines'],
  ['gunner', 'thunderer', 'boomgunner', 'thunderlord'],
  ['tinker', 'tinkerer', 'machinist', 'grand_artificer'],
  ['king', 'mountain_king', 'high_king', 'worldbreaker'],
  ['bombardier', 'master_bombardier', 'siegewright', 'doomcannon'],
  ['pilot', 'steam_pilot', 'steam_pilot_lord', 'steam_pilot_iron'],
  ['walker', 'steam_knight', 'steam_lord', 'iron_juggernaut'],
  ['turret', 'clockwork_turret', 'repeater_turret', 'grand_turret'],
  ['cannon', 'dwarf_cannon'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};
const share = (id: string, ramp: string): number =>
  letters(id).filter((ch) => def(id).keys[ch]?.ramp === ramp).length;

describe('the Deepforge Dwarves', () => {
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
      if (third) expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units) expect(share(u.id, 'team'), u.id).toBeGreaterThan(60);
  });
});
