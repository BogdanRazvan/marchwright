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
    maxHp: 1800, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 165, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'runemaster_runes',
      name: 'Carve Runes',
      description:
        'Carves {0.0} runes on the ground beside his target for {0.0.durationSec}s. An enemy that steps on one, on foot or pushed or dragged across it, is rooted for {0.0.step.0}s and takes {0.0.step.1} damage. A rune nobody steps on bursts when its time runs out: {0.0.burst.0} damage to every enemy on or next to it, chilled for {0.0.burst.1.durationSec}s ({0.0.burst.1} frost damage a second, slowed). He gains {0.0.manaOnTrigger} mana each time one of his runes goes off.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'rune',
              count: 3,
              durationSec: 5,
              step: [
                { type: 'root', durationSec: 2 },
                { type: 'damage', damageType: 'magic', amount: { flat: 360, ap: true } },
              ],
              burst: [{ type: 'damage', damageType: 'magic', amount: { flat: 240, ap: true } }, frost(35, 3)],
              manaOnTrigger: 20,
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
