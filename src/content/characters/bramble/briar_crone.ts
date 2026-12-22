import { defineCharacter } from '../define';

/** Briar Crone, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_crone',
  name: 'Briar Crone',
  faction: 'bramble',
  class: 'mystic',
  styles: ['support', 'disabler'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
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
    hue: 112,
    accentHue: 340,
    tone: 0.6,
    gild: false,
    color: '#7a6b4a',
    height: 1,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c9a66b',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.68,
        torso: 1,
        arms: 0.89,
        bulk: 0.85,
        hips: 1.03,
        hunch: 0,
      },
      head: {
        shape: 'long',
        skin: '#d8b49a',
        nose: 'broad',
        brow: 0.2,
        jaw: 'heavy',
        eyes: 'slits',
        ears: 'none',
        hair: 'topknot',
        hairColor: '#2a2018',
        beard: 'mustache',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#6f7f4a',
        },
        {
          piece: 'bracers',
          color: '#8a5a3a',
        },
        {
          piece: 'skirt',
          color: '#6f7f4a',
        },
      ],
    },
  },
  stats: {
    maxHp: 680,
    armor: 12,
    magicResist: 24,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 44,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'bramble_briar_grasp',
      name: 'Briar Grasp',
      headline: 'Roots nearby foes',
      description:
        'Thorns burst around her target: [magic:{0.0}] to every enemy within 1 cell, and they are rooted for [time:{0.1.durationSec}s].',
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
                  value: 115,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'root',
              durationSec: 1.3,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'briar_ward',
      name: 'Briar Ward',
      role: 'Her thorns cover the most hurt ally.',
      headline: 'Shields the hurt ally',
      description:
        'Each time she casts, the most hurt ally gains a [shield:{0.0.0}] shield for [time:{0.0.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
                hurtOnly: true,
                fallbackSelf: true,
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 11,
                    },
                  },
                  durationSec: 4,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['thorn_matriarch'],
  stars: 1,
  rarity: 'rare',
});
