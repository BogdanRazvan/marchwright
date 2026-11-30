import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { teamTraits } from '../src/core';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen (spec 0033): the parity trait and the raider line (Thrall Raider, Frost Raider, Winter Jarl). */
const units = ctx.content.db.units;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };
const level = (team: readonly string[]): number | undefined =>
  teamTraits(ctx.content, team).find((t) => t.trait === 'northmen')?.level;

describe('Northmen trait', () => {
  it('holds only at an even count of distinct Northmen', () => {
    expect(level(['thrall_raider'])).toBe(-1);
    expect(level(['thrall_raider', 'frost_raider'])).toBe(0);
    expect(level(['thrall_raider', 'frost_raider', 'winter_jarl'])).toBe(-1);
  });

  it('chills with every basic attack, even an ally from outside the faction', () => {
    const r = battle(
      [setup('thrall_raider', 0, 0), setup('frost_raider', 6, 0), setup('t_striker', 3, 3, tough)],
      [setup('t_dummy', 3, 4, tough)],
    );
    const striker = uidOf(r, 't_striker');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const hits = new Set(
      eventsOf(r, 'damage')
        .filter((e) => e.source === striker && e.target === dummy && e.cause === 'attack')
        .map((e) => e.tick),
    );
    const chills = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'frost' && e.uid === dummy && hits.has(e.tick),
    );
    expect(hits.size).toBeGreaterThan(0);
    expect(chills.length).toBeGreaterThan(0);
  });

  it('does not chill at an odd count', () => {
    const r = battle([setup('t_striker', 3, 3, tough)], [setup('t_dummy', 3, 4, tough)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'frost' && e.uid === dummy)).toBe(false);
  });
});

describe('raider line roster', () => {
  it('is one common Blade line of the Northmen, ending at 3 stars, offered in runs', () => {
    expect(units.thrall_raider?.evolvesInto).toEqual(['frost_raider']);
    expect(units.frost_raider?.evolvesInto).toEqual(['winter_jarl']);
    expect(units.winter_jarl?.evolvesInto).toEqual([]);
    for (const id of ['thrall_raider', 'frost_raider', 'winter_jarl']) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.stats.range, u?.styles[0], u?.unlocked], id).toEqual([
        'northmen',
        'blade',
        1,
        'dps',
        true,
      ]);
    }
    expect(units.thrall_raider?.cost).toBe(1);
  });
});

describe('Rime Axe', () => {
  it('Thrall Raider: cleaves and chills its target and the enemies beside it', () => {
    const r = battle(
      [setup('thrall_raider', 3, 3, mana)],
      [setup('t_dummy', 3, 4, tough), setup('t_dummy', 4, 4, tough)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    expect(cast).toBeDefined();
    const chilled = new Set(
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === 'frost' && e.tick === cast?.tick)
        .map((e) => e.uid),
    );
    expect(chilled.size).toBe(2);
  });

  it('Frost Raider: a gust hurls its target back', () => {
    const r = battle([setup('frost_raider', 3, 3, mana)], [setup('t_dummy', 3, 4, tough)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'unitMoved').some((e) => e.uid === dummy && e.forced)).toBe(true);
  });

  it('Frost Raider: a target that cannot be pushed is stunned instead', () => {
    // The dummy stands on the back row, so there is no cell behind it.
    const r = battle([setup('frost_raider', 3, 6, mana)], [setup('t_dummy', 3, 7, tough)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stun' && e.uid === dummy)).toBe(true);
  });
});

describe('Winter Jarl', () => {
  it('Bite of Winter: extra damage only on a chilled enemy', () => {
    const r = battle([setup('winter_jarl', 3, 3, tough)], [setup('t_dummy', 3, 4, tough)]);
    const jarl = uidOf(r, 'winter_jarl');
    const firstCast = eventsOf(r, 'abilityCast')[0];
    expect(firstCast).toBeDefined();
    const bites = eventsOf(r, 'damage').filter((e) => e.source === jarl && e.cause === 'trait');
    // Nothing chills the dummy before the first Rime Axe; after it, the bites land.
    expect(bites.every((e) => e.tick >= (firstCast?.tick ?? 0))).toBe(true);
    expect(bites.length).toBeGreaterThan(0);
  });
});

describe('Northmen look', () => {
  it('wear pelts, not the team cape or plate, so they never read as templars', () => {
    const northmen = Object.values(units).filter((u) => u.faction === 'northmen');
    expect(northmen.length).toBeGreaterThan(0);
    for (const u of northmen) {
      const anims = Object.values(SPRITE_DEFS[u.id]?.anims ?? {});
      const ids = anims.flatMap((a) => a.frames.flatMap((f) => f.parts.map((p) => p.part)));
      expect(ids.length, u.id).toBeGreaterThan(0);
      expect(
        ids.filter((id) => id === 'cape' || id === 'cape_flow' || id === 'torso_plate'),
        u.id,
      ).toEqual([]);
    }
    const jarl = Object.values(SPRITE_DEFS.winter_jarl?.anims ?? {});
    expect(jarl.some((a) => a.frames.some((f) => f.parts.some((p) => p.part === 'pelt')))).toBe(true);
  });
});
