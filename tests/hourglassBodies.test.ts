import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Hourglass Monks have a body to each line, and time gets hold of them with each star (spec 0157). */
const units = characters.filter((c) => c.faction === 'hourglass');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['clock', 'clock_knight', 'pendulum_knight', 'second_hand'],
  ['seer', 'chronicler', 'prophet', 'the_foreseer'],
  ['sand', 'sand_novice', 'time_monk', 'abbot_of_hours'],
  ['moth', 'moth_of_hours', 'dusk_moth', 'last_moment'],
  ['dial', 'sundial_keeper', 'noon_priest', 'high_noon'],
  ['age', 'child_of_yesterday', 'old_man_of_tomorrow', 'the_eternal'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Hourglass Monks', () => {
  it("each line has its body, and everyone but yesterday's self is in a line", () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(def('yesterdays_self').kit?.build).toBe('shade');
    expect([...LINES.flatMap(([, ...ids]) => ids), 'yesterdays_self'].sort()).toEqual(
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
