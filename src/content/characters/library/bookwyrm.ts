import { defineCharacter } from '../define';

/** The Bookworm's 2 star (spec 0124): more worms, and horns of rolled paper. */
export default defineCharacter({
  id: 'bookwyrm',
  name: 'Bookwyrm',
  faction: 'library',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 187,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.68,
        torso: 1.0,
        arms: 0.92,
        bulk: 0.9,
        hips: 0.95,
        hunch: 0.26,
      },
      head: {
        shape: 'long',
        skin: '#e8c4a0',
        nose: 'snout',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'slits',
        hair: 'bald',
        headwear: 'horns',
        headwearColor: '#eadcb4',
      },
      garb: [
        {
          piece: 'robe',
          color: '#5e4a36',
        },
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
        {
          piece: 'scarf',
          color: '#a02a24',
        },
        {
          piece: 'beads',
          color: '#eadcb4',
        },
      ],
    },
  },
  stats: {
    maxHp: 2360,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 149,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'paper_worm_bookwyrm',
      name: 'Paper Worm',
      description:
        'Folds {0.0.count} paper worm to fight and steal enemy buffs (max {0.0.max} summons at once). At the max, each gets a [shield:shield worth {0.0.full.0.amount.pct.value}% of its max HP] for [time:{0.0.full.0.durationSec}s] instead.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'paper_worm',
              count: 1,
              max: 3,
              full: [{ type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 25 } }, durationSec: 5 }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'bookmark',
      name: 'Bookmark',
      role: 'He never loses his place.',
      description:
        'Worms that steal a buff heal [heal:{1.0.0.amount.pct.value}% of max HP] and gain [buff:+{1.0.1.buff.stats.flat.armor} armor and magic resist], up to {1.0.1.buff.maxStacks} times. When one dies, its buffs go to the nearest ally.',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'allies', count: 1 },
              effects: [{ type: 'passStolen' }],
            },
          ],
        },
        {
          trigger: 'onSummonStole',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                { type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 20 } } },
                {
                  type: 'buff',
                  buff: {
                    id: 'well_read',
                    stacking: 'stack',
                    maxStacks: 3,
                    stats: { flat: { armor: 10, magicResist: 10 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['index_dragon'],
  stars: 2,
  rarity: 'rare',
});
