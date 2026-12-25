import { defineCharacter } from '../define';

/** The Knight at three stars (spec 0127): the horse's head is his helm, and nobody has seen his face. */
export default defineCharacter({
  id: 'black_knight',
  name: 'Black Knight',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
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
    hue: 30,
    accentHue: 30,
    tone: 0.7,
    gild: true,
    color: '#4a4038',
    height: 1.01,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.95,
        torso: 1.1,
        arms: 1.06,
        bulk: 1.14,
        hips: 1,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#1e1a16',
        nose: 'none',
        brow: 0.5,
        jaw: 'strong',
        eyes: 'visor',
        eyeColor: '#e8e0c8',
        hair: 'bald',
        mask: 'iron',
        maskColor: '#26211c',
        headwear: 'greathelm',
        headwearColor: '#26211c',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#26211c',
        },
        {
          piece: 'mantle',
          color: '#26211c',
        },
        {
          piece: 'bracers',
          color: '#26211c',
        },
        {
          piece: 'spikedPauldrons',
          color: '#26211c',
        },
      ],
    },
  },
  stats: {
    maxHp: 4200,
    armor: 46,
    magicResist: 36,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 306,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'fork_black_knight',
      name: 'Fork',
      description:
        'Leaps to the farthest enemy and strikes all next to him for [dmg:{3.0}] (after a kill, a [stun:{1.0.durationSec}s stun]). If that hits two or more, he repeats it.',
      steps: [
        { target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'leap' }] },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          ifSelfHas: 'royal_fork',
          effects: [{ type: 'stun', durationSec: 1 }],
        },
        { target: { kind: 'self' }, effects: [{ type: 'endBuff', id: 'royal_fork' }] },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 125 } },
              damageType: 'physical',
            },
          ],
        },
        {
          target: { kind: 'farthest', team: 'enemies' },
          needs: { previous: 2 },
          effects: [{ type: 'leap' }],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          ifSelfHas: 'royal_fork',
          effects: [{ type: 'stun', durationSec: 1 }],
        },
        { target: { kind: 'self' }, effects: [{ type: 'endBuff', id: 'royal_fork' }] },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 125 } },
              damageType: 'physical',
            },
          ],
        },
      ],
    },
    passive: {
      id: 'capture_and_ride',
      name: 'Capture and Ride',
      role: 'He takes a piece and is already gone.',
      description: 'Each kill gives him {0.0.0.amount.flat} mana, and his next Fork also [stun:stuns].',
      piece: { kind: 'knight' },
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'gainMana', amount: { flat: 50 } },
                { type: 'buff', buff: { id: 'royal_fork', stacking: 'refresh' } },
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
