import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Unlit have a body to each line, and the light goes out with each star (spec 0160). */
const units = characters.filter((c) => c.faction === 'unlit');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['soot', 'sootling', 'ashling', 'ember_shade'],
  ['thief', 'candle_thief', 'lamp_thief', 'lanternbane'],
  ['maw', 'lantern_eater', 'glare_eater', 'umbral_warden'],
  ['pale', 'pale_cutthroat', 'pale_stalker', 'pallid_executioner'],
  ['dusk', 'vesper', 'vespera', 'mother_of_embers'],
  ['ashen', 'warden_of_ashes', 'ash_sovereign', 'the_long_dark'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Unlit', () => {
  it('each line has its body, and everyone is in a line', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(LINES.flatMap(([, ...ids]) => [...ids] as string[]).sort()).toEqual(units.map((u) => u.id).sort());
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

  it('every unit keeps a candle at the shoulder', () => {
    for (const u of units)
      expect(
        def(u.id).anims.idle.frames[0]!.parts.map((p) => p.part),
        u.id,
      ).toContain('sig_unlit_candle');
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units)
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        20,
      );
  });
});
