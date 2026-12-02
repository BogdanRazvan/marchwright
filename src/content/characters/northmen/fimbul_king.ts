import { defineCharacter } from '../define';
import { ELEMENTS } from '../../elements';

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
    maxHp: 4000, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 255, // per basic attack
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
        'Calls a blizzard on the tightest knot of enemies: {0.0} magic damage to each in a 3 by 3 area, and chilled for {0.1.durationSec}s ({0.1} frost damage a second, slower).',
      steps: [
        {
          target: { kind: 'area', center: 'densest', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 600, ap: true } },
            {
              type: 'dot',
              id: 'winter',
              dps: { flat: 45 },
              durationSec: 4,
              damageType: 'magic',
              stats: ELEMENTS.frost.slow,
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
        'Every {0.intervalSec}s the winter falls on the next row of enemies, front to back: each is chilled for {0.0.0.chill.durationSec}s ({0.0.0.chill.dps.flat} frost damage a second, slower). At this strength the winter kills: while he lives, a chilled enemy his team leaves under {shatterBelowPct}% health shatters at once (never a boss).',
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
                  chill: {
                    type: 'dot',
                    id: 'winter',
                    dps: { flat: 45 },
                    durationSec: 3,
                    damageType: 'magic',
                    stats: ELEMENTS.frost.slow,
                  },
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
