import { defineCharacter } from '../define';

/** The Legion's common skirmisher (spec 0116): pila that bend into the enemy's shields. */
export default defineCharacter({
  id: 'velite',
  name: 'Velite',
  faction: 'legion',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Spear'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Melee_Attack_Stab',
      cast: 'Throw',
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
    hue: 5,
    accentHue: 45,
    tone: 0.7,
    gild: false,
    color: '#a8323a',
    height: 1.0,
    projectile: 'harpoon',
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 2.1,
        torso: 1.05,
        arms: 1.0,
        bulk: 0.85,
        hips: 0.9,
        hunch: 0.0,
      },
      head: {
        shape: 'long',
        skin: '#8e5f3e',
        nose: 'small',
        eyes: 'dots',
        hair: 'wild',
        hairColor: '#2a1a10',
        headwear: 'none',
      },
      garb: [
        {
          piece: 'belt',
          color: '#5e4422',
        },
        {
          piece: 'quiver',
          color: '#7a5a30',
        },
      ],
    },
  },
  stats: {
    maxHp: 600,
    armor: 12,
    magicResist: 10,
    moveSpeed: 1.9,
    turnSpeed: 480,
    attackDamage: 58,
    attackSpeed: 0.8,
    range: 4,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'pilum_volley',
      name: 'Pilum Volley',
      headline: 'Bends their shields',
      description:
        'A pilum through a line of enemies: [dmg:{0.0}] and [buff:{0.1.buff.stats.flat.armor} armor] for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 160,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'bent_pilum',
                durationSec: 4,
                stats: {
                  flat: {
                    armor: -15,
                  },
                },
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'skirmisher',
      name: 'Skirmisher',
      role: 'Throws at whoever the line is already fighting.',
      headline: 'Strikes the engaged',
      description:
        '[dmg:{stats.flat.vsEngagedPct}% more damage] to an enemy standing next to one of your other units.',
      stats: {
        flat: {
          vsEngagedPct: 20,
        },
      },
    },
  },
  upgrade: ['pilum_hurler'],
  stars: 1,
  rarity: 'common',
});
