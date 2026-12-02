import { MACHINE_CLIPS } from '../../../art/machineClips';
import { BOARD_W } from '../../../core/board';
import { defineCharacter } from '../define';

/** Templars (spec 0045), the siege line, 1 star: the first unique, a siege machine: never moves, shoots anywhere but next to it. */
export default defineCharacter({
  id: 'ballista',
  name: 'Ballista',
  faction: 'templars',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    // A great crossbow on a post, Templar banner at its back (spec 0047).
    machine: 'ballista',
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
      weight: 1.2,
      impact: '#ffe2b0',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 560, // health: fragile for its worth, it needs plate in front of it
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // a machine never moves, and nothing can push it
    turnSpeed: 120, // degrees per second: its top turns slowly to each new target
    attackDamage: 130, // per basic attack (per enemy hit)
    attackSpeed: 0.46, // attacks per second: rare, heavy shots
    range: BOARD_W, // anywhere on the board...
    minRange: 2, // ...but never an enemy next to it
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  targeting: 'randomShot',
  attackShape: { kind: 'line' },
  abilities: {
    cast: {
      id: 'pinning_bolt',
      name: 'Pinning Bolt',
      description:
        'Looses a heavy bolt through its target to the edge of the board: {0.0} damage to every enemy on its line, and the nearest of them is pinned (rooted) for {1.0}s.',
      steps: [
        {
          target: { kind: 'line', team: 'enemies' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 240, ap: true } }],
        },
        {
          target: { kind: 'line', team: 'enemies', first: true },
          effects: [{ type: 'root', durationSec: 2 }],
        },
      ],
    },
  },
  upgrade: ['catapult'],
  stars: 1,
  rarity: 'unique',
});
