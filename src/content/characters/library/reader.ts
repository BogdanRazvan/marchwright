import { defineCharacter } from '../define';

/** The Living Library's legendary reader (spec 0124): she reads the story out, and the story ends as she says. */
export default defineCharacter({
  id: 'reader',
  name: 'Reader',
  faction: 'library',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Spellbook'],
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
    hue: 289,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 0.95,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.7,
        torso: 1.0,
        arms: 0.9,
        bulk: 0.86,
        hips: 0.96,
        hunch: 0.1,
      },
      head: {
        shape: 'round',
        skin: '#f6d6b4',
        nose: 'small',
        brow: 0.2,
        jaw: 'none',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#c8a060',
        headwear: 'coif',
        headwearColor: '#a02a24',
      },
      garb: [
        {
          piece: 'robe',
          color: '#f2ead6',
        },
        {
          piece: 'shoulderCape',
          color: '#a02a24',
        },
        {
          piece: 'tome',
          color: '#eadcb4',
        },
      ],
    },
  },
  stats: {
    maxHp: 1080,
    armor: 18,
    magicResist: 30,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 57,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'the_end',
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
                  value: 8,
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
                  value: 60,
                },
              },
              executeBelowPct: 10,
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
                    flat: 15,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['storyteller'],
  stars: 1,
  rarity: 'legendary',
});
