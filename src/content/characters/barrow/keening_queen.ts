import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): the keening queen, gilded and grieving, with a greatsword, whose scream stops the living. */
export default defineCharacter({
  id: 'keening_queen',
  name: 'Keening Queen',
  faction: 'barrow',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['Greatsword', 'Skeleton_Rogue_Hood', 'Grave_Cape'],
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
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 150,
    accentHue: 190,
    tone: 0.75,
    gild: true,
    color: '#c0e0c8',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#d8e2c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 2.2,
        torso: 1.15,
        arms: 1.1,
        bulk: 0.85,
        hips: 0.9,
        hunch: 0.0,
      },
      head: 'own',
      garb: [
        {
          piece: 'scarf',
          color: '#7a9a70',
        },
        {
          piece: 'mantle',
          color: '#2e3a26',
        },
        {
          piece: 'beads',
          color: '#e8f0d8',
        },
        {
          piece: 'collar',
          color: '#8a7a50',
        },
      ],
    },
  },
  stats: {
    maxHp: 2900, // health
    armor: 36, // reduces physical damage (basic attacks, bleed)
    magicResist: 50, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 220, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'soul_rend_keening_queen',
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
                flat: 600,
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
                  durationSec: 1.5,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Barrow Host lines stop at 3 stars. */
  lineEnds: true,
  /** Pure damage: attacks no armor or resist reduces (spec 0054). */
  attackDamageType: 'true',
  stars: 3,
  rarity: 'unique',
});
