import { defineCharacter } from '../define';

/** The top of the Acolyte line (spec 0122): his offering also shields the egg. */
export default defineCharacter({
  id: 'dragon_priest',
  name: 'Dragon Priest',
  faction: 'cult',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 12,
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
    hue: 4,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.54,
        legs: 1.95,
        torso: 1.12,
        arms: 1.02,
        bulk: 0.85,
        hips: 0.94,
        hunch: 0.25,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8ac88',
        nose: 'hook',
        brow: 0.9,
        eyes: 'glow',
        eyeColor: '#ffb040',
        hair: 'bald',
        beard: 'long',
        hairColor: '#8a8278',
        headwear: 'horns',
        headwearColor: '#d2a43a',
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
          piece: 'mantle',
          color: '#4a4542',
        },
        {
          piece: 'lantern',
          color: '#ffb040',
        },
      ],
    },
  },
  stats: {
    maxHp: 2950,
    armor: 20,
    magicResist: 30,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 212,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'offering_dragon_priest',
      name: 'Offering',
      headline: 'Heals and feeds',
      description:
        'Prays over the most hurt ally: [heal:heals {0.0}], and feeds the egg {1.0.amount}. The egg or dragon gets a [shield:{2.0} shield].',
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
              amount: 30,
            },
          ],
        },
        {
          target: {
            kind: 'egg',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 200,
                },
              },
              durationSec: 4,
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
                  amount: 30,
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
  rarity: 'common',
});
