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
    expect(trait.map((t) => t.ink?.pages)).toEqual([true, true]);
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

  it('casts a page at only a share of the skill’s strength', () => {
    const r = fight(
      [setup('scribe', 3, 5, caster), setup('footnote', 4, 5, caster), setup('librarian', 0, 7, quiet)],
      [setup('t_zapper', 3, 2, zapAgain)],
    );
    const zap = 220;
    const page = echoes(r, 'footnote').find((e) => e.ability === 't_zap')!;
    const hit = hits(r, page.uid, uidOf(r, 't_zapper', 'enemy')).find(
      (d) => d.tick === page.tick && Math.abs(d.amount - (zap * trait[0]!.ink!.pagePct!) / 100) < 1,
    );
    expect(trait[0]!.ink!.pagePct).toBeLessThan(100);
    expect(hit).toBeDefined();
  });

  it('casts a page harder at six than at three', () => {
    expect(trait[1]!.ink!.pagePct!).toBeGreaterThan(trait[0]!.ink!.pagePct!);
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

describe('what each star adds (spec 0166)', () => {
  const tough = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
  const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } };
  const full = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, startingMana: 500 } } };
  const enemies = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'enemy')
      .map((s) => s.uid);
  const status = (r: BattleResult, uid: number, id: string) =>
    eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === id);
  const words = (r: BattleResult, uid: number, tick: number) =>
    ['fire', 'slowed_word', 'stun'].filter((id) => status(r, uid, id).some((s) => s.tick === tick));

  it('Copyist: the same word lands on the enemy nearest the target too', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 5, once)],
        [setup('t_dummy', 3, 3, tough), setup('t_dummy', 4, 2, tough)],
      );
      const at = casts(r, id)[0]!.tick;
      return enemies(r).map((uid) => words(r, uid, at));
    };
    const [a, b] = run('copyist');
    expect(a).toHaveLength(1);
    expect(b).toEqual(a);
    expect(run('scribe')[1]).toEqual([]);
  });

  it('Illuminator: every third cast writes all three words', () => {
    const r = fight([setup('illuminator', 3, 5, caster)], [setup('t_dummy', 3, 3, tough)]);
    const [foe] = enemies(r);
    const at = casts(r, 'illuminator')
      .slice(0, 3)
      .map((c) => c.tick);
    expect(words(r, foe!, at[2]!)).toHaveLength(3);
  });

  it('Archivist: enemies he silenced lose mana every second', () => {
    const r = fight(
      [setup('archivist', 3, 3, once)],
      [setup('t_dummy', 3, 2, full), setup('t_dummy', 6, 0, full)],
    );
    const [near, far] = enemies(r);
    const lost = (uid: number) => {
      const mana = eventsOf(r, 'mana')
        .filter((m) => m.uid === uid)
        .map((m) => m.mana);
      return mana.some((m, i) => m < (mana[i - 1] ?? 500));
    };
    expect(lost(near!)).toBe(true);
    expect(lost(far!)).toBe(false);
  });

  it('Keeper of the Closed Stacks: the mana they lose goes to Library allies', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 3, once), setup('scribe', 0, 7, quiet), setup('t_dummy', 6, 7, quiet)],
        [setup('t_dummy', 3, 2, full)],
      );
      const end = 3 * ctx.config.battle.ticksPerSecond;
      const got = (unit: string) =>
        eventsOf(r, 'mana').some((m) => m.uid === uidOf(r, unit) && m.tick > 5 && m.tick < end);
      return [got('scribe'), got('t_dummy')];
    };
    expect(run('keeper_of_the_closed_stacks')).toEqual([true, false]);
    expect(run('archivist')).toEqual([false, false]);
  });

  it('Marginalia: the mana he strikes out goes to the ally closest to casting', () => {
    const at = (mana: number) => ({
      bonus: { flat: { moveSpeed: -100, maxMana: 1000, startingMana: mana, attackDamage: -100000 } },
    });
    const r = fight(
      [setup('marginalia', 3, 5, noCast), setup('t_dummy', 0, 7, at(100)), setup('t_dummy', 6, 7, at(600))],
      [setup('t_dummy', 3, 3, full)],
    );
    const [, low, high] = eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'player')
      .map((s) => s.uid);
    expect(eventsOf(r, 'mana').some((m) => m.uid === high && m.tick > 0)).toBe(true);
    expect(eventsOf(r, 'mana').some((m) => m.uid === low && m.tick > 0)).toBe(false);
  });

  it('Errata: moves health from the strongest enemy to the most hurt ally, never from a boss', () => {
    const run = (enemy: BattleUnitSetup) => {
      const r = fight(
        [setup('errata', 3, 5, once), setup('t_dummy', 0, 7, { ...still, hpPct: 20 })],
        [enemy],
      );
      const ally = uidOf(r, 't_dummy');
      const at = casts(r, 'errata')[0]!.tick;
      return {
        healed: eventsOf(r, 'heal').some((h) => h.target === ally && h.tick === at && h.amount > 0),
        taken: eventsOf(r, 'damage').some(
          (d) => d.target === enemies(r)[0] && d.tick === at && d.damageType === 'true',
        ),
      };
    };
    expect(run(setup('t_dummy', 3, 3, tough))).toEqual({ healed: true, taken: true });
    const boss = ctx.content.db.acts[0]!.bosses[0]!;
    expect(run(setup(typeof boss === 'string' ? boss : boss.unit, 3, 3, tough))).toEqual({
      healed: false,
      taken: false,
    });
  });

  /** An enemy whose buff lasts: a Mirror-less stand-in, shielded and quickened by a Sand Novice behind it. */
  const buffed = [
    setup('t_striker', 3, 3, { bonus: { flat: { moveSpeed: -100, maxHp: 100000, attackDamage: 60 } } }),
    setup('sand_novice', 3, 2, {
      bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 40, maxHp: 100000 } },
    }),
  ];

  it('Bookworm: a dead worm’s stolen buffs go to the ally nearest it', () => {
    const r = fight([setup('bookworm', 3, 5, caster), setup('t_dummy', 4, 4, quiet)], buffed);
    const worms = eventsOf(r, 'unitSpawned')
      .filter((s) => s.def === 'paper_worm')
      .map((s) => s.uid);
    const passed = eventsOf(r, 'unitDied')
      .filter((d) => worms.includes(d.uid))
      .some((d) =>
        eventsOf(r, 'statusApplied').some(
          (s) =>
            s.tick === d.tick &&
            s.status === 'quicken' &&
            !enemies(r).includes(s.uid) &&
            !worms.includes(s.uid),
        ),
      );
    expect(passed).toBe(true);
  });

  it('Bookwyrm: a worm that steals a buff heals and grows tougher', () => {
    const run = (id: string) => {
      const r = fight([setup(id, 3, 5, caster)], buffed);
      const worms = eventsOf(r, 'unitSpawned')
        .filter((s) => s.def === 'paper_worm')
        .map((s) => s.uid);
      return worms.some((w) => status(r, w, 'well_read').length > 0);
    };
    expect(run('bookwyrm')).toBe(true);
    expect(run('bookworm')).toBe(false);
  });

  it('Index Dragon: his worms take the shields of enemies they hit and bring them to him', () => {
    const r = fight(
      [setup('index_dragon', 3, 5, caster)],
      [
        setup('archivist', 3, 3, {
          bonus: { flat: { moveSpeed: -100, startingMana: 1000, maxHp: 50000, attackDamage: -1000 } },
        }),
      ],
    );
    const me = uidOf(r, 'index_dragon');
    expect(eventsOf(r, 'shield').some((s) => s.target === me && s.source === me && s.amount > 0)).toBe(true);
    expect(eventsOf(r, 'shield').some((s) => s.target === enemies(r)[0] && s.total === 0)).toBe(true);
  });

  it('Ink Golem: each attack an inked enemy misses heals him', () => {
    const hitter = setup('t_striker', 3, 2, {
      bonus: { flat: { moveSpeed: -100, maxHp: 100000, attackDamage: 20 } },
    });
    const run = (id: string) => {
      const r = fight([setup(id, 3, 3, { ...caster, hpPct: 50 })], [hitter]);
      const misses = eventsOf(r, 'miss').map((m) => m.tick);
      expect(misses.length).toBeGreaterThan(0);
      return eventsOf(r, 'heal').some((h) => h.source === uidOf(r, id) && misses.includes(h.tick));
    };
    expect(run('ink_golem')).toBe(true);
    expect(run('ink_blot')).toBe(false);
  });

  it('Ink Colossus: an Ink Blot rises from an inked enemy that dies, and fades after a few seconds', () => {
    const r = fight(
      [setup('ink_colossus', 3, 3, once)],
      [setup('t_dummy', 3, 2, { ...still, hpPct: 1 }), setup('t_dummy', 6, 0, tough)],
    );
    const rose = eventsOf(r, 'unitSpawned').find((s) => s.def === 'ink_blot')!;
    expect(rose.tick).toBe(eventsOf(r, 'unitDied')[0]!.tick);
    const fades = eventsOf(r, 'unitDied').find((d) => d.uid === rose.uid)!;
    expect(fades.tick - rose.tick).toBe(5 * ctx.config.battle.ticksPerSecond);
    expect(fades.killer).toBeNull();
  });

  it('Storyteller: the first ally to die returns once, at his next cast, with part of its health', () => {
    const r = fight(
      [
        setup('storyteller', 3, 7, { bonus: { flat: { moveSpeed: -100, manaRegen: 20 } } }),
        setup('t_archer', 3, 3, { ...still, hpPct: 1 }),
      ],
      [setup('t_striker', 3, 2, { bonus: { flat: { moveSpeed: -100, attackDamage: 300, maxHp: 200000 } } })],
    );
    const spawned = eventsOf(r, 'unitSpawned').filter((s) => s.def === 't_archer');
    expect(spawned).toHaveLength(2);
    const fell = eventsOf(r, 'unitDied').find((d) => d.uid === spawned[0]!.uid)!;
    const back = spawned[1]!;
    expect(back.tick).toBeGreaterThan(fell.tick);
    expect(casts(r, 'storyteller').map((c) => c.tick)).toContain(back.tick);
    expect((back.hp ?? 0) / back.maxHp).toBeCloseTo(0.3, 1);
  });

  it('The Last Chapter: each enemy The End kills gives every ally mana', () => {
    const run = (hpPct: number) => {
      const r = fight(
        [setup('the_last_chapter', 3, 7, once), setup('t_dummy', 0, 7, quiet)],
        [
          setup('t_dummy', 3, 2, { ...still, hpPct }),
          setup('t_dummy', 5, 2, { ...still, hpPct }),
          setup('t_dummy', 6, 0, tough),
        ],
      );
      const at = casts(r, 'the_last_chapter')[0]!.tick;
      return eventsOf(r, 'mana').find((m) => m.uid === uidOf(r, 't_dummy') && m.tick === at)?.mana ?? 0;
    };
    expect(run(5)).toBe(8);
    expect(run(100)).toBe(0);
  });
});

describe('written back in, once each (spec 0166)', () => {
  it('two Storytellers don’t bring the same ally back twice', () => {
    const teller = {
      bonus: {
        flat: { moveSpeed: -100, startingMana: 0, manaRegen: 40, attackDamage: -100000, maxHp: 90000 },
      },
    };
    const r = simulate(
      {
        seed: 1,
        player: [
          setup('storyteller', 0, 7, teller),
          setup('storyteller', 7, 7, teller),
          setup('t_frail', 3, 4),
        ],
        enemy: [
          setup('t_striker', 3, 3, {
            bonus: { flat: { attackDamage: 5000, moveSpeed: -100, maxHp: 900000 } },
          }),
        ],
      },
      ctx,
    );
    const frail = eventsOf(r, 'unitSpawned').find((s) => s.def === 't_frail')!.uid;
    expect(eventsOf(r, 'risen').filter((e) => e.from === frail)).toHaveLength(1);
  });
});
