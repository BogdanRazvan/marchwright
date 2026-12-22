import { defineCharacter } from '../define';

/** Thorncaller, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thorncaller',
  name: 'Thorncaller',
  faction: 'bramble',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff'],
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
    hue: 120,
    accentHue: 45,
    tone: 0.64,
    gild: false,
    color: '#6b5a3a',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 1,
      impact: '#b8a26a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.76,
        torso: 1,
        arms: 0.89,
        bulk: 0.85,
        hips: 1.03,
        hunch: 0,
      },
      head: {
        shape: 'square',
        skin: '#c8a078',
        nose: 'none',
        brow: 0.2,
        jaw: 'strong',
        eyes: 'glow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#2a2018',
        beard: 'long',
        headwear: 'laurel',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3f5a33',
        },
        {
          piece: 'sash',
          color: '#8a5a3a',
        },
        {
          piece: 'beads',
          color: '#8a5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 68,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_storm',
      name: 'Thorn Storm',
      headline: 'Thorns burst together',
      description:
        'A storm of thorns bursts from his target: [magic:{0.0}] and a bleed worth {0.1.dps.pct.value}% of his attack a second for [time:{ailment.bleed.durationSec}s] to enemies within 1 cell.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 110,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'ailment',
              element: 'bleed',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 10,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'briar_bloom',
      name: 'Briar Bloom',
      role: 'Feeds on the fall of the fallen.',
      headline: 'Heals on nearby kills',
      description: 'When an enemy falls within 2 cells of him, he [heal:heals {0.0.0}].',
      triggers: [
        {
          trigger: 'onEnemyDeath',
          within: 2,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 8,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['briar_lord'],
  stars: 1,
  rarity: 'unique',
});
