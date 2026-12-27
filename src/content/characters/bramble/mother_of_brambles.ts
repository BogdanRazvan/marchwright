import { defineCharacter } from '../define';

/** Mother of Brambles, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'mother_of_brambles',
  name: 'Mother of Brambles',
  faction: 'bramble',
  class: 'herald',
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
    maxHp: 3830,
    armor: 32,
    magicResist: 39,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 237,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 38,
  },
  abilities: {
    cast: {
      id: 'bramble_briar_grasp_3',
      name: 'Briar Grasp',
      description:
        'Drags enemies within {0.target.radius} cells of her target to it: [magic:{1.0}], [stun:{1.1.durationSec}s root]. Each root leaves a thorn trap that goes off for [magic:{1.1.leaves.step.0.amount.pct.value}%].',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 2, team: 'enemies' },
          effects: [{ type: 'pull', cells: 2, toTarget: true }],
        },
        {
          target: { kind: 'previous' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 175 } }, damageType: 'magic' },
            {
              type: 'root',
              durationSec: 1.7,
              leaves: {
                type: 'rune',
                count: 1,
                durationSec: 3,
                step: [
                  {
                    type: 'damage',
                    amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    damageType: 'magic',
                  },
                  { type: 'root', durationSec: 1 },
                ],
                burst: [
                  {
                    type: 'damage',
                    amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    damageType: 'magic',
                  },
                ],
              },
            },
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
                  amount: { pct: { of: 'selfAttackDamage', value: 40 } },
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
