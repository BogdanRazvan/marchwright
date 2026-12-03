import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a wailing banshee with a grave sword. */
export default defineCharacter({
  id: 'banshee',
  name: 'Banshee',
  faction: 'barrow',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['Sword', 'Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Diagonal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Jump_Chop',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 150,
    accentHue: 190,
    tone: 0.72,
    gild: false,
    color: '#b4d4bc',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#d8e2c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 2.1,
        torso: 1.1,
        arms: 1.1,
        bulk: 0.82,
        hips: 0.85,
        hunch: 0.05,
      },
      head: 'own',
      garb: [
        {
          piece: 'scarf',
          color: '#6a8a60',
        },
        {
          piece: 'sash',
          color: '#384a32',
        },
        {
          piece: 'beads',
          color: '#d8e2c4',
        },
      ],
    },
  },
  stats: {
    maxHp: 1550, // health
    armor: 28, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 120, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'soul_rend_banshee',
      name: 'Soul Rend',
      headline: 'Rend the dying',
      description: '[magic:{0.0} magic damage], [magic:+{0.0.lowHpBonusPct}%] on a target under half health.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: 320,
                ap: true,
              },
              lowHpBonusPct: 100,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'wail',
      name: 'Wail',
      role: 'A ghost that drifts behind the lines and screams for the dead.',
      headline: 'Haunts the back line',
      description:
        'Starts beside the farthest enemy, [time:untouchable {0.1.0}s]. An ally dies: [stun:stuns her target {1.0.0}s] (every {triggers.1.cooldownSec}s).',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'farthest',
                team: 'enemies',
              },
              effects: [
                {
                  type: 'leap',
                },
              ],
            },
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'untouchable',
                  durationSec: 3,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onAllyDeath',
          cooldownSec: 8,
          steps: [
            {
              target: {
                kind: 'currentTarget',
              },
              effects: [
                {
                  type: 'stun',
                  durationSec: 1.25,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keening_queen'],
  /** Pure damage: attacks no armor or resist reduces (spec 0054). */
  attackDamageType: 'true',
  stars: 2,
  rarity: 'unique',
});
