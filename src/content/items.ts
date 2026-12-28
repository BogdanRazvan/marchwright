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
  // Spec 0161: the two stats no component gave.
  hawk_lens: component('hawk_lens', 'Hawk Lens', { flat: { critChance: 0.15 } }, 'A plain component.'),
  ward_charm: component('ward_charm', 'Ward Charm', { flat: { magicResist: 20 } }, 'A plain component.'),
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
            effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 22 } } }],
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
      stats: { flat: { damageReductionFlat: 12 } },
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
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 12 } }, durationSec: 8 }],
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
      stats: { flat: { dodgeChance: 0.13 } },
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
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 9 } }, durationSec: 4 }],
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
            effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 1.4 } } }],
          },
        ],
      },
    ],
  }),
  combined(
    'second_wind',
    'Second Wind',
    ['heartstone', 'quickfeather'],
    'The first time below {0.hpThreshold%} HP: heals {0.0.0} and gains {0.0.1.buff.stats.pct.attackSpeed}% attack speed for [time:{0.0.1}s].',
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
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 18 } } },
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
              effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 35 } } }],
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
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'revive', hpPct: 10 }] }],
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
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'eventDamage', value: 24 } } },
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
    { stats: { pct: { manaGainMult: 25 } } },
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
              effects: [{ type: 'ailment', element: 'frost', dps: { flat: 0 }, stacks: 5 }],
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
            effects: [{ type: 'gainMana', amount: { pct: { of: 'selfMaxMana', value: 24 } } }],
          },
        ],
      },
    ],
  }),
  // ---------------------------------------------------------------- spec 0161: Hawk Lens and Ward Charm
  combined(
    'headsmans_axe',
    "Headsman's Axe",
    ['whetstone', 'hawk_lens'],
    'Attacks deal an extra {0.0.0}, and kill any enemy under {0.0.0.executeBelowPct}% health. Bosses are not killed this way.',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 14 } },
                  executeBelowPct: 12,
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'sentinels_visor',
    "Sentinel's Visor",
    ['iron_plate', 'hawk_lens'],
    'When combat begins, blocks the next {0.0.0} basic attacks on the bearer.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 3 }] }],
        },
      ],
    },
  ),
  combined(
    'hunters_trophy',
    "Hunter's Trophy",
    ['heartstone', 'hawk_lens'],
    'Each kill heals {0.0.0} and adds {0.0.1.buff.stats.pct.attackDamage}% attack damage for the battle, up to {0.0.1.buff.maxStacks} times.',
    {
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 12 } } },
                {
                  type: 'buff',
                  buff: {
                    id: 'hunters_trophy',
                    stacking: 'stack',
                    maxStacks: 4,
                    stats: { pct: { attackDamage: 10 } },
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
    'falcon_anklet',
    'Falcon Anklet',
    ['quickfeather', 'hawk_lens'],
    'Each attack in a row on the same enemy is {stats.flat.rampAttackSpeed}% faster than the last, up to {stats.flat.rampCap}%.',
    { stats: { flat: { rampAttackSpeed: 8, rampCap: 64 } } },
  ),
  combined(
    'seers_prism',
    "Seer's Prism",
    ['focus_shard', 'hawk_lens'],
    'Enemies hit by its skill take {0.0.0.buff.stats.flat.damageTakenMult%} more damage from everyone for [time:{0.0.0}s].',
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
                    id: 'seers_prism',
                    durationSec: 5,
                    stacking: 'refresh',
                    stats: { flat: { damageTakenMult: 0.24 } },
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
    'venom_vial',
    'Venom Vial',
    ['mana_vial', 'hawk_lens'],
    'Attacks add [poison:{0.0.0.perSec} of attack damage] for [time:{0.0.0.durationSec}s].',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                { type: 'ailment', element: 'poison', dps: { pct: { of: 'selfAttackDamage', value: 6 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined('eagle_eye', 'Eagle Eye', ['hawk_lens', 'hawk_lens'], 'Critical hits deal far more damage.', {
    stats: { flat: { critDamage: 0.85 } },
  }),
  combined(
    'spellbreaker',
    'Spellbreaker',
    ['whetstone', 'ward_charm'],
    'Attacks take {0.0.0.amount} mana from the enemy they hit.',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'drainMana', amount: 5 }] }],
        },
      ],
    },
  ),
  combined(
    'mirror_buckler',
    'Mirror Buckler',
    ['iron_plate', 'ward_charm'],
    'The first enemy skill that would hurt the bearer hits its caster instead.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'mirror', charges: 1 }] }],
        },
      ],
    },
  ),
  combined(
    'mistveil_locket',
    'Mistveil Locket',
    ['heartstone', 'ward_charm'],
    'The first time below {0.hpThreshold%} HP: turns to mist and cannot be hurt for [time:{0.0.0}s], and heals {0.0.1}.',
    {
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.35,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'untouchable', durationSec: 1 },
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 6 } } },
              ],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'dusk_cloak',
    'Dusk Cloak',
    ['quickfeather', 'ward_charm'],
    'When combat begins, enemies cannot target the bearer for [time:{0.0.0}s], or until its first attack lands. It attacks {0.0.1.buff.stats.pct.attackSpeed}% faster for the first [time:{0.0.1}s].',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'stealth', durationSec: 5 },
                {
                  type: 'buff',
                  buff: {
                    id: 'dusk_cloak',
                    durationSec: 6,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: 35 } },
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
    'stillwater_bell',
    'Stillwater Bell',
    ['focus_shard', 'ward_charm'],
    'Whenever it casts, stuns the farthest enemy for [time:{0.0.0}s].',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            { target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'stun', durationSec: 1.8 }] },
          ],
        },
      ],
    },
  ),
  combined(
    'pilgrims_censer',
    "Pilgrim's Censer",
    ['mana_vial', 'ward_charm'],
    'Whenever it casts, allies within {0.0.target.radius} cells gain {0.0.0} mana.',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: false },
              effects: [{ type: 'gainMana', amount: { flat: 10 } }],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'moonstone_mantle',
    'Moonstone Mantle',
    ['ward_charm', 'ward_charm'],
    'Heals back {0.0.0.amount.pct.value}% of the damage it takes from enemy skills.',
    {
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'ability',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 60 } } }],
            },
          ],
        },
      ],
    },
  ),
  combined(
    'witchfinders_seal',
    "Witchfinder's Seal",
    ['ward_charm', 'hawk_lens'],
    'Every [time:{0.intervalSec}s], takes {0.0.0.amount} mana from the enemy with the most, who cannot cast for [time:{0.0.1.durationSec}s].',
    {
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: { kind: 'mostMana', team: 'enemies' },
              effects: [
                { type: 'drainMana', amount: 20 },
                { type: 'silence', durationSec: 1.5 },
              ],
            },
          ],
        },
      ],
    },
  ),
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
    'When combat begins, taunts up to {0.0.target.max} enemies within {0.0.target.radius} cells for [time:{0.0.0.durationSec}s]. Reflects {1.0.0} back at attackers.',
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
    'Every [time:{0.intervalSec}s], freezes the nearest enemy for [time:{0.0.0.durationSec}s] and gives it [frost:{0.0.1.stacks} frost stacks].',
    {
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2.5,
          steps: [
            {
              target: { kind: 'nearest', team: 'enemies' },
              effects: [
                { type: 'stun', durationSec: 1.4 },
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
                { type: 'damage', damageType: 'magic', amount: { pct: { of: 'targetMaxHp', value: 2.6 } } },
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
                center: 'eventTarget',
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

  // Spec 0161.
  forged(
    'piercing_lance',
    'Piercing Lance',
    ['giantslayer', 'hawk_lens'],
    'Attacks deal an extra {0.0.0}, then run through and hit enemies up to {0.1.target.beyond} cells behind the target for {0.1.0}.',
    {
      stats: { flat: { attackDamage: 8 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'targetMaxHp', value: 4 } } },
              ],
            },
            {
              target: { kind: 'line', team: 'enemies', beyond: 3, mainHit: true },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'eventDamage', value: 100 } },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'reapers_cowl',
    "Reaper's Cowl",
    ['headsmans_axe', 'heartstone'],
    'Attacks deal an extra {0.0.0}, and kill any enemy under {0.0.0.executeBelowPct}% health (not bosses). Each kill heals {1.0.0} and strikes the nearest enemy at once.',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 12 } },
                  executeBelowPct: 14,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 15 } } }],
            },
            { target: { kind: 'nearest', team: 'enemies' }, effects: [{ type: 'extraAttack' }] },
          ],
        },
      ],
    },
  ),
  forged(
    'sun_mirror',
    'Sun Mirror',
    ['mirror_buckler', 'ward_charm', 'heartstone'],
    'When combat begins and every [time:{1.intervalSec}s], gains a mirror: the next enemy skill that would hurt the bearer hits its caster instead. Each one sent back heals {2.0.0}.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'mirror', charges: 1 }] }],
        },
        {
          trigger: 'onInterval',
          intervalSec: 9,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'mirror', charges: 1 }] }],
        },
        {
          trigger: 'onReflect',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 8 } } }],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'war_drum',
    'War Drum',
    ['battle_hymn', 'quickfeather'],
    'Whenever it casts, the bearer and allies within {0.0.target.radius} cells attack {0.0.0.buff.stats.pct.attackSpeed}% faster for [time:{0.0.0}s].',
    {
      stats: { flat: { attackDamage: 6 } },
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'war_drum',
                    durationSec: 5,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: 25 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'gravecallers_horn',
    "Gravecaller's Horn",
    ['phoenix_feather', 'iron_plate'],
    'When an enemy dies within {0.within} cells, a Risen Guard rises to fight beside the bearer (max {0.0.0.max} summons at once).',
    {
      triggers: [
        {
          trigger: 'onEnemyDeath',
          within: 2,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'summon', unit: 'risen_guard', count: 1, max: 2 }],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'plague_censer',
    'Plague Censer',
    ['venom_vial', 'mana_vial'],
    'Attacks add [poison:{0.0.0.perSec} of attack damage] for [time:{0.0.0.durationSec}s]. When a poisoned enemy dies, its poison passes to the ally nearest it.',
    {
      stats: { flat: { attackDamage: 8 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'ailment',
                  element: 'poison',
                  dps: { pct: { of: 'selfAttackDamage', value: 7 } },
                  stacks: 2,
                  spreads: true,
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'earthshaker_maul',
    'Earthshaker Maul',
    ['bulwark_plate', 'whetstone'],
    'Every {0.everyN}th attack shakes the ground: the target and enemies next to it take {0.0.0} and are stunned for [time:{0.0.1.durationSec}s].',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 4,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'eventTarget',
                radius: 1,
                team: 'enemies',
                includeCenter: true,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 100 } },
                },
                { type: 'stun', durationSec: 1.2 },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'comet_orb',
    'Comet Orb',
    ['archmages_orb', 'hawk_lens'],
    '[time:{0.0.0}s] after each cast, a comet falls where enemies stand closest together: {0.0.0.effects.0.amount} as magic damage to all within {0.0.0.radius} cell.',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'area', center: 'densest', radius: 0, team: 'enemies' },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'magic',
                      amount: { pct: { of: 'selfAttackDamage', value: 125 } },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'shepherds_crook',
    "Shepherd's Crook",
    ['lifebloom_staff', 'mana_vial'],
    'Every [time:{0.intervalSec}s], heals the most wounded ally for {0.0.0.amount.pct.value}% of its max HP.',
    {
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2,
          steps: [
            {
              target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true, hurtOnly: true },
              effects: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 5 } } }],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'duskfang',
    'Duskfang',
    ['dusk_cloak', 'whetstone', 'whetstone'],
    'When combat begins, enemies cannot target the bearer for [time:{0.0.0}s], or until its first attack lands. Its first attack on each enemy deals an extra {1.0.0}.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 5 }] }],
        },
        {
          trigger: 'onAttackHit',
          perUnitLimit: 1,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 200 } },
                },
              ],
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
    'Every {0.everyN}rd cast calls a storm: {0.0.0} magic damage to every enemy, then freezes them for [time:{0.0.1.durationSec}s].',
    {
      triggers: [
        {
          trigger: 'onCast',
          everyN: 3,
          steps: [
            {
              target: { kind: 'all', team: 'enemies' },
              effects: [magic(330), { type: 'stun', durationSec: 1.5 }],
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
                  buff: { id: 'worldroot', stacking: 'refresh', stats: { flat: { armor: 40 } } },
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
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 32 } }, durationSec: 8 }],
            },
          ],
        },
      ],
    },
  ),
  // Spec 0161.
  forged(
    'kingsfall',
    'Kingsfall',
    ['reapers_cowl', 'giantslayer'],
    'Attacks deal an extra {0.0.0}, and kill any enemy under {0.0.0.executeBelowPct}% health (not bosses). Each kill heals {1.0.0} and makes all allies attack {1.1.0.buff.stats.pct.attackSpeed}% faster for [time:{1.1.0}s].',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'targetMaxHp', value: 3 } },
                  executeBelowPct: 18,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 20 } } }],
            },
            {
              target: { kind: 'all', team: 'allies' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'kingsfall',
                    durationSec: 6,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: 20 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'eclipse_mirror',
    'Eclipse Mirror',
    ['sun_mirror', 'moonstone_mantle'],
    'When combat begins and every [time:{1.intervalSec}s], the bearer and allies next to it gain a mirror: the next enemy skill that would hurt them hits its caster instead. One sent back by the bearer also stuns that caster for [time:{2.0.0}s].',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: true },
              effects: [{ type: 'mirror', charges: 1 }],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: true },
              effects: [{ type: 'mirror', charges: 1 }],
            },
          ],
        },
        {
          trigger: 'onReflect',
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'stun', durationSec: 2 }] }],
        },
      ],
    },
  ),
  forged(
    'hydra_fang',
    'Hydra Fang',
    ['plague_censer', 'twinstrike'],
    'Attacks also bite the {0.0.target.count} enemies nearest the target for {0.0.0}. All three get [poison:{0.0.1.perSec} of attack damage] for [time:{0.0.1.durationSec}s], which passes on when they die.',
    {
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 2 },
              effects: [
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'eventDamage', value: 23 } } },
                {
                  type: 'ailment',
                  element: 'poison',
                  dps: { pct: { of: 'selfAttackDamage', value: 4 } },
                  stacks: 2,
                  spreads: true,
                },
              ],
            },
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'ailment',
                  element: 'poison',
                  dps: { pct: { of: 'selfAttackDamage', value: 4 } },
                  stacks: 2,
                  spreads: true,
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'skyfall_sceptre',
    'Skyfall Sceptre',
    ['comet_orb', 'echo_charm'],
    '[time:{0.0.0}s] after each cast, comets fall on {0.0.target.count} random enemies: {0.0.0.effects.0.amount} as magic damage to all within {0.0.0.radius} cell, stunned for [time:{0.0.0.effects.1.durationSec}s].',
    {
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'random', team: 'enemies', count: 3 },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'magic',
                      amount: { pct: { of: 'selfAttackDamage', value: 65 } },
                    },
                    { type: 'stun', durationSec: 0.5 },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'first_kings_banner',
    "First King's Banner",
    ['war_drum', 'guardians_oath'],
    'When combat begins, every ally gains a shield of {0.0.0.amount.pct.value}% of its max HP. When an ally dies, all others gain {1.0.0.buff.stats.pct.attackDamage}% attack damage and attack speed for the battle, up to {1.0.0.buff.maxStacks} times.',
    {
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'all', team: 'allies' },
              effects: [{ type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 6 } } }],
            },
          ],
        },
        {
          trigger: 'onAllyDeath',
          steps: [
            {
              target: { kind: 'all', team: 'allies' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'first_king',
                    stacking: 'stack',
                    maxStacks: 3,
                    stats: { pct: { attackDamage: 8, attackSpeed: 8 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ),
  forged(
    'everbloom',
    'Everbloom',
    ['shepherds_crook', 'phoenix_feather'],
    'Every [time:{0.intervalSec}s], heals every ally for {0.0.0.amount.pct.value}% of its max HP. The first time the bearer falls below {1.hpThreshold%} HP, the next killing blow on each ally leaves it at 1 health instead.',
    {
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2,
          steps: [
            {
              target: { kind: 'all', team: 'allies' },
              effects: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 3.9 } } }],
            },
          ],
        },
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
          steps: [{ target: { kind: 'all', team: 'allies' }, effects: [{ type: 'deathWard' }] }],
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
    { flat: { maxHp: 20 } },
    'The first time below {0.hpThreshold%} HP: {0.0.0} Cinder Husks rise beside the holder.',
    atHalf({ target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'cinder_husk', count: 2 }] }),
  ),
  relic(
    'gravebinders_ring',
    "Gravebinder's Ring",
    { flat: { armor: 35, maxHp: 560, attackDamage: 20 } },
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
    'Every [time:{0.intervalSec}s], blocks the next [shield:{0.0.0} basic attacks] on the holder.',
    {
      trigger: 'onInterval',
      intervalSec: 6,
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 2, refill: true }] }],
    },
  ),
  relic(
    'duelists_cord',
    "Duelist's Cord",
    { flat: { armor: 30, maxHp: 290, attackDamage: 15 } },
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
    { flat: { magicResist: 30, maxHp: 390, startingMana: 15 } },
    'The first time below {0.hpThreshold%} HP: chains {0.0.target.count} random enemies for [time:{0.0.0}s]. Each takes [dmg:{0.0.0.sharePct}% of the damage] the others take.',
    atHalf({
      target: { kind: 'random', team: 'enemies', count: 3 },
      effects: [{ type: 'soulChain', durationSec: 4, sharePct: 44 }],
    }),
  ),
  relic(
    'broken_oath',
    'Broken Oath',
    { flat: { maxHp: 420, armor: 18 } },
    'At the start of battle, allies next to the holder gain a [shield:shield of {0.0.0.amount.pct.value}% of their max HP].',
    {
      trigger: 'onBattleStart',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'allies', includeCenter: false },
          effects: [{ type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 28 } } }],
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
