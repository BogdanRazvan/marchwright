import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleInput, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Sun Sultanate (spec 0114): the sandstorm and the six lines. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
const tps = ctx.config.battle.ticksPerSecond;
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], extra: Partial<BattleInput> = {}) =>
  simulate({ seed: 1, player, enemy, ...extra }, ctx);
const dummy = (x = 3, y = 1) => setup('t_dummy', x, y, still);

describe('the sandstorm', () => {
  const four = [
    setup('dune_runner', 1, 5),
    setup('camel_archer', 2, 6),
    setup('sun_priestess', 4, 6),
    setup('sand_warden', 5, 5),
  ];

  it('comes with 4 Sultanate units, not with 3', () => {
    const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'sultanate')?.level;
    expect(level(['dune_runner', 'camel_archer', 'sun_priestess'])).toBe(-1);
    expect(level(['dune_runner', 'camel_archer', 'sun_priestess', 'sand_warden'])).toBe(0);
  });

  it('blinds every enemy every 5 seconds, for 4', () => {
    const storms = (player: BattleUnitSetup[]) =>
      eventsOf(fight(player, [dummy(1, 1), dummy(5, 1)]), 'statusApplied').filter(
        (e) => e.status === 'sandstorm',
      );
    expect(storms(four.slice(0, 3))).toHaveLength(0);
    const s = storms(four);
    expect(new Set(s.map((e) => e.uid)).size).toBe(2);
    const first = s[0]!;
    expect(first.tick).toBe(5 * tps);
    expect(first.untilTick! - first.tick).toBe(4 * tps);
  });

  it('keeps blowing after the unit that carries it falls', () => {
    // The Dune Runner is the first member, so it hosts the storm; it falls to the first blow.
    const frail = setup('dune_runner', 3, 4, { bonus: { pct: { maxHp: -99 } } });
    const r = fight([frail, ...four.slice(1)], [setup('t_striker', 3, 3, still), dummy(6, 1)]);
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 'dune_runner'))!;
    expect(died.tick).toBeLessThan(5 * tps);
    const later = eventsOf(r, 'statusApplied').filter((e) => e.status === 'sandstorm' && e.tick > died.tick);
    expect(later.length).toBeGreaterThan(0);
  });
});

describe('the Dune Runner line', () => {
  const blockedOn = (unit: string) => {
    const r = fight(
      [setup(unit, 3, 5, still)],
      [setup('t_striker', 3, 4, { bonus: { flat: { maxHp: 100000 } } })],
    );
    const me = uidOf(r, unit);
    return {
      r,
      me,
      blocked: eventsOf(r, 'damage').filter((e) => e.target === me && e.cause === 'attack' && e.blocked),
    };
  };

  it('Mirage: the first attack on him hits a sand image, and only the first', () => {
    const { r, me, blocked } = blockedOn('dune_runner');
    const hits = eventsOf(r, 'damage').filter((e) => e.target === me && e.cause === 'attack');
    expect(hits[0]?.blocked).toBe(true);
    expect(blocked).toHaveLength(1);
  });

  it('Dune Stalker: a new image every 8 seconds', () => {
    expect(blockedOn('dune_stalker').blocked.length).toBeGreaterThan(1);
  });

  it('Sand Wraith: whoever strikes an image is taunted', () => {
    const { r } = blockedOn('sand_wraith');
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.status === 'taunt' && e.uid === uidOf(r, 't_striker', 'enemy'),
      ),
    ).toBe(true);
  });

  it('Dune Dash: dashes to the enemy with the least health and makes it bleed', () => {
    const r = fight(
      [setup('dune_runner', 0, 5, { startingMana: 60 } as Partial<BattleUnitSetup>)],
      [
        dummy(0, 4),
        setup('t_striker', 7, 0, { ...still, bonus: { flat: { moveSpeed: -100, maxHp: -800 } } }),
      ],
    );
    const weak = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === weak && e.status === 'bleed')).toBe(true);
  });
});

