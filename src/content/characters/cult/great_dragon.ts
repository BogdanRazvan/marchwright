import { defineCharacter } from '../define';

/** What the egg hatches into at the Cult's top tier (spec 0122). */
export default defineCharacter({
  id: 'great_dragon',
  name: 'Great Dragon',
  faction: 'cult',
  styles: ['dps', 'tank'],
  pool: 'summon',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    accentHue: null,
    tone: 0.72,
    gild: true,
    color: '#a8321f',
    height: 1.45,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#ff8040',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.6,
        torso: 1.5,
        arms: 1.3,
        bulk: 1.4,
        hips: 1.3,
        hunch: 0.45,
      },
      head: {
        shape: 'broad',
        skin: '#8a2a1a',
        nose: 'snout',
        brow: 1.2,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ffe080',
        ears: 'pointed',
        headwear: 'crown',
        headwearColor: '#d2a43a',
      },
      garb: [
        {
          piece: 'collar',
          color: '#d2a43a',
        },
        {
          piece: 'spikedPauldrons',
          color: '#4a4542',
        },
        {
          piece: 'plating',
          color: '#8a2a1a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1600,
    armor: 40,
    magicResist: 40,
    moveSpeed: 1.8,
    turnSpeed: 336,
    attackDamage: 90,
    attackSpeed: 0.7,
    range: 2,
    maxMana: 80,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'inferno',
      name: 'Inferno',
      headline: 'Burns the crowd',
      description:
        'Breathes on the thickest knot of enemies: [magic:{0.0}] and [burn:{0.1.stacks} burns] to each within {0.target.radius} cell of it.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'densest',
            radius: 1,
            team: 'enemies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 200,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 30,
                },
              },
              stacks: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'wingbeat',
      name: 'Wingbeat',
      role: 'Hatched to rule.',
      headline: 'Spreads its wings',
      description:
        'Hatching, it spreads its wings: enemies within {0.0.target.radius} cells take [magic:{0.0.0}] and are knocked back {0.0.1.cells} cell.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 100,
                    },
                  },
                },
                {
                  type: 'knockback',
                  cells: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
