import type { ItemDef } from '../core/defs';
import type { EffectStep, TriggeredEffect } from '../core/effects/types';
import { addMods } from '../core/scalar';
import type { StatMods } from '../core/stats';

const component = (id: string, name: string, stats: StatMods, description: string): ItemDef => ({
  id,
  name,
  tier: 1,
  stats,
  description,
  unlocked: true,
});

export const components = {
  whetstone: component('whetstone', 'Whetstone', { flat: { attackDamage: 12 } }, 'A plain component.'),
  iron_plate: component('iron_plate', 'Iron Plate', { flat: { armor: 20 } }, 'A plain component.'),
  heartstone: component('heartstone', 'Heartstone', { flat: { maxHp: 150 } }, 'A plain component.'),
  quickfeather: component('quickfeather', 'Quickfeather', { pct: { attackSpeed: 12 } }, 'A plain component.'),
  // Spec 0103: no ability power. Mana gain brings every skill round sooner, whatever it does.
  focus_shard: component('focus_shard', 'Focus Shard', { pct: { manaGainMult: 15 } }, 'A plain component.'),
  mana_vial: component('mana_vial', 'Mana Vial', { flat: { startingMana: 15 } }, 'A plain component.'),
} satisfies Record<string, ItemDef>;

type ComponentId = keyof typeof components;

/** A combined item: both inputs' stats, plus optional extra stats and its special effect. */
function combined(
  id: string,
  name: string,
  inputs: readonly [ComponentId, ComponentId],
  description: string,
  extra: { stats?: StatMods; triggers?: readonly TriggeredEffect[] } = {},
): ItemDef & { readonly inputs: readonly [ComponentId, ComponentId] } {
  const [a, b] = inputs;
  const stats = addMods(addMods(components[a].stats, components[b].stats), extra.stats ?? {});
  const tier = Math.max(components[a].tier, components[b].tier) + 1;
  return {
    id,
    name,
    tier,
    stats,
    description,
    unlocked: true,
    inputs,
    ...(extra.triggers ? { triggers: extra.triggers } : {}),
  };
}

