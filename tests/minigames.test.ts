import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../src/core/minigames';
import {
  isSkillGame,
  PANEL_GAMES,
  scoreRange,
  shellCoin,
  SKILL_GAMES,
  skillReward,
} from '../src/core/minigames/panel';
import { noWinner, wagerPayout } from '../src/core/minigames/wager';
import { isPlayerCell } from '../src/core/board';
import { applyAction, newRun } from '../src/core/run/run';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { MinigameKind, MinigameSetup, OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';

/** Spec 0059 step 5: the warband minigames. */

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

function err(s: RunState, a: PlayerAction): string {
  const r = applyAction(ctx, s, a);
  if (r.ok) throw new Error(`${a.type} should have failed`);
  return r.error;
}

const huge = { pct: { maxHp: 20000, attackDamage: 20000 } };
const unit = (uid: number, def: string, x: number, strong: boolean, bench = false): OwnedUnit => ({
  uid,
  def,
  items: [],
  bonus: strong ? huge : {},
  slot: bench ? { kind: 'bench', index: x } : { kind: 'board', x, y: 6 },
});
const strong = (uid: number, x: number) => unit(uid, 't_striker', x, true);
const frail = (uid: number, x: number) => unit(uid, 't_frail', x, false);

const cfg = ctx.config.places.minigame;

/**
 * Stand before a floor 8 node made a minigame place, with `units`, and march in to play `game`. The wager
 * game lives at the Fighting Pit (spec 0105): its node is a pit and the wager is chosen there.
 */
function arrive(game: MinigameKind, units: OwnedUnit[], extra: Partial<RunState> = {}): RunState {
  const wager = game === 'wager';
  const s0 = newRun(ctx, 11);
  const nodes = Object.values(s0.map.nodes);
  const target = nodes.find((n) => n.floor === 8 && nodes.some((p) => p.next.includes(n.id)))!;
  const parent = nodes.find((p) => p.next.includes(target.id))!;
  const { tolls: _t, ...free } = parent;
  const s: RunState = {
    ...s0,
    map: {
      ...s0.map,
      nodes: {
        ...s0.map.nodes,
        [target.id]: { ...target, type: wager ? 'pit' : 'minigame' },
        [parent.id]: free,
      },
    },
    path: [s0.map.start[0]!, parent.id],
    phase: { kind: 'map' },
    units,
    nextUid: Math.max(0, ...units.map((u) => u.uid)) + 1,
    recruitRow: null,
    gold: 30,
    seenMinigames: MINIGAMES.filter((g) => g !== game),
    ...extra,
  };
  const at = ok(s, { type: 'chooseNode', node: target.id });
  return wager ? ok(at, { type: 'pitMode', mode: 'wager' }) : at;
}

const done = (s: RunState) => {
  if (s.phase.kind !== 'minigame') throw new Error(`expected minigame, got ${s.phase.kind}`);
  return s.phase.state;
};

describe('the minigame place (AC-4.1)', () => {
  it('rolls a game not played yet this run, and any game once all are played', () => {
    for (const g of MINIGAMES) {
      const s = arrive(g, [strong(1, 3)]);
      expect(s.phase.kind === 'minigame' && s.phase.game).toBe(g);
      expect(s.seenMinigames).toContain(g);
    }
    expect(MINIGAMES).not.toContain('wager');
    const all = arrive('brawl', [strong(1, 3)], { seenMinigames: [...MINIGAMES] });
    expect(all.phase.kind).toBe('minigame');
  });

  it('can be left from its intro', () => {
    const s = ok(arrive('brawl', [strong(1, 3)]), { type: 'minigameChoose', choice: 'leave' });
    expect(s.phase.kind).toBe('map');
  });

  it('every reward table stays within the cap', () => {
    expect(cfg.gauntlet.gold.reduce((n, g) => n + g, 0)).toBeLessThanOrEqual(cfg.maxGold);
    expect(cfg.brawl.gold).toBeLessThanOrEqual(cfg.maxGold);
    for (const bet of cfg.wager.bets)
      for (const power of [
        [1, 100],
        [100, 1],
        [10, 10],
      ])
        for (const side of [0, 1] as const)
          expect(wagerPayout(ctx, power, side, bet) - bet).toBeLessThanOrEqual(cfg.maxGold);
  });
});

describe('the four games (AC-4.2)', () => {
  it('wager: the bet is taken, a win pays by the powers, clamped, and health is never touched', () => {
    let s = arrive('wager', [strong(1, 3)]);
    if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'wager') throw new Error('expected wager');
    // Make the near band sure to win.
    const setup = s.phase.setup;
    const sides = [setup.sides[0]!.map((u) => ({ ...u, bonus: huge })), setup.sides[1]!];
    s = { ...s, phase: { ...s.phase, setup: { ...setup, sides } } };
    expect(err(s, { type: 'minigameChoose', choice: 'play', side: 0, bet: 7 })).toBe('Pick a bet');
    const gold = s.gold;
    const health = s.health;
    s = ok(s, { type: 'minigameChoose', choice: 'play', side: 0, bet: 10 });
    expect(s.gold).toBe(gold - 10);
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.won).toBe(true);
    expect(s.phase.loss).toBeNull();
    const pays = wagerPayout(ctx, setup.power, 0, 10);
    expect(s.phase.reward.gold).toBe(pays);
    s = ok(s, { type: 'finishBattle' });
    expect(s.gold).toBe(gold - 10 + pays);
    expect(s.health).toBe(health);
    expect(done(s).outcome).toBe('won');
    expect(ok(s, { type: 'minigameChoose', choice: 'leave' }).phase.kind).toBe('map');
  });

  it('wager: backing the stronger side pays less, and a losing bet pays nothing', () => {
    expect(wagerPayout(ctx, [30, 10], 0, 10)).toBeLessThan(wagerPayout(ctx, [30, 10], 1, 10));
    expect(wagerPayout(ctx, [10, 10], 0, 5)).toBe(5 + Math.round(5 * 1));
    let s = arrive('wager', [strong(1, 3)]);
    if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'wager') throw new Error('expected wager');
    const setup = s.phase.setup;
    s = {
      ...s,
      phase: {
        ...s.phase,
        setup: { ...setup, sides: [setup.sides[0]!, setup.sides[1]!.map((u) => ({ ...u, bonus: huge }))] },
      },
    };
    const gold = s.gold;
    s = ok(ok(s, { type: 'minigameChoose', choice: 'play', side: 0, bet: 5 }), { type: 'finishBattle' });
    expect(s.gold).toBe(gold - 5);
    expect(done(s).outcome).toBe('lost');
  });

  it('wager: the band you back fights on your (blue) half, front row still in front', () => {
    let s = arrive('wager', [strong(1, 3)]);
    if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'wager') throw new Error('expected wager');
    const setup = s.phase.setup;
    const far = setup.sides[1]!;
    s = {
      ...s,
      phase: {
        ...s.phase,
        setup: { ...setup, sides: [setup.sides[0]!, far.map((u) => ({ ...u, bonus: huge }))] },
      },
    };
    const gold = s.gold;
    s = ok(s, { type: 'minigameChoose', choice: 'play', side: 1, bet: 5 });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.input.player.map((u) => u.def)).toEqual(far.map((u) => u.def));
    expect(s.phase.input.player.every((u) => isPlayerCell(u.cell.x, u.cell.y))).toBe(true);
    expect(s.phase.input.enemy.every((u) => !isPlayerCell(u.cell.x, u.cell.y))).toBe(true);
    expect(s.phase.won).toBe(true);
    s = ok(s, { type: 'finishBattle' });
    expect(done(s).outcome).toBe('won');
    expect(s.gold).toBeGreaterThan(gold);
  });

  it('puzzle: only the 3 strongest board units fight, placed on the prepare screen; a win gives an item', () => {
    const team = [strong(1, 1), strong(2, 2), strong(3, 3), frail(4, 4)];
    let s = arrive('puzzle', team);
    if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'puzzle') throw new Error('expected puzzle');
    expect([...s.phase.setup.units].sort()).toEqual([1, 2, 3]);
    s = ok(s, { type: 'minigameChoose', choice: 'play' });
    expect(s.phase.kind).toBe('prepare');
    expect(err(s, { type: 'recruitReroll' })).toMatch(/puzzle/);
    s = ok(s, { type: 'startBattle', seed: 1 });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.input.player).toHaveLength(3);
    expect(s.phase.won).toBe(true);
    const item = s.phase.reward.item;
    expect(ctx.content.db.items[item ?? '']?.tier).toBe(cfg.puzzle.itemTier);
    s = ok(s, { type: 'finishBattle' });
    expect(s.inventory).toContain(item);
    expect(done(s).outcome).toBe('won');
  });

  it('puzzle: a loss gives nothing and costs no health', () => {
    let s = arrive('puzzle', [frail(1, 1), frail(2, 2)]);
    const health = s.health;
    s = ok(ok(ok(s, { type: 'minigameChoose', choice: 'play' }), { type: 'startBattle', seed: 1 }), {
      type: 'finishBattle',
    });
    expect(done(s).outcome).toBe('lost');
    expect(s.health).toBe(health);
    expect(s.inventory).toHaveLength(0);
  });

  it('gauntlet: one unit through 3 waves carrying its health, banking 4, 6, 8', () => {
    let s = arrive('gauntlet', [strong(1, 3), frail(2, 4)]);
    expect(err(s, { type: 'minigameChoose', choice: 'play' })).toBe('Pick a unit');
    const gold = s.gold;
    s = ok(ok(s, { type: 'minigameChoose', choice: 'play', uid: 1 }), { type: 'finishBattle' });
    expect(done(s)).toMatchObject({ stage: 'between', wave: 1, banked: 4, unit: 1 });
    s = ok(s, { type: 'minigameChoose', choice: 'next' });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.input.player).toHaveLength(1);
    expect(s.phase.input.enemy).toHaveLength(cfg.gauntlet.counts[1]!);
    s = ok(ok(s, { type: 'finishBattle' }), { type: 'minigameChoose', choice: 'next' });
    s = ok(s, { type: 'finishBattle' });
    expect(done(s)).toMatchObject({ stage: 'done', outcome: 'won', banked: 18 });
    expect(s.gold).toBe(gold + 18);
  });

  it('gauntlet: stopping takes what is banked; carried health goes into the next wave', () => {
    let s = arrive('gauntlet', [strong(1, 3)]);
    s = ok(ok(s, { type: 'minigameChoose', choice: 'play', uid: 1 }), { type: 'finishBattle' });
    if (s.phase.kind !== 'minigame') throw new Error('expected minigame');
    const carried = { ...s, phase: { ...s.phase, state: { ...s.phase.state, hp: 30 } } };
    const next = ok(carried, { type: 'minigameChoose', choice: 'next' });
    expect(next.phase.kind === 'battle' && next.phase.input.player[0]?.hpPct).toBe(30);
    const gold = s.gold;
    s = ok(s, { type: 'minigameChoose', choice: 'stop' });
    expect(s.gold).toBe(gold + 4);
    expect(done(s).outcome).toBe('stopped');
  });

  it('gauntlet: a fallen runner keeps what is banked and is wounded, at no cost in health', () => {
    let s = arrive('gauntlet', [frail(1, 3)]);
    const health = s.health;
    s = ok(ok(s, { type: 'minigameChoose', choice: 'play', uid: 1 }), { type: 'finishBattle' });
    expect(done(s).outcome).toBe('lost');
    expect(s.units[0]?.wounded).toBeDefined();
    expect(s.health).toBe(health);
  });

  it('brawl: 2 or 3 of your strongest against the house, never one on one; a win pays each, a loss wounds each', () => {
    const team = [strong(1, 2), strong(2, 3), strong(3, 4), frail(4, 5)];
    let s = arrive('brawl', team);
    if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'brawl') throw new Error('expected brawl');
    const { house, units } = s.phase.setup;
    expect(cfg.brawl.sizes).toContain(house.length);
    expect(house.length).toBeGreaterThanOrEqual(2);
    expect(units).toHaveLength(house.length);
    expect(units).not.toContain(4);
    // The champion carries an item; the house is shown with it.
    expect(house[0]?.items.length).toBe(1);
    const gold = s.gold;
    s = ok(ok(s, { type: 'minigameChoose', choice: 'play' }), { type: 'finishBattle' });
    expect(done(s).outcome).toBe('won');
    expect(s.gold).toBe(gold + cfg.brawl.gold);
    for (const uid of units)
      expect(s.units.find((u) => u.uid === uid)?.bonus.pct?.attackDamage).toBe(20000 + cfg.brawl.attackPct);

    let l = arrive('brawl', [frail(1, 2), frail(2, 3), frail(3, 4)]);
    const health = l.health;
    l = ok(ok(l, { type: 'minigameChoose', choice: 'play' }), { type: 'finishBattle' });
    expect(done(l).outcome).toBe('lost');
    expect(done(l).units?.length).toBeGreaterThanOrEqual(2);
    for (const uid of done(l).units ?? []) expect(l.units.find((u) => u.uid === uid)?.wounded).toBeDefined();
    expect(l.health).toBe(health);

    // One unit alone cannot brawl.
    const alone = arrive('brawl', [strong(1, 3)]);
    if (alone.phase.kind !== 'minigame' || alone.phase.setup.game !== 'brawl')
      throw new Error('expected brawl');
    expect(alone.phase.setup.units).toEqual([]);
    expect(err(alone, { type: 'minigameChoose', choice: 'play' })).toMatch(/Not enough units/);
  });

  it('the gauntlet never fields a wave of one', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = arrive('gauntlet', [strong(1, 3)], { seed });
      if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'gauntlet')
        throw new Error('expected gauntlet');
      for (const w of s.phase.setup.waves) expect(w.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('a minigame in progress saves and loads', () => {
    const s = arrive('gauntlet', [strong(1, 3)]);
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
  });
});

