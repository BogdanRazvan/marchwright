import { defineCharacter } from '../define';
import { bleed, frost } from '../../elements';

/** Northmen (spec 0039): the top of the harpoon line. */
export default defineCharacter({
  id: 'sea_wolf_jarl',
  name: 'Sea Wolf Jarl',
  faction: 'northmen',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // A whale-bone crown, a long white beard, chains over a dark sea-blue pelt and a long harpoon.
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Melee_Attack_Stab',
      cast: 'Throw',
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
    hue: 200,
    accentHue: 205,
    tone: 0.7,
    gild: true,
    color: '#4a7a9a',
    height: 1.2,
    projectile: 'harpoon',
    feel: {
      weight: 1.3,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.52, legs: 2.1, torso: 1.45, arms: 1.3, bulk: 1.25, hips: 1.1, hunch: 0 },
      head: {
        shape: 'gaunt',
        skin: '#e6c4a6',
        nose: 'hook',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#ece8e0',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#ece4d0',
      },
      garb: [
        { piece: 'mantle', color: '#3e4e5a' },
        { piece: 'chains', color: '#c0c4cc' },
        { piece: 'beads', color: '#e8e0cc' },
      ],
    },
  },
  stats: {
    maxHp: 2900, // health
    armor: 36, // reduces physical damage (basic attacks, bleed)
    magicResist: 24, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 230, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'harpoon_jarl',
      name: 'Harpoon',
      description:
        'Hurls a harpoon at the farthest enemy: {0.0} damage, a bleed of {0.1} for each cell it moves over {0.1.durationSec}s, and drags it {0.2} cells toward him. Up to {1.target.max} enemies beside it where it lands take {1.0} damage and are chilled for {1.1.durationSec}s ({1.1} frost damage a second, slowed).',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 480, ap: true } },
            bleed(90, 4),
            { type: 'pull', cells: 3 },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'previous',
            radius: 1,
            team: 'enemies',
            includeCenter: false,
            max: 2,
          },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 200, ap: true } },
            frost(50, 3),
          ],
        },
      ],
    },
    passive: {
      id: 'barbed',
      name: 'Barbed',
      role: 'Tears open what is already bleeding.',
      description: 'His basic attacks on a bleeding enemy deal {0.0.0} extra.',
      triggers: [
        {
          trigger: 'onAttackHit',
          targetHas: 'bleed',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 60 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** The harpoon line stops at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
