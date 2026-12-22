import { defineCharacter } from '../define';

/** Oakheart at two stars: its roots drink from whoever they hold. */
export default defineCharacter({
  id: 'elder_oak',
  name: 'Elder Oak',
  faction: 'elves',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn oak, in autumn gold.
    body: 'Barbarian',
    props: ['Barbarian_Cape'],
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
    hue: 40,
    accentHue: null,
    tone: 0.6,
    gild: false,
    color: '#d07a24',
    height: 1.3,
    projectile: null,
    feel: { weight: 1.45, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.5, legs: 1.5, torso: 1.6, arms: 1.35, bulk: 1.45, hips: 1.3, hunch: 0.2 },
      head: {
        shape: 'square',
        skin: '#3a2c20',
        nose: 'hook',
        brow: 1,
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'wild',
        hairColor: '#d07a24',
        beard: 'long',
        headwear: 'antlers',
        headwearColor: '#3a2c20',
      },
      garb: [
        { piece: 'mantle', color: '#d07a24' },
        { piece: 'sash', color: '#62a548' },
      ],
    },
  },
  stats: {
    maxHp: 3700, // health
    armor: 75, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.2, // cells per second
    turnSpeed: 264, // degrees per second (very slow)
    attackDamage: 200, // per basic attack
    attackSpeed: 0.4, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'grasping_roots_elder',
      name: 'Grasping Roots',
      description:
        'Enemies within {0.target.radius} cells are [stun:entangled and taunted {0.0}s] and drained: [dmg:{0.2}]. It [heal:heals] all the health it drains.',
      headline: 'Root and drain',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [
            { type: 'root', durationSec: 2 },
            { type: 'taunt', durationSec: 2 },
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 60 } } },
          ],
        },
        {
          target: { kind: 'self' },
          effects: [{ type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 100 } } }],
        },
      ],
    },
    passive: {
      id: 'elder_bark',
      name: 'Elder Bark',
      role: 'The more blows it takes, the harder it gets.',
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
                  buff: { id: 'barkskin', durationSec: 5, stacking: 'stack', stats: { flat: { armor: 5 } } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['world_tree'],
  stars: 2,
  rarity: 'legendary',
});
