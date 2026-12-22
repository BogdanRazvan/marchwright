import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'monk',
  name: 'Monk',
  faction: 'templars',
  class: 'mystic',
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
    figure: {
      build: { head: 0.54, legs: 1.8, torso: 1.15, arms: 0.95, bulk: 0.85, hips: 1.05, hunch: 0.15 },
      head: {
        shape: 'round',
        skin: '#c48a6c',
        nose: 'broad',
        brow: 0.3,
        eyes: 'dots',
        hair: 'tonsure',
        hairColor: '#5a4030',
        beard: 'stubble',
      },
      garb: [
        { piece: 'robe', color: '#4a3a2a' },
        { piece: 'beads', color: '#2a1a12' },
        { piece: 'belt', color: '#2a1e14' },
      ],
    },
  },
  stats: {
    maxHp: 739, // health
    armor: 8, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 37, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 65, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'medicine',
      name: 'Medicine',
      description:
        'Heals the most hurt ally within {0.target.maxDistance} cells for [heal:{0.0} health], then for another [heal:{0.1} health/s] for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', maxDistance: 4 },
          effects: [
            { type: 'heal', amount: { flat: 140 } },
            { type: 'hot', id: 'remedy', hps: { flat: 30 }, durationSec: 4 },
          ],
        },
      ],
    },
    passive: {
      id: 'laying_of_hands',
      name: 'Laying of Hands',
      role: 'Every blow he lands mends the nearest wound.',
      description:
        'His attacks also heal the most hurt ally within {0.0.target.maxDistance} cells, himself included, for [heal:{0.0.0.amount.pct.value}% of the damage dealt].',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
                maxDistance: 2,
                includeSelf: true,
                hurtOnly: true,
              },
              effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 30 } } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['priest'],
  stars: 1,
  rarity: 'rare',
});
