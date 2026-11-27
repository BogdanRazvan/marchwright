import type { AbilityDef, UnitRole } from '../core/defs';
import type { EffectStep } from '../core/effects/types';
import type { BaseStats } from '../core/stats';
import { bleed, fire, frost, hit, lv, lvSoft, poison } from './elements';

/**
 * Every common, faction by faction. Commons are the only units ever offered; three identical ones
 * evolve into a rare of the same faction and role (see evolutions.ts). Ability numbers are per
 * level [common, rare, unique, legendary], so evolved units reuse their common's ability.
 */

export const FACTIONS = ['templars', 'mages', 'ninjas', 'robots', 'rangers'] as const;
export type Faction = (typeof FACTIONS)[number];

export interface CommonSpec {
  readonly id: string;
  readonly name: string;
  readonly faction: Faction;
  readonly role: Exclude<UnitRole, 'turret'>;
  readonly cost: 1 | 2 | 3;
  /** On top of the role baseline. Evolved units keep these. */
  readonly stats?: Partial<BaseStats>;
  readonly ability: AbilityDef;
}

const ab = (id: string, name: string, description: string, steps: EffectStep[]): AbilityDef => ({
  id,
  name,
  description,
  steps,
});

const self = { kind: 'self' } as const;
const target = { kind: 'currentTarget' } as const;
const farthest = { kind: 'farthest', team: 'enemies' } as const;
const previous = { kind: 'previous' } as const;
const adjacent = { kind: 'area', center: 'self', radius: 1, team: 'enemies' } as const;
const aroundTarget = { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' } as const;

const templars: CommonSpec[] = [
  {
    id: 'templar_squire',
    name: 'Squire',
    faction: 'templars',
    role: 'tank',
    cost: 1,
    ability: ab(
      'oath_shield',
      'Oath Shield',
      'Shields itself for {0.0} and taunts adjacent enemies for {1.0}s.',
      [
        { target: self, effects: [{ type: 'shield', amount: { flat: lv(240), ap: true }, durationSec: 5 }] },
        { target: adjacent, effects: [{ type: 'taunt', durationSec: lvSoft(2.5) }] },
      ],
    ),
  },
  {
    id: 'templar_arbalist',
    name: 'Arbalist',
    faction: 'templars',
    role: 'marksman',
    cost: 1,
    stats: { armorPen: 0.5, armor: 20 },
    ability: ab(
      'piercing_bolt',
      'Piercing Bolt',
      'Looses a heavy bolt at its target for {0.0} physical damage.',
      [{ target, effects: [hit('physical', lv(260))] }],
    ),
  },
  {
    id: 'templar_crusader',
    name: 'Crusader',
    faction: 'templars',
    role: 'fighter',
    cost: 2,
    stats: { armor: 35, magicResist: 20 },
    ability: ab('judgement', 'Judgement', 'Smites its target for {0.0} damage and stuns it for {0.1}s.', [
      { target, effects: [hit('physical', lv(220)), { type: 'stun', durationSec: lvSoft(1.25) }] },
    ]),
  },
  {
    id: 'templar_high',
    name: 'High Templar',
    faction: 'templars',
    role: 'tank',
    cost: 3,
    stats: { magicResist: 30 },
    ability: ab(
      'consecrate',
      'Consecrate',
      'Shields itself and allies within {0.target.radius} cells for {0.0}, then sears adjacent enemies for {1.0} true damage.',
      [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'allies' },
          effects: [{ type: 'shield', amount: { flat: lv(170), ap: true }, durationSec: 4 }],
        },
        { target: adjacent, effects: [hit('true', lv(140))] },
      ],
    ),
  },
];

