import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0040): the Rune Carver evolved. */
export default defineCharacter({
  id: 'runemaster',
  name: 'Runemaster',
  faction: 'northmen',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // A grey hood, frost-lit eyes and a forked beard, a robe hung with chains, a rune staff.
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
    tone: 0.6,
    gild: false,
    color: '#9ad8ff',
    height: 1.1,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 2.0, torso: 1.3, arms: 1.15, bulk: 1.0, hips: 1.05, hunch: 0.15 },
      head: {
        shape: 'round',
        skin: '#e0bca0',
        nose: 'long',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#9ad8ff',
        hair: 'bun',
        hairColor: '#8a6a48',
        beard: 'forked',
        headwear: 'hood',
        headwearColor: '#4e5a62',
      },
      garb: [
        { piece: 'robe', color: '#3e4650' },
        { piece: 'chains', color: '#a0a8b0' },
        { piece: 'satchel', color: '#4a3a2a' },
      ],
    },
  },
  stats: {
    maxHp: 1534, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 140, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'runemaster_runes',
      name: 'Rune Gale',
      // Redesign (2026-12-01): runes carved beside a fighter standing still were never stepped on. A gust
      // now throws the target back first, and the runes land on the way back to the fight, so it must
      // cross them to re-engage.
      description:
        'Pushes his target {0.0} cells, carves {1.0} runes. Stepping on one deals [magic:{1.0.step.1} damage] and [stun:roots for {1.0.step.0}s]. After [time:{1.0.durationSec}s] they explode for [magic:{1.0.burst.0} damage], [frost:{1.0.burst.1.perSec}] for [time:{1.0.burst.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [{ type: 'knockback', cells: 2, stunIfBlocked: 1 }],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'rune',
              count: 3,
              durationSec: 5,
              step: [
                { type: 'root', durationSec: 2 },
                { type: 'damage', damageType: 'magic', amount: { flat: 300 } },
              ],
              burst: [{ type: 'damage', damageType: 'magic', amount: { flat: 260 } }, frost(35, 2)],
              manaOnTrigger: 10,
            },
          ],
        },
      ],
    },
  },
  upgrade: ['galdr_elder'],
  stars: 2,
  rarity: 'unique',
});
