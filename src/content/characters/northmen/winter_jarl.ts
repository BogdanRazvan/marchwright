import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0033): the top of the raider line. */
export default defineCharacter({
  id: 'winter_jarl',
  name: 'Winter Jarl',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: false,
  looks: {
    // A wolf-pelt mantle, a silver circlet, a long white beard and a greataxe.
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    accentHue: null,
    tone: 0.7,
    gild: true,
    color: '#5fa8d3',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.52, legs: 2.1, torso: 1.45, arms: 1.25, bulk: 1.3, hips: 1.1, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#e6c4a6',
        nose: 'long',
        brow: 0.8,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#e8e4dc',
        beard: 'long',
        headwear: 'circlet',
        headwearColor: '#c8ccd4',
      },
      garb: [
        { piece: 'mantle', color: '#d8d4cc' },
        { piece: 'shoulderCape', color: '#2e4e6e' },
        { piece: 'chains', color: '#c0c4cc' },
      ],
    },
  },
  stats: {
    maxHp: 2500, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 185, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rime_axe_storm',
      name: 'Rime Axe',
      description:
        'Cleaves: {1.0} damage to his target and {0.0} to up to two enemies beside it, all chilled for {0.1.durationSec}s ({0.1} frost damage a second, slowed). A gust hurls his target back {1.2} cell, stunning it {1.2.stunIfBlocked}s if it cannot move.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: false,
            max: 2,
          },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 260, ap: true } },
            frost(60, 3),
          ],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 480, ap: true } },
            frost(60, 3),
            { type: 'knockback', cells: 1, stunIfBlocked: 1.5 },
          ],
        },
      ],
    },
    passive: {
      id: 'bite_of_winter',
      name: 'Bite of Winter',
      role: 'Hits the frozen hardest.',
      description: 'His basic attacks on a chilled enemy deal {0.0.0} extra.',
      triggers: [
        {
          trigger: 'onAttackHit',
          targetHas: 'frost',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 35 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** The raider line stops at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