const mages: CommonSpec[] = [
  {
    id: 'mage_apprentice',
    name: 'Apprentice',
    faction: 'mages',
    role: 'caster',
    cost: 1,
    ability: ab('arcane_bolt', 'Arcane Bolt', 'Hurls an arcane bolt at its target for {0.0} true damage.', [
      { target, effects: [hit('true', lv(170))] },
    ]),
  },
  {
    id: 'mage_spellguard',
    name: 'Spellguard',
    faction: 'mages',
    role: 'tank',
    cost: 1,
    stats: { magicResist: 30 },
    ability: ab(
      'arcane_barrier',
      'Arcane Barrier',
      'Shields itself for {0.0}, then pulses for {1.0} damage to adjacent enemies.',
      [
        { target: self, effects: [{ type: 'shield', amount: { flat: lv(220), ap: true }, durationSec: 4 }] },
        { target: adjacent, effects: [hit('magic', lv(110))] },
      ],
    ),
  },
  {
    id: 'mage_pyromancer',
    name: 'Pyromancer',
    faction: 'mages',
    role: 'caster',
    cost: 2,
    stats: { magicPen: 0.25 },
    ability: ab(
      'fireball',
      'Fireball',
      'Throws a fireball at its target for {0.0} damage. It burns for {0.1} per second for {0.1.durationSec}s.',
      [{ target, effects: [hit('magic', lv(230)), fire(lv(40))] }],
    ),
  },
  {
    id: 'mage_enchanter',
    name: 'Enchanter',
    faction: 'mages',
    role: 'caster',
    cost: 2,
    ability: ab(
      'empower',
      'Empower',
      'Grants all allies {0.0.buff.stats.flat.abilityPower}% ability power and {0.0.buff.stats.flat.magicPen%} magic penetration for {0.0}s.',
      [
        {
          target: { kind: 'all', team: 'allies' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'empowered',
                durationSec: lvSoft(6),
                stacking: 'refresh',
                stats: { flat: { abilityPower: 30, magicPen: 0.2 } },
              },
            },
          ],
        },
      ],
    ),
  },
  {
    id: 'mage_frostweaver',
    name: 'Frostweaver',
    faction: 'mages',
    role: 'caster',
    cost: 2,
    ability: ab(
      'frost_nova',
      'Frost Nova',
      'Freezes its target and adjacent enemies for {0.0} damage, then {0.1} per second while frost slows them.',
      [{ target: aroundTarget, effects: [hit('magic', lv(150)), frost(lv(20))] }],
    ),
  },
  {
    id: 'mage_archmage',
    name: 'Archmage',
    faction: 'mages',
    role: 'caster',
    cost: 3,
    stats: { magicPen: 0.4 },
    ability: ab(
      'arcane_storm',
      'Arcane Storm',
      'Calls down arcane fire on {0.target.count} random enemies for {0.0} true damage each.',
      [{ target: { kind: 'random', team: 'enemies', count: [3, 3, 4, 5] }, effects: [hit('true', lv(170))] }],
    ),
  },
];

