import { defineCharacter } from '../define';

/** Mother of Brambles, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'mother_of_brambles',
  name: 'Mother of Brambles',
  faction: 'bramble',
  class: 'mystic',
  styles: ['support', 'disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff', 'Spellbook', 'Mage_Cape'],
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
    hue: 84,
    accentHue: 340,
    tone: 0.6,
    gild: true,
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
        head: 0.62,
        legs: 1.82,
        torso: 1.08,
        arms: 0.95,
        bulk: 0.91,
        hips: 1.09,
        hunch: 0.03,
      },
      head: {
        shape: 'square',
        skin: '#e0c2a0',
        nose: 'long',
        brow: 0.45,
        jaw: 'heavy',
        eyes: 'glow',
        ears: 'none',
        hair: 'topknot',
        hairColor: '#3a2a20',
        beard: 'goatee',
        mask: 'bone',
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
    maxHp: 3050,
    armor: 32,
    magicResist: 39,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 196,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 38,
  },
  abilities: {
    cast: {
      id: 'bramble_briar_grasp_3',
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
                  value: 185,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'root',
              durationSec: 1.6,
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
                      value: 21,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
