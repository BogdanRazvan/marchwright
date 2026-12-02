import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'scout',
  name: 'Scout',
  faction: 'templars',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    // A fast rider in leather armor with a spear, on a bay horse.
    body: 'Rogue',
    props: ['Spear'],
    clips: {
      idle: '2H_Melee_Idle',
      // Mounted: the rider sits its idle while the horse runs.
      run: '2H_Melee_Idle',
      attack: '2H_Melee_Attack_Stab',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Chop',
      cast: '2H_Melee_Attack_Spin',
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#d8c98f',
    height: 1,
    projectile: null,
    feel: { weight: 1.0, impact: '#ffe08a', debris: 'holy' },
    mount: { animal: 'Horse', coat: '#6b3a24', mane: null, cloth: '#3f6f4f', trim: null },
    figure: {
      build: { head: 0.5, legs: 2.1, torso: 1.2, arms: 1.05, bulk: 0.8, hips: 0.8, hunch: 0.1 },
      head: {
        shape: 'gaunt',
        skin: '#b48c64',
        nose: 'hook',
        brow: 0.5,
        eyes: 'slits',
        hair: 'short',
        hairColor: '#2a2018',
        beard: 'stubble',
        headwear: 'coif',
        headwearColor: '#7a7e84',
      },
      garb: [
        { piece: 'scarf', color: '#7a1a16' },
        { piece: 'satchel', color: '#4a3020' },
      ],
    },
  },
  stats: {
    maxHp: 650, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.4, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 55, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    // Passive only: no mana, so this placeholder (every unit names an ability) is never cast.
    cast: {
      id: 'scout_none',
      name: 'Harry',
      description: 'No active ability.',
      headline: 'No active',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
    passive: {
      id: 'harry',
      name: 'Harry',
      role: 'Rides down the archers and ties them up.',
      description: 'Goes for the nearest ranged enemy; each hit [stun:taunts 1.5s] and [frost:chills].',
      headline: 'Hunts archers',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'taunt', durationSec: 1.5 }] }],
        },
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'dot',
                  id: 'frost',
                  dps: { flat: 25 },
                  durationSec: 2,
                  damageType: 'magic',
                  stats: { pct: { attackSpeed: -30, moveSpeed: -55 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['knight'],
  stars: 1,
  rarity: 'rare',
  /** Attack priority. */
  targeting: 'rangedFirst',
});
