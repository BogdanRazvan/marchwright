import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen berserker line (spec 0038): Bearsark, Berserker, Ulfhednar. */
const units = ctx.content.db.units;
const LINE = ['bearsark', 'berserker', 'ulfhednar'] as const;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };

/** Units hit by the first cast's ability damage. */
function axeTargets(r: ReturnType<typeof battle>, caster: string): number[] {
  const me = uidOf(r, caster);
  const cast = eventsOf(r, 'abilityCast')[0];
  expect(cast).toBeDefined();
  return eventsOf(r, 'damage')
    .filter((e) => e.source === me && e.cause === 'ability' && e.tick === cast?.tick)
    .map((e) => e.target);
}

describe('berserker line roster', () => {
  it('is one common Blade dps line of the Northmen, ending at 3 stars, offered in runs', () => {
    expect(units.bearsark?.evolvesInto).toEqual(['berserker']);
    expect(units.berserker?.evolvesInto).toEqual(['ulfhednar']);
    expect(units.ulfhednar?.evolvesInto).toEqual([]);
    for (const id of LINE) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.stats.range, u?.styles[0], u?.unlocked], id).toEqual([
        'northmen',
        'blade',
        1,
        'dps',
        true,
      ]);
    }
    expect(units.bearsark?.cost).toBe(1);
  });

  it('trades defense for damage: the least armor of any melee unit of his star, and faster attacks than most', () => {
    for (const id of LINE) {
      const b = units[id]!;
      const peers = Object.values(units).filter(
        (u) => u.pool === 'player' && u.stars === b.stars && u.stats.range === 1 && u.id !== id,
      );
      for (const p of peers) expect(b.stats.armor, `${id} vs ${p.id}`).toBeLessThan(p.stats.armor);
      const faster = peers.filter((p) => b.stats.attackSpeed > p.stats.attackSpeed).length;
      expect(faster, id).toBeGreaterThan(peers.length / 2);
    }
  });
});

describe('Hurled Axe', () => {
  it('Bearsark: throws past the enemy beside him to the farthest one, and chills it', () => {
    const r = battle(
      [setup('bearsark', 3, 3, mana)],
      [setup('t_dummy', 3, 4, tough), setup('t_dummy', 3, 7, tough)],
    );
    const far = eventsOf(r, 'unitSpawned').filter((e) => e.def === 't_dummy' && e.team === 'enemy')[1]!.uid;
    expect(axeTargets(r, 'bearsark')).toEqual([far]);
    const cast = eventsOf(r, 'abilityCast')[0];
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.status === 'frost' && e.uid === far && e.tick === cast?.tick,
      ),
    ).toBe(true);
  });

  it('Berserker: two axes, at the farthest enemy and the nearest ranged one', () => {
    const r = battle(
      [setup('berserker', 3, 3, mana)],
      [setup('t_dummy', 3, 4, tough), setup('t_archer', 5, 5, tough), setup('t_dummy', 0, 7, tough)],
    );
    const archer = uidOf(r, 't_archer', 'enemy');
    const far = eventsOf(r, 'unitSpawned').filter((e) => e.def === 't_dummy' && e.team === 'enemy')[1]!.uid;
    expect(axeTargets(r, 'berserker').sort()).toEqual([archer, far].sort());
  });

  it('Ulfhednar: three axes', () => {
    const r = battle(
      [setup('ulfhednar', 3, 3, mana)],
      [setup('t_dummy', 3, 4, tough), setup('t_archer', 5, 5, tough), setup('t_dummy', 0, 7, tough)],
    );
    expect(axeTargets(r, 'ulfhednar')).toHaveLength(3);
  });
});

describe('Berserk', () => {
  it('Bearsark: his attacks hit harder as he loses health', () => {
    const r = battle([setup('bearsark', 3, 3)], [setup('t_dummy', 3, 4, tough), setup('t_archer', 3, 7)]);
    const me = uidOf(r, 'bearsark');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.target === dummy && e.cause === 'attack',
    );
    expect(hits.length).toBeGreaterThan(2);
    expect(hits[hits.length - 1]!.amount).toBeGreaterThan(hits[0]!.amount);
  });
});

describe('Blood Rage', () => {
  it('Berserker: once, when he first drops below half health', () => {
    const r = battle(
      [setup('berserker', 3, 3)],
      [setup('t_dummy', 3, 4, tough), setup('t_striker', 4, 4, tough)],
    );
    const me = uidOf(r, 'berserker');
    const maxHp = units.berserker!.stats.maxHp;
    const rages = eventsOf(r, 'statusApplied').filter((e) => e.uid === me && e.status === 'blood_rage');
    expect(rages).toHaveLength(1);
    const below = eventsOf(r, 'damage').find((e) => e.target === me && e.hp < maxHp * 0.5);
    expect(below).toBeDefined();
    expect(rages[0]!.tick).toBe(below!.tick);
  });
});
