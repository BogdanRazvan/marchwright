import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { skillKind } from '../src/ui/skillKind';

const casters = Object.values(contentDb.units).filter((u) => u.stats.maxMana > 0);
const label = (unit: string) => skillKind(contentDb.abilities[contentDb.units[unit]!.ability]!).label;

describe('skill tag', () => {
  it('names the damage a skill deals, not its battle colours', () => {
    expect(label('barrow_wight')).toBe('Physical');
    const cleave = contentDb.units.frost_jarl!.bossSkills!.find((k) => k.id === 'winter_cleave')!;
    expect(skillKind(cleave).label).toBe('Physical + frost');
    expect(label('rune_carver')).toContain('frost');
  });

  it('says what a skill without damage does', () => {
    expect(label('tinkerer')).toBe('Summon + heal');
    expect(label('gravedigger')).toBe('Summon');
    expect(label('shieldmaiden')).toBe('Taunt + shield');
  });

  it('names frost only on a skill that applies it', () => {
    for (const u of casters) {
      const a = contentDb.abilities[u.ability]!;
      const applies = JSON.stringify(a.steps).includes('"element":"frost"');
      expect(/frost/i.test(skillKind(a).label), u.id).toBe(applies);
    }
  });
});
