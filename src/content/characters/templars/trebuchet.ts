import { MACHINE_CLIPS } from '../../../art/machineClips';
import { BOARD_W } from '../../../core/board';
import { defineCharacter } from '../define';

/** Templars (spec 0045), the siege line, 3 star: a marked stone that falls on everything within two cells of its target. */
export default defineCharacter({
  id: 'trebuchet',
  name: 'Trebuchet',
  faction: 'templars',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // A tall counterweight arm on a turning platform, Templar banner on its frame (spec 0047).
    machine: 'trebuchet',
    body: 'Knight',
    props: [],
    clips: MACHINE_CLIPS,
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#e8d8b0',
    height: 1,
    projectile: 'machine',
    feel: {
      weight: 1.6,
      impact: '#ffe2b0',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 3400, // health: fragile for its worth, it needs plate in front of it
    armor: 28, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // a machine never moves, and nothing can push it
    turnSpeed: 60, // degrees per second: its top turns slowly to each new target
    attackDamage: 440, // per basic attack (per enemy hit; the outer ring takes edgePct of it)
    attackSpeed: 0.4, // attacks per second: rare, heavy shots
    range: BOARD_W, // anywhere on the board...
    minRange: 2, // ...but never an enemy next to it
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  targeting: 'randomShot',
  attackShape: { kind: 'splash', radius: 2, delaySec: 1, edgePct: 40 },
  abilities: {
    cast: {
      id: 'great_stone',
      name: 'Great Stone',
      description:
        'Marks the ground around its target, {0.0.radius} cells every way, and {0.0}s later a great stone falls there: {0.0.effects.0} damage to every enemy still in the marked area, stunned for {0.0.effects.1}s.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'strike',
              radius: 2,
              delaySec: 1,
              effects: [
                { type: 'damage', damageType: 'physical', amount: { flat: 520, ap: true } },
                { type: 'stun', durationSec: 1.5 },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
