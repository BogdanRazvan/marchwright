import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen valkyrie line (spec 0044): Shieldmaiden, Valkyrie, Brynhild, and the catch. */
const units = ctx.content.db.units;
const tps = ctx.config.battle.ticksPerSecond;
const noMana = { bonus: { flat: { maxMana: 100000 } } };
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };

describe('valkyrie line roster', () => {
  it('is one legendary Vanguard line of the Northmen, catching 1, 2 and 3 allies', () => {
    expect(units.shieldmaiden?.evolvesInto).toEqual(['valkyrie']);
    expect(units.valkyrie?.evolvesInto).toEqual(['brynhild']);
    expect(units.brynhild?.evolvesInto).toEqual([]);
    for (const [id, catches] of [
      ['shieldmaiden', 1],
      ['valkyrie', 2],
      ['brynhild', 3],
    ] as const) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.unlocked], id).toEqual(['northmen', 'vanguard', true]);
      expect(u?.passive?.catches, id).toBe(catches);
    }
  });
});

describe('Chooser of the Slain', () => {
  // A frail ally in front, the Shieldmaiden far behind (her cast held back), a striker on the frail one.
  const run = (catcher = 'shieldmaiden', frails = 1) =>
    battle(
      [setup(catcher, 0, 7, noMana), ...Array.from({ length: frails }, (_, i) => setup('t_frail', 3 + i, 4))],
      Array.from({ length: frails }, (_, i) => setup('t_striker', 3 + i, 3, tough)),
    );

  it('catches an ally that would die at 1 health, lifts it out of reach, then sets it down beside her', () => {
    const r = run();
    const frail = uidOf(r, 't_frail');
    const maiden = uidOf(r, 'shieldmaiden');
    const caught = eventsOf(r, 'caught')[0];
    expect(caught).toMatchObject({ uid: frail, catcher: maiden });
    expect(eventsOf(r, 'unitDied').find((e) => e.uid === frail)?.tick ?? Infinity).toBeGreaterThan(
      caught!.tick,
    );
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === frail && e.status === 'lifted')).toBe(true);
    // Out of reach while lifted: nothing hurts it.
    const landed = caught!.tick + 1.5 * tps;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.target === frail && e.tick > caught!.tick && e.tick < landed,
    );
    expect(hits).toEqual([]);
    // Set down with a leap on a cell next to her.
    const land = eventsOf(r, 'unitMoved').find((e) => e.uid === frail && e.leap === true);
    expect(land?.tick).toBe(landed);
    const maidenAt = [...eventsOf(r, 'unitMoved').filter((e) => e.uid === maiden && e.tick <= landed)].pop()
      ?.to ?? {
      x: 0,
      y: 7,
    };
    expect(Math.max(Math.abs(land!.to.x - maidenAt.x), Math.abs(land!.to.y - maidenAt.y))).toBe(1);
  });

  it('catches only as many as her stars allow', () => {
    expect(eventsOf(run('shieldmaiden', 3), 'caught')).toHaveLength(1);
    expect(eventsOf(run('valkyrie', 3), 'caught')).toHaveLength(2);
    expect(eventsOf(run('brynhild', 3), 'caught')).toHaveLength(3);
  });

  it('Brynhild sets the caught down as Einherjar: a shield and faster attacks', () => {
    const r = run('brynhild');
    const frail = uidOf(r, 't_frail');
    const land = eventsOf(r, 'unitMoved').find((e) => e.uid === frail && e.leap === true)!;
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === frail && e.status === 'einherjar' && e.tick === land.tick,
      ),
    ).toBe(true);
    expect(
      eventsOf(r, 'shield').some((e) => e.target === frail && e.tick === land.tick && e.amount > 0),
    ).toBe(true);
  });
});

describe('Winged Descent', () => {
  it('the Shieldmaiden leaps and shields too, but stuns nobody', () => {
    const r = battle(
      [setup('shieldmaiden', 0, 7, mana), setup('t_dummy', 4, 4)],
      [setup('t_striker', 4, 3, tough), setup('t_striker', 5, 3, tough)],
    );
    const maiden = uidOf(r, 'shieldmaiden');
    const ally = uidOf(r, 't_dummy');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === maiden && e.targets[0] === ally)!;
    expect(cast).toBeDefined();
    expect(
      eventsOf(r, 'unitMoved').some((e) => e.uid === maiden && e.leap === true && e.tick === cast.tick),
    ).toBe(true);
    expect(eventsOf(r, 'shield').some((e) => e.target === ally && e.tick === cast.tick)).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((e) => e.source === maiden && e.status === 'stun')).toBe(false);
  });

  it('leaps beside the most hurt ally, shields it and throws back the enemies next to it', () => {
    const r = battle(
      [setup('valkyrie', 0, 7, mana), setup('t_dummy', 4, 4)],
      [setup('t_striker', 4, 3, tough), setup('t_striker', 5, 3, tough)],
    );
    const valk = uidOf(r, 'valkyrie');
    const ally = uidOf(r, 't_dummy');
    // The first cast comes before anyone is hurt; the next ones go to the hurt ally.
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === valk && e.targets[0] === ally)!;
    expect(cast).toBeDefined();
    expect(
      eventsOf(r, 'unitMoved').some((e) => e.uid === valk && e.leap === true && e.tick === cast.tick),
    ).toBe(true);
    expect(eventsOf(r, 'shield').some((e) => e.target === ally && e.tick === cast.tick)).toBe(true);
    const foes = eventsOf(r, 'unitSpawned')
      .filter((e) => e.team === 'enemy')
      .map((e) => e.uid);
    const thrown = eventsOf(r, 'unitMoved').filter((e) => foes.includes(e.uid) && e.tick === cast.tick);
    expect(thrown.length).toBeGreaterThan(0);
  });

  it('with no ally hurt the shield is hers, and she does not leap', () => {
    const r = battle([setup('valkyrie', 3, 4, mana)], [setup('t_dummy', 3, 3)]);
    const valk = uidOf(r, 'valkyrie');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === valk)!;
    expect(eventsOf(r, 'shield').some((e) => e.target === valk && e.tick === cast.tick && e.amount > 0)).toBe(
      true,
    );
    expect(eventsOf(r, 'unitMoved').some((e) => e.uid === valk && e.leap === true)).toBe(false);
  });
});
