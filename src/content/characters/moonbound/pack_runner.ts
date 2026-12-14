import { defineCharacter } from '../define';
import { hamstring } from '../../wolfSkills';

/** The Moonbound's rare hunter (spec 0120): runs down the weakest with the pack. */
export default defineCharacter({
  id: 'pack_runner',
  name: 'Pack Runner',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', '1H_Sword_Offhand'],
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
    hue: 35,
    accentHue: 225,
    tone: 0.75,
    gild: false,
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
        head: 0.5,
        legs: 2.15,
        torso: 1.05,
        arms: 1.1,
        bulk: 0.8,
        hips: 0.82,
        hunch: 0.18,
      },
      head: {
        shape: 'gaunt',
        skin: '#e0b890',
        nose: 'small',
        brow: 0.6,
        jaw: 'pointed',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#b88448',
        beard: 'none',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#7884a8',
        },
        {
          piece: 'loincloth',
          color: '#4a5476',
        },
      ],
    },
  },
  stats: {
    maxHp: 810,
    armor: 18,
    magicResist: 14,
    moveSpeed: 2.4,
    turnSpeed: 624,
    attackDamage: 53,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'run_down',
      name: 'Run Down',
      headline: 'On the weakest',
      description: 'Leaps on the most hurt enemy and bites for [dmg:{0.1}].',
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
  upgrade: ['pack_stalker'],
  stars: 1,
  rarity: 'rare',
});
