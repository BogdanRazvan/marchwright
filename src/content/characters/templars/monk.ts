import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'monk',
  name: 'Monk',
  faction: 'templars',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    // A short-range healer in monk clothes (a recoloured hood stands in until a robe asset is added).
    body: 'Rogue_Hooded',
    props: ['Spellbook'],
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
    hue: 30,
    accentHue: null,
    tone: 0.82,
    gild: false,
    color: '#d8c98f',
    height: 1,
    projectile: 'orb',
    feel: { weight: 0.8, impact: '#ffe08a', debris: 'holy' },
  },
  stats: {
    maxHp: 480, // health
    armor: 8, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 30, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'medicine',
      name: 'Medicine',
      description:
        'Gives medicine to the most hurt ally within 4 cells: heals {0.0} at once, then {0.1} per second for 4s.',
      steps: [
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', maxDistance: 4 },
          effects: [
            { type: 'heal', amount: { flat: 180, ap: true } },
            { type: 'hot', id: 'remedy', hps: { flat: 35, ap: true }, durationSec: 4 },
          ],
        },
      ],
    },
  },
  upgrade: ['priest'],
  stars: 1,
  rarity: 'rare',
});
