import { defineCharacter } from '../define';

/** The Northmen Fimbul line (spec 0049): the Winter Lord, a crown of rime, a cloak of snow, a staff tipped with ice. */
export default defineCharacter({
  id: 'winter_lord',
  name: 'Winter Lord',
  faction: 'northmen',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    // A circlet of rime, a snow white cloak and a staff tipped with ice.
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
    gild: false,
    color: '#c8ecff',
    height: 1.04,
    projectile: 'orb',
    feel: { weight: 1.0, impact: '#e6f6ff', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.25, arms: 1.05, bulk: 1.0, hips: 1, hunch: 0.1 },
      head: {
        shape: 'long',
        skin: '#e2c6b0',
        nose: 'hook',
        brow: 0.65,
        jaw: 'strong',
        eyes: 'glow',
        hair: 'braid',
        hairColor: '#e4ecf2',
        beard: 'forked',
        headwear: 'circlet',
        headwearColor: '#bfe6ff',
      },
      garb: [
        { piece: 'robe', color: '#e8f0f6' },
        { piece: 'mantle', color: '#ffffff' },
        { piece: 'gorget', color: '#9ad8ff' },
      ],
    },
  },
  stats: {
    maxHp: 1900, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 112, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'blizzard_lord',
      name: 'Blizzard',
      description:
        'Strikes the most crowded 3×3 group of enemies for [magic:{0.0} magic damage] and [frost:{0.1.perSec}] for [time:{0.1.durationSec}s]. Then the storm hits the biggest crowd again for [magic:{1.0.steps.0.effects.0.effects.0}].',
      steps: [
        {
          target: { kind: 'area', center: 'densest', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 320 } },
            { type: 'ailment', element: 'frost', dps: { flat: 35 } },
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
                      effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 100 } }],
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
        'Every [time:{0.intervalSec}s], gives the next enemy row [frost:{0.0.0.chill.perSec}] for [time:{0.0.0.chill.durationSec}s]. He goes row by row from front to back, then starts over.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2.5,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'winterPulse',
                  chill: { type: 'ailment', element: 'frost', dps: { flat: 35 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['fimbul_king'],
  stars: 2,
  rarity: 'legendary',
});