describe('the Camel Archer line', () => {
  it('Hit and Run: every third hit rides to a new spot still in range of his target', () => {
    const r = fight([setup('camel_archer', 3, 5)], [dummy(3, 3)]);
    const me = uidOf(r, 'camel_archer');
    const rides = eventsOf(r, 'unitMoved').filter((e) => e.uid === me);
    expect(rides.length).toBeGreaterThan(1);
    const spots = new Set(rides.map((e) => `${e.to.x},${e.to.y}`));
    expect(spots.size).toBeGreaterThan(1);
    for (const e of rides) {
      const d = Math.max(Math.abs(e.to.x - 3), Math.abs(e.to.y - 3));
      expect(d).toBeGreaterThanOrEqual(2);
      expect(d).toBeLessThanOrEqual(4);
    }
  });

  it('Hit and Run: keeps shooting while he rides', () => {
    const r = fight([setup('camel_archer', 3, 5)], [dummy(3, 3)]);
    const me = uidOf(r, 'camel_archer');
    const rides = eventsOf(r, 'unitMoved').filter((e) => e.uid === me && e.arriveTick - e.tick > 3);
    const shots = eventsOf(r, 'attack').filter((e) => e.uid === me);
    const onTheMove = shots.filter((a) => rides.some((m) => a.tick > m.tick && a.tick < m.arriveTick));
    expect(rides.length).toBeGreaterThan(0);
    expect(onTheMove.length).toBeGreaterThan(0);
  });

  it('Sand Volley blinds the enemies it hits', () => {
    const r = fight([setup('camel_archer', 3, 7, still)], [dummy(2, 4), dummy(4, 4)]);
    expect(eventsOf(r, 'statusApplied').filter((e) => e.status === 'blinded').length).toBeGreaterThan(0);
  });

  it('Dune Rider: the fall back looses a free shot', () => {
    const r = fight([setup('dune_rider', 3, 5)], [setup('t_dummy', 3, 3)]);
    const me = uidOf(r, 'dune_rider');
    const atks = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'attack');
    const r1 = fight([setup('camel_archer', 3, 5)], [setup('t_dummy', 3, 3)]);
    const me1 = uidOf(r1, 'camel_archer');
    const atks1 = eventsOf(r1, 'damage').filter((e) => e.source === me1 && e.cause === 'attack');
    expect(atks.length).toBeGreaterThan(atks1.length);
  });
});

describe('the Sun Priestess line', () => {
  it('Sunflare burns the enemies on the ray, and Noon turns overhealing into a shield', () => {
    const r = fight(
      [setup('sun_priestess', 3, 7, { ...still }), setup('t_dummy', 4, 7)],
      [dummy(3, 3), dummy(3, 2)],
    );
    const me = uidOf(r, 'sun_priestess');
    const burnt = eventsOf(r, 'statusApplied').filter((e) => e.status === 'fire' && e.source === me);
    expect(new Set(burnt.map((e) => e.uid)).size).toBe(2);
    expect(eventsOf(r, 'shield').some((e) => e.source === me)).toBe(true);
  });

  it('Solar Oracle: the ray blinds', () => {
    const r = fight([setup('solar_oracle', 3, 7, still)], [dummy(3, 3)]);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'blinded')).toBe(true);
  });
});

describe('the Sand Warden line', () => {
  const walled = (unit: string) =>
    fight(
      [
        setup(unit, 3, 5, { bonus: { flat: { moveSpeed: -100, startingMana: 80 } } }),
        setup('t_dummy', 3, 7, still),
      ],
      [setup('t_archer', 3, 1, { ...still, bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } })],
    );

  it('Sand Wall: enemy shots across it hit the sand', () => {
    const r = walled('sand_warden');
    const wall = eventsOf(r, 'wallRaised')[0];
    expect(wall?.cells.map((c) => c.y)).toEqual([4, 4, 4]);
    const archer = uidOf(r, 't_archer', 'enemy');
    expect(eventsOf(r, 'damage').some((e) => e.source === archer && e.blocked && e.tick >= wall!.tick)).toBe(
      true,
    );
  });

  it('Shifting Sands: sinks out of reach every third attack he takes', () => {
    const r = fight(
      [setup('sand_warden', 3, 5, still)],
      [setup('t_striker', 3, 4, { bonus: { flat: { maxHp: 100000 } } })],
    );
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.status === 'ethereal' && e.uid === uidOf(r, 'sand_warden')),
    ).toBe(true);
  });

  it('Dune Warden: the shooter it stops loses armor; the Sandstorm Lord walls the whole row', () => {
    const r = walled('dune_warden');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'sandblasted')).toBe(true);
    expect(eventsOf(walled('sandstorm_lord'), 'wallRaised')[0]?.cells).toHaveLength(8);
  });
});