describe('the bot (AC-4.3, AC-5.4)', () => {
  it('meets all 10 place games and plays every one but the brawl it may pass up', () => {
    const met = new Set<string>();
    const played = new Set<string>();
    for (let seed = 1; seed <= 80 && met.size < MINIGAMES.length; seed++) {
      let s = newRun(ctx, seed);
      const log = { picks: [] };
      for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
        const before = s.phase;
        s = botStep(ctx, s, log);
        // The pit's draft is a minigame phase too, but it lives at its own place (spec 0105).
        if (before.kind === 'minigame' && before.game !== 'pit' && before.state.stage === 'intro') {
          met.add(before.game);
          if (s.phase.kind !== 'map') played.add(before.game);
        }
      }
      expect(s.phase.kind).toBe('ended');
    }
    expect([...met].sort()).toEqual([...MINIGAMES].sort());
    expect([...played]).toEqual(expect.arrayContaining(MINIGAMES.filter((g) => g !== 'brawl')));
  }, 120_000);
});

/** Spec 0059 step 6: the panel games. */

const play = (game: MinigameKind, extra: Partial<RunState> = {}): RunState =>
  ok(arrive(game, [strong(1, 3)], extra), { type: 'minigameChoose', choice: 'play' });
const setupOf = (s: RunState) => {
  if (s.phase.kind !== 'minigame') throw new Error('not a minigame');
  return s.phase.setup;
};
/** The setup of `game`, typed. */
function setupFor<G extends MinigameSetup['game']>(
  s: RunState,
  game: G,
): Extract<MinigameSetup, { game: G }> {
  const setup = setupOf(s);
  if (setup.game !== game) throw new Error(`expected ${game}`);
  return setup as Extract<MinigameSetup, { game: G }>;
}

