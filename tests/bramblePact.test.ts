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

  it('Thorn Lash bleeds its target', () => {
    const r = fight([setup('bramble_imp', 3, 3, mana)], [dummy(3, 2)]);
    const cast = casts(r, 'bramble_imp')[0]!;
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === uidOf(r, 't_dummy', 'enemy') && e.status === 'bleed' && e.tick === cast.tick,
      ),
    ).toBe(true);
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

  it('Barbed Shot bleeds its target', () => {
    const r = fight([setup('bramble_archer', 3, 5, mana)], [dummy(3, 2)]);
    const cast = casts(r, 'bramble_archer')[0]!;
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === uidOf(r, 't_dummy', 'enemy') && e.status === 'bleed' && e.tick === cast.tick,
      ),
    ).toBe(true);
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

  it('Briar Ward shields the most hurt ally on each cast', () => {
    const r = fight(
      [setup('briar_crone', 3, 5, mana), setup('t_striker', 3, 4, { hpPct: 0.4, ...still })],
      [dummy(3, 2)],
    );
    const cast = casts(r, 'briar_crone')[0]!;
    const hurt = uidOf(r, 't_striker');
    expect(eventsOf(r, 'shield').some((e) => e.target === hurt && e.tick === cast.tick)).toBe(true);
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

  it('Briar Bloom heals him when a nearby enemy falls', () => {
    const r = fight(
      [setup('thorncaller', 3, 3, { ...mana, hpPct: 0.5 })],
      [setup('t_frail', 3, 2, still), setup('t_frail', 4, 2, still)],
    );
    const me = uidOf(r, 'thorncaller');
    const dead = eventsOf(r, 'unitDied')[0]!;
    expect(eventsOf(r, 'heal').some((e) => e.target === me && e.tick >= dead.tick)).toBe(true);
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
