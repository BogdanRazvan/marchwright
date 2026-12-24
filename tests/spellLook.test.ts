import { describe, expect, it } from 'vitest';
import { signOf, SIGNS, spellLook, SCHOOL_COLORS } from '../src/art/spellLook';
import { contentDb } from '../src/content';

const casterFaction = (abilityId: string): string =>
  Object.values(contentDb.units).find((u) => u.ability === abilityId)?.faction ?? 'none';
/** An act boss's skill (spec 0153) lives on its unit, not among the abilities. */
const bossSkills = Object.values(contentDb.units).flatMap((u) => u.bossSkills ?? []);
const look = (id: string) =>
  spellLook(contentDb.abilities[id] ?? bossSkills.find((k) => k.id === id), casterFaction(id));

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
    expect(look('cinderfall').school).toBe('fire');
    expect(look('cleaving_arc').school).toBe('blood');
    expect(look('medicine').school).toBe('nature');
  });

  it('follows the shape of the ability', () => {
    expect(look('leaping_strike').delivery).toBe('dash');
    expect(look('cinderfall').delivery).toBe('meteor');
    expect(look('call_the_genin').delivery).toBe('summon');
    expect(look('shuriken').delivery).toBe('volley');
    expect(look('vanish').delivery).toBe('veil');
    expect(look('benediction').delivery).toBe('rally');
    expect(look('flurry').delivery).toBe('flurry');
    expect(look('bulwark').delivery).toBe('guard');
    expect(look('arrow_rain').delivery).toBe('meteor');
    expect(look('knight_heavy_blow').delivery).toBe('smite');
  });

  it('keeps abilities of one faction apart', () => {
    for (const faction of ['templars', 'empire']) {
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

  // Spec 0091: each ability has its own colour, prop and ink mark, not its faction's.
  const cast = Object.keys(contentDb.abilities).filter((id) =>
    Object.values(contentDb.units).some((u) => u.ability === id && u.stats.maxMana > 0),
  );

  it('gives every ability that is cast a sign of its own', () => {
    for (const id of cast) {
      expect(signOf(id), id).not.toBeNull();
      expect(look(id).color, id).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('gives every act boss skill a sign of its own (spec 0153)', () => {
    for (const k of bossSkills) expect(signOf(k.id), k.id).not.toBeNull();
  });

  it('shares a sign only within a line', () => {
    expect(signOf('hurled_axes_storm')).toBe(SIGNS.hurled_axe);
    expect(signOf('death_grip_dread_knight')).toBe(SIGNS.death_grip);
    expect(signOf('volley_wraith')).toBe(SIGNS.volley_);
    expect(signOf('holy_medicine')).toBe(SIGNS.holy_medicine);
  });

  it('colours abilities apart, not by faction', () => {
    for (const faction of ['templars', 'empire', 'northmen', 'barrow']) {
      const signs = new Set(cast.filter((id) => casterFaction(id) === faction).map((id) => signOf(id)));
      const looks = new Set([...signs].map((s) => `${s?.color}/${s?.prop}/${s?.mark}`));
      expect(looks.size, faction).toBe(signs.size);
      const colors = new Set([...signs].map((s) => s?.color));
      expect(colors.size, faction).toBeGreaterThan(1);
    }
  });

  it('shows the real thing for the abilities the design was picked on', () => {
    expect(look('arrow_rain')).toMatchObject({ prop: 'arrows', mark: 'dashes' });
    expect(look('death_grip')).toMatchObject({ prop: 'hook' });
    expect(look('medicine')).toMatchObject({ prop: 'herbs', mark: 'bloom' });
    expect(look('five_point_seal')).toMatchObject({ prop: 'ofuda', mark: 'hanko' });
  });
});
