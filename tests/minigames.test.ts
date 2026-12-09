import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../src/core/minigames';
import { isSkillGame, PANEL_GAMES, scoreRange, SKILL_GAMES, skillReward } from '../src/core/minigames/panel';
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
    const all = arrive('bones', [strong(1, 3)], { seenMinigames: [...MINIGAMES] });
    expect(all.phase.kind).toBe('minigame');
  });

  it('can be left from its intro', () => {
    const s = ok(arrive('bones', [strong(1, 3)]), { type: 'minigameChoose', choice: 'leave' });
    expect(s.phase.kind).toBe('map');
  });

  it('every reward table stays within the cap', () => {
    expect(cfg.bones.maxGold).toBeLessThanOrEqual(cfg.maxGold);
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

describe('the wager (AC-4.2)', () => {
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

  it('a minigame in progress saves and loads', () => {
    const s = arrive('wager', [strong(1, 3)]);
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
  });
});

describe('the bot (AC-4.3, AC-5.4)', () => {
  it('meets every place game and plays every one it has the gold for', () => {
    const met = new Set<string>();
    const played = new Set<string>();
    for (let seed = 1; seed <= 160 && met.size < MINIGAMES.length; seed++) {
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
    expect([...played]).toEqual(expect.arrayContaining(MINIGAMES.filter((g) => g !== 'memory' && g !== 'pigs' && g !== 'auction')));
  }, 120_000);
});

/** Spec 0059 step 6, cut to four by spec 0110: the panel games. */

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
  it('every panel game pays within the cap', () => {
    for (const g of SKILL_GAMES) {
      const { min, max } = scoreRange(ctx, g);
      for (let v = min; v <= max; v++) expect(skillReward(ctx, g, v).gold).toBeLessThanOrEqual(cfg.maxGold);
    }
  });

  it('archery: 1 gold a hit, capped; enough targets for every paid hit and 3 misses, each faster', () => {
    const s = play('archery');
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
    const shots = setupFor(s, 'archery').shots;
    expect(cfg.archery.lives).toBe(3);
    expect(shots.length).toBe(cfg.maxGold + cfg.archery.lives);
    for (let i = 1; i < shots.length; i++)
      expect(shots[i]!.speed).toBeGreaterThan(shots[i - 1]!.speed - 0.31);
    expect(shots[shots.length - 1]!.speed).toBeGreaterThan(shots[0]!.speed + 1);
    const seven = ok(s, { type: 'minigameFinish', score: 7 });
    expect(seven.gold - s.gold).toBe(7);
    expect(done(seven)).toMatchObject({ stage: 'done', outcome: 'won', score: 7 });
    expect(ok(s, { type: 'minigameFinish', score: 99 }).gold - s.gold).toBe(cfg.maxGold);
    const none = ok(s, { type: 'minigameFinish', score: -4 });
    expect(done(none)).toMatchObject({ outcome: 'lost', paid: { gold: 0, item: null } });
    expect(err(none, { type: 'minigameFinish', score: 3 })).toMatch(/Not playing/);
    expect(err(s, { type: 'minigameFinish', score: Number.NaN })).toMatch(/score/);
  });

  it('catapult: one hit wins 5 gold and nothing else; no hit pays nothing', () => {
    const s = play('catapult');
    const w = setupFor(s, 'catapult').wind;
    expect(w).toHaveLength(cfg.catapult.shots);
    for (const v of w) expect(Math.abs(v)).toBeLessThanOrEqual(cfg.catapult.wind);
    const hit = ok(s, { type: 'minigameFinish', score: 1 });
    expect(hit.gold - s.gold).toBe(5);
    expect(hit.inventory).toEqual(s.inventory);
    expect(done(ok(s, { type: 'minigameFinish', score: 3 })).score).toBe(1);
    const miss = ok(s, { type: 'minigameFinish', score: 0 });
    expect(miss.gold).toBe(s.gold);
    expect(done(miss).outcome).toBe('lost');
  });

  it('memory: costs 2 gold to play, and is barred without it', () => {
    const before = arrive('memory', [strong(1, 3)]);
    const s = ok(before, { type: 'minigameChoose', choice: 'play' });
    expect(s.gold).toBe(before.gold - cfg.memory.fee);
    const poor = arrive('memory', [strong(1, 3)], { gold: 1 });
    expect(err(poor, { type: 'minigameChoose', choice: 'play' })).toMatch(/costs 2 gold/);
    expect(ok(poor, { type: 'minigameChoose', choice: 'leave' }).gold).toBe(1);
  });

  it('memory: 6 unit pairs; 1 gold a pair; all 6 add a 1 star copy of the prize unit', () => {
    const s = play('memory');
    const m = setupFor(s, 'memory');
    expect(m.cards).toHaveLength(12);
    for (const c of new Set(m.cards)) expect(m.cards.filter((x) => x === c)).toHaveLength(2);
    expect(m.cards).toContain(m.prize);
    const four = ok(s, { type: 'minigameFinish', score: 4 });
    expect(four.gold - s.gold).toBe(4);
    expect(four.units).toHaveLength(1);
    const all = ok(s, { type: 'minigameFinish', score: 6 });
    expect(all.gold - s.gold).toBe(6);
    expect(all.units.map((u) => u.def)).toContain(m.prize);
    expect(done(all).joined).toBe(m.prize);
  });

  it('bones: the die is 1, 2, 2 gold, 1 bone, 1 bone and 3 gold, 2 bones', () => {
    expect(cfg.bones.faces).toEqual([
      { gold: 1 },
      { gold: 2 },
      { gold: 2 },
      { bones: 1 },
      { gold: 3, bones: 1 },
      { bones: 2 },
    ]);
    const rolls = setupFor(play('bones'), 'bones').rolls;
    for (const r of rolls) expect(cfg.bones.faces[r]).toBeDefined();
  });

  /** Bones with a set run of faces (indexes into the die). */
  const bones = (rolls: number[]): RunState => {
    const s = play('bones');
    const p = s.phase as Extract<RunState['phase'], { kind: 'minigame' }>;
    return { ...s, phase: { ...p, setup: { game: 'bones', rolls } } };
  };
  const roll = (s: RunState, n = 1): RunState => {
    let st = s;
    for (let i = 0; i < n; i++) st = ok(st, { type: 'minigameStep', choice: 'roll' });
    return st;
  };

  it('bones: gold fills the pot, stop takes it any time', () => {
    const s = bones([1, 4, 3, 0]);
    expect(err(s, { type: 'minigameStep', choice: 'stop' })).toMatch(/Roll first/);
    const two = roll(s, 2);
    expect(done(two)).toMatchObject({ pot: 5, bones: 1, stage: 'playing' });
    const stop = ok(two, { type: 'minigameStep', choice: 'stop' });
    expect(stop.gold - s.gold).toBe(5);
    expect(done(stop).outcome).toBe('stopped');
  });

  it('bones: a third bone loses the whole pot', () => {
    const s = bones([4, 1, 3, 5]);
    const three = roll(s, 3);
    expect(done(three)).toMatchObject({ pot: 5, bones: 2, stage: 'playing' });
    const lost = roll(three);
    expect(done(lost)).toMatchObject({ stage: 'done', outcome: 'lost', bones: 4, paid: { gold: 0 } });
    expect(lost.gold).toBe(s.gold);
  });

  it('bones: a pot of 10 ends it and pays 10', () => {
    const s = bones([2, 2, 4, 1, 1]);
    const full = roll(s, 5);
    expect(done(full)).toMatchObject({ stage: 'done', outcome: 'won' });
    expect(full.gold - s.gold).toBe(cfg.bones.maxGold);
  });

  it('a panel game in play saves and loads', () => {
    for (const g of ['memory', 'bones', 'archery'] as const)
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
          : ok(s, { type: 'minigameStep', choice: 'roll' });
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

describe('the roll of every game (AC-5.3, spec 0111)', () => {
  it('a visit per game in one run play each game once before any repeats', () => {
    let s = arrive('archery', [strong(1, 3)], { seenMinigames: [] });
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
      ['catapult', 'wind'],
    ] as const) {
      const s = play(g);
      const { [key]: _gone, ...rest } = setupOf(s) as unknown as Record<string, unknown>;
      const broken = { ...s, phase: { ...s.phase, setup: rest } } as unknown as RunState;
      expect(loadSave(ctx, serializeSave(broken, 0)).ok, g).toBe(false);
    }
  });
});
