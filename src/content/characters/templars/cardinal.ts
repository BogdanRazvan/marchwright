import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'cardinal',
  name: 'Cardinal',
  faction: 'templars',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // A healer dressed as a cardinal, tending the front line (a red recolour of the mage robe until a cardinal asset is added).
    body: 'Mage',
    props: ['2H_Staff', 'Knight_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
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
    hue: 355,
    accentHue: null,
    tone: 1,
    gild: true,
    color: '#d8c98f',
    height: 1.12,
    projectile: 'orb',
    feel: { weight: 0.9, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 1.9, torso: 1.25, arms: 1, bulk: 1, hips: 1.25, hunch: 0.1 },
      parts: { torso: 'Mage', arms: 'Mage' },
      head: {
        shape: 'broad',
        skin: '#c48a6c',
        nose: 'broad',
        brow: 0.5,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#c8c0b0',
        headwear: 'mitre',
        headwearColor: '#7a1a16',
      },
      garb: [
        { piece: 'robe', color: '#7a1a16' },
        { piece: 'mantle', color: '#d8d0bc' },
        { piece: 'beads', color: '#c9a24a' },
      ],
    },
  },
  stats: {
    maxHp: 5110, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 239, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'benediction',
      name: 'Mass Blessing',
      description:
        "Heals up to {0.target.max} allies in the most hurt ally's row, splitting [heal:{0.0} health] evenly. They gain [buff:+{0.1.buff.stats.flat.armor} armor and +{0.1.buff.stats.flat.magicResist} magic resist] for [time:{0.1}s].",
      steps: [
        {
          target: { kind: 'row', team: 'allies', maxDistance: 6, max: 3 },
          effects: [
            { type: 'heal', amount: { flat: 640, split: true } },
            {
              type: 'buff',
              buff: {
                id: 'benediction',
                durationSec: 6,
                stacking: 'refresh',
                stats: { flat: { armor: 35, magicResist: 25 } },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'shepherd',
      name: 'Shepherd',
      role: 'Never strikes: every attack mends the front line.',
      description:
        'His attacks never hit enemies. They [heal:heal an ally] in range instead, hurt melee allies first.',
    },
  },
  upgrade: [],
  /** The templar lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
  /** Attack priority. */
  targeting: 'allies',
});
