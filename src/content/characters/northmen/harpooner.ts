import { defineCharacter } from '../define';
import { bleed } from '../../elements';

/** Northmen (spec 0039): the rare line, the harpoon throwers. */
export default defineCharacter({
  id: 'harpooner',
  name: 'Harpooner',
  faction: 'northmen',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    // A seal-skin pelt, black braids and a harpoon.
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
    tone: 0.5,
    gild: false,
    color: '#4a7a9a',
    height: 1.0,
    projectile: 'harpoon',
    feel: {
      weight: 1.0,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.3, arms: 1.15, bulk: 1.0, hips: 0.95, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#e0bca0',
        nose: 'long',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#2a2420',
        beard: 'stubble',
      },
      garb: [
        { piece: 'mantle', color: '#7a7a72' },
        { piece: 'scarf', color: '#4e5a62' },
        { piece: 'belt', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 762, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 12, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 67, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 65, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'harpoon',
      name: 'Harpoon',
      description:
        'Throws a harpoon at the farthest enemy for [dmg:{0.0} damage] and [bleed:{0.1.perSec}] for [time:{0.1.durationSec}s]. Drags it {0.2} cells closer.',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 120 } },
            bleed(40),
            { type: 'pull', cells: 2 },
          ],
        },
      ],
    },
    passive: {
      id: 'blood_in_the_water',
      name: 'Blood in the Water',
      role: 'Every bleeding kill draws the next harpoon.',
      description: 'When a [bleed:bleeding] enemy dies, whoever killed it, he gains [buff:{0.0.0} mana].',
      triggers: [
        {
          trigger: 'onEnemyDeath',
          targetHas: 'bleed',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 25 } }] }],
        },
      ],
    },
  },
  upgrade: ['whaler'],
  stars: 1,
  rarity: 'rare',
});
