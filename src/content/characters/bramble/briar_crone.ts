import { defineCharacter } from '../define';

/** Briar Crone, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_crone',
  name: 'Briar Crone',
  faction: 'bramble',
  class: 'herald',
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
    maxHp: 1070,
    armor: 12,
    magicResist: 24,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 57,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'bramble_briar_grasp',
      name: 'Briar Grasp',
      description:
        "Thorns hit her target and enemies next to it for [magic:{0.0}] and root them for [time:{0.1.durationSec}s]: they can't move.",
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 150 } }, damageType: 'magic' },
            { type: 'root', durationSec: 1.4 },
          ],
        },
      ],
    },
    passive: {
      id: 'briar_ward',
      name: 'Driven Thorns',
      role: 'Every blow on the snared drives the thorns in.',
      description:
        'When an ally hits a rooted enemy with a basic attack, the thorns bite deeper: that enemy takes [magic:{0.0.0}].',
      triggers: [
        {
          trigger: 'onAllyHit',
          targetHas: 'root',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 45 } },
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
