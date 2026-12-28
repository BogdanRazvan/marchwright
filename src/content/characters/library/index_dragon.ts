import { defineCharacter } from '../define';

/** The Bookworm's 3 star (spec 0124): a dragon of pages, and every page a worm. */
export default defineCharacter({
  id: 'index_dragon',
  name: 'Index Dragon',
  faction: 'library',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 16,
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
    hue: 204,
    accentHue: 4,
    tone: 0.72,
    gild: true,
    color: '#8a5a3c',
    height: 1.1,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.72,
        torso: 1.05,
        arms: 0.95,
        bulk: 0.94,
        hips: 0.98,
        hunch: 0.3,
      },
      head: {
        shape: 'broad',
        skin: '#e0b894',
        nose: 'snout',
        brow: 0.6,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        hair: 'bald',
        headwear: 'crest',
        headwearColor: '#eadcb4',
      },
      garb: [
        {
          piece: 'robe',
          color: '#e0b050',
        },
        {
          piece: 'mantle',
          color: '#eadcb4',
        },
        {
          piece: 'beads',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 5550,
    armor: 24,
    magicResist: 36,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 342,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'paper_worm_index_dragon',
      name: 'Paper Worm',
      description:
        'Folds {0.0.count} paper worms to fight and steal enemy buffs (max {0.0.max} summons at once). At the max, each gets a [shield:shield worth {0.0.full.0.amount.pct.value}% of its max HP] for [time:{0.0.full.0.durationSec}s] instead.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'paper_worm',
              count: 2,
              max: 3,
              full: [{ type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 35 } }, durationSec: 5 }],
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
        'Worms bring him enemy shields. Stealing a buff [heal:heals them {1.0.0.amount.pct.value}%] and gives [buff:+{1.0.1.buff.stats.flat.armor} armor and magic resist], up to {1.0.1.buff.maxStacks} times. Dead worms pass buffs to an ally.',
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
                { type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 25 } } },
                {
                  type: 'buff',
                  buff: {
                    id: 'well_read',
                    stacking: 'stack',
                    maxStacks: 3,
                    stats: { flat: { armor: 15, magicResist: 15 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onAllyHit',
          bySummon: true,
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'takeShield', durationSec: 5 }] }],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
