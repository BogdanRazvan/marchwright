import { defineCharacter } from '../define';

/** The Elves' wall: a walking oak, slow and heavy, whose bark hardens under a crowd. */
export default defineCharacter({
  id: 'oakheart',
  name: 'Oakheart',
  faction: 'elves',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  // Kept out of runs until the line can evolve, like the Swiftbow (2026-12-10).
  unlocked: false,
  looks: {
    // The hidden stand-in model: a hulking bark skinned figure. The game shows the drawn oak.
    body: 'Barbarian',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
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
    hue: 90,
    accentHue: null,
    tone: 0.5,
    gild: false,
    color: '#6a9a58',
    height: 1.2,
    projectile: null,
    feel: { weight: 1.45, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.5, legs: 1.5, torso: 1.6, arms: 1.35, bulk: 1.45, hips: 1.2, hunch: 0.2 },
      head: {
        shape: 'square',
        skin: '#5e4a36',
        nose: 'hook',
        brow: 1,
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'wild',
        hairColor: '#3a7038',
        beard: 'full',
        headwear: 'antlers',
        headwearColor: '#5e4a36',
      },
      garb: [
        { piece: 'mantle', color: '#3a7038' },
        { piece: 'sash', color: '#62a548' },
      ],
    },
  },
  stats: {
    maxHp: 1600, // health
    armor: 55, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.2, // cells per second
    turnSpeed: 264, // degrees per second (very slow)
    attackDamage: 110, // per basic attack
    attackSpeed: 0.4, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'grasping_roots',
      name: 'Grasping Roots',
      description: 'Enemies within {0.target.radius} cells are [stun:entangled and taunted {0.0}s].',
      headline: 'Root and taunt',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [
            { type: 'root', durationSec: 2 },
            { type: 'taunt', durationSec: 2 },
          ],
        },
      ],
    },
    passive: {
      id: 'barkskin',
      name: 'Barkskin',
      role: 'The more blades on it, the harder it gets.',
      description:
        'Each attack taken gives [buff:+{0.0.0.buff.stats.flat.armor} armor] for [time:{0.0.0.buff.durationSec}s], building up.',
      headline: 'Hardens under attack',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: { id: 'barkskin', durationSec: 5, stacking: 'stack', stats: { flat: { armor: 4 } } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  // The line's 2 and 3 star units are not made yet.
  lineEnds: true,
  stars: 1,
  rarity: 'legendary',
});
