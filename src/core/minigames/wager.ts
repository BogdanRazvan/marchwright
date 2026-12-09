/**
 * The wager pit (spec 0059 step 5): two AI sides of the floor's budget fight; you back one with 5, 10 or 15
 * gold. A win pays bet × (1 + other side's power / your side's power), clamped, so backing the stronger
 * side pays less; the winnings over the stake never pass the cap. A simultaneous wipe, or both sides still
 * standing at the time limit, refunds the bet.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { fail, type Draft } from '../run/draft';
import type { BattleUnitSetup } from '../battle/types';
import { BOARD_H } from '../board';
import { autoPlace, generateEnemies } from '../run/enemies';
import { teamPower } from '../run/power';
import { stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup } from '../run/types';
import { fightOut, toBattle } from './common';

export function rollWager(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): MinigameSetup {
  const [a, b] = stream(s, 'enemies', (r) => [
    generateEnemies(ctx, act, node, r),
    generateEnemies(ctx, act, node, r),
  ]);
  const near = autoPlace(
    ctx,
    a.map((u) => u.def),
    'player',
  );
  const sideA = a.map((u, i) => ({ ...u, cell: near[i] ?? u.cell }));
  return { game: 'wager', sides: [sideA, b], power: [teamPower(ctx, sideA), teamPower(ctx, b)] };
}

/** What a won bet pays back on `side`: the stake plus winnings, the winnings capped at `maxGold`. */
export function wagerPayout(ctx: GameCtx, power: readonly number[], side: 0 | 1, bet: number): number {
  const w = ctx.config.places.minigame.wager;
  const mine = Math.max(1, power[side] ?? 1);
  const other = power[side === 0 ? 1 : 0] ?? 0;
  const mult = Math.min(w.multMax, Math.max(w.multMin, 1 + other / mine));
  return bet + Math.min(ctx.config.places.minigame.maxGold, Math.round(bet * (mult - 1)));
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
function flip(units: readonly BattleUnitSetup[]): BattleUnitSetup[] {
  return units.map((u) => ({ ...u, cell: { x: u.cell.x, y: BOARD_H - 1 - u.cell.y } }));
}

export function playWager(ctx: GameCtx, s: Draft, ph: MinigamePhase, side?: 0 | 1, bet?: number): void {
  if (ph.setup.game !== 'wager') fail('Not a wager');
  if (side !== 0 && side !== 1) fail('Pick a side');
  if (bet === undefined || !ctx.config.places.minigame.wager.bets.includes(bet)) fail('Pick a bet');
  if (s.gold < bet) fail('Not enough gold');
  s.gold -= bet;
  const [a = [], b = []] = ph.setup.sides;
  // The band you back always fights on your (blue) half, so you never cheer for the red side.
  const [mine, theirs] = side === 0 ? [a, b] : [flip(b), flip(a)];
  const { input, result } = fightOut(ctx, s, ph.node, 'wager', mine, theirs);
  const wipe = noWinner(result.stats);
  const won = !wipe && result.winner === 'player';
  const gold = wipe ? bet : won ? wagerPayout(ctx, ph.setup.power, side, bet) : 0;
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
