import { defineCharacter } from '../define';

/** The Footnote's 3 star (spec 0124): the red pen of the Library, and the last word. */
export default defineCharacter({
  id: 'errata',
  name: 'Errata',
  faction: 'library',
  class: 'mystic',
  styles: ['disabler'],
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
    hue: 153,
    accentHue: 4,
    tone: 0.72,
    gild: true,
    color: '#8a5a3c',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.7,
        torso: 1.0,
        arms: 0.94,
        bulk: 0.88,
        hips: 0.96,
        hunch: 0.18,
      },
      head: {
        shape: 'gaunt',
        skin: '#dcab86',
        nose: 'long',
        brow: 0.7,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        hair: 'bald',
        mask: 'cloth',
        maskColor: '#2b2a3a',
        headwear: 'mitre',
        headwearColor: '#a02a24',
      },
      garb: [
        {
          piece: 'robe',
          color: '#eadcb4',
        },
        {
          piece: 'mantle',
          color: '#a02a24',
        },
        {
          piece: 'tome',
          color: '#2b2a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3800,
    armor: 24,
    magicResist: 38,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 280,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'errata_errata',
      name: 'Errata',
      headline: 'Swaps attack and armor',
      description:
        'Rewrites the strongest enemy: [magic:{0.0}], and its attack damage and armor trade values for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'mostStars',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 180,
                },
              },
            },
            {
              type: 'rewrite',
              durationSec: 6,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'strike_out',
      name: 'Strike Out',
      role: 'A line through every word.',
      headline: 'Hits drain mana',
      description: 'Every {0.everyN}rd hit strikes out {0.0.0} of the target’s mana.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'drainMana',
                  amount: 25,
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
  rarity: 'rare',
});
