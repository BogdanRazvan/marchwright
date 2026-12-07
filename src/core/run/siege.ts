/**
 * The siege (spec 0059 step 4): 3 waves on one placement. You place your board once on the prepare screen;
 * after Ready it holds until the siege ends. Your whole board heals fully between waves and every unit fights
 * each one, while each wave is stronger than the last (`waveBudget`). Each won wave banks gold (the last an
 * item too); between waves you go on or leave with it.
 * A lost wave ends the siege with the banked gold less the last wave's, and no item.
 */
import type { BattleInput, BattleResult, BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { hashSeed } from '../rng';
import { type Draft, fail } from './draft';
import { generateEnemies } from './enemies';
import { itemPool } from './offers';
import { withWound } from './places';
import { boardUnits } from './roster';
import { mut, stream } from './stream';
import { rollTerrain } from './terrain';
import type { OwnedUnit, Phase, SiegeState } from './types';

/** Arrive at a siege: its ground, its 3 waves (from `enemies`), and the prepare screen for the first. */
export function enterSiege(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): void {
  const ground = rollTerrain(ctx, act, s.seed, node, node.id);
  const waves = stream(s, 'enemies', (r) =>
    ctx.config.places.siege.waveBudget.map((m) =>
      generateEnemies(ctx, act, node, r, ground?.terrain, { budgetMult: m }),
    ),
  );
  const siege: SiegeState = {
    node: node.id,
    wave: 0,
    waves,
    banked: { gold: 0, item: false },
    ...(ground ?? {}),
  };
  s.phase = mut<Phase>({
    kind: 'prepare',
    node: node.id,
    enemy: waves[0] ?? [],
    attempt: 0,
    ...(ground ?? {}),
    context: 'siege',
    chosen: true,
    siege,
  });
}

/** A board unit's setup for a siege wave: its cell, items and wound, at full health. */
function siegeSetup(ctx: GameCtx, u: OwnedUnit): BattleUnitSetup | null {
  if (u.slot.kind !== 'board') return null;
  return { def: u.def, items: u.items, cell: { x: u.slot.x, y: u.slot.y }, bonus: withWound(ctx, u) };
}

/** The siege after a wave: what it banks (or pays, when lost). */
export function siegeAfter(
  ctx: GameCtx,
  siege: SiegeState,
  result: Pick<BattleResult, 'winner'>,
): SiegeState {
  const cfg = ctx.config.places.siege;
  const w = siege.wave;
  if (result.winner === 'player') {
    const last = w + 1 >= siege.waves.length;
    return {
      ...siege,
      wave: Math.min(3, w + 1) as SiegeState['wave'],
      banked: { gold: siege.banked.gold + (cfg.waveGold[w] ?? 0), item: siege.banked.item || last },
    };
  }
  // Lost: the banked gold less the last won wave's, and no item.
  const lastGold = w > 0 ? (cfg.waveGold[w - 1] ?? 0) : 0;
  return { ...siege, lost: true, banked: { gold: Math.max(0, siege.banked.gold - lastGold), item: false } };
}

/** The next wave's battle input: the whole board as placed, at full health. */
export function nextWaveInput(
  ctx: GameCtx,
  s: Draft,
  siege: SiegeState,
): { readonly input: BattleInput; readonly fielded: number[] } {
  const units = boardUnits(s);
  const fielded: number[] = [];
  const player: BattleUnitSetup[] = [];
  for (const u of units) {
    const setup = siegeSetup(ctx, u);
    if (!setup) continue;
    player.push(setup);
    fielded.push(u.uid);
  }
  if (!player.length) fail('Nobody left to hold the walls');
  const input: BattleInput = {
    seed: hashSeed(s.seed, 'siege', siege.node, siege.wave),
    player,
    enemy: siege.waves[siege.wave] ?? [],
    ...(siege.terrain ? { terrain: siege.terrain } : {}),
  };
  return { input, fielded };
}

/** Leave the siege with what it banked: the gold, and the item when the last wave was won. */
export function payOutSiege(ctx: GameCtx, s: Draft, siege: SiegeState): void {
  s.gold += siege.banked.gold;
  if (siege.banked.item) {
    const pool = itemPool(ctx, ctx.config.places.siege.itemTier);
    if (pool.length) s.inventory.push(stream(s, 'rewards', (r) => r.pick(pool)));
  }
}

/** True while the siege can go on: not lost, and a wave left. */
export const siegeGoesOn = (siege: SiegeState): boolean => !siege.lost && siege.wave < siege.waves.length;
