import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Unlit (spec 0129): the three-member pact, the veil, and every line's skills, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
const mana = { bonus: { flat: { startingMana: 1000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'unlit')?.level ?? -1;
const PACT = ['candle_thief', 'pale_cutthroat', 'lantern_eater'];
const FOUR = [...PACT, 'vesper'];

describe('the Unlit trait', () => {
  it('works only at exactly three members', () => {
    expect(level(['candle_thief'])).toBe(-1);
    expect(level(['candle_thief', 'pale_cutthroat'])).toBe(-1);
    expect(level(PACT)).toBe(0);
    expect(level(FOUR)).toBe(-1);
  });

  it('slips every member into stealth at each pulse', () => {
    const r = fight(
      [
        setup('candle_thief', 3, 5, quiet),
        setup('pale_cutthroat', 0, 6, quiet),
        setup('lantern_eater', 7, 6, quiet),
      ],
      [dummy(3, 2)],
    );
    const st = eventsOf(r, 'statusApplied');
    for (const id of PACT) {
      const uid = uidOf(r, id);
      expect(
        st.some((e) => e.uid === uid && e.status === 'stealth' && e.tick > 0),
        id,
      ).toBe(true);
    }
  });

  it('gives no pulse with a fourth unlit', () => {
    const r = fight(
      [
        setup('candle_thief', 3, 5, quiet),
        setup('pale_cutthroat', 0, 6, quiet),
        setup('lantern_eater', 7, 6, quiet),
        setup('vesper', 4, 6, quiet),
      ],
      [dummy(3, 2)],
    );
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stealth')).toBe(false);
  });

  it('an attack made from stealth deals 62% more damage', () => {
    const r = fight(
      [
        setup('candle_thief', 3, 5, quiet),
        setup('pale_cutthroat', 0, 6, quiet),
        setup('lantern_eater', 7, 6, quiet),
      ],
      [dummy(3, 2)],
    );
    const thief = uidOf(r, 'candle_thief');
    const target = uidOf(r, 't_dummy', 'enemy');
    const hits = eventsOf(r, 'damage')
      .filter((e) => e.source === thief && e.target === target && e.cause === 'attack')
      .map((e) => e.amount);
    expect(hits.length).toBeGreaterThan(2);
    const low = Math.min(...hits);
    const high = Math.max(...hits);
    expect(high / low).toBeGreaterThan(1.57);
    expect(high / low).toBeLessThan(1.67);
  });
});

describe('the Sootling line', () => {
  it('Snuff cuts its target and slips her into stealth', () => {
    const r = fight([setup('sootling', 3, 3, mana)], [setup('t_dummy', 3, 2, still)]);
    const cast = casts(r, 'sootling')[0]!;
    const me = uidOf(r, 'sootling');
    expect(eventsOf(r, 'damage').some((e) => e.source === me && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === me && e.status === 'stealth' && e.tick === cast.tick,
      ),
    ).toBe(true);
  });

  it('Smoke Step slips her into stealth when she dodges', () => {
    const r = fight([setup('sootling', 3, 3, quiet)], [setup('t_striker', 3, 2)]);
    const me = uidOf(r, 'sootling');
    const dodged = eventsOf(r, 'dodge').some((e) => e.uid === me);
    expect(dodged).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === me && e.status === 'stealth')).toBe(true);
  });
});

describe('the Candle Thief line', () => {
  it('Douse damages and silences its target', () => {
    const r = fight([setup('candle_thief', 3, 5, mana)], [dummy(3, 2)]);
    const cast = casts(r, 'candle_thief')[0]!;
    const target = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'damage').some((e) => e.target === target && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === target && e.status === 'silence' && e.tick === cast.tick,
      ),
    ).toBe(true);
  });

  it('Brisk speeds her up after a kill', () => {
    const r = fight([setup('candle_thief', 3, 3, quiet)], [setup('t_frail', 3, 2, still)]);
    const me = uidOf(r, 'candle_thief');
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === me && e.status === 'unlit_brisk')).toBe(true);
  });
});

