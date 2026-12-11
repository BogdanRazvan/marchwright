import { defineCharacter } from '../define';

/** A dwarf driving a walking brass boiler with piston fists (spec 0112) */
export default defineCharacter({
  id: 'steam_knight',
  name: 'Steam Knight',
  faction: 'dwarves',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Round_Shield'],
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
    hue: 28,
    accentHue: null,
    tone: 0.75,
    gild: false,
    color: '#c9853e',
    height: 1,
    projectile: null,
    feel: { weight: 1.8, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.5, torso: 1.2, arms: 1.1, bulk: 1.4, hips: 1.3, hunch: 0.1 },
      head: { shape: 'square', skin: '#c9853e', eyes: 'visor', eyeColor: '#ffb060' },
      garb: [
        { piece: 'rivets', color: '#c9853e' },
        { piece: 'pipes', color: '#8a5324' },
      ],
    },
  },
  stats: {
    maxHp: 960, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 72, // per basic attack
    attackSpeed: 0.55, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'piston_punch',
      name: 'Piston Punch',
      description:
        'Punches his target [dmg:{0.0}] up to {0.1} cells back. If it slams into another enemy, both take [dmg:{0.1.slam.0}] and are [stun:stunned {0.1.slam.1}s].',
      headline: 'Punches a target away',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 150 } },
            },
            {
              type: 'knockback',
              cells: 3,
              slam: [
                { type: 'damage', damageType: 'physical', amount: { flat: 60 } },
                { type: 'stun', durationSec: 1 },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'eject',
      name: 'Eject',
      role: 'Has to be beaten twice.',
      description: 'When his machine breaks, the dwarf leaps out and fights on with a wrench, much weaker.',
      headline: 'Fights on when broken',
      eject: { unit: 'steam_pilot' },
    },
  },
  upgrade: ['steam_lord'],
  stars: 1,
  rarity: 'unique',
});