describe('the panel games (AC-5.1)', () => {
  it('every panel table stays within the cap', () => {
    for (const g of SKILL_GAMES) {
      const { min, max } = scoreRange(ctx, g);
      for (let v = min; v <= max; v++) expect(skillReward(ctx, g, v).gold).toBeLessThanOrEqual(cfg.maxGold);
    }
    for (const g of cfg.shell.gold) expect(g).toBeLessThanOrEqual(cfg.maxGold);
  });

  it('a skill game pays by its table, its score clamped; Leave is gone while it plays', () => {
    const s = play('archery');
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
    const two = ok(s, { type: 'minigameFinish', score: 2 });
    expect(two.gold - s.gold).toBe(cfg.archery.gold[2]);
    expect(done(two)).toMatchObject({ stage: 'done', outcome: 'won', score: 2 });
    const over = ok(s, { type: 'minigameFinish', score: 99 });
    expect(done(over).score).toBe(cfg.archery.shots);
    expect(over.gold - s.gold).toBe(cfg.archery.gold[cfg.archery.shots]);
    const none = ok(s, { type: 'minigameFinish', score: -4 });
    expect(done(none)).toMatchObject({ outcome: 'lost', paid: { gold: 0, item: null } });
    expect(err(none, { type: 'minigameFinish', score: 3 })).toMatch(/Not playing/);
    expect(err(s, { type: 'minigameFinish', score: Number.NaN })).toMatch(/score/);
  });

  it('arrow storm pays 15 less the arrows through; it never costs health', () => {
    const s = play('arrows');
    const a = ok(s, { type: 'minigameFinish', score: 4 });
    expect(a.gold - s.gold).toBe(cfg.arrows.base - 4);
    expect(a.health).toBe(s.health);
    expect(ok(s, { type: 'minigameFinish', score: 20 }).gold).toBe(s.gold);
    expect(setupOf(s)).toMatchObject({ game: 'arrows' });
    const arrows = setupFor(s, 'arrows').arrows;
    expect(arrows).toHaveLength(cfg.arrows.count);
    for (const x of arrows) {
      expect(x.t).toBeGreaterThan(0);
      expect(x.t).toBeLessThan(cfg.arrows.seconds);
    }
  });

  it('catapult: 3 hits pay 18 gold and a component', () => {
    const s = play('catapult');
    const w = setupFor(s, 'catapult').wind;
    expect(w).toHaveLength(cfg.catapult.shots);
    for (const v of w) expect(Math.abs(v)).toBeLessThanOrEqual(cfg.catapult.wind);
    const a = ok(s, { type: 'minigameFinish', score: 3 });
    expect(a.gold - s.gold).toBe(18);
    expect(a.inventory.length).toBe(s.inventory.length + 1);
    expect(ctx.content.db.items[a.inventory[a.inventory.length - 1]!]?.tier).toBe(cfg.catapult.itemTier);
    expect(ok(s, { type: 'minigameFinish', score: 2 }).inventory.length).toBe(s.inventory.length);
  });

  it('rope bridge: crossing gives a combined item, falling nothing', () => {
    const s = play('bridge');
    const a = ok(s, { type: 'minigameFinish', score: 1 });
    expect(ctx.content.db.items[a.inventory[a.inventory.length - 1]!]?.tier).toBe(cfg.bridge.itemTier);
    const b = ok(s, { type: 'minigameFinish', score: 0 });
    expect(b.inventory).toEqual(s.inventory);
    expect(b.gold).toBe(s.gold);
  });

  it('memory: 6 unit pairs; 2 gold a pair; all 6 add a 1 star copy of the prize unit', () => {
    const s = play('memory');
    const m = setupFor(s, 'memory');
    expect(m.cards).toHaveLength(12);
    for (const c of new Set(m.cards)) expect(m.cards.filter((x) => x === c)).toHaveLength(2);
    expect(m.cards).toContain(m.prize);
    const four = ok(s, { type: 'minigameFinish', score: 4 });
    expect(four.gold - s.gold).toBe(8);
    expect(four.units).toHaveLength(1);
    const all = ok(s, { type: 'minigameFinish', score: 6 });
    expect(all.gold - s.gold).toBe(12);
    expect(all.units.map((u) => u.def)).toContain(m.prize);
    expect(done(all).joined).toBe(m.prize);
  });

  it('bones: each number adds to the pot, stop takes it, a skull loses it, the cap stops it', () => {
    const s = play('bones');
    const rolls = setupFor(s, 'bones').rolls;
    expect(err(s, { type: 'minigameStep', choice: 'stop' })).toMatch(/Roll first/);
    let st = s;
    let pot = 0;
    for (const face of rolls) {
      st = ok(st, { type: 'minigameStep', choice: 'roll' });
      if (face === 0) {
        expect(done(st)).toMatchObject({ stage: 'done', outcome: 'lost', paid: { gold: 0 } });
        expect(st.gold).toBe(s.gold);
        return;
      }
      pot += face;
      if (pot >= cfg.maxGold) {
        expect(st.gold - s.gold).toBe(cfg.maxGold);
        return;
      }
      expect(done(st).pot).toBe(pot);
      if (pot >= 6) {
        const stop = ok(st, { type: 'minigameStep', choice: 'stop' });
        expect(stop.gold - s.gold).toBe(pot);
        expect(done(stop).outcome).toBe('stopped');
        return;
      }
    }
  });

  it('bones: a skull loses the pot', () => {
    let s = play('bones');
    const p = s.phase as Extract<RunState['phase'], { kind: 'minigame' }>;
    s = { ...s, phase: { ...p, setup: { game: 'bones', rolls: [4, 3, 0, 5] } } };
    s = ok(ok(s, { type: 'minigameStep', choice: 'roll' }), { type: 'minigameStep', choice: 'roll' });
    expect(done(s).pot).toBe(7);
    const lost = ok(s, { type: 'minigameStep', choice: 'roll' });
    expect(done(lost)).toMatchObject({ outcome: 'lost', paid: { gold: 0 } });
    expect(lost.gold).toBe(s.gold);
  });

  it('shell game: the right cup wins a round; cash out pays 4, 9; the wrong cup loses it all', () => {
    const s = play('shell');
    const rounds = setupFor(s, 'shell').rounds;
    expect(rounds.map((r) => r.swaps.length)).toEqual(cfg.shell.swaps);
    expect(err(s, { type: 'minigameStep', choice: 'stop' })).toMatch(/round first/);
    const pick = (r: number) => shellCoin(rounds[r]!) as 0 | 1 | 2;
    const one = ok(s, { type: 'minigameStep', choice: pick(0) });
    expect(done(one).round).toBe(1);
    expect(ok(one, { type: 'minigameStep', choice: 'stop' }).gold - s.gold).toBe(cfg.shell.gold[0]);
    const two = ok(one, { type: 'minigameStep', choice: pick(1) });
    expect(ok(two, { type: 'minigameStep', choice: 'stop' }).gold - s.gold).toBe(cfg.shell.gold[1]);
    const three = ok(two, { type: 'minigameStep', choice: pick(2) });
    expect(done(three)).toMatchObject({ stage: 'done', outcome: 'won' });
    expect(three.gold - s.gold).toBe(cfg.shell.gold[2]);
    const wrong = ok(one, { type: 'minigameStep', choice: ((pick(1) + 1) % 3) as 0 | 1 | 2 });
    expect(done(wrong)).toMatchObject({ outcome: 'lost', paid: { gold: 0 } });
    expect(wrong.gold).toBe(s.gold);
  });

  it('the shell coin follows the swaps', () => {
    expect(
      shellCoin({
        start: 0,
        swaps: [
          [0, 1],
          [1, 2],
          [0, 2],
        ],
      }),
    ).toBe(0);
    expect(shellCoin({ start: 1, swaps: [[0, 2]] })).toBe(1);
  });

  it('a panel game in play saves and loads', () => {
    for (const g of ['memory', 'bones', 'shell'] as const)
      expect(loadSave(ctx, serializeSave(play(g), 0)).ok).toBe(true);
  });
});

