import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a pale shade with a grave sword, drifting where the living stand. */
export default defineCharacter({
  id: 'shade',
  name: 'Shade',
  faction: 'barrow',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['Sword', 'Skeleton_Rogue_Hood'],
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
    tone: 0.7,
    gild: false,
    color: '#a8c8b0',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#d8e2c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 2.0,
        torso: 1.05,
        arms: 1.05,
        bulk: 0.8,
        hips: 0.85,
        hunch: 0.1,
      },
      head: 'own',
      garb: [
        {
          piece: 'scarf',
          color: '#5a7450',
        },
        {
          piece: 'sash',
          color: '#384a32',
        },
      ],
    },
  },
  stats: {
    maxHp: 700, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 56, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'soul_rend',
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
                flat: 160,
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
                  durationSec: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['banshee'],
  /** Pure damage: attacks no armor or resist reduces (spec 0054). */
  attackDamageType: 'true',
  stars: 1,
  rarity: 'unique',
});
