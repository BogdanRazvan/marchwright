import { defineCharacter } from '../define';

/** The Nightmare at 3 stars (spec 0126): the queen of every bad dream. */
export default defineCharacter({
  id: 'mare_queen',
  name: 'Mare Queen',
  faction: 'dream',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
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
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.86,
        torso: 1.1,
        arms: 1.06,
        bulk: 0.9,
        hips: 1.02,
        hunch: 0.2,
      },
      head: {
        shape: 'long',
        skin: '#9a92b0',
        nose: 'hook',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'glow',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#1a1530',
        headwear: 'horns',
        headwearColor: '#c07a9a',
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
          piece: 'collar',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 3837,
    armor: 44,
    magicResist: 36,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 287,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'night_ride_mare_queen',
      name: 'Night Ride',
      description:
        'Strikes her target for [dmg:{0.1}]: it sleeps [time:{0.2.durationSec}s], enemies next to it flee {1.0} cells. If it already slept, nothing hurts her until it wakes.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'refuge' },
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 270 } },
            },
            { type: 'sleep', durationSec: 2.5 },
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
        'She deals {dreamer.vsSleepersPct}% more damage to sleeping enemies. Killing one gives her [buff:{0.0.0} mana] and [heal:heals her {0.0.1.amount.pct.value}% of max HP].',
      dreamer: { seesBoth: true, vsSleepersPct: 85 },
      triggers: [
        {
          trigger: 'onKill',
          targetHas: 'asleep',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'gainMana', amount: { flat: 50 } },
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 15 } } },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