describe('replays (AC-5.2)', () => {
  it('the same seed gives the same layout, rolls and reward for every panel game', () => {
    for (const g of PANEL_GAMES) {
      const a = play(g);
      const b = play(g);
      expect(setupOf(a)).toEqual(setupOf(b));
      const go = (s: RunState): RunState =>
        isSkillGame(g)
          ? ok(s, { type: 'minigameFinish', score: 2 })
          : ok(s, { type: 'minigameStep', choice: g === 'bones' ? 'roll' : 0 });
      expect(go(a)).toEqual(go(b));
    }
  });

  it('another seed gives another layout', () => {
    const a = setupOf(play('archery'));
    const s0 = newRun(ctx, 12);
    const b = setupOf(play('archery', { seed: s0.seed, rng: s0.rng }));
    expect(a).not.toEqual(b);
  });
});

describe('the roll of 10 (AC-5.3)', () => {
  it('10 visits in one run play each game once before any repeats', () => {
    let s = arrive('puzzle', [strong(1, 3)], { seenMinigames: [] });
    const seen: string[] = [];
    for (let i = 0; i < MINIGAMES.length; i++) {
      if (s.phase.kind !== 'minigame') throw new Error('not a minigame');
      seen.push(s.phase.game);
      // Walk back before the place and enter it again, keeping what the run has seen and its streams.
      const node = s.path[s.path.length - 1]!;
      s = ok({ ...s, phase: { kind: 'map' }, path: s.path.slice(0, -1) }, { type: 'chooseNode', node });
    }
    expect(new Set(seen).size).toBe(MINIGAMES.length);
  });
});

