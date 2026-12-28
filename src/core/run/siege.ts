/**
 * The siege (spec 0104): three fights in a row on one placement. The wall (climb the ladders under the
 * castle's arrows, your catapult behind you), the courtyard (the enemy on every side) and the keep (its
 * lord and his guards). Your whole board heals fully before each fight. All or nothing: a lost fight ends
 * the siege with the normal loss and no gold; winning all three pays a gold pile and a pick of a strong
 * item or a unit for your team.
 */
import { fightTrial } from '../trial';
import { fightWarlord } from '../warlord';
import type { Battery, BattleInput, BattleUnitSetup, SiegeRules, SiegeStage } from '../battle/types';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { createRng, hashSeed, type Rng } from '../rng';
import type { StatMods } from '../stats';
import { unitValue } from '../units';
import { localFloor } from './acts';
import { type Draft, fail } from './draft';
import { enemyBonus, generateEnemies } from './enemies';
import { fightDice, payGods } from './gods';
import { battleBonus } from './places';
import { itemAndUnit } from './prize';
import { boardUnits } from './roster';
import { formation, LORD_CELL, ringPlace } from './siegeLayout';
import { mut, stream } from './stream';
import type { Phase, PrizeCard, RunState, SiegeFight, SiegeState } from './types';

/** The three fights, in order. */
export const SIEGE_STAGES: readonly SiegeStage[] = ['wall', 'courtyard', 'keep'];

/** The keep's enemies: a rolled team whose most valuable unit is the lord, at the back with his bonus. */
function rollKeep(ctx: GameCtx, act: ActDef, node: MapNode, r: Rng, budgetMult: number): BattleUnitSetup[] {
  const team = generateEnemies(ctx, act, node, r, undefined, { budgetMult });
  const value = (u: BattleUnitSetup): number => {
    const d = ctx.content.db.units[u.def];
    return d ? unitValue(d) : 0;
  };
  const top = Math.max(...team.map(value));
  const lords = team.map((u, i) => ({ u, i })).filter((x) => value(x.u) === top);
  const lordAt = r.pick(lords).i;
  const extra = ctx.config.places.siege.lordBonusPct;
  return team.map((u, i) => {
    if (i !== lordAt) return u;
    const pct = (u.bonus?.pct?.maxHp ?? 0) + extra;
    return {
      ...u,
      cell: LORD_CELL,
      lord: true as const,
      bonus: { ...u.bonus, pct: { ...u.bonus?.pct, maxHp: pct, attackDamage: pct } },
    };
  });
}

/** Moves a guard that `generateEnemies` put on the lord's cell to a free enemy cell. */
function clearLordCell(team: readonly BattleUnitSetup[]): BattleUnitSetup[] {
  const key = (x: number, y: number): string => `${x},${y}`;
  const used = new Set(team.map((u) => key(u.cell.x, u.cell.y)));
  return team.map((u) => {
    if (u.lord || u.cell.x !== LORD_CELL.x || u.cell.y !== LORD_CELL.y) return u;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 8; x++)
        if (!used.has(key(x, y))) {
          used.add(key(x, y));
          return { ...u, cell: { x, y } };
        }
    return u;
  });
}

/** Roll a siege's three fights (spec 0104, AC-1), each with its enemies on their cells. */
export function rollSiegeFights(ctx: GameCtx, act: ActDef, node: MapNode, r: Rng): SiegeFight[] {
  const { fightBudget: b, earlyCourtyard: early } = ctx.config.places.siege;
  const firstAct = ctx.content.db.acts[0]?.id === act.id;
  const courtyard = firstAct && localFloor(ctx, act.id, node.floor) <= early.untilFloor ? early.budget : b[1];
  return [
    { stage: 'wall', enemy: generateEnemies(ctx, act, node, r, undefined, { budgetMult: b[0] }) },
    {
      stage: 'courtyard',
      enemy: ringPlace(generateEnemies(ctx, act, node, r, undefined, { budgetMult: courtyard })),
    },
    { stage: 'keep', enemy: clearLordCell(rollKeep(ctx, act, node, r, b[2])) },
  ];
}

/** Arrive at a siege: its three fights and the prepare screen for the wall. No terrain (spec 0097). */
export function enterSiege(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): void {
  const fights = stream(s, 'enemies', (r) => rollSiegeFights(ctx, act, node, r));
  const siege: SiegeState = { node: node.id, fight: 0, fights };
  s.phase = mut<Phase>({
    kind: 'prepare',
    node: node.id,
    enemy: fights[0]?.enemy ?? [],
    attempt: 0,
    context: 'siege',
    chosen: true,
    siege,
  });
}

/** The wall's ladders and batteries (spec 0104, AC-5 to AC-12); the other fights only name their stage. */
export function siegeRules(
  ctx: GameCtx,
  s: Pick<RunState, 'act' | 'map'>,
  node: string,
  stage: SiegeStage,
): SiegeRules {
  if (stage !== 'wall') return { stage };
  const act = ctx.content.db.acts[s.act];
  const n = s.map.nodes[node];
  return wallRules(ctx, act && n ? enemyBonus(ctx, act, localFloor(ctx, act.id, n.floor)) : {});
}

