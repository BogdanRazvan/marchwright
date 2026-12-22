import { defineCharacter } from '../define';

/** Warden of Ashes, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'warden_of_ashes',
  name: 'Warden of Ashes',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Greatsword'],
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
    hue: 255,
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
        head: 0.5,
        legs: 1.54,
        torso: 1.3,
        arms: 1.15,
        bulk: 1.35,
        hips: 1.19,
        hunch: 0.09,
      },
      head: {
        shape: 'round',
        skin: '#e0c2a0',
        nose: 'small',
        brow: 0.2,
        jaw: 'none',
        eyes: 'dots',
        ears: 'none',
        hair: 'bun',
        hairColor: '#6a5a44',
        mask: 'veil',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#4a505e',
        },
        {
          piece: 'bracers',
          color: '#cdbb88',
        },
        {
          piece: 'skirt',
          color: '#4a505e',
        },
      ],
    },
  },
  stats: {
    maxHp: 1050,
    armor: 36,
    magicResist: 34,
    moveSpeed: 1.5,
    turnSpeed: 360,
    attackDamage: 52,
    attackSpeed: 0.68,
    range: 1,
    maxMana: 90,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'unlit_last_light',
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
                  value: 12,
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
                  value: 92,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 1.4,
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
                      value: 42,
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
  upgrade: ['ash_sovereign'],
  stars: 1,
  rarity: 'legendary',
});
