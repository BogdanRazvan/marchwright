import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Bramble Pact (spec 0128): its trait and every line's skills, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
const mana = { bonus: { flat: { startingMana: 1000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'bramble')?.level ?? -1;
/** The share of the stored damage a burst gives back. */
const share = (id: string): number => {
  const e = ctx.content.db.abilities[ctx.content.db.units[id]!.ability]!.steps[0]!.effects[1]!;
  return e.type === 'damage' ? (e.amount.pct!.value as number) / 100 : 0;
};
const SIX = [
  'bramble_imp',
  'bramble_archer',
  'briar_crone',
  'bramble_stalker',
  'thorncaller',
  'bramble_heart',
];

describe('the Bramble trait', () => {
  it('works from two members, and steps up from six', () => {
    expect(level(['bramble_imp'])).toBe(-1);
    expect(level(['bramble_imp', 'bramble_archer'])).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(0);
    expect(level(SIX)).toBe(1);
  });

  it('roots and bleeds an enemy whose basic attack hits a member', () => {
    const r = fight(
      [setup('bramble_imp', 3, 3, still), setup('bramble_archer', 0, 6, still)],
      [setup('t_striker', 3, 2)],
    );
    const striker = uidOf(r, 't_striker', 'enemy');
    const st = eventsOf(r, 'statusApplied');
    expect(st.some((e) => e.uid === striker && e.status === 'root' && e.tick > 0)).toBe(true);
    expect(st.some((e) => e.uid === striker && e.status === 'bleed' && e.tick > 0)).toBe(true);
    expect(eventsOf(r, 'damage').some((e) => e.target === striker && e.cause === 'dot')).toBe(true);
  });

  it('does nothing with a lone member', () => {
    const r = fight([setup('bramble_imp', 3, 3, still), dummy(0, 6)], [setup('t_striker', 3, 2)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === striker && e.status === 'root')).toBe(false);
  });

  it('the six-member root lasts longer than the two-member root', () => {
    const rootLength = (player: BattleUnitSetup[]): number => {
      const r = fight(player, [setup('t_striker', 3, 2)]);
      const striker = uidOf(r, 't_striker', 'enemy');
      const first = eventsOf(r, 'statusApplied').find((e) => e.uid === striker && e.status === 'root');
      return (first?.untilTick ?? 0) - (first?.tick ?? 0);
    };
    const two = rootLength([setup('bramble_imp', 3, 3, still), setup('bramble_archer', 0, 6, still)]);
    const six = rootLength(SIX.map((id, i) => setup(id, i, 5, still)));
    expect(two).toBeGreaterThan(0);
    expect(six).toBeGreaterThan(two);
  });
});

describe('the Bramble Imp line', () => {
  it('Thorned Hide hurts an enemy that strikes him', () => {
    const r = fight([setup('bramble_imp', 3, 3, quiet)], [setup('t_striker', 3, 2)]);
    const imp = uidOf(r, 'bramble_imp');
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(
      eventsOf(r, 'damage').some((e) => e.source === imp && e.target === striker && e.cause !== 'attack'),
    ).toBe(true);
  });

  it('Thorn Burst gives back what his thorns dealt, once', () => {
    const r = fight(
      [setup('bramble_imp', 3, 3, { ...still, hpPct: 60 })],
      [setup('t_striker', 3, 2), setup('t_dummy', 4, 2, still)],
    );
    const imp = uidOf(r, 'bramble_imp');
    const idle = uidOf(r, 't_dummy', 'enemy');
    const cast = casts(r, 'bramble_imp')[0]!;
    const mine = eventsOf(r, 'damage').filter((e) => e.source === imp);
    const thorns = mine.filter((e) => e.cause === 'trait' && e.tick <= cast.tick);
    const burst = mine.filter((e) => e.target === idle && e.cause === 'ability' && e.tick === cast.tick);
    expect(thorns.length).toBeGreaterThan(0);
    expect(burst).toHaveLength(2);
    const stored = thorns.reduce((n, e) => n + e.amount + e.absorbed, 0);
    expect(burst[1]!.amount).toBeCloseTo(stored * share('bramble_imp'), -1);
  });

  it('bursts for the base alone when nobody struck him', () => {
    const r = fight([setup('bramble_imp', 3, 3, mana)], [dummy(3, 2)]);
    const cast = casts(r, 'bramble_imp')[0]!;
    const imp = uidOf(r, 'bramble_imp');
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === imp && e.cause === 'ability' && e.tick === cast.tick,
    );
    expect(hits).toHaveLength(1);
  });

  it('the Briar Imp roots with the burst; the Bramble Imp does not', () => {
    const roots = (id: string) => {
      const r = fight([setup(id, 3, 3, mana)], [dummy(3, 2)]);
      return eventsOf(r, 'statusApplied').some((e) => e.status === 'root');
    };
    expect(roots('bramble_imp')).toBe(false);
    expect(roots('briar_imp')).toBe(true);
  });

  it('the Thornwarden strikes back for Bramble allies next to him only', () => {
    const back = (id: string, ally: string, x: number) => {
      const r = fight(
        [setup(id, x, 4, quiet), setup(ally, 3, 3, quiet)],
        [setup('t_striker', 3, 2, { bonus: { flat: { moveSpeed: -100, maxHp: 9000 } } })],
      );
      const me = uidOf(r, id);
      return eventsOf(r, 'damage').some((e) => e.source === me && e.cause === 'trait');
    };
    expect(back('thornwarden', 'bramble_heart', 3)).toBe(true);
    expect(back('thornwarden', 'bramble_heart', 7)).toBe(false);
    expect(back('thornwarden', 't_dummy', 3)).toBe(false);
    expect(back('briar_imp', 'bramble_heart', 3)).toBe(false);
  });
});

describe('the Bramble Archer line', () => {
  it('basic attacks bleed the target', () => {
    const r = fight([setup('bramble_archer', 3, 5, quiet)], [dummy(3, 2)]);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === uidOf(r, 't_dummy', 'enemy') && e.status === 'bleed',
      ),
    ).toBe(true);
  });

  const tied = (r: BattleResult, tick?: number) =>
    eventsOf(r, 'statusApplied')
      .filter((e) => e.status === 'tied' && (tick === undefined || e.tick === tick))
      .map((e) => e.uid);

  it('Barbed Tie binds the target to the enemy nearest it, and no other', () => {
    const r = fight(
      [setup('bramble_archer', 3, 5, mana)],
      [dummy(3, 2), setup('t_frail', 5, 2, still), dummy(7, 0)],
    );
    const cast = casts(r, 'bramble_archer')[0]!;
    expect(tied(r, cast.tick).sort()).toEqual(
      [uidOf(r, 't_dummy', 'enemy'), uidOf(r, 't_frail', 'enemy')].sort(),
    );
  });

  it('ties nobody when the target stands alone', () => {
    const r = fight([setup('bramble_archer', 3, 5, mana)], [dummy(3, 2)]);
    expect(casts(r, 'bramble_archer').length).toBeGreaterThan(0);
    expect(tied(r)).toHaveLength(0);
  });

  it('a tied enemy that walks away bleeds with the one it left', () => {
    // The mover runs for the archer; its partner can't.
    const r = fight(
      [setup('bramble_archer', 3, 6, { bonus: { flat: { startingMana: 1000, attackDamage: 1, range: 6 } } })],
      [setup('t_dummy', 3, 1, still), setup('t_mover', 4, 1, { bonus: { flat: { maxHp: 90000 } } })],
    );
    const cast = casts(r, 'bramble_archer')[0]!;
    const me = uidOf(r, 'bramble_archer');
    const pair = tied(r, cast.tick);
    expect(pair).toHaveLength(2);
    // Her arrows bleed too, but only the unit they hit: both at one tick is the tie.
    const bleeds = eventsOf(r, 'statusApplied').filter((e) => e.source === me && e.status === 'bleed');
    const both = bleeds.filter((e) => bleeds.some((o) => o.tick === e.tick && o.uid !== e.uid));
    expect(both.length).toBeGreaterThan(0);
  });

  it('the Thornstalker also binds an enemy that steps between the pair', () => {
    const caught = (id: string) => {
      const r = fight(
        [setup(id, 0, 7, { bonus: { flat: { startingMana: 1000, range: 9, moveSpeed: -100 } } })],
        [dummy(0, 4), dummy(3, 4), setup('t_mover', 1, 0, { bonus: { flat: { maxHp: 90000 } } })],
      );
      // A new cast can pick the mover too; stepping in binds it at another moment.
      const mover = uidOf(r, 't_mover', 'enemy');
      const at = new Set(casts(r, id).map((e) => e.tick));
      return eventsOf(r, 'statusApplied').some(
        (e) => e.uid === mover && e.status === 'tied' && !at.has(e.tick),
      );
    };
    // Seen from the archer the first dummy is nearest, and the second is the enemy nearest that one.
    expect(caught('thornstalker')).toBe(true);
    expect(caught('bramble_archer')).toBe(false);
  });

  it('when a tied enemy dies, the Thorn Marksman drags the other there and ties a new one', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 5, { bonus: { flat: { startingMana: 1000, moveSpeed: -100 } } })],
        [
          setup('t_frail', 3, 3, { bonus: { flat: { maxHp: 100, moveSpeed: -100 } } }),
          setup('t_archer', 6, 3, { bonus: { flat: { maxHp: 90000 } } }),
          dummy(7, 0),
        ],
      );
      const frail = uidOf(r, 't_frail', 'enemy');
      const mover = uidOf(r, 't_archer', 'enemy');
      const died = eventsOf(r, 'unitDied').find((e) => e.uid === frail)!;
      const pulled = eventsOf(r, 'unitMoved').some(
        (e) => e.uid === mover && e.forced === true && e.tick === died.tick,
      );
      return { pulled, again: tied(r, died.tick).includes(uidOf(r, 't_dummy', 'enemy')) };
    };
    expect(run('thorn_marksman')).toEqual({ pulled: true, again: true });
    expect(run('thornstalker')).toEqual({ pulled: false, again: false });
  });
});

