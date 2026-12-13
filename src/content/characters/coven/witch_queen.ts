import { defineCharacter } from '../define';

/** The Cauldron Crone at 2 stars (spec 0115): the spilled brew roots. */
export default defineCharacter({
  id: 'witch_queen',
  name: 'Witch Queen',
  faction: 'coven',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: false,
  attackDamageType: 'magic',
  looks: {
    // A violet crown of twigs over grey hair, glowing green eyes, a moss mantle.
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
    gild: false,
    color: '#7aa048',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#b4e07a', debris: 'shadow' },
    figure: {
      build: { head: 0.56, legs: 1.8, torso: 1.2, arms: 1.0, bulk: 1.15, hips: 1.2, hunch: 0.35 },
      head: {
        shape: 'long',
        skin: '#b0a088',
        nose: 'hook',
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#b4e07a',
        hair: 'long',
        hairColor: '#4a4a40',
        headwear: 'crown',
        headwearColor: '#6a3aa0',
      },
      garb: [
        { piece: 'robe', color: '#44206e' },
        { piece: 'mantle', color: '#3a4a26' },
        { piece: 'beads', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 2900, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 420, // degrees per second
    attackDamage: 215, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'doom_brew_witch_queen',
      name: 'Doom Brew',
      description:
        'The most hexed enemy bursts now; its [hex:hex stacks] pass to enemies within {0.0.radius} cells, [time:rooted {0.0.root}s]. Without a Coven tier: [magic:{0.0.otherwise.0}].',
      headline: 'Every curse comes due',
      steps: [
        {
          target: { kind: 'mostHexed' },
          effects: [
            {
              type: 'doomBrew',
              radius: 2,
              root: 1,
              otherwise: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 320 } },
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
  upgrade: ['queen_of_hollows'],
  stars: 2,
  rarity: 'legendary',
});