export const combinedItems = [
  combined(
    'giantslayer',
    'Giantslayer',
    ['whetstone', 'whetstone'],
    'Attacks deal bonus physical damage equal to {0.0.0}.',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'targetMaxHp', value: 3 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'thorn_gauntlet',
    'Thorn Gauntlet',
    ['whetstone', 'iron_plate'],
    'Reflects {0.0.0} back at attackers.',
    {
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'damage', damageType: 'true', amount: { pct: { of: 'eventDamage', value: 30 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined('bloodfang', 'Bloodfang', ['whetstone', 'heartstone'], 'Attacks heal for {0.0.0}.', {
    triggers: [
      {
        trigger: 'onAttackHit',
        steps: [
          {
            target: { kind: 'self' },
            effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 25 } } }],
          },
        ],
      },
    ],
  }),
  combined(
    'twinstrike',
    'Twinstrike',
    ['whetstone', 'quickfeather'],
    'Every {0.everyN}rd attack hits twice.',
    {
      triggers: [
        {
          trigger: 'onAttack',
          everyN: 3,
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
        },
      ],
    },
  ),
  combined(
    'spellblade',
    'Spellblade',
    ['whetstone', 'focus_shard'],
    'After casting, the next {0.0.0.buff.charges} attacks deal {0.0.0.buff.triggers.0.steps.0.effects.0} bonus magic damage.',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'spellblade',
                    charges: 3,
                    stacking: 'refresh',
                    triggers: [
                      {
                        trigger: 'onAttackHit',
                        consumesCharge: true,
                        steps: [
                          {
                            target: { kind: 'eventTarget' },
                            effects: [
                              {
                                type: 'damage',
                                damageType: 'magic',
                                amount: { pct: { of: 'selfAttackDamage', value: 70 } },
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined('battle_hymn', 'Battle Hymn', ['whetstone', 'mana_vial'], 'Attacks grant {0.0.0} extra mana.', {
    triggers: [
      {
        trigger: 'onAttackHit',
        steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 6 } }] }],
      },
    ],
  }),
  combined(
    'bulwark_plate',
    'Bulwark Plate',
    ['iron_plate', 'iron_plate'],
    'Every hit taken is reduced by a flat amount.',
    {
      stats: { flat: { damageReductionFlat: 14 } },
    },
  ),
  combined(
    'guardians_oath',
    "Guardian's Oath",
    ['iron_plate', 'heartstone'],
    'Starts battle with a shield of {0.0.0}. Adjacent allies get one of {0.1.0}, counted from the bearer.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 17 } }, durationSec: 8 }],
            },
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: false },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 9 } }, durationSec: 8 }],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'riposte_buckler',
    'Riposte Buckler',
    ['iron_plate', 'quickfeather'],
    'Chance to dodge attacks; dodging counterattacks.',
    {
      stats: { flat: { dodgeChance: 0.2 } },
      triggers: [
        {
          trigger: 'onDodge',
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'extraAttack' }] }],
        },
      ],
    },
  ),
  combined(
    'runed_aegis',
    'Runed Aegis',
    ['iron_plate', 'focus_shard'],
    'Gains a shield of {0.0.0} whenever it casts.',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 11 } }, durationSec: 4 }],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'wardens_sigil',
    "Warden's Sigil",
    ['iron_plate', 'mana_vial'],
    'Gains much more mana from damage taken.',
    {
      stats: { flat: { manaFromDamageMult: 1 } },
    },
  ),
  combined('titan_heart', 'Titan Heart', ['heartstone', 'heartstone'], 'Regenerates {0.0.0} every second.', {
    triggers: [
      {
        trigger: 'onInterval',
        intervalSec: 1,
        steps: [
          {
            target: { kind: 'self' },
            effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 1.7 } } }],
          },
        ],
      },
    ],
  }),
  combined(
    'second_wind',
    'Second Wind',
    ['heartstone', 'quickfeather'],
    'The first time below {0.hpThreshold%} HP: heals {0.0.0} and gains {0.0.1.buff.stats.pct.attackSpeed}% attack speed for {0.0.1}s.',
    {
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.4,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 22 } } },
                {
                  type: 'buff',
                  buff: {
                    id: 'second_wind',
                    durationSec: 5,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: 40 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'lifebloom_staff',
    'Lifebloom Staff',
    ['heartstone', 'focus_shard'],
    'Ability damage heals the most wounded ally for {0.0.0}.',
    {
      triggers: [
        {
          trigger: 'onAbilityHit',
          steps: [
            {
              target: { kind: 'lowest', team: 'allies', by: 'hpPct' },
              effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 30 } } }],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'phoenix_feather',
    'Phoenix Feather',
    ['heartstone', 'mana_vial'],
    'Revives once per battle at {0.0.0} health.',
    {
      triggers: [
        {
          trigger: 'onDeath',
          oncePerBattle: true,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'revive', hpPct: 25 }] }],
        },
      ],
    },
  ),
  combined(
    'stormfeather',
    'Stormfeather',
    ['quickfeather', 'quickfeather'],
    '+1 range for ranged units. Attacks chain to a nearby enemy for {0.0.0}.',
    {
      stats: { flat: { range: 1 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 },
              effects: [
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'eventDamage', value: 35 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined('echo_charm', 'Echo Charm', ['quickfeather', 'focus_shard'], 'Chance to cast its ability twice.', {
    stats: { flat: { doubleCastChance: 0.25 } },
  }),
  combined('hasty_chalice', 'Hasty Chalice', ['quickfeather', 'mana_vial'], 'Starts battle at full mana.', {
    triggers: [
      {
        trigger: 'onBattleStart',
        steps: [
          {
            target: { kind: 'self' },
            effects: [{ type: 'gainMana', amount: { pct: { of: 'selfMaxMana', value: 100 } } }],
          },
        ],
      },
    ],
  }),
  combined(
    'archmages_orb',
    "Archmage's Orb",
    ['focus_shard', 'focus_shard'],
    'Much more mana from every source: its skill comes round far sooner.',
    { stats: { pct: { manaGainMult: 20 } } },
  ),
  combined(
    'frost_sigil',
    'Frost Sigil',
    ['focus_shard', 'mana_vial'],
    'Ability hits add [frost:{0.0.0.stacks} frost stacks], each slowing attacks {ailment.frost.perStack.attackSpeed}%.',
    {
      triggers: [
        {
          trigger: 'onAbilityHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'frost', dps: { flat: 0 }, stacks: 4 }],
            },
          ],
        },
      ],
    },
  ),
  combined('wellspring', 'Wellspring', ['mana_vial', 'mana_vial'], 'Refunds {0.0.0} after casting.', {
    triggers: [
      {
        trigger: 'onCast',
        steps: [
          {
            target: { kind: 'self' },
            effects: [{ type: 'gainMana', amount: { pct: { of: 'selfMaxMana', value: 30 } } }],
          },
        ],
      },
    ],
  }),
];

/** Every item so far by id, for the higher tiers' inputs. */
const built: Record<string, ItemDef> = Object.fromEntries(
  [...Object.values(components), ...combinedItems].map((it) => [it.id, it]),
);

/**
 * A tier 3 or 4 item (spec 0102): two or three inputs of any tier, Dota-like. Its stats are all its
 * inputs' stats plus `extra.stats`; its tier is one above its highest input. Its effect is its own.
 */
function forged(
  id: string,
  name: string,
  inputs: readonly string[],
  description: string,
  extra: { stats?: StatMods; triggers: readonly TriggeredEffect[] },
): ItemDef & { readonly inputs: readonly string[] } {
  const parts = inputs.map((i) => {
    const it = built[i];
    if (!it) throw new Error(`forged ${id}: unknown input ${i}`);
    return it;
  });
  const stats = parts.reduce<StatMods>((acc, it) => addMods(acc, it.stats), extra.stats ?? {});
  const it = {
    id,
    name,
    tier: Math.max(...parts.map((x) => x.tier)) + 1,
    stats,
    description,
    unlocked: true,
    inputs,
    triggers: extra.triggers,
  };
  built[id] = it;
  return it;
}

const magic = (flat: number) => ({ type: 'damage', damageType: 'magic', amount: { flat } }) as const;

export const forgedItems = [
  // ---------------------------------------------------------------- tier 3, Unique
  forged(
    'stormcaller_pike',
    'Stormcaller Pike',
    ['twinstrike', 'mana_vial'],
    'Attacks arc lightning to the {0.0.target.count} enemies nearest the target: {0.0.0} as magic damage each.',
    {
      stats: { flat: { attackDamage: 8 }, pct: { attackSpeed: 6 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 2 },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 45 } },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'briar_bastion',
    'Briar Bastion',
    ['thorn_gauntlet', 'iron_plate', 'heartstone'],
    'When combat begins, taunts up to {0.0.target.max} enemies within {0.0.target.radius} cells for {0.0.0.durationSec}s. Reflects {1.0.0} back at attackers.',
    {
      stats: { flat: { maxHp: 50 } },
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 3, team: 'enemies', max: 3 },
              effects: [{ type: 'taunt', durationSec: 2 }],
            },
          ],
        },
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'damage', damageType: 'true', amount: { pct: { of: 'eventDamage', value: 40 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'rimelight_lantern',
    'Rimelight Lantern',
    ['frost_sigil', 'focus_shard'],
    'Every {0.intervalSec}s, freezes the nearest enemy for {0.0.0.durationSec}s and gives it [frost:{0.0.1.stacks} frost stacks].',
    {
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2.5,
          steps: [
            {
              target: { kind: 'nearest', team: 'enemies' },
              effects: [
                { type: 'stun', durationSec: 1.2 },
                { type: 'ailment', element: 'frost', dps: { flat: 0 }, stacks: 2 },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'ember_heart',
    'Ember Heart',
    ['titan_heart', 'focus_shard'],
    'Every second, burns adjacent enemies for {0.0.0} magic damage.',
    {
      stats: { flat: { maxHp: 20 } },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [
                { type: 'damage', damageType: 'magic', amount: { pct: { of: 'targetMaxHp', value: 3 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'sanguine_scythe',
    'Sanguine Scythe',
    ['bloodfang', 'whetstone', 'quickfeather'],
    'Attacks also sweep the enemies next to the target for {0.0.0}, and heal for {0.1.0}.',
    {
      stats: { flat: { attackDamage: 6 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'currentTarget',
                radius: 1,
                team: 'enemies',
                includeCenter: false,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'eventDamage', value: 50 } },
                },
              ],
            },
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 25 } } }],
            },
          ],
        },
      ],
    },
  ),

  // ---------------------------------------------------------------- tier 4, Legendary
  forged(
    'phoenix_plume',
    'Phoenix Plume',
    ['ember_heart', 'second_wind'],
    'Revives once per battle at {0.0.0} health in a burst of flame: {0.1.0} magic damage to adjacent enemies.',
    {
      stats: { pct: { attackSpeed: 8 } },
      triggers: [
        {
          trigger: 'onDeath',
          oncePerBattle: true,
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'revive', hpPct: 45 }] },
            { target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' }, effects: [magic(150)] },
          ],
        },
      ],
    },
  ),
  forged(
    'tempest_crown',
    'Tempest Crown',
    ['stormcaller_pike', 'rimelight_lantern'],
    'Every {0.everyN}rd cast calls a storm: {0.0.0} magic damage to every enemy, then freezes them for {0.0.1.durationSec}s.',
    {
      triggers: [
        {
          trigger: 'onCast',
          everyN: 3,
          steps: [
            {
              target: { kind: 'all', team: 'enemies' },
              effects: [magic(160), { type: 'stun', durationSec: 1.5 }],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'worldroot_aegis',
    'Worldroot Aegis',
    ['briar_bastion', 'runed_aegis', 'heartstone'],
    'Adjacent allies gain {0.0.0.buff.stats.flat.armor} armour for the battle. The first time below {1.hpThreshold%} HP, roots grow a shield of {1.0.0}.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: false },
              effects: [
                {
                  type: 'buff',
                  buff: { id: 'worldroot', stacking: 'refresh', stats: { flat: { armor: 30 } } },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 25 } }, durationSec: 8 }],
            },
          ],
        },
      ],
    },
  ),
];

