/**
 * The wager pit (spec 0059 step 5): two AI sides of the floor's budget fight; you back one with one of `bets`
 * gold. Trial fights even the bands out, so either is about as likely to win and a won bet pays the same
 * on both: bet × `payMult`. A simultaneous wipe, or both sides still standing at the time limit,
 * refunds the bet. The fight itself pays a purse (`purse.win`, or `purse.loss` on a loss or a draw).
 */
import { simulate } from '../battle/simulate';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { fail, type Draft } from '../run/draft';
import type { BattleUnitSetup } from '../battle/types';
import { BOARD_H } from '../board';
import { createRng, hashSeed } from '../rng';
import { autoPlace, generateEnemies } from '../run/enemies';
import type { MinigamePhase, MinigameSetup } from '../run/types';
import { fightOut, toBattle } from './common';

type Band = readonly BattleUnitSetup[];

/**
 * Two bands that win about as often as each other. Pairs of the floor's budget are rolled and evened out by
 * trial fights, then checked with fresh ones; the first within `match.within` of an even split is taken,
 * else the closest.
 */
export function rollWager(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): MinigameSetup {
  const { pairs, within } = ctx.config.places.minigame.wager.match;
  // Its own seed, so how many pairs it takes never shifts the run's other rolls.
  const r = createRng(hashSeed(s.seed, 'wager', node.id));
  let best: { sides: readonly [Band, Band]; off: number } | undefined;
  // Smaller than the floor's fights: matching two bands takes dozens of trial fights while the player waits.
  const small = {
    budgetMult: ctx.config.places.minigame.wager.match.budgetMult,
    noExtraUnits: true,
  } as const;
  for (let i = 0; i < pairs; i++) {
    const a = generateEnemies(ctx, act, node, r, undefined, small);
    const b = generateEnemies(ctx, act, node, r, undefined, small);
    const near = autoPlace(
      ctx,
      a.map((u) => u.def),
      'player',
    );
    const seed = hashSeed(s.seed, 'wager', node.id, i);
    const rolled = [a.map((u, k) => ({ ...u, cell: near[k] ?? u.cell })), b] as const;
    const sides = withEdge(rolled, evenEdge(ctx, rolled, seed));
    const off = unevenness(ctx, sides, seed);
    if (!best || off < best.off) best = { sides, off };
    if (off <= within) break;
  }
  if (!best) throw new Error('wager: no pair rolled');
  return { game: 'wager', sides: best.sides };
}

/**
 * The edge (percent health and attack, positive for the first band, negative for the second) at which the
 * two bands win equally often. Each trial fight moves it against the winner by a shrinking step, and the
 * mean over the later half is the answer. Each band is backed (on the blue half) in half of the fights.
 */
function evenEdge(ctx: GameCtx, sides: readonly [Band, Band], seed: number): number {
  const { trials, step } = ctx.config.places.minigame.wager.match;
  const settled = Math.floor(trials / 2);
  let edge = 0;
  let sum = 0;
  for (let i = 0; i < trials; i++) {
    edge -= (trial(ctx, withEdge(sides, edge), hashSeed(seed, 'trial', i), i) * step) / (1 + i / 6);
    if (i >= settled) sum += edge;
  }
  return Math.round(sum / (trials - settled));
}

/** How far from even two bands are over `match.checks` fights: 0 is an even split, 0.5 one side winning all. */
function unevenness(ctx: GameCtx, sides: readonly [Band, Band], seed: number): number {
  const { checks } = ctx.config.places.minigame.wager.match;
  let lead = 0;
  for (let i = 0; i < checks; i++) lead += trial(ctx, sides, hashSeed(seed, 'check', i), i);
  return Math.abs(lead) / (2 * checks);
}

/** Trial fight `i`: 1 when the first band wins, -1 when the second does, 0 with no clear winner. */
function trial(ctx: GameCtx, sides: readonly [Band, Band], seed: number, i: number): number {
  const side = i % 2 === 0 ? 0 : 1;
  const [player, enemy] = facing(sides, side);
  const res = simulate({ seed, player, enemy }, ctx);
  if (noWinner(res.stats)) return 0;
  return (res.winner === 'player') === (side === 0) ? 1 : -1;
}

/** The bands with `edge` percent more health and attack on the first, or on the second when negative. */
function withEdge([a, b]: readonly [Band, Band], edge: number): readonly [Band, Band] {
  const add = (band: Band, pct: number): Band =>
    pct <= 0
      ? band
      : band.map((u) => {
          const had = u.bonus?.pct ?? {};
          const up = { maxHp: (had.maxHp ?? 0) + pct, attackDamage: (had.attackDamage ?? 0) + pct };
          return { ...u, bonus: { ...u.bonus, pct: { ...had, ...up } } };
        });
  return [add(a, edge), add(b, -edge)];
}

/** What a won bet pays back: the stake and the winnings, the same on either band. */
export function wagerPayout(ctx: GameCtx, bet: number): number {
  return bet * ctx.config.places.minigame.wager.payMult;
}

/**
 * No clear winner: both bands down together, or both still standing at the time limit (where the battle
 * names the red side the winner). Either way the bet comes back.
 */
export function noWinner(
  stats: readonly {
    readonly team: 'player' | 'enemy';
    readonly setup?: number;
    readonly survived: boolean;
  }[],
): boolean {
  const standing = (team: 'player' | 'enemy'): boolean =>
    stats.some((x) => x.team === team && x.setup !== undefined && x.survived);
  return standing('player') === standing('enemy');
}

/** A band mirrored to the other half: front row stays front row, columns keep their place. */
function flip(units: Band): BattleUnitSetup[] {
  return units.map((u) => ({ ...u, cell: { x: u.cell.x, y: BOARD_H - 1 - u.cell.y } }));
}

/** The two bands as they fight: the one you back always on your (blue) half, so you never cheer for red. */
function facing([a = [], b = []]: readonly Band[], side: 0 | 1): readonly [Band, Band] {
  return side === 0 ? [a, b] : [flip(b), flip(a)];
}

export function playWager(ctx: GameCtx, s: Draft, ph: MinigamePhase, side?: 0 | 1, bet?: number): void {
  if (ph.setup.game !== 'wager') fail('Not a wager');
  if (side !== 0 && side !== 1) fail('Pick a side');
  if (bet === undefined || !ctx.config.places.minigame.wager.bets.includes(bet)) fail('Pick a bet');
  if (s.gold < bet) fail('Not enough gold');
  s.gold -= bet;
  const [mine, theirs] = facing(ph.setup.sides, side);
  const { input, result } = fightOut(ctx, s, ph.node, 'wager', mine, theirs);
  const wipe = noWinner(result.stats);
  const won = !wipe && result.winner === 'player';
  const { purse } = ctx.config.places.minigame.wager;
  const gold = (wipe ? bet : won ? wagerPayout(ctx, bet) : 0) + (won ? purse.win : purse.loss);
  toBattle(
    s,
    ph.node,
    'wager',
    input,
    won,
    { gold, item: null },
    {
      ...ph,
      state: {
        stage: 'done',
        bet: { side, amount: bet },
        outcome: wipe ? 'refund' : won ? 'won' : 'lost',
        paid: { gold, item: null },
      },
    },
    [],
  );
}