const ninjas: CommonSpec[] = [
  {
    id: 'ninja_initiate',
    name: 'Shadow Initiate',
    faction: 'ninjas',
    role: 'fighter',
    cost: 1,
    stats: { dodgeChance: 0.1 },
    ability: ab(
      'shadow_step',
      'Shadow Step',
      'Vanishes and reappears beside the farthest enemy, striking it for {1.0} damage.',
      [
        { target: farthest, effects: [{ type: 'dash' }] },
        { target: previous, effects: [hit('physical', lv(190))] },
      ],
    ),
  },
  {
    id: 'ninja_shuriken',
    name: 'Shuriken Adept',
    faction: 'ninjas',
    role: 'marksman',
    cost: 1,
    stats: { range: 3 },
    ability: ab(
      'shuriken_fan',
      'Shuriken Fan',
      'Throws shuriken at {0.target.count} random enemies for {0.0} damage. Each bleeds {0.1} per cell it moves.',
      [
        {
          target: { kind: 'random', team: 'enemies', count: 3 },
          effects: [hit('physical', lv(110)), bleed(lv(30))],
        },
      ],
    ),
  },
  {
    id: 'ninja_smoke',
    name: 'Smoke Ninja',
    faction: 'ninjas',
    role: 'fighter',
    cost: 1,
    stats: { dodgeChance: 0.15 },
    ability: ab(
      'smoke_bomb',
      'Smoke Bomb',
      'Drops a smoke bomb: unseen for {0.0}s, it cuts adjacent enemies for {1.0} damage.',
      [
        { target: self, effects: [{ type: 'stealth', durationSec: lvSoft(2.5) }] },
        { target: adjacent, effects: [hit('physical', lv(130))] },
      ],
    ),
  },
  {
    id: 'ninja_kunoichi',
    name: 'Kunoichi',
    faction: 'ninjas',
    role: 'fighter',
    cost: 2,
    ability: ab(
      'backstab',
      'Backstab',
      'Darts to the weakest enemy and stabs it for {1.0} damage. It bleeds {1.1} per cell it moves.',
      [
        { target: { kind: 'lowest', team: 'enemies', by: 'hp' }, effects: [{ type: 'dash' }] },
        { target: previous, effects: [hit('physical', lv(250)), bleed(lv(35))] },
      ],
    ),
  },
  {
    id: 'ninja_bladedancer',
    name: 'Blade Dancer',
    faction: 'ninjas',
    role: 'fighter',
    cost: 2,
    ability: ab(
      'blade_dance',
      'Blade Dance',
      'Spins through adjacent enemies for {0.0} damage, leaving them bleeding {0.1} per cell, and attacks {1.0.buff.stats.pct.attackSpeed}% faster for {1.0}s.',
      [
        { target: adjacent, effects: [hit('physical', lv(150)), bleed(lv(30))] },
        {
          target: self,
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'dancing',
                durationSec: 3,
                stacking: 'refresh',
                stats: { pct: { attackSpeed: 40 } },
              },
            },
          ],
        },
      ],
    ),
  },
  {
    id: 'ninja_mistwalker',
    name: 'Mist Walker',
    faction: 'ninjas',
    role: 'fighter',
    cost: 2,
    stats: { dodgeChance: 0.25 },
    ability: ab('mist_veil', 'Mist Veil', 'Fades into mist for {0.0}s and heals {0.1}.', [
      {
        target: self,
        effects: [
          { type: 'stealth', durationSec: lvSoft(2) },
          { type: 'heal', amount: { flat: lv(200), ap: true } },
        ],
      },
    ]),
  },
  {
    id: 'ninja_master',
    name: 'Shadow Master',
    faction: 'ninjas',
    role: 'fighter',
    cost: 3,
    stats: { dodgeChance: 0.1 },
    ability: ab(
      'thousand_cuts',
      'Thousand Cuts',
      'Strikes its target for {0.0} damage and attacks it twice more at once.',
      [{ target, effects: [hit('physical', lv(150)), { type: 'extraAttack' }, { type: 'extraAttack' }] }],
    ),
  },
  {
    id: 'ninja_reaper',
    name: 'Night Reaper',
    faction: 'ninjas',
    role: 'fighter',
    cost: 3,
    ability: ab(
      'death_mark',
      'Death Mark',
      'Appears behind the farthest enemy and cuts it for {1.0} true damage.',
      [
        { target: farthest, effects: [{ type: 'dash' }] },
        { target: previous, effects: [hit('true', lv(280))] },
      ],
    ),
  },
  {
    id: 'ninja_oni',
    name: 'Oni Warden',
    faction: 'ninjas',
    role: 'tank',
    cost: 3,
    stats: { dodgeChance: 0.2 },
    ability: ab(
      'oni_mask',
      'Oni Mask',
      'Dons the oni mask: dodges {0.0.buff.stats.flat.dodgeChance%} more attacks for {0.0}s and taunts adjacent enemies for {1.0}s.',
      [
        {
          target: self,
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'oni_mask',
                durationSec: 5,
                stacking: 'refresh',
                stats: { flat: { dodgeChance: 0.25 } },
              },
            },
          ],
        },
        { target: adjacent, effects: [{ type: 'taunt', durationSec: lvSoft(2.5) }] },
      ],
    ),
  },
];

const robots: CommonSpec[] = [
  {
    id: 'robot_bulwark',
    name: 'Bulwark Bot',
    faction: 'robots',
    role: 'tank',
    cost: 1,
    stats: { armor: 50 },
    ability: ab(
      'fortify',
      'Fortify',
      'Locks its plating: shields itself for {0.0} and taunts adjacent enemies for {1.0}s.',
      [
        { target: self, effects: [{ type: 'shield', amount: { flat: lv(270), ap: true }, durationSec: 5 }] },
        { target: adjacent, effects: [{ type: 'taunt', durationSec: lvSoft(2) }] },
      ],
    ),
  },
  {
    id: 'robot_gunner',
    name: 'Gun Drone',
    faction: 'robots',
    role: 'marksman',
    cost: 1,
    ability: ab(
      'rapid_fire',
      'Rapid Fire',
      'Spins up its barrels: attacks {0.0.buff.stats.pct.attackSpeed}% faster for {0.0}s.',
      [
        {
          target: self,
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'rapid_fire',
                durationSec: lvSoft(4),
                stacking: 'refresh',
                stats: { pct: { attackSpeed: 85 } },
              },
            },
          ],
        },
      ],
    ),
  },
  {
    id: 'robot_engineer',
    name: 'Engineer Bot',
    faction: 'robots',
    role: 'caster',
    cost: 2,
    stats: { maxMana: 90, startingMana: 45 },
    ability: ab(
      'build_turret',
      'Build Turret',
      'Builds {0.0} Sentry Turret(s) beside itself that shoot on their own.',
      [{ target: self, effects: [{ type: 'summon', unit: 'sentry_turret', count: [1, 1, 1, 2] }] }],
    ),
  },
  {
    id: 'robot_saw',
    name: 'Buzzsaw',
    faction: 'robots',
    role: 'fighter',
    cost: 2,
    stats: { armor: 30 },
    ability: ab(
      'saw_spin',
      'Saw Spin',
      'Spins its blades through adjacent enemies for {0.0} damage. They bleed {0.1} per cell they move.',
      [{ target: adjacent, effects: [hit('physical', lv(170)), bleed(lv(30))] }],
    ),
  },
  {
    id: 'robot_titan',
    name: 'Titan Mech',
    faction: 'robots',
    role: 'tank',
    cost: 3,
    stats: { armor: 55 },
    ability: ab(
      'seismic_slam',
      'Seismic Slam',
      'Slams the ground for {0.0} damage to adjacent enemies and stuns them for {0.1}s.',
      [{ target: adjacent, effects: [hit('physical', lv(180)), { type: 'stun', durationSec: lvSoft(1.5) }] }],
    ),
  },
  {
    id: 'robot_laser',
    name: 'Laser Platform',
    faction: 'robots',
    role: 'marksman',
    cost: 3,
    stats: { range: 5, armorPen: 0.3, maxMana: 90 },
    ability: ab(
      'overcharge_beam',
      'Overcharge Beam',
      'Fires an overcharged beam at its target for {0.0} true damage.',
      [{ target, effects: [hit('true', lv(320))] }],
    ),
  },
];

