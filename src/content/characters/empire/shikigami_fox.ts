import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0029): the Grand Onmyōji's paper fox spirit, quick claws in white paper. */
export default defineCharacter({
  id: 'shikigami_fox',
  name: 'Paper Fox',
  faction: 'empire',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 30,
    accentHue: null,
    tone: 1.1,
    gild: false,
    color: '#c0392b',
    height: 0.85,
    projectile: null,
    feel: { weight: 0.7, impact: '#ffd28a', debris: 'ember' },
    figure: {
      build: { head: 0.6, legs: 1.6, torso: 1, arms: 0.9, bulk: 0.75, hips: 0.75, hunch: 0.35 },
      head: {
        shape: 'long',
        skin: '#f2ece0',
        nose: 'snout',
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#ff5a3a',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#f2ece0',
      },
      garb: [
        { piece: 'scarf', color: '#b8322a' },
        { piece: 'beads', color: '#c9a24a' },
      ],
    },
  },
  stats: {
    maxHp: 900, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 90, // per basic attack
    attackSpeed: 1, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'fox_bite',
      name: 'Fox Bite',
      description: 'A paper spirit: it only fights with its claws.',
      headline: 'Paper claws',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
