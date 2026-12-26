import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'knight_brother',
  name: 'Knight Brother',
  faction: 'templars',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // A tanky rider in heavy armor with a lance (a staff stands in until a lance asset is added), on
    // a white horse.
    body: 'Knight',
    props: ['2H_Staff', 'Knight_Cape'],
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
    gild: true,
    color: '#d8c98f',
    height: 1.12,
    projectile: null,
    feel: { weight: 1.1, impact: '#ffe08a', debris: 'holy' },
    mount: { animal: 'Horse', coat: '#dcd6cb', mane: '#c4bcad', cloth: '#a3242a', trim: '#d9a845' },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.2, arms: 1, bulk: 1.1, hips: 1, hunch: 0.1 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'gaunt',
        skin: '#a89c94',
        nose: 'hook',
        brow: 0.7,
        eyes: 'hollow',
        hair: 'tonsure',
        hairColor: '#8a8070',
        beard: 'long',
        headwear: 'coif',
        headwearColor: '#7a7e84',
      },
      garb: [
        { piece: 'tabard', color: '#1e1a18' },
        { piece: 'beads', color: '#d8d0bc' },
        { piece: 'pauldrons', color: '#7a7e84' },
      ],
    },
  },
  stats: {
    maxHp: 2921, // health
    armor: 80, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2, // cells per second
    turnSpeed: 264, // degrees per second
    attackDamage: 213, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
    damageTakenFromOthers: 0.55, // takes 55% damage from anyone but his target
  },
  abilities: {
    cast: {
      id: 'brother_heavy_blow',
      name: 'Heavy Blow',
      description: 'Strikes his target for [dmg:{0.0} damage] and [stun:stuns it for {0.1}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 520 } },
            { type: 'stun', durationSec: 1.5 },
          ],
        },
      ],
    },
    passive: {
      id: 'sworn_duel',
      name: 'Sworn Duel',
      role: 'Locks one foe in a duel and ignores the rest.',
      description:
        'His hits [stun:taunt] for [time:{0.0.0}s]. He takes [shield:45% less damage] from all but his target. When he kills, the enemy with the most attack damage [stun:must attack him] for [time:{1.0.0}s].',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'taunt', durationSec: 2 }] }],
        },
        {
          trigger: 'onKill',
          steps: [{ target: { kind: 'strongest' }, effects: [{ type: 'taunt', durationSec: 4 }] }],
        },
      ],
    },
  },
  upgrade: [],
  /** The templar lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