describe('the Briar Crone line', () => {
  it('Briar Grasp roots every enemy around its target', () => {
    const r = fight([setup('briar_crone', 3, 5, mana)], [dummy(3, 2), dummy(4, 2), dummy(0, 0)]);
    const cast = casts(r, 'briar_crone')[0]!;
    const rooted = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'root' && e.tick === cast.tick && e.uid !== uidOf(r, 'briar_crone'),
    );
    expect(rooted.length).toBeGreaterThanOrEqual(2);
  });

  it('Driven Thorns hurts a rooted enemy each time an ally hits it, and only then', () => {
    const r = fight([setup('briar_crone', 3, 5, mana), setup('t_striker', 3, 3, still)], [dummy(3, 2)]);
    const ally = uidOf(r, 't_striker');
    const crone = uidOf(r, 'briar_crone');
    const foe = uidOf(r, 't_dummy', 'enemy');
    const roots = eventsOf(r, 'statusApplied').filter((e) => e.uid === foe && e.status === 'root');
    const rooted = (tick: number) => roots.some((e) => tick >= e.tick && tick < e.untilTick!);
    const blows = eventsOf(r, 'damage').filter((e) => e.source === ally && e.cause === 'attack');
    const thorns = (tick: number) =>
      eventsOf(r, 'damage').some(
        (e) => e.source === crone && e.target === foe && e.cause !== 'attack' && e.tick === tick,
      );
    const casts = new Set(eventsOf(r, 'abilityCast').map((e) => e.tick));
    const on = blows.filter((e) => rooted(e.tick) && !casts.has(e.tick));
    const off = blows.filter((e) => !rooted(e.tick) && !casts.has(e.tick));
    expect(on.length).toBeGreaterThan(0);
    expect(off.length).toBeGreaterThan(0);
    expect(on.every((e) => thorns(e.tick))).toBe(true);
    expect(off.some((e) => thorns(e.tick))).toBe(false);
  });

  it('the roots of the Thorn Matriarch leave a trap that hurts', () => {
    const traps = (id: string) => {
      const r = fight([setup(id, 3, 5, mana)], [dummy(3, 2)]);
      return { placed: eventsOf(r, 'runePlaced'), ended: eventsOf(r, 'runeEnded'), r };
    };
    expect(traps('briar_crone').placed).toHaveLength(0);
    const { placed, ended, r } = traps('thorn_matriarch');
    const root = eventsOf(r, 'statusApplied').find((e) => e.status === 'root')!;
    expect(placed[0]).toMatchObject({ tick: root.untilTick, cell: { x: 3, y: 2 } });
    const burst = ended.find((e) => e.how === 'burst')!;
    expect(eventsOf(r, 'damage').some((e) => e.tick === burst.tick && e.cause === 'ability')).toBe(true);
  });

  it('the Mother of Brambles drags the enemies together first', () => {
    const r = fight(
      [setup('mother_of_brambles', 3, 5, mana)],
      [dummy(3, 3), setup('t_archer', 5, 2, { bonus: { flat: { maxHp: 90000 } } })],
    );
    const cast = casts(r, 'mother_of_brambles')[0]!;
    const far = uidOf(r, 't_archer', 'enemy');
    const pulled = eventsOf(r, 'unitMoved').find((e) => e.uid === far && e.tick === cast.tick);
    expect(pulled).toMatchObject({ to: { x: 4, y: 3 }, forced: true });
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.uid === far && e.status === 'root' && e.tick === cast.tick),
    ).toBe(true);
  });
});

