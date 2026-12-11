import { defineCharacter } from '../define';

/** Wild hair, a pair of magnifying lenses and a pack full of tools (spec 0112) */
export default defineCharacter({
  id: 'tinkerer',
  name: 'Tinkerer',
  faction: 'dwarves',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Melee_Attack_Chop',
      attack3: 'Spellcast_Shoot',
      cast: 'Use_Item',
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
    hue: 32,
    accentHue: null,
    tone: 0.8,
    gild: false,
    color: '#c9853e',
    height: 0.78,
    projectile: 'cog',
    feel: { weight: 0.9, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.3, torso: 1, arms: 0.95, bulk: 0.95, hips: 1, hunch: 0.2 },
      head: {
        shape: 'round',
        skin: '#cf9a78',
        nose: 'broad',
        eyes: 'lens',
        eyeColor: '#9fe8ff',
        hair: 'wild',
        hairColor: '#b85a28',
        beard: 'mustache',
      },
      garb: [
        { piece: 'satchel', color: '#6a4a30' },
        { piece: 'bracers', color: '#c9853e' },
      ],
    },
  },
  stats: {
    maxHp: 610, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 40, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 35, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'clockwork_turret_call',
      name: 'Clockwork Turret',
      description:
        'Builds a small turret that fires fast and breaks easily, at most {0.0.max} at once. With {0.0.max} standing, [heal:repairs] them instead.',
      headline: 'Builds a turret',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'clockwork_turret',
              count: 1,
              max: 2,
              full: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 100 } } }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'spare_parts',
      name: 'Spare Parts',
      role: 'Builds machines to fight and to be shot at.',
      description: 'When one of his machines breaks, he gains [buff:{0.0.0} mana].',
      headline: 'Scrap turns to mana',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 20 } }] }],
        },
      ],
    },
  },
  upgrade: ['machinist'],
  stars: 1,
  rarity: 'rare',
});
