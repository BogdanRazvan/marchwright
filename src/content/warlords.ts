import type { WarlordDef } from '../core/config/types';

/**
 * The warlords (spec 0163): a run is led by one of them, picked from three at its start. Each bends one rule in
 * your favour (`boon`) and one against you (`price`). Numbers in a text come from the data: `{path}` the config with
 * the warlord, `{less:path}` and `{more:path}` how far it is from the config without, `{own:path}` the warlord's own entry.
 */
export const warlords: readonly WarlordDef[] = [
  {
    id: 'quartermaster',
    name: 'The Quartermaster',
    line: 'Gold gets spent. Steel gets carried.',
    boon: 'You start with a Common item, and every won battle leaves one.',
    price: 'Won battles pay {less:economy.battleGold} gold less.',
    patch: { run: { startingItemTier: 1 }, economy: { battleItemEvery: 1, battleGold: 3 } },
  },
  {
    id: 'widow',
    name: 'The Widow',
    line: 'She remembers every name, and so does her warband.',
    boon: 'When one of your units or their summons falls, the rest gain {own:triggers.0.steps.0.effects.0.buff.stats.pct.attackDamage}% attack damage until the fight ends. This adds up, at most {own:triggers.0.steps.0.effects.0.buff.maxStacks} times.',
    price:
      'Few dare follow her: {economy.recruit.offerSize} recruits to choose from, {less:economy.recruit.offerSize} fewer than usual.',
    patch: { economy: { recruit: { offerSize: 3 } } },
    triggers: [
      {
        trigger: 'onAllyDeath',
        steps: [
          {
            target: { kind: 'self' },
            effects: [
              {
                type: 'buff',
                buff: {
                  id: 'vengeance',
                  stats: { pct: { attackDamage: 10 } },
                  stacking: 'stack',
                  maxStacks: 3,
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'drillmaster',
    name: 'The Drillmaster',
    line: 'Two who march in step are worth three who do not.',
    boon: '{units.firstMergeCount} copies of a 1★ unit evolve it, {less:units.firstMergeCount} fewer than usual.',
    price:
      'Your board holds {less:run.boardSlots} unit fewer, and your units have {less:run.unitPct}% less health and attack damage.',
    patch: { units: { firstMergeCount: 2 }, run: { boardSlots: -1, unitPct: -7 } },
  },
  {
    id: 'champion',
    name: 'The Champion',
    line: 'A crowd only gets in the way.',
    boon: 'Your units have {run.unitPct}% more health and attack damage.',
    price: 'Your board holds {less:run.boardSlots} unit fewer.',
    patch: { run: { boardSlots: -1, unitPct: 22 } },
  },
  {
    id: 'moneylender',
    name: 'The Moneylender',
    line: 'Coin left alone breeds.',
    boon: 'After each fight on the march you gain 1 gold for every {run.interest.per} you held going in, at most {run.interest.max}.',
    price:
      'A reroll costs {economy.recruit.rerollCost} gold, {more:economy.recruit.rerollCost} more than usual.',
    patch: { run: { interest: { per: 5, max: 3 } }, economy: { recruit: { rerollCost: 2 } } },
  },
  {
    id: 'relic_bearer',
    name: 'The Relic Bearer',
    line: 'He carries one thing, and it is enough.',
    boon: 'You start with a random Unique item.',
    price:
      'Only every {economy.battleItemEvery} won battles leave an item, and each pays {less:economy.battleGold} gold less.',
    patch: { run: { startingItemTier: 3 }, economy: { battleItemEvery: 3, battleGold: 3 } },
  },
  {
    id: 'surgeon',
    name: 'The Surgeon',
    line: 'Win first. Then hold still.',
    boon: 'Each fight you win on the march heals {run.healOnWin} health.',
    price: 'Elites pay {less:economy.eliteGold} gold less.',
    patch: { run: { healOnWin: 2 }, economy: { eliteGold: 3 } },
  },
  {
    id: 'herald',
    name: 'The Herald',
    line: 'One more banner makes it an army.',
    boon: 'Each faction on your board counts {own:traits.plus} more unit than you have, unless that would lose its bonus.',
    price: 'Your units have {less:run.unitPct}% less health and attack damage.',
    traits: { from: 1, plus: 1 },
    patch: { run: { unitPct: -10 } },
  },
];
