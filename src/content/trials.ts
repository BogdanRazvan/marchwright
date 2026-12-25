import type { TrialDef } from '../core/config/types';

/**
 * The trials in order (spec 0162). A run at trial n plays with the first n of them, so each only
 * states its own twist. Numbers in a text come from the config: `{path}` with the twist, `{was:path}` before it.
 * A twist only ever hurts the player: nothing that touches both sides alike (your call, 2026-12-25).
 */
export const trials: readonly TrialDef[] = [
  {
    name: 'Weary Start',
    text: 'You start with {run.startingHealth} health, not {was:run.startingHealth}.',
    patch: { run: { startingHealth: 90 } },
  },
  {
    name: 'Light Purse',
    text: 'You start with {run.startingGold} gold, not {was:run.startingGold}.',
    patch: { run: { startingGold: 8 } },
  },
  {
    name: 'Veteran Elites',
    text: 'Elites have {run.enemyPct.elite}% more health and attack damage.',
    patch: { run: { enemyPct: { elite: 10 } } },
  },
  {
    name: 'Short Rests',
    text: 'Resting heals {rest.heal} health, not {was:rest.heal}.',
    patch: { rest: { heal: 12 } },
  },
  {
    name: 'Costly Ranks',
    text: 'Extra board slots cost {run.extraSlotPrices.0} and then {run.extraSlotPrices.1} gold, not {was:run.extraSlotPrices.0} and {was:run.extraSlotPrices.1}. Inns keep their price.',
    patch: { run: { extraSlotPrices: [7, 11] } },
  },
  {
    name: 'Mighty Bosses',
    text: 'Act bosses and their escorts have {run.enemyPct.boss}% more health and attack damage.',
    patch: { run: { enemyPct: { boss: 10 } } },
  },
  {
    name: 'Thin Spoils',
    text: 'Elites show {economy.eliteItemChoices} items to pick from, not {was:economy.eliteItemChoices}. Every {economy.battleItemEvery} battles won leave an item, not every {was:economy.battleItemEvery}.',
    patch: { economy: { eliteItemChoices: 2, battleItemEvery: 3 } },
  },
  {
    name: 'Bitter Defeats',
    text: 'A lost fight costs {run.loss.perStar} health for each enemy star left standing, not {was:run.loss.perStar}, and up to {run.loss.cap} before an elite’s extra, not {was:run.loss.cap}.',
    patch: { run: { loss: { perStar: 4, cap: 32 } } },
  },
  {
    name: 'Hardened Foes',
    text: 'Every enemy has {run.enemyPct.all}% more health and attack damage, on top of all else.',
    patch: { run: { enemyPct: { all: 5 } } },
  },
  {
    name: 'Full Fury',
    text: 'Act bosses fight with a fourth skill. The next ones join at {battle.bossPhasesPct.0}%, {battle.bossPhasesPct.1}% and {battle.bossPhasesPct.2}% health, not {was:battle.bossPhasesPct.0}% and {was:battle.bossPhasesPct.1}%.',
    patch: { battle: { bossPhasesPct: [75, 50, 25] } },
  },
];
