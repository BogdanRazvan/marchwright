import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'priest',
  name: 'Priest',
  faction: 'templars',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A short-range healer dressed as a priest (a dark recolour of the mage robe until a priest asset is added).
    body: 'Mage',
    props: ['Spellbook_open', '1H_Wand', 'Mage_Cape'],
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
    hue: 230,
    accentHue: null,
    tone: 0.5,
    gild: false,
    color: '#d8c98f',
    height: 1.05,
    projectile: 'orb',
    feel: { weight: 0.85, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.85, torso: 1.2, arms: 0.95, bulk: 0.8, hips: 1, hunch: 0.2 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'gaunt',
        skin: '#d8c0a8',
        nose: 'long',
        brow: 0.6,
        eyes: 'hollow',
        hair: 'bald',
        ears: 'big',
        headwear: 'skullcap',
        headwearColor: '#7a1a16',
      },
      garb: [
        { piece: 'robe', color: '#d8d0bc' },
        { piece: 'collar', color: '#7a1a16' },
        { piece: 'tome', color: '#3a2018' },
      ],
    },
  },
  stats: {
    maxHp: 2150, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 135, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'holy_medicine',
      name: 'Medicine',
      description:
        'Heals the most hurt ally within {0.target.maxDistance} cells for [heal:{0.0} health], plus [heal:{0.1} health/s] for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', maxDistance: 5 },
          effects: [
            { type: 'heal', amount: { flat: 230 } },
            { type: 'hot', id: 'remedy', hps: { flat: 40 }, durationSec: 4 },
          ],
        },
      ],
    },
    passive: {
      id: 'searing_faith',
      name: 'Searing Faith',
      role: 'Whoever he heals strikes back with fire.',
      description:
        'Each cast also blesses the most hurt ally: for [time:{0.0.0.buff.durationSec}s], its attacks add [burn:{0.0.0.buff.triggers.0.steps.0.effects.0.perSec}] for [time:{0.0.0.buff.triggers.0.steps.0.effects.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'lowest', team: 'allies', by: 'hpPct', maxDistance: 5 },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'searing_faith',
                    durationSec: 5,
                    stacking: 'refresh',
                    triggers: [
                      {
                        trigger: 'onAttackHit',
                        steps: [
                          {
                            target: { kind: 'eventTarget' },
                            effects: [{ type: 'ailment', element: 'fire', dps: { flat: 45 } }],
                          },
                        ],
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['cardinal'],
  stars: 2,
  rarity: 'rare',
});
