import { defineCharacter } from '../define';

/** The Acolyte evolved (spec 0122): bigger offerings. */
export default defineCharacter({
  id: 'zealot',
  name: 'Zealot',
  faction: 'cult',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 4,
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
    hue: 6,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#ffb060',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.9,
        torso: 1.1,
        arms: 1.0,
        bulk: 0.82,
        hips: 0.92,
        hunch: 0.22,
      },
      head: {
        shape: 'gaunt',
        skin: '#e0b894',
        nose: 'hook',
        brow: 0.7,
        eyes: 'slits',
        hair: 'shaved',
        hairColor: '#5a3a26',
        headwear: 'cowl',
        headwearColor: '#a8321f',
      },
      garb: [
        {
          piece: 'robe',
          color: '#a8321f',
        },
        {
          piece: 'beads',
          color: '#d2a43a',
        },
        {
          piece: 'sash',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 1450,
    armor: 16,
    magicResist: 24,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 100,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'offering_zealot',
      name: 'Offering',
      headline: 'Heals and feeds',
      description: 'Prays over the most hurt ally: [heal:heals {0.0}], and feeds the egg {1.0.amount}.',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            includeSelf: true,
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 220,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'egg',
          },
          effects: [
            {
              type: 'feedEgg',
              amount: 20,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'devotion',
      name: 'Devotion',
      role: 'Mends the faithful and feeds the egg.',
      headline: 'Every death feeds it',
      description: 'When an ally within {0.within} cells dies, its last breath feeds the egg {0.0.0.amount}.',
      triggers: [
        {
          trigger: 'onAllyDeath',
          within: 2,
          steps: [
            {
              target: {
                kind: 'egg',
              },
              effects: [
                {
                  type: 'feedEgg',
                  amount: 25,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['dragon_priest'],
  stars: 2,
  rarity: 'common',
});
