import { defineCharacter } from '../define';

/** The Coven's unique witch (spec 0115): she keeps a black cat, and her spell sends it at the most hexed enemy. */
export default defineCharacter({
  id: 'hearth_witch',
  name: 'Hearth Witch',
  faction: 'coven',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // A hearth witch: a red braid, an apron over the robe, a bone charm, a short wand.
    body: 'Mage',
    props: ['1H_Wand'],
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
    hue: 285,
    accentHue: 30,
    tone: 0.55,
    gild: false,
    color: '#b07ae0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.6, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.55, legs: 1.85, torso: 1.05, arms: 0.95, bulk: 1.05, hips: 1.15, hunch: 0.1 },
      head: {
        shape: 'round',
        skin: '#d8a882',
        nose: 'broad',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#a0442a',
      },
      garb: [
        { piece: 'apron', color: '#b8a890' },
        { piece: 'robe', color: '#5a2e6e' },
        { piece: 'beads', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 570, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 37, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 50, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'black_cat',
      name: 'Black Cat',
      description:
        'Calls her black cat if it is not standing. The cat pounces on the most hexed enemy in reach, and she curses that enemy for [magic:{1.1}].',
      headline: 'Her cat pounces',
      steps: [
        {
          target: { kind: 'self' },
          effects: [{ type: 'summon', unit: 'black_cat', count: 1, max: 1, full: [] }],
        },
        {
          target: { kind: 'mostHexed' },
          effects: [
            { type: 'pounce', unit: 'black_cat', effects: [] },
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 120 } } },
          ],
        },
      ],
    },
    passive: {
      id: 'nine_lives',
      name: 'Nine Lives',
      role: 'Her fallen cat comes back.',
      description: 'When her cat falls, it comes back beside her [time:{0.0.0.delaySec}s] later.',
      headline: 'Cats come back',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'summon', unit: 'black_cat', count: 1, max: 1, delaySec: 6 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['hollow_witch'],
  stars: 1,
  rarity: 'unique',
});