describe('the Bramble Stalker line', () => {
  it('Rending Cut bleeds and Sap Drinker heals her from her damage', () => {
    const r = fight([setup('bramble_stalker', 3, 3, mana)], [setup('t_dummy', 3, 2, still)]);
    const cast = casts(r, 'bramble_stalker')[0]!;
    const target = uidOf(r, 't_dummy', 'enemy');
    const me = uidOf(r, 'bramble_stalker');
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === target && e.status === 'bleed' && e.tick === cast.tick,
      ),
    ).toBe(true);
    expect(eventsOf(r, 'heal').some((e) => e.target === me && e.tick >= cast.tick)).toBe(true);
  });

  it('Rending Cut deals all the bleed at once, ends it and heals her for it', () => {
    const r = fight([setup('bramble_stalker', 3, 3, { ...mana, hpPct: 30 })], [dummy(3, 2)]);
    const cast = casts(r, 'bramble_stalker')[0]!;
    const me = uidOf(r, 'bramble_stalker');
    const target = uidOf(r, 't_dummy', 'enemy');
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.cause === 'ability' && e.tick === cast.tick,
    );
    expect(hits).toHaveLength(2);
    expect(
      eventsOf(r, 'statusEnded').some(
        (e) => e.uid === target && e.status === 'bleed' && e.tick === cast.tick,
      ),
    ).toBe(true);
    expect(eventsOf(r, 'heal').some((e) => e.target === me && e.tick === cast.tick)).toBe(true);
  });

  it('the Briar Stalker leaps to the enemy that bleeds most', () => {
    const leaps = (id: string) => {
      const r = fight(
        [
          setup(id, 0, 4, { bonus: { flat: { startingMana: 30, moveSpeed: -100 } } }),
          setup('thorn_marksman', 7, 5, quiet),
        ],
        [setup('t_dummy', 0, 3, still), setup('t_dummy', 7, 3, still)],
      );
      const cast = casts(r, id)[0]!;
      return eventsOf(r, 'unitMoved').some(
        (e) => e.uid === uidOf(r, id) && e.leap === true && e.tick === cast.tick && e.to.x >= 6,
      );
    };
    expect(leaps('thorn_stalker')).toBe(true);
    expect(leaps('bramble_stalker')).toBe(false);
  });

  it('the Bramble Reaper bursts the bleed on enemies next to the target too', () => {
    const others = (id: string) => {
      const r = fight(
        [
          setup(id, 3, 3, { bonus: { flat: { moveSpeed: -100, startingMana: 30 } } }),
          setup('thorncaller', 3, 5, mana),
        ],
        [dummy(3, 2), dummy(4, 1)],
      );
      const cast = casts(r, id)[0]!;
      const me = uidOf(r, id);
      const hit = eventsOf(r, 'damage').filter(
        (e) => e.source === me && e.cause === 'ability' && e.tick === cast.tick,
      );
      return new Set(hit.map((e) => e.target)).size;
    };
    expect(others('thorn_stalker')).toBe(1);
    expect(others('bramble_reaper')).toBe(2);
  });
});

