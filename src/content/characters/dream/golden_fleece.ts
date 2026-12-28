import { defineCharacter } from '../define';

/** Counting Sheep at 3 stars (spec 0126): the shepherd of the golden flock, which no enemy can count to the end. */
export default defineCharacter({
  id: 'golden_fleece',
  name: 'Golden Fleece',
  faction: 'dream',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 300,
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.7,
        torso: 1.1,
        arms: 0.94,
        bulk: 0.96,
        hips: 1.04,
        hunch: 0,
      },
      head: {
        shape: 'broad',
        skin: '#e8c4a8',
        nose: 'broad',
        brow: 0.3,
        jaw: 'strong',
        eyes: 'glow',
        ears: 'big',
        hair: 'mane',
        hairColor: '#e0b84a',
        headwear: 'horns',
        headwearColor: '#e0b84a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#e0b84a',
        },
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'beads',
          color: '#c07a9a',
        },
      ],
    },
  },
  stats: {
    maxHp: 4280,
    armor: 24,
    magicResist: 36,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 238,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'count_sheep_golden_fleece',
      name: 'Count Sheep',
      description:
        'Calls {0.0.count} dream sheep (max {0.0.max} summons at once). His target takes [magic:{1.0}], and all his sheep jump at it, each knocking it back {1.1.effects.0.cells} cell.',
      steps: [
        { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'dream_sheep', count: 2, max: 4 }] },
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 75 } }, damageType: 'magic' },
            { type: 'pounce', unit: 'dream_sheep', effects: [{ type: 'knockback', cells: 1 }] },
          ],
        },
      ],
    },
    passive: {
      id: 'counted_out',
      name: 'Counted Out',
      role: 'The last sheep jumps the fence.',
      description:
        'When a sheep of his dies, enemies next to it sleep for [time:{0.0.0.durationSec}s]. Every {1.everyN}th he calls puts the awake enemy with the most attack damage to sleep for [time:{1.0.0.durationSec}s].',
      dreamer: { seesBoth: true },
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
              effects: [{ type: 'sleep', durationSec: 1.75 }],
            },
          ],
        },
        {
          trigger: 'onSummoned',
          everyN: 4,
          steps: [
            {
              target: { kind: 'strongestAwake', team: 'enemies' },
              effects: [{ type: 'sleep', durationSec: 2 }],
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
