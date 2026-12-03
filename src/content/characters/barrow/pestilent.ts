import { defineCharacter } from '../define';
import { ELEMENTS } from '../../elements';

/** The Barrow Host (spec 0052): a pestilent alchemist, flasks strapped across his chest. */
export default defineCharacter({
  id: 'pestilent',
  name: 'Pestilent',
  faction: 'barrow',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['Flask', 'Skeleton_Minion_Cloak', 'Grave_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: 'Spellcast_Shoot',
      attack3: '1H_Ranged_Shoot',
      cast: 'Spellcast_Long',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 80,
    accentHue: 110,
    tone: 0.52,
    gild: false,
    color: '#acc08c',
    height: 0.95,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#d8e2c4',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.75,
        torso: 1.15,
        arms: 1.1,
        bulk: 0.95,
        hips: 1.0,
        hunch: 0.35,
      },
      head: 'own',
      garb: [
        {
          piece: 'vials',
          color: '#7cc044',
        },
        {
          piece: 'bandolier',
          color: '#3a3428',
        },
        {
          piece: 'apron',
          color: '#3e3a2e',
        },
        {
          piece: 'scarf',
          color: '#5a7450',
        },
      ],
    },
  },
  stats: {
    maxHp: 1550, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 115, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'plague_flask_pestilent',
      name: 'Plague Flask',
      headline: 'Poison a crowd',
      description:
        'Hits the thickest crowd: [magic:{0.0} magic damage] and [poison:plague {0.1}/s] for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'densest',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: 160,
                ap: true,
              },
            },
            {
              type: 'dot',
              id: 'plague',
              dps: {
                flat: 25,
              },
              durationSec: 5,
              damageType: 'magic',
              stats: ELEMENTS.poison.slow,
              burst: 1,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'corpse_burst',
      name: 'Corpse Burst',
      role: 'Every corpse he poisons poisons the next.',
      headline: 'Plague spreads on death',
      description:
        'Attacks [poison:plague {0.0.0}/s] for [time:{0.0.0.durationSec}s]; a plagued enemy that dies spreads it to enemies within {0.0.0.burst} cell.',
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
                  type: 'dot',
                  id: 'plague',
                  dps: {
                    flat: 25,
                  },
                  durationSec: 4,
                  damageType: 'magic',
                  stats: ELEMENTS.poison.slow,
                  burst: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['plague_lord'],
  stars: 2,
  rarity: 'unique',
});
