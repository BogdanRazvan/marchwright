import { defineCharacter } from '../define';

/** The Coven's legendary (spec 0115): her brew bursts the hex on the most cursed enemy and spills it on its neighbours. */
export default defineCharacter({
  id: 'cauldron_crone',
  name: 'Cauldron Crone',
  faction: 'coven',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // An old crone in moss green: a hood, a stirring paddle, an apron stained by the cauldron.
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook'],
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
      build: { head: 0.58, legs: 1.7, torso: 1.2, arms: 1.05, bulk: 1.25, hips: 1.25, hunch: 0.45 },
      head: {
        shape: 'gaunt',
        skin: '#a8b088',
        nose: 'hook',
        jaw: 'pointed',
        eyes: 'hollow',
        hair: 'long',
        hairColor: '#8a8a7a',
        headwear: 'hood',
        headwearColor: '#3a4a26',
      },
      garb: [
        { piece: 'robe', color: '#3a4a26' },
        { piece: 'apron', color: '#5e4a36' },
        { piece: 'beads', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 1100, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 420, // degrees per second
    attackDamage: 85, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'doom_brew',
      name: 'Doom Brew',
      description:
        'The most hexed enemy in reach bursts now; its [hex:hex stacks] pass to enemies within {0.0.radius} cells. With no Coven tier, the target takes [magic:{0.0.otherwise.0}].',
      headline: 'Every curse comes due',
      steps: [
        {
          target: { kind: 'mostHexed' },
          effects: [
            {
              type: 'doomBrew',
              radius: 2,
              otherwise: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 300 } },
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
  upgrade: ['witch_queen'],
  stars: 1,
  rarity: 'legendary',
});
