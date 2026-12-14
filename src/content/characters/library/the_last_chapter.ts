import { defineCharacter } from '../define';

/** The Reader's 3 star (spec 0124): the story's end in person, a halo of turning pages. */
export default defineCharacter({
  id: 'the_last_chapter',
  name: 'The Last Chapter',
  faction: 'library',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 20,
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
    hue: 323,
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
        legs: 1.76,
        torso: 1.02,
        arms: 0.94,
        bulk: 0.9,
        hips: 1.0,
        hunch: 0.05,
      },
      head: {
        shape: 'dome',
        skin: '#f2ead6',
        nose: 'none',
        brow: 0.1,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#9ad8ff',
        hair: 'bald',
        headwear: 'halo',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'robe',
          color: '#ffffff',
        },
        {
          piece: 'mantle',
          color: '#e0b050',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 6000,
    armor: 40,
    magicResist: 48,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 280,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 90,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'the_end_the_last_chapter',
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
                  value: 12,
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
                  value: 80,
                },
              },
              executeBelowPct: 15,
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
                    flat: 25,
                  },
                },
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
  rarity: 'legendary',
});
