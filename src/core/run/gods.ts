/**
 * The god factions in a run (spec 0173): when their event comes, what it offers, and what a fight takes from and
 * gives to the units they chose. The two gods of a run are `RunState.gods`.
 */
import type { BattleInput, BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { EventChoice } from '../defs';
import { drawGods, godRule, rollDice } from '../gods';
import type { NodeId, TraitId, UnitUid } from '../ids';
import { createRng, hashSeed } from '../rng';
import { describe, plainSkill } from '../text';
import { type Draft, fail } from './draft';
import { boardUnits } from './roster';
import type { OwnedUnit, PlaceRoll, RunState } from './types';

type State = RunState | Draft;

/** The run's gods. A save from before them draws the same two its seed would have given. */
export const runGods = (ctx: GameCtx, s: State): readonly TraitId[] => s.gods ?? drawGods(ctx, s.seed);

/** Why a god can't choose this unit, or null. */
export function godBlocked(ctx: GameCtx, u: Pick<OwnedUnit, 'def' | 'god'>): string | null {
  if ((ctx.content.db.units[u.def]?.stars ?? 1) < ctx.config.gods.stars)
    return `Only a ${ctx.config.gods.stars}★ unit`;
  if (u.god !== undefined) return `Already chosen by ${ctx.content.db.traits[u.god]?.name ?? u.god}`;
  return null;
}

/** What being chosen costs now: more for each unit chosen before. */
export function godPrice(ctx: GameCtx, s: State): number {
  const prices = ctx.config.gods.prices;
  return prices[Math.min(s.godsPaid ?? 0, prices.length - 1)] ?? 0;
}

/**
 * Whether the event at `node` is the gods': from their first act on, with a 3★ unit none has chosen and the gold
 * for it. Sure the first time in an act, then by chance. Rolled from the seed and the place, so no stream shifts.
 */
export function godsWatch(ctx: GameCtx, s: State, node: NodeId): boolean {
  const cfg = ctx.config.gods;
  if (s.act + 1 < cfg.fromAct || runGods(ctx, s).length === 0) return false;
  if (!s.units.some((u) => godBlocked(ctx, u) === null)) return false;
  // An altar you can't pay at would only cost you the event that was there.
  if (s.gold < godPrice(ctx, s)) return false;
  return s.godsMet !== s.act || createRng(hashSeed(s.seed, 'godsReturn', node)).chance(cfg.returnChance);
}

/** One card a god: its mark on a 3★ unit you pick, for the price on arrival. */
export function godChoices(ctx: GameCtx, s: State, r: Extract<PlaceRoll, { kind: 'gods' }>): EventChoice[] {
  return r.gods.flatMap((god) => {
    const t = ctx.content.db.traits[god];
    if (!t) return [];
    // What it does with one more chosen unit than you have now.
    const th = t.thresholds[Math.min(countOf(s.units, god), t.thresholds.length - 1)];
    const does = th
      ? plainSkill(describe(th.description, th, 'triggers', { level: 1, ailments: ctx.config.ailments }))
      : '';
    return {
      label: `${t.name}: ${does}`,
      result: `The gold is gone from the altar. ${t.name.replace(/,.*/, '')} has made a choice.`,
      pay: r.price,
      pick: 'godless' as const,
      outcomes: [{ kind: 'blessGod' as const, god }],
    };
  });
}

export function chooseFor(ctx: GameCtx, s: Draft, uid: UnitUid, god: TraitId): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  const why = godBlocked(ctx, u);
  if (why) fail(why);
  u.god = god;
  s.godsPaid = (s.godsPaid ?? 0) + 1;
}

const countOf = (units: readonly Pick<OwnedUnit, 'god'>[], god: TraitId): number =>
  units.filter((u) => u.god === god).length;

/** The gold these units' gods take for one fight, if you have it (Aurex). */
export function godsFee(ctx: GameCtx, units: readonly Pick<OwnedUnit, 'god'>[]): number {
  return units.reduce((n, u) => {
    const rule = u.god === undefined ? null : godRule(ctx.content, u.god, countOf(units, u.god));
    return n + (rule?.kind === 'paid' ? rule.gold : 0);
  }, 0);
}

/**
 * The gods of the units about to fight, in their order: Aurex is paid for each of his while the gold lasts, and
 * one he was not paid for fights without him.
 */
export function payGods(ctx: GameCtx, s: Draft, units: readonly OwnedUnit[]): Pick<BattleUnitSetup, 'god'>[] {
  return units.map((u) => {
    if (u.god === undefined) return {};
    const rule = godRule(ctx.content, u.god, countOf(units, u.god));
    if (rule?.kind === 'paid') {
      if (s.gold < rule.gold) return {};
      s.gold -= rule.gold;
    }
    return { god: u.god };
  });
}

/** Pip's dice at this place, or null when none of his is on the board. */
export interface DiceView {
  /** The faces that count: rolled, or picked. */
  readonly faces: readonly number[];
  /** How many faces the player may pick; 0 when they are rolled. */
  readonly choose: number;
}

export function diceAt(ctx: GameCtx, s: State, node: NodeId): DiceView | null {
  const board: readonly Pick<OwnedUnit, 'god'>[] = boardUnits(s);
  for (const u of board) {
    const rule = u.god === undefined ? null : godRule(ctx.content, u.god, countOf(board, u.god));
    if (rule?.kind !== 'dice') continue;
    const rolled = rollDice(ctx, s.seed, node).slice(0, rule.rolls);
    if (!rule.choose) return { faces: rolled, choose: 0 };
    return { faces: s.dice?.node === node ? s.dice.faces : rolled, choose: rule.rolls };
  }
  return null;
}

/** The dice as the fight's input takes them. */
export function fightDice(ctx: GameCtx, s: State, node: NodeId): Pick<BattleInput, 'dice'> {
  const d = diceAt(ctx, s, node);
  return d ? { dice: [...d.faces] } : {};
}

export function pickDice(ctx: GameCtx, s: Draft, node: NodeId, faces: readonly number[]): void {
  const d = diceAt(ctx, s, node);
  if (!d?.choose) fail('The dice are not yours to pick');
  if (faces.length !== d.choose || new Set(faces).size !== faces.length) fail(`Pick ${d.choose} blessings`);
  if (faces.some((f) => !ctx.config.gods.dice[f])) fail('No such blessing');
  s.dice = { node, faces: [...faces] };
}
