import { defineCharacter } from '../define';

/** Steam Knight at two stars: plated shoulders, and the driver lands hard (spec 0112) */
export default defineCharacter({
  id: 'steam_lord',
  name: 'Steam Lord',
  faction: 'dwarves',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Round_Shield', 'Knight_Cape'],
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
    hue: 33,
    accentHue: null,
    tone: 0.85,
    gild: false,
    color: '#c9853e',
    height: 1.06,
    projectile: null,
    feel: { weight: 2, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.55, torso: 1.2, arms: 1.1, bulk: 1.4, hips: 1.3, hunch: 0.1 },
      head: { shape: 'bot', skin: '#8a5324', eyes: 'visor', eyeColor: '#ffb060' },
      garb: [
        { piece: 'rivets', color: '#c9853e' },
        { piece: 'pipes', color: '#8a5324' },
        { piece: 'pauldrons', color: '#6c7684' },
      ],
    },
  },
  stats: {
    maxHp: 1930, // health
    armor: 52, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 145, // per basic attack
    attackSpeed: 0.58, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'piston_punch_2',
      name: 'Piston Punch',
      description:
        'Punches his target up to {0.1} cells back for [dmg:{0.0}]. If it slams into another enemy, both take [dmg:{0.1.slam.0} damage] and are [stun:stunned for {0.1.slam.1}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 160 } },
            },
            {
              type: 'knockback',
              cells: 3,
              slam: [
                { type: 'damage', damageType: 'physical', amount: { flat: 130 } },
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
      description:
        'When his machine is destroyed, it blows up: enemies next to it take [dmg:{eject.steps.0.effects.0} damage] and are thrown back {eject.steps.0.effects.1} cells. He fights on with a wrench, much weaker.',
      eject: {
        unit: 'steam_pilot_lord',
        steps: [
          {
            target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
            effects: [
              { type: 'damage', damageType: 'physical', amount: { flat: 150 } },
              { type: 'knockback', cells: 2 },
            ],
          },
        ],
      },
    },
  },
  upgrade: ['iron_juggernaut'],
  stars: 2,
  rarity: 'unique',
});
