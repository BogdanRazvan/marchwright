import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0033): the first common line, the raiders. */
export default defineCharacter({
  id: 'thrall_raider',
  name: 'Thrall Raider',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  // Out of the run pool until the Northmen have enough lines to reach their bonus (spec 0033).
  unlocked: false,
  looks: {
    // A fur cloak, a hand axe and a round shield.
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Round_Shield'],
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
    tone: 0.5,
    gild: false,
    color: '#5fa8d3',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 2.0, torso: 1.35, arms: 1.15, bulk: 1.1, hips: 1.0, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#e0b898',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#c8a060',
        beard: 'full',
      },
      garb: [
        { piece: 'mantle', color: '#8a7a64' },
        { piece: 'bracers', color: '#4a3a2a' },
        { piece: 'belt', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 620, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 64, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rime_axe',
      name: 'Rime Axe',
      description:
        'Cleaves: {1.0} damage to his target and {0.0} to up to two enemies beside it, all chilled for {0.1.durationSec}s ({0.1} frost damage a second, slowed).',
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
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 60, ap: true } }, frost(20, 3)],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 110, ap: true } },
            frost(20, 3),
          ],
        },
      ],
    },
  },
  upgrade: ['frost_raider'],
  stars: 1,
  rarity: 'common',
});
