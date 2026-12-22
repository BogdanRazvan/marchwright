import { defineCharacter } from '../define';

/** Thorn Matriarch, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thorn_matriarch',
  name: 'Thorn Matriarch',
  faction: 'bramble',
  class: 'mystic',
  styles: ['support', 'disabler'],
  pool: 'player',
  cost: 6,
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
    hue: 98,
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
        head: 0.6,
        legs: 1.75,
        torso: 1.03,
        arms: 0.92,
        bulk: 0.88,
        hips: 1.06,
        hunch: 0,
      },
      head: {
        shape: 'broad',
        skin: '#b48c64',
        nose: 'small',
        brow: 0.65,
        jaw: 'heavy',
        eyes: 'patch',
        ears: 'pointed',
        hair: 'shaved',
        hairColor: '#8a8078',
        beard: 'stubble',
        headwear: 'laurel',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'apron',
          color: '#5a6b45',
        },
        {
          piece: 'satchel',
          color: '#a06a44',
        },
      ],
    },
  },
  stats: {
    maxHp: 1560,
    armor: 22,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 98,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 80,
    startingMana: 34,
  },
  abilities: {
    cast: {
      id: 'bramble_briar_grasp_2',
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
                  value: 155,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'root',
              durationSec: 1.4,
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
                      value: 16,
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
  upgrade: ['mother_of_brambles'],
  stars: 2,
  rarity: 'rare',
});
