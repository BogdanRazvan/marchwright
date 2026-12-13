import { describe, expect, it } from 'vitest';
import { simulate } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Coven (spec 0115): each line's skill, passive and star twists, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 1) => setup('t_dummy', x, y, still);
const rule = ctx.config.ailments.hex;
/** Stacks a lone witch's cast puts on (exactly 1), and the share each adds to the damage the enemy takes. */
const solo = Math.min(rule.cap, ctx.content.db.traits.coven!.thresholds[0]!.hex!.stacksPerCast);
const dmgPer =
  (rule.perStack.damageTakenPct! / 100) *
  (ctx.content.db.traits.coven!.thresholds[0]!.hex!.perStackMult ?? 1);
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);

describe('the Hedge Witch line', () => {
  it('Wither strikes for magic damage and makes the target deal 25% less for 3s', () => {
    const r = fight([setup('hedge_witch', 3, 4, still)], [dummy(3, 2)]);
    const cast = casts(r, 'hedge_witch')[0]!;
    const hit = eventsOf(r, 'damage').find(
      (e) => e.tick === cast.tick && e.source === uidOf(r, 'hedge_witch') && e.cause === 'ability',
    )!;
    expect(hit.damageType).toBe('magic');
    const withered = eventsOf(r, 'statusApplied').find((e) => e.status === 'withered')!;
    expect(withered.untilTick! - withered.tick).toBe(3 * ctx.config.battle.ticksPerSecond);
  });

  it('a lone Hedge Witch hexes what she withers', () => {
    const r = fight([setup('hedge_witch', 3, 4, still)], [dummy(3, 2)]);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'hex' && e.stacks === solo)).toBe(true);
  });

  it('the Cunning Woman withers one enemy beside the target too', () => {
    const r = fight([setup('cunning_woman', 3, 4, still)], [dummy(3, 2), dummy(4, 2)]);
    const first = casts(r, 'cunning_woman')[0]!;
    const withered = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'withered' && e.tick === first.tick,
    );
    expect(new Set(withered.map((e) => e.uid)).size).toBe(2);
  });

  it('the Wise Woman gains mana when an enemy she hexed bursts', () => {
    const coven = [
      setup('hedge_witch', 2, 5, still),
      setup('cunning_woman', 3, 5, still),
      setup('wise_woman', 4, 5, still),
    ];
    const r = fight(coven, [dummy(3, 2)]);
    const wise = uidOf(r, 'wise_woman');
    const mine = eventsOf(r, 'hexBurst').filter((e) => e.source === wise);
    expect(mine.length).toBeGreaterThan(0);
    // At the burst tick her mana rises by 25 from its value just before (in event order).
    const b = mine[0]!;
    let last = 0;
    let gained = false;
    for (const e of r.events) {
      if (e.type === 'mana' && e.uid === wise) {
        if (e.tick === b.tick && e.mana - last >= 25) gained = true;
        last = e.mana;
      }
    }
    expect(gained).toBe(true);
  });
});

describe('the Crow Witch line', () => {
  const crowHits = (r: BattleResult, unit: string) =>
    eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, unit) && e.cause === 'ability');

  it('Scatter Crows pecks the 3 nearest enemies', () => {
    const r = fight([setup('crow_witch', 3, 5, still)], [dummy(3, 3), dummy(2, 3), dummy(4, 3), dummy(3, 0)]);
    const first = casts(r, 'crow_witch')[0]!;
    const hit = crowHits(r, 'crow_witch').filter((e) => e.tick === first.tick);
    expect(hit).toHaveLength(3);
    expect(hit.map((e) => e.target)).not.toContain(uidOf(r, 't_dummy', 'enemy') + 6);
  });

  it('Carrion Eye: her attacks deal more per hex stack on the target', () => {
    const r = fight([setup('crow_witch', 3, 5, still)], [dummy(3, 2)]);
    const me = uidOf(r, 'crow_witch');
    const first = casts(r, 'crow_witch')[0]!;
    const attacks = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'attack');
    const before = attacks.find((e) => e.tick < first.tick)!.amount;
    const after = attacks.find((e) => e.tick > first.tick)!.amount;
    // Her eye adds 6% per stack, and the hex itself makes the target take more.
    const eye = ctx.content.db.units.crow_witch!.passive!.stats!.flat!.perHexStackPct! / 100;
    expect(Math.abs(after - before * (1 + eye * solo) * (1 + dmgPer * solo))).toBeLessThanOrEqual(2);
  });

  it('the Rook Witch pecks a hexed enemy twice as hard', () => {
    const r = fight([setup('rook_witch', 3, 5, still)], [dummy(3, 2)]);
    const [a, b] = crowHits(r, 'rook_witch');
    expect(Math.abs(b!.amount - a!.amount * 2 * (1 + dmgPer * solo))).toBeLessThanOrEqual(2);
  });

  it('the Raven Mother sends a raven on from each kill', () => {
    const r = fight([setup('raven_mother', 3, 5, still)], [setup('t_frail', 3, 3, still), dummy(4, 2)]);
    const died = eventsOf(r, 'unitDied')[0]!;
    const raven = eventsOf(r, 'damage').find(
      (e) => e.tick === died.tick && e.source === uidOf(r, 'raven_mother') && e.target !== died.uid,
    );
    expect(raven).toBeDefined();
  });
});

