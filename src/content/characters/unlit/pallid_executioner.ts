import { defineCharacter } from '../define';

/** Pallid Executioner, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'pallid_executioner',
  name: 'Pallid Executioner',
  faction: 'unlit',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword', 'Knife_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 215,
    accentHue: 30,
    tone: 0.56,
    gild: true,
    color: '#555a68',
    height: 1,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c8ccd4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.84,
        torso: 1.06,
        arms: 1.07,
        bulk: 0.95,
        hips: 1.03,
        hunch: 0.12,
      },
      head: {
        shape: 'round',
        skin: '#b48c64',
        nose: 'none',
        brow: 0.45,
        jaw: 'pointed',
        eyes: 'dots',
        ears: 'none',
        hair: 'braid',
        hairColor: '#4a3626',
        headwear: 'circlet',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#4a505e',
        },
        {
          piece: 'belt',
          color: '#cdbb88',
        },
        {
          piece: 'pauldrons',
          color: '#4a505e',
        },
      ],
    },
  },
  stats: {
    maxHp: 4150,
    armor: 44,
    magicResist: 35,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 350,
    attackSpeed: 0.94,
    range: 1,
    maxMana: 70,
    startingMana: 23,
  },
  abilities: {
    cast: {
      id: 'unlit_quiet_cut_3',
      name: 'Quiet Cut',
      description:
        'Cuts the enemy with the least health, however far, for [dmg:{0.0}]. For [time:{0.1.buff.durationSec}s], all healing on it goes to her instead.',
      steps: [
        {
          target: { kind: 'lowest', team: 'enemies', by: 'hp' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 360 } },
              damageType: 'physical',
            },
            {
              type: 'buff',
              buff: { id: 'unlit_cut_off', durationSec: 5, stacking: 'refresh', healsCaster: true },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'next_throat',
      name: 'The Next Throat',
      role: 'One falls, and she is at the next.',
      description:
        '[dmg:+{stats.flat.critChance%} chance to crit]; crits strip shields. When an enemy she cut dies, she leaps to the weakest enemy and takes its healing for [time:{0.0.1.buff.durationSec}s].',
      stats: { flat: { critChance: 0.21 } },
      critStripsShield: true,
      triggers: [
        {
          trigger: 'onEnemyDeath',
          targetHas: 'unlit_cut_off',
          steps: [
            {
              target: { kind: 'lowest', team: 'enemies', by: 'hp' },
              effects: [
                { type: 'leap' },
                {
                  type: 'buff',
                  buff: { id: 'unlit_cut_off', durationSec: 5, stacking: 'refresh', healsCaster: true },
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