describe('the Thorncaller line', () => {
  it('Thorn Storm bleeds every enemy around its target', () => {
    const r = fight([setup('thorncaller', 3, 5, mana)], [dummy(3, 2), dummy(4, 2), dummy(0, 0)]);
    const cast = casts(r, 'thorncaller')[0]!;
    const bled = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'bleed' && e.tick === cast.tick && e.uid !== uidOf(r, 'thorncaller'),
    );
    expect(bled.length).toBeGreaterThanOrEqual(2);
  });

  it('Briar Bloom gives him mana when a nearby enemy falls', () => {
    const r = fight(
      [setup('thorncaller', 3, 3, still)],
      [setup('t_frail', 3, 2, still), setup('t_frail', 4, 2, still)],
    );
    const me = uidOf(r, 'thorncaller');
    const dead = eventsOf(r, 'unitDied')[0]!;
    expect(eventsOf(r, 'mana').some((e) => e.uid === me && e.tick === dead.tick && e.mana >= 15)).toBe(true);
  });

  it('from 2 stars, an enemy that dies near him bursts and hurts those next to it', () => {
    const burst = (id: string) => {
      const r = fight([setup(id, 3, 3, quiet)], [setup('t_frail', 3, 2, still), dummy(4, 1)]);
      const died = eventsOf(r, 'unitDied')[0]!;
      const next = uidOf(r, 't_dummy', 'enemy');
      return eventsOf(r, 'damage').some(
        (e) => e.source === uidOf(r, id) && e.target === next && e.cause === 'trait' && e.tick === died.tick,
      );
    };
    expect(burst('thorncaller')).toBe(false);
    expect(burst('briar_lord')).toBe(true);
  });

  it('the storm of the Briar Crown strikes three times and follows its target', () => {
    const r = fight(
      [setup('briar_crown', 0, 7, { bonus: { flat: { startingMana: 1000, range: 9, moveSpeed: -100 } } })],
      [setup('t_mover', 6, 0, { bonus: { flat: { maxHp: 900000 } } })],
    );
    const cast = casts(r, 'briar_crown')[0]!;
    const next = casts(r, 'briar_crown')[1]?.tick ?? Infinity;
    const pulses = eventsOf(r, 'zonePulsed').filter((e) => e.tick >= cast.tick && e.tick < next);
    expect(pulses).toHaveLength(3);
    expect(pulses.at(-1)!.untilTick).toBe(pulses.at(-1)!.tick);
    const cells = new Set(pulses.map((e) => `${e.cell.x},${e.cell.y}`));
    expect(cells.size).toBeGreaterThan(1);
  });
});

