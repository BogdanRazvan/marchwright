import { defineCharacter } from '../define';

/** The Northmen Fimbul line (spec 0049): the Fimbul King, a crown of ice, a beard of frost to his belt, the great winter in his staff. */
export default defineCharacter({
  id: 'fimbul_king',
  name: 'Fimbul King',
  faction: 'northmen',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    // A crown of ice, a frost white beard to his belt, the great winter in his staff.
    body: 'Mage',
    props: ['2H_Staff', 'Spellbook', 'Mage_Cape'],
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
    hue: 190,
    accentHue: 215,
    tone: 0.7,
    gild: true,
    color: '#c8ecff',
    height: 1.08,
    projectile: 'orb',
    feel: { weight: 1.1, impact: '#e6f6ff', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.3, arms: 1.1, bulk: 1.1, hips: 1, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#dcc0aa',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'wild',
        hairColor: '#f4f8fb',
        beard: 'braided',
        headwear: 'crown',
        headwearColor: '#d6f0ff',
      },
      garb: [
        { piece: 'robe', color: '#f4f8fb' },
        { piece: 'spikedPauldrons', color: '#9ad8ff' },
        { piece: 'gorget', color: '#bfe6ff' },
      ],
    },
  },
  stats: {
    maxHp: 3980, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 240, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'blizzard_king',
      name: 'Blizzard',
      description:
        'Strikes the most crowded 3×3 group of enemies for [magic:{0.0} magic damage] and [frost:{0.1.perSec}] for [time:{0.1.durationSec}s]. Then the storm hits the biggest crowd again for [magic:{1.0.steps.0.effects.0.effects.0}].',
      steps: [
        {
          target: { kind: 'area', center: 'densest', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 520 } },
            { type: 'ailment', element: 'frost', dps: { flat: 45 } },
          ],
        },
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'later',
              delaySec: 1.4,
              steps: [
                {
                  target: { kind: 'area', center: 'densest', radius: 0, team: 'enemies' },
                  effects: [
                    {
                      type: 'strike',
                      radius: 1,
                      delaySec: 0.6,
                      effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 220 } }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'fimbulwinter',
      name: 'Fimbulwinter',
      role: 'The great winter: chills the enemy rows one by one, front to back.',
      description:
        'Every [time:{0.intervalSec}s], gives the next enemy row [frost:{0.0.0.chill.perSec}] for [time:{0.0.0.chill.durationSec}s], front to back. Chilled ({ailment.frost.chilledAt}+ frost) enemies his team brings under {shatterBelowPct}% health [dmg:die] (not bosses).',
      shatterBelowPct: 15,
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'winterPulse',
                  chill: { type: 'ailment', element: 'frost', dps: { flat: 45 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Northmen lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
