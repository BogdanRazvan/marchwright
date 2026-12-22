import { defineCharacter } from '../define';

/** Briar Lord, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_lord',
  name: 'Briar Lord',
  faction: 'bramble',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff', 'Mage_Cape'],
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
    hue: 106,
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
        head: 0.6,
        legs: 1.63,
        torso: 1.03,
        arms: 0.92,
        bulk: 0.88,
        hips: 1.06,
        hunch: 0,
      },
      head: {
        shape: 'round',
        skin: '#f0d6c4',
        nose: 'broad',
        brow: 0.65,
        jaw: 'strong',
        eyes: 'dots',
        ears: 'none',
        hair: 'short',
        hairColor: '#8a8078',
        beard: 'braided',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#6b5a3a',
        },
        {
          piece: 'belt',
          color: '#a06a44',
        },
        {
          piece: 'pauldrons',
          color: '#6b5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1886,
    armor: 26,
    magicResist: 34,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 128,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 80,
    startingMana: 29,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_storm_2',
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
                  value: 135,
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
                  value: 12,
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
                      value: 10,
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
  upgrade: ['briar_crown'],
  stars: 2,
  rarity: 'unique',
});
