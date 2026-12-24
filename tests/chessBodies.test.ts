import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Chess Court has a body to each line, and the piece takes over with each star (spec 0158). */
const units = characters.filter((c) => c.faction === 'chess');
const def = (id: string) => SPRITE_DEFS[id]!;

const LINES = [
  ['pawn', 'pawn', 'veteran_pawn', 'iron_pawn'],
  ['rook', 'rook', 'tower', 'castle'],
  ['knight', 'court_knight', 'knight_errant', 'black_knight'],
  ['bishop', 'bishop', 'archbishop', 'cardinal_of_squares'],
  ['queen', 'queens_guard', 'queens_hand', 'the_queen'],
  ['royal', 'prince', 'regent', 'the_king'],
] as const;

/** The letters of the first idle frame, one per drawn pixel. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

describe('the Chess Court', () => {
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

  it('every unit stands on the turned foot of a piece', () => {
    for (const u of units)
      expect(
        def(u.id).anims.idle.frames[0]!.parts.map((p) => p.part),
        u.id,
      ).toContain('sig_chess_column');
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units)
      expect(letters(u.id).filter((ch) => def(u.id).keys[ch]?.ramp === 'team').length, u.id).toBeGreaterThan(
        20,
      );
  });
});