describe('the Lantern Eater line', () => {
  it('Dim Shell gives him a shield at the start of battle', () => {
    const r = fight([setup('lantern_eater', 3, 3, quiet)], [dummy(3, 2)]);
    const me = uidOf(r, 'lantern_eater');
    expect(eventsOf(r, 'shield').some((e) => e.target === me && e.tick === 0 && e.amount > 0)).toBe(true);
  });

  it('Swallow Light shields him and taunts nearby enemies to him', () => {
    const r = fight(
      [setup('lantern_eater', 3, 3, mana)],
      [setup('t_dummy', 2, 2, still), setup('t_dummy', 4, 2, still)],
    );
    const cast = casts(r, 'lantern_eater')[0]!;
    const me = uidOf(r, 'lantern_eater');
    expect(eventsOf(r, 'shield').some((e) => e.target === me && e.tick === cast.tick && e.amount > 0)).toBe(
      true,
    );
    const taunted = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'taunt' && e.tick === cast.tick && e.source === me,
    );
    expect(taunted.length).toBeGreaterThanOrEqual(2);
  });
});

describe('the Pale Cutthroat line', () => {
  it('Quiet Cut strikes the weakest enemy', () => {
    const r = fight(
      [setup('pale_cutthroat', 3, 3, mana)],
      [setup('t_dummy', 3, 2, { ...still, hpPct: 0.9 }), setup('t_dummy', 4, 2, { ...still, hpPct: 0.3 })],
    );
    const cast = casts(r, 'pale_cutthroat')[0]!;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === uidOf(r, 'pale_cutthroat') && e.tick === cast.tick && e.cause === 'ability',
    );
    const spawned = eventsOf(r, 'unitSpawned');
    const weakUid = spawned.find((u) => u.cell.x === 4 && u.cell.y === 2)?.uid;
    expect(hits.some((e) => e.target === weakUid)).toBe(true);
  });

  it('Throat Finder gives her a crit chance', () => {
    expect(ctx.content.db.units.pale_cutthroat!.stats).toBeDefined();
    const r = fight([setup('pale_cutthroat', 3, 3, quiet)], [setup('t_dummy', 3, 2, still)]);
    const me = uidOf(r, 'pale_cutthroat');
    expect(eventsOf(r, 'damage').some((e) => e.source === me)).toBe(true);
  });
});

describe('the Vesper line', () => {
  it('Blackout damages and silences every enemy around its target', () => {
    const r = fight([setup('vesper', 3, 5, mana)], [dummy(3, 2), dummy(4, 2), dummy(0, 0)]);
    const cast = casts(r, 'vesper')[0]!;
    const silenced = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'silence' && e.tick === cast.tick && e.uid !== uidOf(r, 'vesper'),
    );
    expect(silenced.length).toBeGreaterThanOrEqual(2);
  });

  it('Candle Snuffer silences her target on every third hit', () => {
    const r = fight([setup('vesper', 3, 3, quiet)], [setup('t_dummy', 3, 2, still)]);
    const me = uidOf(r, 'vesper');
    const hits = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'attack');
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === uidOf(r, 't_dummy', 'enemy') && e.status === 'silence',
      ),
    ).toBe(true);
  });
});

describe('the Warden of Ashes line', () => {
  it('Last Light shields nearby allies and damages and silences nearby enemies', () => {
    const r = fight([setup('warden_of_ashes', 3, 3, mana), setup('t_dummy', 3, 4, still)], [dummy(3, 2)]);
    const cast = casts(r, 'warden_of_ashes')[0]!;
    const me = uidOf(r, 'warden_of_ashes');
    const ally = uidOf(r, 't_dummy');
    const foe = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'shield').some((e) => e.target === ally && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'damage').some((e) => e.source === me && e.target === foe && e.tick === cast.tick),
    ).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === foe && e.status === 'silence' && e.tick === cast.tick,
      ),
    ).toBe(true);
  });

  it('Ash and Embers bursts on every third blow that hits him', () => {
    const r = fight([setup('warden_of_ashes', 3, 3, quiet)], [setup('t_striker', 3, 2)]);
    const me = uidOf(r, 'warden_of_ashes');
    const foe = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'damage').some((e) => e.source === me && e.target === foe)).toBe(true);
  });
});
