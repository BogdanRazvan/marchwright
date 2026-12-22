import { defineCharacter } from '../define';
import { hamstring } from '../../wolfSkills';

/** The Pack Runner evolved (spec 0120): his prey can't run. */
export default defineCharacter({
  id: 'pack_stalker',
  name: 'Pack Stalker',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 6,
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
    hue: 33,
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
        legs: 2.2,
        torso: 1.1,
        arms: 1.15,
        bulk: 0.85,
        hips: 0.84,
        hunch: 0.25,
      },
      head: {
        shape: 'gaunt',
        skin: '#e0b890',
        nose: 'long',
        brow: 0.8,
        jaw: 'pointed',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'braid',
        hairColor: '#b88448',
        beard: 'goatee',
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
        {
          piece: 'bracers',
          color: '#7a4e30',
        },
      ],
    },
  },
  stats: {
    maxHp: 1980,
    armor: 26,
    magicResist: 20,
    moveSpeed: 2.4,
    turnSpeed: 624,
    attackDamage: 136,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'run_down_pack_stalker',
      name: 'Run Down',
      headline: 'On the weakest',
      description: "Leaps on the most hurt enemy and bites for [dmg:{0.1}]; it can't move for [time:{0.2}s].",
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
  upgrade: ['packlord'],
  stars: 2,
  rarity: 'rare',
});
