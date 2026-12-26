import { defineCharacter } from '../define';

/** The Nightmare at 2 stars (spec 0126): she sits on the sleeper's chest until morning. */
export default defineCharacter({
  id: 'night_hag',
  name: 'Night Hag',
  faction: 'dream',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Rogue_Cape'],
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
    accentHue: 340,
    tone: 0.72,
    gild: false,
    color: '#7a6cb0',
    height: 1,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.76,
        torso: 1.06,
        arms: 1.04,
        bulk: 0.88,
        hips: 1,
        hunch: 0.35,
      },
      head: {
        shape: 'gaunt',
        skin: '#9a92b0',
        nose: 'hook',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'hollow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#d9d6ee',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'mantle',
          color: '#c07a9a',
        },
        {
          piece: 'chains',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 2000,
    armor: 34,
    magicResist: 28,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 155,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'night_ride_night_hag',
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
              amount: { pct: { of: 'selfAttackDamage', value: 220 } },
            },
            { type: 'sleep', durationSec: 2 },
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
      description:
        'She deals {dreamer.vsSleepersPct}% more damage to sleeping enemies. Killing one gives her [buff:{0.0.0} mana].',
      dreamer: { seesBoth: true, vsSleepersPct: 90 },
      triggers: [
        {
          trigger: 'onKill',
          targetHas: 'asleep',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 40 } }] }],
        },
      ],
    },
  },
  upgrade: ['mare_queen'],
  stars: 2,
  rarity: 'rare',
});
