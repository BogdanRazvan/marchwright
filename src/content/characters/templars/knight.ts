import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'knight',
  name: 'Knight',
  faction: 'templars',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A tanky rider in heavy armor with sword and shield, on a black horse.
    body: 'Knight',
    props: ['1H_Sword', 'Badge_Shield', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      // Mounted: the rider sits its idle while the horse runs.
      run: 'Idle',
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#d8c98f',
    height: 1.05,
    projectile: null,
    feel: { weight: 1.05, impact: '#ffe08a', debris: 'holy' },
    mount: { animal: 'Horse', coat: '#43362f', mane: '#17120f', cloth: '#2f4a6b', trim: null },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.2, arms: 1.05, bulk: 1.15, hips: 1, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'square',
        skin: '#cfa98a',
        nose: 'broad',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#8a6a3a',
        scar: true,
        headwear: 'greathelm',
        headwearColor: '#7a7e84',
      },
      garb: [
        { piece: 'tabard', color: '#d8d0bc' },
        { piece: 'pauldrons', color: '#7a7e84' },
      ],
    },
  },
  stats: {
    maxHp: 1480, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2, // cells per second
    turnSpeed: 264, // degrees per second
    attackDamage: 115, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'knight_heavy_blow',
      name: 'Heavy Blow',
      description: '[dmg:{0.0} damage], [stun:stun {0.1}s].',
      headline: 'Stunning hit',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 280, ap: true } },
            { type: 'stun', durationSec: 1.5 },
          ],
        },
      ],
    },
    passive: {
      id: 'challenge',
      name: 'Challenge',
      role: "Draws the enemy's blades onto himself.",
      description: 'Each hit [stun:taunts] its target for [time:2s].',
      headline: 'Forces enemies onto him',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'taunt', durationSec: 2 }] }],
        },
      ],
    },
  },
  upgrade: ['knight_brother'],
  stars: 2,
  rarity: 'rare',
});
