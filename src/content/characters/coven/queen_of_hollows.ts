import { defineCharacter } from '../define';

/** The Cauldron Crone at 3 stars (spec 0115): her brew bursts every hexed enemy at once. */
export default defineCharacter({
  id: 'queen_of_hollows',
  name: 'Queen of Hollows',
  faction: 'coven',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: false,
  attackDamageType: 'magic',
  looks: {
    // A bare skull face under a black crown, long white hair, glowing green eyes.
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 100,
    accentHue: 275,
    tone: 0.5,
    gild: true,
    color: '#7aa048',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#b4e07a', debris: 'shadow' },
    figure: {
      build: { head: 0.55, legs: 1.9, torso: 1.25, arms: 1.05, bulk: 1.2, hips: 1.2, hunch: 0.25 },
      head: {
        shape: 'skull',
        skin: '#c8c0a8',
        nose: 'none',
        eyes: 'glow',
        eyeColor: '#b4e07a',
        hair: 'long',
        hairColor: '#e8e4d8',
        headwear: 'crown',
        headwearColor: '#26103e',
      },
      garb: [
        { piece: 'robe', color: '#26103e' },
        { piece: 'mantle', color: '#44206e' },
        { piece: 'beads', color: '#cfc2a0' },
        { piece: 'sash', color: '#7aa048' },
      ],
    },
  },
  stats: {
    maxHp: 5500, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 48, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 420, // degrees per second
    attackDamage: 395, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'doom_brew_queen',
      name: 'Doom Brew',
      description:
        'Every hexed enemy bursts now; the [hex:hex stacks] of each pass to enemies within {0.0.radius} cells, [time:rooted {0.0.root}s]. Without a Coven tier: [magic:{0.0.otherwise.0}].',
      headline: 'Every curse comes due',
      steps: [
        {
          target: { kind: 'mostHexed' },
          effects: [
            {
              type: 'doomBrew',
              radius: 2,
              root: 1,
              all: true,
              otherwise: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 380 } },
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'coven_mother',
      name: 'Coven Mother',
      role: 'Every burst on her side feeds her next brew.',
      description: 'Each time an enemy hexed by her side bursts, she gains [buff:{0.0.0} mana].',
      headline: 'Bursts feed the brew',
      triggers: [
        {
          trigger: 'onHexBurst',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 10 } }] }],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'legendary',
  lineEnds: true,
});
