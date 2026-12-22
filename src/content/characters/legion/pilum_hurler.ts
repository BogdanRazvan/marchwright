import { defineCharacter } from '../define';

/** The Velite, a step up (spec 0116): a second pilum. */
export default defineCharacter({
  id: 'pilum_hurler',
  name: 'Pilum Hurler',
  faction: 'legion',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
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
    tone: 0.75,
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
        head: 0.52,
        legs: 2.15,
        torso: 1.1,
        arms: 1.1,
        bulk: 0.95,
        hips: 0.9,
        hunch: 0.0,
      },
      head: {
        shape: 'gaunt',
        skin: '#f0d0b0',
        nose: 'long',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#6a4a2a',
        beard: 'goatee',
        headwear: 'skullcap',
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
          piece: 'scarf',
          color: '#a8323a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1260,
    armor: 20,
    magicResist: 16,
    moveSpeed: 1.9,
    turnSpeed: 480,
    attackDamage: 109,
    attackSpeed: 0.82,
    range: 4,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'pilum_volley_pilum_hurler',
      name: 'Pilum Volley',
      headline: 'Bends their shields',
      description:
        'A pilum through a line of enemies: [dmg:{0.0}] and [buff:{0.1.buff.stats.flat.armor} armor] for [time:{0.1.buff.durationSec}s]. A second hits the enemy nearest: [dmg:{1.0}].',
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
          vsEngagedPct: 25,
        },
      },
    },
  },
  upgrade: ['lancer_primus'],
  stars: 2,
  rarity: 'common',
});
