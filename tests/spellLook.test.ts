import { describe, expect, it } from 'vitest';
import { spellLook, SCHOOL_COLORS } from '../src/art/spellLook';
import { contentDb } from '../src/content';

const casterFaction = (abilityId: string): string =>
  Object.values(contentDb.units).find((u) => u.ability === abilityId)?.faction ?? 'none';
const look = (id: string) => spellLook(contentDb.abilities[id], casterFaction(id));

describe('spell looks', () => {
  it('gives every ability a school with colours and a delivery', () => {
    for (const id of Object.keys(contentDb.abilities)) {
      const l = look(id);
      expect(SCHOOL_COLORS[l.school], id).toBeDefined();
      expect(l.core, id).toMatch(/^#[0-9a-f]{6}$/);
      expect(l.delivery, id).toBeTruthy();
    }
  });

  it('follows the damage-over-time element', () => {
    expect(look('fireball').school).toBe('fire');
    expect(look('frost_nova').school).toBe('frost');
    expect(look('poison_arrow').school).toBe('poison');
    expect(look('entangling_roots').school).toBe('poison');
  });

  it('follows the shape of the ability', () => {
    expect(look('frost_nova').delivery).toBe('ground');
    expect(look('seismic_slam').delivery).toBe('nova');
    expect(look('shadow_step').delivery).toBe('dash');
    expect(look('arcane_storm').delivery).toBe('meteor');
    expect(look('build_turret').delivery).toBe('summon');
    expect(look('smoke_bomb').delivery).toBe('veil');
    expect(look('empower').delivery).toBe('rally');
    expect(look('thousand_cuts').delivery).toBe('flurry');
    expect(look('fortify').delivery).toBe('guard');
    expect(look('arrow_rain').delivery).toBe('meteor');
    expect(look('knight_heavy_blow').delivery).toBe('smite');
  });

  it('keeps abilities of one faction apart', () => {
    for (const faction of ['templars', 'mages', 'ninjas', 'robots', 'rangers']) {
      // Abilities that are actually cast (units with no mana never cast theirs).
      const ids = Object.keys(contentDb.abilities).filter(
        (id) =>
          casterFaction(id) === faction &&
          Object.values(contentDb.units).some((u) => u.ability === id && u.stats.maxMana > 0),
      );
      const kinds = new Set(ids.map((id) => `${look(id).school}/${look(id).delivery}`));
      // Most abilities of a faction look different from each other (a few may share a look).
      expect(kinds.size, faction).toBeGreaterThanOrEqual(Math.ceil(ids.length * 0.7));
    }
  });

  it('falls back sensibly for an unknown ability', () => {
    const l = spellLook(undefined, 'nobody');
    expect(l.school).toBe('arcane');
    expect(l.delivery).toBe('buff');
  });
});
