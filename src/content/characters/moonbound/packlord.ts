import { defineCharacter } from '../define';
import { hamstring } from '../../wolfSkills';

/** The top of the Pack Runner line (spec 0120): one howl and the pack runs with him. */
export default defineCharacter({
  id: 'packlord',
  name: 'Packlord',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'support'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Knight_Cape'],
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
    hue: 30,
    accentHue: 225,
    tone: 0.75,
    gild: true,
    color: '#5c6e9a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#e6c890',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.49,
        legs: 2.25,
        torso: 1.15,
        arms: 1.2,
        bulk: 0.9,
        hips: 0.86,
        hunch: 0.3,
      },
      head: {
        shape: 'long',
        skin: '#d8a878',
        nose: 'snout',
        brow: 1.0,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0c040',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#b88448',
        beard: 'goatee',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#4a5476',
        },
        {
          piece: 'loincloth',
          color: '#4a5476',
        },
        {
          piece: 'bracers',
          color: '#7a4e30',
        },
        {
          piece: 'collar',
          color: '#c6cad6',
        },
      ],
    },
  },
  stats: {
    maxHp: 4200,
    armor: 34,
    magicResist: 26,
    moveSpeed: 2.4,
    turnSpeed: 624,
    attackDamage: 290,
    attackSpeed: 1.0,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'run_down_packlord',
      name: 'Run Down',
      headline: 'On the weakest',
      description:
        'Leaps on the most hurt enemy for [dmg:{0.1}] and pins it [time:{0.2}s]; allies within {1.target.radius} cells attack [buff:{1.0.buff.stats.pct.attackSpeed}% faster] for [time:{1.0.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'enemies',
            by: 'hpPct',
          },
          effects: [
            {
              type: 'leap',
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
            {
              type: 'root',
              durationSec: 1.5,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'allies',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'pack_call',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 30,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    wolf: hamstring,
    passive: {
      id: 'pack_hunting',
      name: 'Pack Hunting',
      role: 'Bites hardest with the pack around.',
      headline: 'Hunts in packs',
      description:
        'Each hit bites again for [dmg:{0.0.0}] per other Moonbound beside the prey. Under {wolf.atPct}% he turns wolf, [heal:heals {wolf.healPct}%], {wolf.stats.pct.attackSpeed}% faster.',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackSpeed: 35,
            moveSpeed: 20,
          },
        },
      },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 25,
                    },
                  },
                  perPackmate: true,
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
