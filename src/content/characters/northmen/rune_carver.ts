import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0040): the unique line, the rune carvers: traps on the ground. */
export default defineCharacter({
  id: 'rune_carver',
  name: 'Rune Carver',
  faction: 'northmen',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    // A shaved head and goatee, a stone-grey robe under a fur pelt, a rune staff and a satchel of carved stones.
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 205,
    accentHue: 205,
    tone: 0.5,
    gild: false,
    color: '#9ad8ff',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.25, arms: 1.1, bulk: 0.95, hips: 1.0, hunch: 0.2 },
      head: {
        shape: 'dome',
        skin: '#e8c8ac',
        nose: 'small',
        brow: 0.4,
        jaw: 'none',
        eyes: 'hollow',
        hair: 'shaved',
        hairColor: '#b8a070',
        beard: 'goatee',
      },
      garb: [
        { piece: 'robe', color: '#5a5048' },
        { piece: 'satchel', color: '#4a3a2a' },
        { piece: 'beads', color: '#9ad8ff' },
      ],
    },
  },
  stats: {
    maxHp: 880, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 80, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rune_carver_runes',
      name: 'Carve Runes',
      description:
        'Carves {0.0} runes on the ground beside his target for {0.0.durationSec}s. An enemy that steps on one, on foot or pushed or dragged across it, is rooted for {0.0.step.0}s and takes {0.0.step.1} damage. A rune nobody steps on bursts when its time runs out: {0.0.burst.0} damage to every enemy on or next to it, chilled for {0.0.burst.1.durationSec}s ({0.0.burst.1} frost damage a second, slowed).',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'rune',
              count: 2,
              durationSec: 5,
              step: [
                { type: 'root', durationSec: 1.5 },
                { type: 'damage', damageType: 'magic', amount: { flat: 170, ap: true } },
              ],
              burst: [{ type: 'damage', damageType: 'magic', amount: { flat: 110, ap: true } }, frost(20, 3)],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['runemaster'],
  stars: 1,
  rarity: 'unique',
});
