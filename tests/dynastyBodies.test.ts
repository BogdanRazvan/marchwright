import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Eastern Dynasty has its own bodies, and the spirit grows with each star (spec 0142). */
const units = characters.filter((c) => c.faction === 'empire');
const def = (id: string) => SPRITE_DEFS[id]!;

/** Pixels drawn in the first idle frame, team cloth and all. */
const drawnIn = (id: string): number => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => parts.get(p.part)!.rows)
    .join('')
    .replace(/\./g, '').length;
};

describe('the Eastern Dynasty', () => {
  it('every unit has a Dynasty body', () => {
    expect(units.length).toBe(23);
    for (const u of units)
      expect(['shinobi', 'samurai', 'robe', 'monk', 'wrestler', 'fox'], u.id).toContain(def(u.id).kit?.build);
  });

  it('no two share a body: they differ with their weapons left out', () => {
    // The boss is drawn at twice the size.
    expect(sameBodies(units.filter((u) => def(u.id).size.w === 88).map((u) => u.id))).toEqual([]);
  });

  it('a third star fills more of the field than the first', () => {
    for (const [first, third] of [
      ['genin', 'jonin'],
      ['ashigaru', 'daimyo'],
      ['samanera_monk', 'thera_monk'],
      ['dao_initiate', 'dao_master'],
      ['ofuda_scribe', 'grand_onmyoji'],
      ['rikishi', 'yokozuna'],
    ] as const)
      expect(drawnIn(third), third).toBeGreaterThan(drawnIn(first));
  });

  it('shows its side in cloth on every unit', () => {
    for (const u of units) {
      const d = def(u.id);
      const team = new Set(
        Object.entries(d.keys)
          .filter(([, k]) => k.ramp === 'team')
          .map(([ch]) => ch),
      );
      const parts = new Map(d.parts.map((p) => [p.id, p]));
      const n = d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
        (ch) => team.has(ch),
      ).length;
      expect(n, u.id).toBeGreaterThan(20);
    }
  });
});