describe('review fixes (spec 0059 steps 4 to 6)', () => {
  it('wager: no clear winner (both down, or both standing at the time limit) refunds the bet', () => {
    const u = (team: 'player' | 'enemy', survived: boolean) => ({ team, setup: 0, survived });
    expect(noWinner([u('player', true), u('enemy', true)])).toBe(true);
    expect(noWinner([u('player', false), u('enemy', false)])).toBe(true);
    expect(noWinner([u('player', true), u('enemy', false)])).toBe(false);
    // A summon left standing does not count as a band.
    expect(noWinner([u('player', false), { team: 'enemy', survived: true }])).toBe(true);
  });

  it('puzzle: no board slots on sale at the puzzle board', () => {
    const s = ok(arrive('puzzle', [strong(1, 1)]), { type: 'minigameChoose', choice: 'play' });
    expect(err(s, { type: 'buySlot' })).toMatch(/puzzle/);
  });

  it('memory: with fewer pairs laid out, finding them all still wins the unit', () => {
    let s = play('memory');
    const m = setupFor(s, 'memory');
    const two = m.cards.filter((c) => c === m.cards[0] || c === m.prize);
    s = { ...s, phase: { ...s.phase, setup: { ...m, cards: two } } } as RunState;
    const all = ok(s, { type: 'minigameFinish', score: two.length / 2 });
    expect(done(all).joined).toBe(m.prize);
  });

  it('a truncated minigame save is refused', () => {
    for (const [g, key] of [
      ['archery', 'shots'],
      ['bones', 'rolls'],
      ['shell', 'rounds'],
      ['arrows', 'arrows'],
      ['catapult', 'wind'],
      ['bridge', 'gusts'],
    ] as const) {
      const s = play(g);
      const { [key]: _gone, ...rest } = setupOf(s) as unknown as Record<string, unknown>;
      const broken = { ...s, phase: { ...s.phase, setup: rest } } as unknown as RunState;
      expect(loadSave(ctx, serializeSave(broken, 0)).ok, g).toBe(false);
    }
  });
});
