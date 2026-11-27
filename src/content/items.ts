import type { ItemDef } from '../core/defs';
import type { TriggeredEffect } from '../core/effects/types';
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
  focus_shard: component('focus_shard', 'Focus Shard', { flat: { abilityPower: 15 } }, 'A plain component.'),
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
    'Starts battle with a {0.0.0} shield; adjacent allies get {0.1.0}.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { flat: 320 }, durationSec: 8 }],
            },
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: false },
              effects: [{ type: 'shield', amount: { flat: 160 }, durationSec: 8 }],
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
    'Gains a {0.0.0} shield whenever it casts.',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { flat: 220 }, durationSec: 4 }],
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
            effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 2.5 } } }],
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
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 30 } } },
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
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'revive', hpPct: 40 }] }],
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
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'eventDamage', value: 50 } } },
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
  combined('archmages_orb', "Archmage's Orb", ['focus_shard', 'focus_shard'], 'Large extra ability power.', {
    stats: { flat: { abilityPower: 40 } },
  }),
  combined(
    'frost_sigil',
    'Frost Sigil',
    ['focus_shard', 'mana_vial'],
    'Ability damage chills targets: {0.0.0.buff.stats.pct.attackSpeed}% attack speed for {0.0.0}s.',
    {
      triggers: [
        {
          trigger: 'onAbilityHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'chill',
                    durationSec: 3,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: -30 } },
                  },
                },
              ],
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

export const items: Record<string, ItemDef> = Object.fromEntries(
  [...Object.values(components), ...combinedItems].map((it) => {
    const { inputs: _inputs, ...def } = it as ItemDef & { inputs?: unknown };
    return [it.id, def];
  }),
);