const rangers: CommonSpec[] = [
  {
    id: 'ranger_scout',
    name: 'Scout',
    faction: 'rangers',
    role: 'marksman',
    cost: 1,
    ability: ab(
      'poison_arrow',
      'Poison Arrow',
      'Shoots its target for {0.0} damage and poisons it for {0.1} per second, slowing its movement.',
      [{ target, effects: [hit('physical', lv(150)), poison(lv(35))] }],
    ),
  },
  {
    id: 'ranger_trapper',
    name: 'Trapper',
    faction: 'rangers',
    role: 'marksman',
    cost: 1,
    stats: { range: 3 },
    ability: ab('snare_shot', 'Snare Shot', 'Entangles its target for {0.0}s and hits it for {0.1} damage.', [
      { target, effects: [{ type: 'root', durationSec: lvSoft(2) }, hit('physical', lv(130))] },
    ]),
  },
  {
    id: 'ranger_warden',
    name: 'Grove Warden',
    faction: 'rangers',
    role: 'tank',
    cost: 2,
    ability: ab(
      'thorn_wall',
      'Thorn Wall',
      'Shields itself for {0.0}, then pushes adjacent enemies back {1.0} cell and entangles them for {1.1}s.',
      [
        { target: self, effects: [{ type: 'shield', amount: { flat: lv(230), ap: true }, durationSec: 4 }] },
        {
          target: adjacent,
          effects: [
            { type: 'knockback', cells: 1 },
            { type: 'root', durationSec: lvSoft(1.5) },
          ],
        },
      ],
    ),
  },
  {
    id: 'ranger_longbow',
    name: 'Longbowman',
    faction: 'rangers',
    role: 'marksman',
    cost: 2,
    stats: { range: 5 },
    ability: ab(
      'aimed_shot',
      'Aimed Shot',
      'Takes aim at the farthest enemy and shoots it for {0.0} damage.',
      [{ target: farthest, effects: [hit('physical', lv(280))] }],
    ),
  },
  {
    id: 'ranger_druid',
    name: 'Thorn Druid',
    faction: 'rangers',
    role: 'caster',
    cost: 2,
    ability: ab(
      'entangling_roots',
      'Entangling Roots',
      'Roots its target and adjacent enemies for {0.0}s and poisons them for {0.1} per second.',
      [{ target: aroundTarget, effects: [{ type: 'root', durationSec: lvSoft(2) }, poison(lv(30))] }],
    ),
  },
  {
    id: 'ranger_hawkeye',
    name: 'Hawkeye',
    faction: 'rangers',
    role: 'marksman',
    cost: 3,
    stats: { range: 5 },
    ability: ab(
      'gale_arrow',
      'Gale Arrow',
      'Shoots its target for {0.0} damage and blows it back {0.1} cells.',
      [{ target, effects: [hit('physical', lv(300)), { type: 'knockback', cells: 2 }] }],
    ),
  },
];

export const COMMONS: readonly CommonSpec[] = [...templars, ...mages, ...ninjas, ...robots, ...rangers];
