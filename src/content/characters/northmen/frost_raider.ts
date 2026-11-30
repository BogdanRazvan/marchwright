import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0033): the Thrall Raider evolved. */
export default defineCharacter({
  id: 'frost_raider',
  name: 'Frost Raider',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: false,
  looks: {
    // An iron cap, a frost-blue cape and two axes.
    body: 'Barbarian',
    props: ['1H_Axe', '1H_Axe_Offhand', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Slice_Diagonal',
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
    tone: 0.6,
    gild: false,
    color: '#5fa8d3',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 2.0, torso: 1.4, arms: 1.2, bulk: 1.2, hips: 1.05, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#d8b090',
        nose: 'hook',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'mane',
        hairColor: '#a8743c',
        beard: 'braided',
        scar: true,
        headwear: 'skullcap',
        headwearColor: '#7a8088',
      },
      garb: [
        { piece: 'shoulderCape', color: '#3e6a8e' },
        { piece: 'bracers', color: '#5a4a38' },
        { piece: 'belt', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 1400, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 105, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rime_axe_gust',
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
            { type: 'damage', damageType: 'physical', amount: { flat: 130, ap: true } },
            frost(35, 3),
          ],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 240, ap: true } },
            frost(35, 3),
            { type: 'knockback', cells: 1, stunIfBlocked: 1 },
          ],
        },
      ],
    },
  },
  upgrade: ['winter_jarl'],
  stars: 2,
  rarity: 'common',
});