/** The wall's ladders, its two towers with the floor's enemy `bonus`, and your catapult (spec 0104). */
export function wallRules(ctx: GameCtx, bonus: StatMods): SiegeRules {
  const cfg = ctx.config.places.siege;
  const tower = (spot: Battery['spot']): Battery => ({
    team: 'enemy',
    unit: cfg.tower.unit,
    damagePct: cfg.tower.damagePct,
    spot,
    ...(bonus.pct ? { bonus } : {}),
  });
  return {
    stage: 'wall',
    ladders: cfg.ladders,
    batteries: [
      tower('leftTower'),
      tower('rightTower'),
      { team: 'player', unit: cfg.catapult.unit, damagePct: cfg.catapult.damagePct, spot: 'catapult' },
    ],
  };
}

/**
 * A test fight as one of the siege's fights (spec 0104, AC-21): your side moved by the stage's
 * formation, the courtyard's enemies on the ring, and the wall's ladders and batteries at base stats.
 */
export function siegeTestInput(ctx: GameCtx, input: BattleInput, stage: SiegeStage): BattleInput {
  const cells = formation(ctx, stage, input.player);
  const player = input.player.map((u, i) => ({ ...u, cell: cells[i] ?? u.cell }));
  const enemy = stage === 'courtyard' ? ringPlace(input.enemy) : input.enemy;
  return { ...input, player, enemy, siege: stage === 'wall' ? wallRules(ctx, {}) : { stage } };
}

/** The siege after a fight: one more won, or lost. */
export function siegeAfter(siege: SiegeState, won: boolean): SiegeState {
  if (!won) return { ...siege, lost: true };
  return { ...siege, fight: Math.min(3, siege.fight + 1) as SiegeState['fight'] };
}

/**
 * The battle input for the siege's next fight (spec 0104): the whole board at full health, moved into the
 * fight's formation, with the fight's rules.
 */
export function siegeInput(
  ctx: GameCtx,
  s: Draft,
  siege: SiegeState,
): { readonly input: BattleInput; readonly fielded: number[] } {
  const fight = siege.fights[siege.fight];
  if (!fight) fail('The siege is over');
  const units = boardUnits(s).filter((u) => u.slot.kind === 'board');
  if (!units.length) fail('Nobody left to storm the castle');
  const placed = units.map((u) => ({
    def: u.def,
    cell: u.slot.kind === 'board' ? { x: u.slot.x, y: u.slot.y } : { x: 0, y: 0 },
  }));
  const cells = formation(ctx, fight.stage, placed);
  const gods = payGods(ctx, s, units);
  const player: BattleUnitSetup[] = units.map((u, i) => ({
    def: u.def,
    items: u.items,
    cell: cells[i] ?? { x: 0, y: 0 },
    bonus: battleBonus(ctx, s, u),
    ...gods[i],
  }));
  const input: BattleInput = {
    seed: hashSeed(s.seed, 'siege', siege.node, siege.fight),
    player,
    enemy: fight.enemy,
    ...fightDice(ctx, s, siege.node),
    ...fightTrial(ctx),
    ...fightWarlord(ctx),
    siege: siegeRules(ctx, s, siege.node, fight.stage),
    ...(s.cannon ? { cannon: s.cannon } : {}),
  };
  return { input, fielded: units.map((u) => u.uid) };
}

/** True while the siege goes on: not lost, and a fight left. */
export const siegeGoesOn = (siege: SiegeState): boolean => !siege.lost && siege.fight < siege.fights.length;

/**
 * The prize's two cards (spec 0104, AC-4 and AC-17): a tier 3 item, and a unit of your main faction one
 * rarity above what the floor offers (the nearest rarity that has one). No room for a unit: a second item instead.
 */
export function rollSiegePrize(ctx: GameCtx, s: Draft, node: MapNode): PrizeCard[] {
  return itemAndUnit(
    ctx,
    s,
    node.floor,
    ctx.config.places.siege.itemTier,
    (fn) => stream(s, 'rewards', fn),
    (fn) => stream(s, 'places', fn),
  );
}

/** Bring an old style siege (three waves, spec 0059) into the three fights (spec 0104, AC-19). */
export function upgradeSiege(
  ctx: GameCtx,
  run: Pick<RunState, 'seed' | 'act' | 'map'>,
  old: {
    readonly node: string;
    readonly wave?: number;
    readonly lost?: boolean;
    readonly banked?: { readonly gold?: number };
  },
): { readonly siege: SiegeState; readonly gold: number } | null {
  const act = ctx.content.db.acts[run.act];
  const node = run.map.nodes[old.node];
  if (!act || !node) return null;
  const won = Math.max(0, Math.min(3, Math.floor(old.wave ?? 0))) as SiegeState['fight'];
  const fights = rollSiegeFights(ctx, act, node, createRng(hashSeed(run.seed, 'siege', old.node)));
  // Gold banked under the old rules is paid out, not lost.
  const gold = Math.max(0, Math.floor(old.banked?.gold ?? 0));
  return { siege: { node: node.id, fight: won, fights, ...(old.lost ? { lost: true as const } : {}) }, gold };
}