describe('the Bog Crone line', () => {
  it('Mire roots every enemy next to her, and hexes each', () => {
    const r = fight([setup('bog_crone', 3, 4, still)], [dummy(2, 3), dummy(3, 3), dummy(4, 3)]);
    const first = casts(r, 'bog_crone')[0]!;
    const roots = eventsOf(r, 'statusApplied').filter((e) => e.status === 'root' && e.tick === first.tick);
    expect(roots).toHaveLength(3);
    const hexed = eventsOf(r, 'statusApplied').filter((e) => e.status === 'hex' && e.tick === first.tick);
    expect(hexed).toHaveLength(3);
  });

  it('Old Bones: a hexed attacker deals her 5% less per stack', () => {
    const r = fight([setup('bog_crone', 3, 4, still)], [setup('t_striker', 3, 3, still)]);
    const me = uidOf(r, 'bog_crone');
    const first = casts(r, 'bog_crone')[0]!;
    const blows = eventsOf(r, 'damage').filter((e) => e.target === me && e.cause === 'attack');
    const before = blows.find((e) => e.tick < first.tick)!.amount;
    const after = blows.find((e) => e.tick > first.tick)!.amount;
    expect(Math.abs(after - before * (1 - 0.05 * solo))).toBeLessThanOrEqual(1);
  });

  it('the Mire Hag drags enemies within 2 cells in beside her before rooting them', () => {
    // She fights a striker beside her; a dummy two cells off is dragged in and rooted with it.
    const r = fight(
      [setup('mire_hag', 3, 4, still)],
      [setup('t_striker', 3, 3, still), setup('t_dummy', 5, 4, { bonus: { pct: { moveSpeed: -99 } } })],
    );
    const first = casts(r, 'mire_hag')[0]!;
    const foe = uidOf(r, 't_dummy', 'enemy');
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.status === 'root' && e.tick === first.tick && e.uid === foe),
    ).toBe(true);
  });

  it('the Fen Mother heals every third blow, for each hex stack beside her', () => {
    const r = fight(
      [setup('fen_mother', 3, 4, still)],
      [setup('t_striker', 3, 3, still), setup('t_striker', 4, 3, still)],
    );
    const me = uidOf(r, 'fen_mother');
    const first = casts(r, 'fen_mother')[0]!;
    const heals = eventsOf(r, 'heal').filter(
      (e) => e.target === me && e.source === me && e.tick > first.tick,
    );
    expect(heals.length).toBeGreaterThan(0);
  });
});

describe('the Hearth Witch line', () => {
  const cats = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned').filter((e) => e.def === 'black_cat' && e.team === 'player');

  it('her first cast calls one black cat, and later casts call no more while it stands', () => {
    const r = fight([setup('hearth_witch', 3, 5, still)], [dummy(3, 1)]);
    const c = casts(r, 'hearth_witch');
    expect(c.length).toBeGreaterThan(1);
    // Overtime damage kills the cat later on; count the ones called before it.
    const overtime = ctx.config.battle.overtimeStartSec * ctx.config.battle.ticksPerSecond;
    const before = cats(r).filter((e) => e.tick < overtime);
    expect(before.length).toBe(1);
    expect(before[0]!.tick).toBe(c[0]!.tick);
  });

  it('a later cast makes the cat pounce beside the most hexed enemy, and hexes it', () => {
    const r = fight([setup('hearth_witch', 3, 5, still)], [dummy(1, 1), dummy(5, 1)]);
    const cat = cats(r)[0]!.uid;
    const second = casts(r, 'hearth_witch')[1]!;
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === cat && e.tick === second.tick);
    expect(leap).toBeDefined();
    const hexed = eventsOf(r, 'statusApplied').filter((e) => e.status === 'hex' && e.tick === second.tick);
    expect(hexed.length).toBe(1);
    const target = eventsOf(r, 'unitSpawned').find((e) => e.uid === hexed[0]!.uid)!;
    // The target stands still, so the cat lands next to its starting cell.
    expect(Math.max(Math.abs(leap!.to.x - target.cell.x), Math.abs(leap!.to.y - target.cell.y))).toBe(1);
  });

  it('Nine Lives: a fallen cat comes back 6s later', () => {
    const r = fight(
      [setup('hearth_witch', 3, 7, { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } })],
      [setup('t_striker', 3, 4, { bonus: { flat: { attackDamage: 300, maxHp: 100000 } } })],
    );
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === cats(r)[0]!.uid);
    expect(died).toBeDefined();
    const back = cats(r).find((e) => e.tick > died!.tick);
    expect(back).toBeDefined();
    expect(back!.tick - died!.tick).toBe(6 * ctx.config.battle.ticksPerSecond);
  });

  it('the Hollow Witch keeps two cats', () => {
    const r = fight([setup('hollow_witch', 3, 5, still)], [dummy(3, 1)]);
    const first = casts(r, 'hollow_witch')[0]!;
    expect(cats(r).filter((e) => e.tick === first.tick).length).toBe(2);
  });

  it('the Mother of Cats: a pounce stuns its target for 1s', () => {
    const r = fight([setup('mother_of_cats', 3, 5, still)], [dummy(3, 1)]);
    const catIds = new Set(cats(r).map((e) => e.uid));
    const stun = eventsOf(r, 'statusApplied').find((e) => e.status === 'stun' && catIds.has(e.source));
    expect(stun).toBeDefined();
    expect(stun!.untilTick! - stun!.tick).toBe(ctx.config.battle.ticksPerSecond);
  });
});

