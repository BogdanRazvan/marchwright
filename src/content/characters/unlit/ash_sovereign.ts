import { defineCharacter } from '../define';

/** Ash Sovereign, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'ash_sovereign',
  name: 'Ash Sovereign',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Greatsword', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 240,
    accentHue: 48,
    tone: 0.52,
    gild: false,
    color: '#62646e',
    height: 1.25,
    projectile: null,
    feel: {
      weight: 1.55,
      impact: '#a8a090',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.61,
        torso: 1.35,
        arms: 1.18,
        bulk: 1.38,
        hips: 1.22,
        hunch: 0.12,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8a078',
        nose: 'long',
        brow: 0.65,
        jaw: 'none',
        eyes: 'hollow',
        ears: 'none',
        hair: 'long',
        hairColor: '#5a4632',
        beard: 'stubble',
        mask: 'iron',
        headwear: 'crown',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'apron',
          color: '#555a68',
        },
        {
          piece: 'satchel',
          color: '#b8a678',
        },
      ],
    },
  },
  stats: {
    maxHp: 2394,
    armor: 46,
    magicResist: 42,
    moveSpeed: 1.5,
    turnSpeed: 360,
    attackDamage: 119,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 90,
    startingMana: 34,
  },
  abilities: {
    cast: {
      id: 'unlit_last_light_2',
      name: 'Last Light',
      headline: 'Shields and silences',
      description:
        'Allies within 2 cells gain a [shield:{0.0}] shield for [time:{0.0.durationSec}s]; enemies there take [magic:{1.0}] and are silenced for [time:{1.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'allies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'targetMaxHp',
                  value: 17,
                },
              },
              durationSec: 4,
            },
          ],
        },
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
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 135,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 1.8,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'ash_and_embers',
      name: 'Ash and Embers',
      role: 'Every third blow bursts in embers.',
      headline: 'Bursts every third blow',
      description:
        'Every {0.everyN}rd basic attack that hits him bursts: enemies within 1 cell take [magic:{0.0.0}].',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'damage',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 70,
                    },
                  },
                  damageType: 'magic',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['the_long_dark'],
  stars: 2,
  rarity: 'legendary',
});
