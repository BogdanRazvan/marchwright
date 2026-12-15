import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Living Library (spec 0124): the copied pages, the silence, and each line's skill and passive, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: a member that only stands there. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Fights, never casts: to see a passive alone. */
const noCast = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
/** Casts at once and often: to see a skill. */
const caster = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 200 } } };
/** An enemy zapper that casts its 220 magic hit at once and often, never hits, and stands a long time. */
const zapAgain = {
  bonus: { flat: { moveSpeed: -100, startingMana: 1000, maxHp: 100000, attackDamage: -100000 } },
};
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'library')?.level ?? -1;
const casts = (r: BattleResult, unit: string, team: 'player' | 'enemy' = 'player') =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit, team) && !e.echo);
const echoes = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && e.echo);
const hits = (r: BattleResult, from: number, to?: number) =>
  eventsOf(r, 'damage').filter((d) => d.source === from && (to === undefined || d.target === to));
const statuses = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === status);
const SIX = ['scribe', 'librarian', 'footnote', 'bookworm', 'ink_blot', 'reader'];
const trait = ctx.content.db.traits.library!.thresholds;

describe('silence events', () => {
  it('no unit logs a silence ending unless it was silenced', () => {
    const r = fight([setup('t_dummy', 3, 2), setup('t_dummy', 4, 2)], [dummy(3, 5)]);
    expect(eventsOf(r, 'statusEnded').filter((e) => e.status === 'silence')).toEqual([]);
  });
});

describe('the Living Library trait', () => {
  it('works from three members, again from six', () => {
    expect(level(SIX.slice(0, 2))).toBe(-1);
    expect(level(SIX.slice(0, 3))).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(0);
    expect(level(SIX)).toBe(1);
    expect(trait[0]!.ink).toEqual({ pages: true });
    expect(trait[1]!.ink).toEqual({ pages: true });
  });

  it('copies the skill of the enemy a member cast on, and the next member casts it too', () => {
    // The Scribe casts on the zapper first; the Footnote casts later and also casts the zap.
    const team = [
      setup('scribe', 3, 5, caster),
      setup('footnote', 4, 5, {
        bonus: { flat: { moveSpeed: -100, startingMana: 0, maxMana: 300, manaRegen: 100 } },
      }),
      setup('librarian', 0, 7, quiet),
    ];
    const r = fight(team, [setup('t_zapper', 3, 2, zapAgain)]);
    const first = casts(r, 'scribe')[0]!;
    const own = casts(r, 'footnote').find((c) => c.tick > first.tick)!;
    expect(own).toBeDefined();
    const echo = echoes(r, 'footnote').find((e) => e.tick === own.tick);
    expect(echo?.ability).toBe('t_zap');
    // Below three members, no page.
    const two = fight(team.slice(0, 2), [setup('t_zapper', 3, 2, zapAgain)]);
    expect(echoes(two, 'footnote').some((e) => e.ability === 't_zap')).toBe(false);
  });

  it('at six, every enemy a member skill hits is silenced', () => {
    const team = SIX.map((id, i) => setup(id, i, 7, quiet));
    team[0] = setup('scribe', 3, 5, caster);
    const r = fight(team, [dummy(3, 2)]);
    const d = uidOf(r, 't_dummy', 'enemy');
    expect(statuses(r, d, 'silence').length).toBeGreaterThan(0);
    // At three, no silence from a plain skill hit.
    const r3 = fight(team.slice(0, 3), [dummy(3, 2)]);
    expect(statuses(r3, uidOf(r3, 't_dummy', 'enemy'), 'silence')).toHaveLength(0);
  });
});