/** What a boss drops (spec 0153): worth a tier 3 item, in no recipe and never rolled. */
const relic = (
  id: string,
  name: string,
  stats: StatMods,
  description: string,
  trigger: TriggeredEffect,
): ItemDef => ({ id, name, tier: 3, relic: true, stats, description, unlocked: true, triggers: [trigger] });

/** The first fall under half health, once a battle. */
const atHalf = (...steps: EffectStep[]): TriggeredEffect => ({
  trigger: 'onLowHealth',
  hpThreshold: 0.5,
  oncePerBattle: true,
  steps,
});

export const relics = [
  relic(
    'cinder_standard',
    'Cinder Standard',
    { flat: { maxHp: 100 } },
    'The first time below {0.hpThreshold%} HP: {0.0.0} Cinder Husks rise beside the holder.',
    atHalf({ target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'cinder_husk', count: 2 }] }),
  ),
  relic(
    'gravebinders_ring',
    "Gravebinder's Ring",
    { flat: { armor: 30, maxHp: 350, attackDamage: 15 } },
    'The first time below {0.hpThreshold%} HP: drags the farthest enemy next to the holder and [stun:roots it for {0.0.1}s].',
    atHalf({
      target: { kind: 'farthest', team: 'enemies' },
      effects: [
        { type: 'pull', cells: 99, over: true },
        { type: 'root', durationSec: 2 },
      ],
    }),
  ),
  relic(
    'masterless_edge',
    'Masterless Edge',
    { flat: { attackDamage: 35, attackSpeed: 0.15 } },
    'Every {0.intervalSec}s, blocks the next [shield:{0.0.0} basic attacks] on the holder.',
    {
      trigger: 'onInterval',
      intervalSec: 6,
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 2, refill: true }] }],
    },
  ),
  relic(
    'duelists_cord',
    "Duelist's Cord",
    { flat: { armor: 30, maxHp: 250, attackDamage: 15 } },
    'The first time below {0.hpThreshold%} HP: gains a [shield:shield of {0.0.0}] and duels the enemy with the most stars. For [time:{0.1.0}s] the two can only attack each other.',
    atHalf(
      {
        target: { kind: 'self' },
        effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 20 } } }],
      },
      {
        target: { kind: 'mostStars', team: 'enemies', duellable: true },
        effects: [{ type: 'duel', durationSec: 3 }],
      },
    ),
  ),
  relic(
    'empresss_locket',
    "Empress's Locket",
    { flat: { magicResist: 30, maxHp: 300, startingMana: 15 } },
    'The first time below {0.hpThreshold%} HP: chains {0.0.target.count} random enemies for [time:{0.0.0}s]. Each takes [dmg:{0.0.0.sharePct}% of the damage] the others take.',
    atHalf({
      target: { kind: 'random', team: 'enemies', count: 3 },
      effects: [{ type: 'soulChain', durationSec: 4, sharePct: 40 }],
    }),
  ),
  relic(
    'broken_oath',
    'Broken Oath',
    { flat: { maxHp: 420, armor: 18 } },
    'At the start of battle, allies next to the holder gain a [shield:shield of {0.0.0.amount.pct.value}% of their max health].',
    {
      trigger: 'onBattleStart',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: false },
          effects: [{ type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 20 } } }],
        },
      ],
    },
  ),
];

export const items: Record<string, ItemDef> = Object.fromEntries(
  [...Object.values(components), ...combinedItems, ...forgedItems, ...relics].map((it) => {
    const { inputs: _inputs, ...def } = it as ItemDef & { inputs?: unknown };
    return [it.id, def];
  }),
);
