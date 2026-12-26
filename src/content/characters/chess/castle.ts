import { defineCharacter } from '../define';

/** The Rook at three stars (spec 0127): a keep with a gate for a face. */
export default defineCharacter({
  id: 'castle',
  name: 'Castle',
  faction: 'chess',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Spin',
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
    hue: 25,
    accentHue: 30,
    tone: 0.7,
    gild: true,
    color: '#4a4038',
    height: 1.07,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.48,
        legs: 1.64,
        torso: 1.28,
        arms: 1.14,
        bulk: 1.42,
        hips: 1.34,
        hunch: 0.02,
      },
      head: {
        shape: 'broad',
        skin: '#784f36',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'visor',
        hair: 'bald',
        mask: 'grille',
        maskColor: '#26211c',
        headwear: 'greathelm',
        headwearColor: '#26211c',
      },
      garb: [
        {
          piece: 'plating',
          color: '#26211c',
        },
        {
          piece: 'tassets',
          color: '#26211c',
        },
        {
          piece: 'rivets',
          color: '#ece4d0',
        },
        {
          piece: 'gorget',
          color: '#26211c',
        },
      ],
    },
  },
  stats: {
    maxHp: 3600,
    armor: 54,
    magicResist: 46,
    moveSpeed: 1.6,
    turnSpeed: 336,
    attackDamage: 217,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'castling_castle',
      name: 'Castling',
      description:
        'Swaps with the most hurt ally, gains a [time:{1.0.durationSec}s] [shield:shield of {1.0.amount.pct.value}% max HP], [stun:taunts for {2.0.durationSec}s]. Rams the fullest row or column {3.1.cells} cells back: [dmg:{3.0}].',
      steps: [
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', hurtOnly: true },
          effects: [{ type: 'swap' }],
        },
        {
          target: { kind: 'self' },
          effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 18 } }, durationSec: 4 }],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 2 }],
        },
        {
          target: { kind: 'rays', fullest: true },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 60 } },
              damageType: 'physical',
            },
            { type: 'knockback', cells: 2, slam: [{ type: 'stun', durationSec: 1 }] },
          ],
        },
      ],
    },
    passive: {
      id: 'battering_ram',
      name: 'Battering Ram',
      piece: { kind: 'rook' },
      role: 'A wall that walks, and walls push.',
      description:
        'Every {0.everyN}rd hit knocks his target back {0.0.0.cells} cell. An enemy he pushes into another is [stun:stunned for {0.0.0.slam.0.durationSec}s], and so is the other.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'knockback', cells: 1, slam: [{ type: 'stun', durationSec: 1 }] }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