describe('the Bramble Heart line', () => {
  it('Crushing Vines shields him, hits and roots enemies nearby', () => {
    const r = fight([setup('bramble_heart', 3, 3, mana)], [dummy(3, 2), dummy(2, 2)]);
    const cast = casts(r, 'bramble_heart')[0]!;
    const me = uidOf(r, 'bramble_heart');
    expect(eventsOf(r, 'shield').some((e) => e.target === me && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.status === 'root' && e.tick === cast.tick && e.uid !== me),
    ).toBe(true);
  });

  it('The Thicket damages and bleeds enemies nearby on its interval', () => {
    const r = fight([setup('bramble_heart', 3, 3, quiet)], [dummy(3, 2), dummy(2, 2)]);
    const me = uidOf(r, 'bramble_heart');
    const bled = eventsOf(r, 'statusApplied').filter(
      (e) => e.source === me && e.status === 'bleed' && e.tick > 0,
    );
    expect(new Set(bled.map((e) => e.uid)).size).toBeGreaterThanOrEqual(2);
  });

  it('from 2 stars the Thicket reaches 2 cells, but only once he has cast', () => {
    const far = (id: string, extra: Partial<BattleUnitSetup>) => {
      const r = fight(
        [setup(id, 3, 4, extra)],
        [dummy(3, 3), setup('t_frail', 3, 2, { bonus: { flat: { maxHp: 90000, moveSpeed: -100 } } })],
      );
      const me = uidOf(r, id);
      const out = uidOf(r, 't_frail', 'enemy');
      return eventsOf(r, 'damage').some((e) => e.source === me && e.target === out && e.cause === 'trait');
    };
    expect(far('bramble_heart', mana)).toBe(false);
    expect(far('briar_colossus', quiet)).toBe(false);
    expect(far('briar_colossus', { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })).toBe(true);
  });

  it('the Thicket That Walks keeps biting after his death', () => {
    const after = (id: string) => {
      const r = fight(
        [setup(id, 3, 3, { ...quiet, hpPct: 1 }), setup('t_dummy', 0, 7, still)],
        [setup('t_striker', 3, 2, { bonus: { flat: { maxHp: 90000, attackDamage: 900, moveSpeed: -100 } } })],
      );
      const me = uidOf(r, id);
      const died = eventsOf(r, 'unitDied').find((e) => e.uid === me)!;
      return eventsOf(r, 'damage').filter(
        (e) => e.source === me && e.cause === 'ability' && e.tick > died.tick,
      ).length;
    };
    expect(after('briar_colossus')).toBe(0);
    expect(after('thicket_that_walks')).toBeGreaterThanOrEqual(2);
  });
});

describe('life steal', () => {
  it('heals the Bramble Stalker from her blows', () => {
    const r = fight(
      [setup('bramble_stalker', 3, 3, { bonus: { flat: { maxMana: 100000 } } })],
      [setup('t_striker', 3, 2, still)],
    );
    const me = uidOf(r, 'bramble_stalker');
    expect(eventsOf(r, 'heal').some((e) => e.source === me && e.target === me)).toBe(true);
  });
});
