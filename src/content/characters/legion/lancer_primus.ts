import { defineCharacter } from '../define';

/** The Velite line at 3 stars (spec 0116): pila that pin. */
export default defineCharacter({
  id: 'lancer_primus',
  name: 'Lancer Primus',
  faction: 'legion',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Spear', 'Knight_Cape'],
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
    tone: 0.8,
    gild: true,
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
        head: 0.5,
        legs: 2.2,
        torso: 1.15,
        arms: 1.15,
        bulk: 1.0,
        hips: 0.95,
        hunch: 0.05,
      },
      head: {
        shape: 'round',
        skin: '#c8946a',
        nose: 'broad',
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#1a1410',
        beard: 'mustache',
        headwear: 'crest',
        headwearColor: '#7a5a30',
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
        {
          piece: 'mantle',
          color: '#a8323a',
        },
        {
          piece: 'bracers',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2500,
    armor: 28,
    magicResist: 22,
    moveSpeed: 1.9,
    turnSpeed: 480,
    attackDamage: 220,
    attackSpeed: 0.85,
    range: 4,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'pilum_volley_lancer_primus',
      name: 'Pilum Volley',
      headline: 'Bends their shields',
      description:
        'A pilum through a line of enemies: [dmg:{0.0}] and [buff:{0.1.buff.stats.flat.armor} armor] for [time:{0.1.buff.durationSec}s], [stun:stunned {0.2}s]. A second hits the enemy nearest: [dmg:{1.0}].',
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
            {
              type: 'stun',
              durationSec: 0.75,
            },
          ],
        },
        {
          target: {
            kind: 'nearestTo',
            origin: 'currentTarget',
            team: 'enemies',
            count: 1,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 100,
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
          vsEngagedPct: 30,
        },
      },
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