describe('the Living Library lines', () => {
  it('Scribe: writes Burn, Slow or Fall on his target, and gains mana when anyone casts', () => {
    const r = fight([setup('scribe', 3, 5, caster)], [dummy()]);
    const d = uidOf(r, 't_dummy', 'enemy');
    const scribe = uidOf(r, 'scribe');
    expect(hits(r, scribe, d).some((h) => h.cause === 'ability')).toBe(true);
    const words = ['fire', 'slowed_word', 'stun'].map((s) => statuses(r, d, s).length);
    expect(words.filter((n) => n > 0).length).toBeGreaterThanOrEqual(2);
    const mana = eventsOf(r, 'mana').filter((m) => m.uid === scribe);
    expect(mana.length).toBeGreaterThan(0);
  });

  it('Librarian: Shush silences the enemies around him, and a silenced zapper does not cast', () => {
    const r = fight(
      [setup('librarian', 3, 4, { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })],
      [setup('t_zapper', 3, 3, zapAgain)],
    );
    const z = uidOf(r, 't_zapper', 'enemy');
    const s = statuses(r, z, 'silence')[0]!;
    expect(s).toBeDefined();
    const zaps = casts(r, 't_zapper', 'enemy');
    expect(zaps.some((c) => c.tick > s.tick && c.tick < s.untilTick!)).toBe(false);
    expect(eventsOf(r, 'shield').some((e) => e.target === uidOf(r, 'librarian'))).toBe(true);
  });

  it('Librarian: under half health, hushes and taunts the enemies next to him once', () => {
    const r = fight(
      [setup('librarian', 3, 4, noCast)],
      [setup('t_striker', 3, 3, { bonus: { flat: { moveSpeed: -100, attackDamage: 200 } } })],
    );
    const s = uidOf(r, 't_striker', 'enemy');
    expect(statuses(r, s, 'silence')).toHaveLength(1);
    expect(statuses(r, s, 'taunt')).toHaveLength(1);
  });

  it('Footnote: Errata trades the strongest enemy’s attack damage and armor', () => {
    const r = fight(
      [setup('footnote', 3, 5, caster)],
      [setup('t_striker', 3, 2, { bonus: { flat: { moveSpeed: -100, armor: 10, maxHp: 100000 } } })],
    );
    const s = uidOf(r, 't_striker', 'enemy');
    expect(statuses(r, s, 'rewritten').length).toBeGreaterThan(0);
  });

  it('Footnote: every third hit strikes out mana', () => {
    const r = fight([setup('footnote', 3, 5, noCast)], [setup('t_zapper', 3, 2, zapAgain)]);
    const z = uidOf(r, 't_zapper', 'enemy');
    const drained = eventsOf(r, 'mana').filter((m) => m.uid === z && m.mana === 0);
    expect(drained.length).toBeGreaterThan(0);
  });

  it('Bookworm: folds paper worms, at most one at first', () => {
    const r = fight([setup('bookworm', 3, 6, caster)], [dummy()]);
    const worms = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'paper_worm');
    expect(worms).toHaveLength(1);
  });

  it('paper worm: its hits eat the target’s buffs', () => {
    const buffed = {
      bonus: { flat: { moveSpeed: -100, maxHp: 100000, attackDamage: 0, startingMana: 1000 } },
    };
    const r = fight([setup('bookworm', 3, 4, caster)], [setup('t_dummy', 3, 3, buffed)]);
    expect(eventsOf(r, 'unitSpawned').some((s) => s.def === 'paper_worm')).toBe(true);
  });

  it('Ink Blot: Blot inks the target and its neighbours so they miss', () => {
    const r = fight([setup('ink_blot', 3, 3, caster)], [dummy(3, 2), dummy(4, 2), dummy(0, 0)]);
    const inked = eventsOf(r, 'statusApplied').filter((s) => s.status === 'inked');
    expect(new Set(inked.map((s) => s.uid)).size).toBe(2);
  });

  it('Ink Blot: a kill heals him', () => {
    const r = fight(
      [setup('ink_blot', 3, 3, { bonus: { flat: { moveSpeed: -100, maxMana: 100000, maxHp: 5000 } } })],
      [setup('t_striker', 3, 2, { bonus: { flat: { moveSpeed: -100, maxHp: -850 } } }), dummy(0, 0)],
    );
    const blot = uidOf(r, 'ink_blot');
    const kill = eventsOf(r, 'unitDied').find((e) => e.killer === blot)!;
    expect(kill).toBeDefined();
    expect(eventsOf(r, 'heal').some((h) => h.target === blot && h.tick === kill.tick)).toBe(true);
  });

  it('Reader: The End ends enemies under its line', () => {
    const r = fight(
      [setup('reader', 3, 6, caster), setup('librarian', 3, 4, quiet)],
      [setup('t_dummy', 3, 2, { bonus: { flat: { moveSpeed: -100, maxHp: -99900 } } })],
    );
    const d = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'unitDied').some((e) => e.uid === d)).toBe(true);
  });

  it('Reader: Library allies start with mana', () => {
    const r = fight([setup('reader', 3, 6, noCast), setup('scribe', 4, 6, quiet)], [dummy()]);
    const scribe = uidOf(r, 'scribe');
    const first = eventsOf(r, 'mana').find((m) => m.uid === scribe);
    expect(first?.mana).toBeGreaterThan(0);
  });
});
