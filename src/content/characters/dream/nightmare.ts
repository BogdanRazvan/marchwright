import { defineCharacter } from '../define';

/** The Dreamwalkers' rare blade (spec 0126): she rides the sleepers, and they cannot wake. */
export default defineCharacter({
  id: 'nightmare',
  name: 'Nightmare',
  faction: 'dream',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_A',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 285,
    accentHue: 330,
    tone: 0.66,
    gild: false,
    color: '#7a6cb0',
    height: 0.98,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.8,
        torso: 1.04,
        arms: 1,
        bulk: 0.84,
        hips: 1,
        hunch: 0.25,
      },
      head: {
        shape: 'gaunt',
        skin: '#b8b0c8',
        nose: 'hook',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'glow',
        hair: 'wild',
        hairColor: '#1a1530',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'chains',
          color: '#c07a9a',
        },
      ],
    },
  },
  stats: {
    maxHp: 824,
    armor: 24,
    magicResist: 22,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 64,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'night_ride',
      name: 'Night Ride',
      description:
        'Strikes her target for [dmg:{0.0}], and it falls asleep for [time:{0.1.durationSec}s]. Enemies next to it flee in fear, {1.0} cells away.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 200 } },
            },
            { type: 'sleep', durationSec: 1.5 },
          ],
        },
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', includeCenter: false },
          effects: [{ type: 'knockback', cells: 2, outward: true }],
        },
      ],
    },
    passive: {
      id: 'feeds_on_fear',
      name: 'Feeds on Fear',
      role: 'She drinks the dreams of the sleeping.',
      description: 'She deals {dreamer.vsSleepersPct}% more damage to sleeping enemies.',
      dreamer: {
        seesBoth: true,
        vsSleepersPct: 100,
      },
    },
  },
  upgrade: ['night_hag'],
  stars: 1,
  rarity: 'rare',
});