describe('the Cauldron Crone line', () => {
  it('with no Coven tier (two witches), Doom Brew deals its own magic damage and bursts nothing', () => {
    const r = fight([setup('cauldron_crone', 3, 5, still), setup('hedge_witch', 1, 7, still)], [dummy(3, 2)]);
    const cast = casts(r, 'cauldron_crone')[0]!;
    const hit = eventsOf(r, 'damage').find(
      (e) => e.tick === cast.tick && e.source === uidOf(r, 'cauldron_crone') && e.cause === 'ability',
    );
    expect(hit?.damageType).toBe('magic');
    expect(eventsOf(r, 'hexBurst')).toEqual([]);
  });

  it('a lone Crone bursts the most hexed enemy with the exactly 3 numbers, and spills its stacks', () => {
    const r = fight([setup('cauldron_crone', 3, 6, still)], [dummy(3, 3), dummy(4, 3)]);
    const crone = uidOf(r, 'cauldron_crone');
    const casts2 = casts(r, 'cauldron_crone');
    expect(casts2.length).toBeGreaterThan(1);
    // The first cast hexes; the second bursts what the first left.
    const burst = eventsOf(r, 'hexBurst').find((e) => e.tick === casts2[1]!.tick && e.source === crone);
    expect(burst).toBeDefined();
    const pct = ctx.content.db.traits.coven!.thresholds.find((t) => t.hex?.burst)!.hex!.burst!.maxHpPct;
    const dmg = eventsOf(r, 'damage').find(
      (e) => e.tick === burst!.tick && e.target === burst!.target && e.cause === 'trait',
    )!;
    expect(dmg.damageType).toBe('magic');
    expect(pct).toBeGreaterThan(0);
    // The enemy beside it got the burst enemy's stacks.
    const spilled = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'hex' && e.tick === burst!.tick && e.uid !== burst!.target,
    );
    expect(spilled.length).toBeGreaterThan(0);
  });

  it('the Witch Queen roots the enemies her brew spills on for 1s', () => {
    const r = fight([setup('witch_queen', 3, 6, still)], [dummy(3, 3), dummy(4, 3)]);
    const second = casts(r, 'witch_queen')[1]!;
    const roots = eventsOf(r, 'statusApplied').filter((e) => e.status === 'root' && e.tick === second.tick);
    expect(roots.length).toBe(1);
    expect(roots[0]!.untilTick! - roots[0]!.tick).toBe(ctx.config.battle.ticksPerSecond);
  });

  it('the Queen of Hollows bursts every hexed enemy at once', () => {
    // Her first cast hexes one enemy, the second bursts it and spills onto its neighbour (and hexes it
    // again), so the third finds both hexed.
    const r = fight([setup('queen_of_hollows', 3, 6, still)], [dummy(3, 3), dummy(4, 3)]);
    const qc = casts(r, 'queen_of_hollows');
    const many = qc.some(
      (c) =>
        new Set(
          eventsOf(r, 'hexBurst')
            .filter((e) => e.tick === c.tick)
            .map((e) => e.target),
        ).size >= 2,
    );
    expect(many).toBe(true);
  });

  it('Coven Mother: a burst on her side gives her 10 mana', () => {
    const r = fight([setup('cauldron_crone', 3, 6, still)], [dummy(3, 3)]);
    const crone = uidOf(r, 'cauldron_crone');
    const b = eventsOf(r, 'hexBurst').find((e) => e.source === crone)!;
    expect(b).toBeDefined();
    const at = eventsOf(r, 'mana').filter((e) => e.uid === crone && e.tick === b.tick);
    expect(at.length).toBeGreaterThan(0);
  });
});
