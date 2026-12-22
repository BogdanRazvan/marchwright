import { defineCharacter } from '../define';

/** The Briar Crown, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_crown',
  name: 'The Briar Crown',
  faction: 'bramble',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Spellbook', 'Mage_Cape'],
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
    hue: 92,
    accentHue: 45,
    tone: 0.64,
    gild: true,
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
        head: 0.62,
        legs: 1.7,
        torso: 1.08,
        arms: 0.95,
        bulk: 0.91,
        hips: 1.09,
        hunch: 0.03,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8b49a',
        nose: 'small',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'hollow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#3a2a20',
        beard: 'full',
        mask: 'bone',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#4f6b3a',
        },
        {
          piece: 'bracers',
          color: '#8a5a3a',
        },
        {
          piece: 'skirt',
          color: '#4f6b3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3567,
    armor: 36,
    magicResist: 41,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 243,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 33,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_storm_3',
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
                  value: 165,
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
                  value: 15,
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
                      value: 13,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
