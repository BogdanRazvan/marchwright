import { MACHINE_CLIPS } from '../../../art/machineClips';
import { BOARD_W } from '../../../core/board';
import { defineCharacter } from '../define';

/** Templars (spec 0045), the siege line, 2 star: a stone that hits its target and every enemy beside it. */
export default defineCharacter({
  id: 'catapult',
  name: 'Catapult',
  faction: 'templars',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // A throwing arm on a turning platform, Templar banner on its frame (spec 0047).
    machine: 'catapult',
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
      weight: 1.35,
      impact: '#ffe2b0',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 1307, // health: fragile for its worth, it needs plate in front of it
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // a machine never moves, and nothing can push it
    turnSpeed: 90, // degrees per second: its top turns slowly to each new target
    attackDamage: 207, // per basic attack (per enemy hit)
    attackSpeed: 0.44, // attacks per second: rare, heavy shots
    range: BOARD_W, // anywhere on the board...
    minRange: 2, // ...but never an enemy next to it
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  targeting: 'randomShot',
  attackShape: { kind: 'splash', radius: 1 },
  abilities: {
    cast: {
      id: 'scatter_shot',
      name: 'Scatter Shot',
      description:
        'Hurls {0.target.count} stones at random enemies in range for [dmg:{0.0} damage] each. If fewer than {0.target.count} are in range, some are hit more than once.',
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 3, reachable: true, fill: true },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 300 } }],
        },
      ],
    },
  },
  upgrade: ['trebuchet'],
  stars: 2,
  rarity: 'unique',
});
