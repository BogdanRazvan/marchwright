import type { AscensionDef } from '../core/config/types';

/**
 * The ascensions in order (spec 0162). A run at ascension n plays with the first n of them, so each only
 * states its own twist. Numbers in a text come from the config: `{path}` with the twist, `{was:path}` before it.
 */
export const ascensions: readonly AscensionDef[] = [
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
    name: 'Light Purse',
    text: 'You start with {run.startingGold} gold, not {was:run.startingGold}.',
    patch: { run: { startingGold: 8 } },
  },
  {
    name: 'Early Storm',
    text: 'Overtime starts {battle.overtimeStartSec} seconds into a fight, not {was:battle.overtimeStartSec}.',
    patch: { battle: { overtimeStartSec: 22 } },
  },
  {
    name: 'Restless Bosses',
    text: 'Act bosses gain their next skills at {battle.bossPhasesPct} health, not {was:battle.bossPhasesPct}.',
    patch: { battle: { bossPhasesPct: [80, 50] } },
  },
  {
    name: 'Weary Start',
    text: 'You start with {run.startingHealth} health of {run.health}.',
    patch: { run: { startingHealth: 80 } },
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
    text: 'Act bosses fight with a fourth skill, and gain their next ones at {battle.bossPhasesPct} health.',
    patch: { battle: { bossPhasesPct: [80, 55, 30] } },
  },
];
