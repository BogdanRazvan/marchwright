import { defineCharacter } from '../define';

/** The Reader's 2 star (spec 0124): an old voice by the fire, and every tale has teeth. */
export default defineCharacter({
  id: 'storyteller',
  name: 'Storyteller',
  faction: 'library',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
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
    hue: 306,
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
        head: 0.56,
        legs: 1.72,
        torso: 1.0,
        arms: 0.92,
        bulk: 0.9,
        hips: 0.98,
        hunch: 0.28,
      },
      head: {
        shape: 'long',
        skin: '#dcab86',
        nose: 'hook',
        brow: 0.6,
        jaw: 'none',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#c8c0b4',
        beard: 'full',
        headwear: 'cowl',
        headwearColor: '#eadcb4',
      },
      garb: [
        {
          piece: 'robe',
          color: '#5e4a36',
        },
        {
          piece: 'shoulderCape',
          color: '#eadcb4',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
        {
          piece: 'lantern',
          color: '#f4b060',
        },
      ],
    },
  },
  stats: {
    maxHp: 2800,
    armor: 30,
    magicResist: 40,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 160,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'the_end_storyteller',
      name: 'The End',
      headline: 'Heals, then ends it',
      description:
        'Every ally heals [heal:{0.0}]; every enemy takes [magic:{1.0}], and one under {1.0.executeBelowPct}% health dies.',
      steps: [
        {
          target: {
            kind: 'all',
            team: 'allies',
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'targetMaxHp',
                  value: 10,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'all',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 70,
                },
              },
              executeBelowPct: 12,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'once_upon_a_time',
      name: 'Once Upon a Time',
      role: 'Every story starts somewhere.',
      headline: 'Library starts with mana',
      description: 'At the start of the fight, every Library ally gains {0.0.0} mana.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'library',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 20,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['the_last_chapter'],
  stars: 2,
  rarity: 'legendary',
});