describe('the Djinn Binder line', () => {
  const cast = (unit: string) => fight([setup(unit, 3, 7, still)], [dummy(3, 3)]);

  it('Bind calls one djinn, and grants the wishes in turn: haste, shield, then a blow', () => {
    const r = cast('djinn_binder');
    expect(eventsOf(r, 'unitSpawned').filter((e) => e.def === 'djinn')).toHaveLength(1);
    const djinn = uidOf(r, 'djinn');
    const haste = eventsOf(r, 'statusApplied').find((e) => e.status === 'wish_haste' && e.uid === djinn);
    const shield = eventsOf(r, 'shield').find((e) => e.target === djinn);
    const me = uidOf(r, 'djinn_binder');
    const blow = eventsOf(r, 'damage').find((e) => e.source === me && e.cause !== 'attack' && e.amount > 0);
    expect(haste && shield && blow).toBeTruthy();
    expect(haste!.tick).toBeLessThan(shield!.tick);
    expect(shield!.tick).toBeLessThan(blow!.tick);
  });

  it('Lamp Keeper: each wish makes the djinn stronger; the Master of Djinn calls two', () => {
    const r = cast('lamp_keeper');
    expect(eventsOf(r, 'statusApplied').filter((e) => e.status === 'lamp').length).toBeGreaterThan(1);
    expect(
      eventsOf(cast('master_of_djinn'), 'unitSpawned').filter((e) => e.def === 'grand_djinn'),
    ).toHaveLength(2);
  });
});

describe('the Grand Vizier line', () => {
  // Full mana at the start, standing still.
  const ready = { bonus: { flat: { moveSpeed: -100, startingMana: 120 } } };
  const turnedIn = (unit: string, enemy: BattleUnitSetup[]) => {
    const r = fight([setup(unit, 3, 4, ready)], enemy);
    const strong = eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.def !== 't_dummy')!.uid;
    const on = eventsOf(r, 'statusApplied').find((e) => e.status === 'charmed' && e.uid === strong);
    const off = eventsOf(r, 'statusEnded').find((e) => e.status === 'charmed' && e.uid === strong);
    return { r, strong, on, off };
  };

  it('Whispered Command: the strongest enemy fights for him for 3 seconds, then goes back', () => {
    // The stalker can move, so once turned it walks to its old ally.
    const { r, strong, on, off } = turnedIn('grand_vizier', [dummy(1, 1), setup('dune_stalker', 2, 1)]);
    expect(on).toBeDefined();
    expect(off!.tick - on!.tick).toBe(3 * tps);
    // While turned it attacks its old side.
    const dummyUid = uidOf(r, 't_dummy', 'enemy');
    expect(
      eventsOf(r, 'damage').some(
        (e) => e.source === strong && e.target === dummyUid && e.tick > on!.tick && e.tick < off!.tick,
      ),
    ).toBe(true);
  });

  it('a turned unit does not keep a side in the fight', () => {
    const r = fight([setup('grand_vizier', 3, 4, ready)], [setup('dune_stalker', 4, 1, still)]);
    expect(r.winner).toBe('player');
    expect(eventsOf(r, 'battleEnded')[0]!.tick).toBeLessThan(3 * tps);
  });

  it("Shadow Vizier: takes the turned enemy's buffs", () => {
    const r = fight(
      [setup('shadow_vizier', 3, 4, ready)],
      [setup('marshal', 3, 0, still), setup('horse_lord', 3, 1, still)],
    );
    const lord = uidOf(r, 'horse_lord', 'enemy');
    const me = uidOf(r, 'shadow_vizier');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'charmed' && e.uid === lord)).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'marshal_ward' && e.uid === me)).toBe(true);
    expect(eventsOf(r, 'statusEnded').some((e) => e.status === 'marshal_ward' && e.uid === lord)).toBe(true);
  });

  it('Vizier of Night: the turned enemy stays turned', () => {
    const { on, off } = turnedIn('vizier_of_night', [dummy(1, 1), setup('dune_stalker', 4, 1, still)]);
    expect(on?.untilTick).toBeNull();
    expect(off).toBeUndefined();
  });

  it('bosses and statues cannot be turned', () => {
    const { on } = turnedIn('grand_vizier', [
      setup('dune_stalker', 4, 1, { ...still, bonus: { flat: { hitsToBreak: 3 } } }),
    ]);
    expect(on).toBeUndefined();
  });
});
