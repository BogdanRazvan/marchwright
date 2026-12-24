import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { passiveMoments } from '../src/ui/passiveKind';

const labels = (id: string) => {
  const p = contentDb.units[id]?.passive;
  if (!p) throw new Error(`${id} has no passive`);
  return passiveMoments(p).map((m) => m.label);
};

describe('passive tag', () => {
  it('names what sets the passive off', () => {
    expect(labels('knight')).toEqual(['on hit']);
    expect(labels('blood_shaman')).toEqual(['ally dies', 'enemy dies']);
  });

  it('covers passives with their own rule, special stats, and neither', () => {
    expect(labels('shambler')).toEqual(['on death']);
    expect(labels('oathsworn')).toEqual(['guards allies']);
    expect(labels('barrow_wight')).toEqual(['on cast']);
    expect(labels('bramble_stalker')).toEqual(['on hit']);
    // On their own, with no trigger beside them to name first (the act bosses had both until spec 0153).
    expect(
      passiveMoments({
        id: 't',
        name: 't',
        role: 't',
        description: 't',
        stats: { flat: { blockFirstAttacks: 1, damageWhenHurt: 60 } },
      }).map((m) => m.label),
    ).toEqual(['on block', 'as health falls']);
    expect(labels('dwarf_cannon')).toEqual(['always on']);
  });

  it('names each moment once', () => {
    for (const u of Object.values(contentDb.units)) {
      if (!u.passive) continue;
      const all = labels(u.id);
      expect(new Set(all).size, u.id).toBe(all.length);
    }
  });
});
