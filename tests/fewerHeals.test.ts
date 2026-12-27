import { describe, expect, it } from 'vitest';
import { ctx } from './helpers';

// Spec 0170: healing is the job of a few lines. These gave theirs up, so none of it may creep back.
const LINES = ['reader', 'bishop', 'sand_novice', 'briar_crone', 'thorncaller', 'dream_knight'];
const PLANTED = ['skull_totem', 'aquila_standard', 'eagle_standard'];

describe('fewer heals (spec 0170)', () => {
  const units = ctx.content.db.units;
  const heals = (id: string): boolean => {
    const unit = units[id]!;
    const skill = ctx.content.db.abilities[unit.ability];
    return /"type":"(heal|hot)"|"healPct"/.test(JSON.stringify([unit, skill]));
  };

  it('the six lines that gave up healing have none at any star', () => {
    for (const root of LINES)
      for (let id: string | undefined = root; id; id = units[id]!.evolvesInto[0])
        expect(heals(id), id).toBe(false);
  });

  it('totems and standards do not heal', () => {
    for (const id of PLANTED) expect(heals(id), id).toBe(false);
  });

  it('the check sees a healer', () => {
    expect(heals('monk')).toBe(true);
  });
});
