import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0040): the top of the rune line. */
export default defineCharacter({
  id: 'galdr_elder',
  name: 'Galdr Elder',
  faction: 'northmen',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // Antlers, frost-lit eyes, a long white braided beard, a white fur mantle over a dark robe, a rune staff.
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
    tone: 0.7,
    gild: true,
    color: '#9ad8ff',
    height: 1.2,
    projectile: 'orb',
    feel: {
      weight: 1.1,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.52, legs: 2.05, torso: 1.35, arms: 1.2, bulk: 1.05, hips: 1.1, hunch: 0.25 },
      head: {
        shape: 'long',
        skin: '#eed2bc',
        nose: 'hook',
        brow: 0.85,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#9ad8ff',
        hair: 'long',
        hairColor: '#ece8e0',
        beard: 'braided',
        headwear: 'antlers',
        headwearColor: '#d8d0bc',
      },
      garb: [
        { piece: 'robe', color: '#2e3640' },
        { piece: 'mantle', color: '#d8d4cc' },
        { piece: 'beads', color: '#9ad8ff' },
      ],
    },
  },
  stats: {
    maxHp: 2800, // health
    armor: 28, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 235, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'galdr_elder_runes',
      name: 'Rune Storm',
      // The gust (2026-12-01, from the Runemaster): throws the target back so it must cross the runes.
      description:
        'Gust: target [stun:{0.0} cells back]. {1.0} runes for [time:{1.0.durationSec}s]: step on one, [stun:root {1.0.step.0}s] + [dmg:{1.0.step.1}]; else [dmg:{1.0.burst.0}] + [frost:chill]. One goes off: all burst.',
      headline: 'Chain rune traps',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [{ type: 'knockback', cells: 2, stunIfBlocked: 1.5 }],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'rune',
              count: 4,
              durationSec: 5,
              step: [
                { type: 'root', durationSec: 2.5 },
                { type: 'damage', damageType: 'magic', amount: { flat: 480, ap: true } },
              ],
              burst: [{ type: 'damage', damageType: 'magic', amount: { flat: 320, ap: true } }, frost(60, 3)],
              manaOnTrigger: 20,
              chain: true,
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** The rune line stops at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
