import { defineCharacter } from '../define';
import { ELEMENTS } from '../../elements';

/** The Northmen Fimbul line (spec 0049): an ice priest with a staff of frozen wood, a white fox pelt, frost in his beard. */
export default defineCharacter({
  id: 'ice_priest',
  name: 'Ice Priest',
  faction: 'northmen',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A staff of frozen wood, a white fox pelt and a book of winter runes.
    body: 'Mage',
    props: ['2H_Staff', 'Spellbook'],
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
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.9, impact: '#e6f6ff', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1.0, bulk: 0.9, hips: 1, hunch: 0.15 },
      head: {
        shape: 'gaunt',
        skin: '#e6ccb8',
        nose: 'long',
        brow: 0.55,
        jaw: 'pointed',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#c8d4dc',
        beard: 'long',
      },
      garb: [
        { piece: 'robe', color: '#d8e4ec' },
        { piece: 'mantle', color: '#f0f2f4' },
        { piece: 'beads', color: '#9ad8ff' },
      ],
    },
  },
  stats: {
    maxHp: 900, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 55, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'blizzard',
      name: 'Blizzard',
      description:
        'Calls a blizzard on the tightest knot of enemies: {0.0} magic damage to each in a 3 by 3 area, and chilled for {0.1.durationSec}s ({0.1} frost damage a second, slower).',
      steps: [
        {
          target: { kind: 'area', center: 'densest', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 150, ap: true } },
            {
              type: 'dot',
              id: 'winter',
              dps: { flat: 20 },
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
        'Every {0.intervalSec}s the winter falls on the next row of enemies, front to back: each is chilled for {0.0.0.chill.durationSec}s ({0.0.0.chill.dps.flat} frost damage a second, slower).',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 3,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'winterPulse',
                  chill: {
                    type: 'dot',
                    id: 'winter',
                    dps: { flat: 20 },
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
  upgrade: ['winter_lord'],
  stars: 1,
  rarity: 'legendary',
});
