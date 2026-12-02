import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'gokenin',
  name: 'Gokenin',
  faction: 'empire',
  class: 'blade',
  styles: ['dps', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 222,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c0392b',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#ffd27a',
      debris: 'ember',
    },
    figure: {
      build: { head: 0.5, legs: 1.9, torso: 1.2, arms: 1.1, bulk: 1.2, hips: 1.1, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'square',
        skin: '#a87a52',
        nose: 'broad',
        brow: 0.8,
        jaw: 'strong',
        eyes: 'dots',
        beard: 'mustache',
        hairColor: '#120e0c',
        scar: true,
        headwear: 'kabuto',
        headwearColor: '#2a2624',
      },
      garb: [
        { piece: 'pauldrons', color: '#6a1a16' },
        { piece: 'tassets', color: '#6a1a16' },
        { piece: 'greaves', color: '#2a2624' },
      ],
    },
  },
  stats: {
    maxHp: 1520, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 160, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'gokenin_none',
      name: 'Retainer',
      description: 'No active ability; he guards his ranged allies.',
      headline: 'No active',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'retainers_duty',
      name: "Retainer's Duty",
      role: 'Guards the archers and casters behind him.',
      description:
        'A ranged ally hit in melee: he dashes in, [stun:taunts {0.1.0}s], [dmg:bleed {0.1.1} per cell]; once every {0.cooldownSec}s.',
      headline: 'Guards ranged allies',
      triggers: [
        {
          trigger: 'onAllyAttacked',
          fromMelee: true,
          allyRanged: true,
          cooldownSec: 5,
          steps: [
            {
              target: {
                kind: 'eventSource',
              },
              effects: [
                {
                  type: 'dash',
                },
              ],
            },
            {
              target: {
                kind: 'previous',
              },
              effects: [
                {
                  type: 'taunt',
                  durationSec: 3,
                },
                {
                  type: 'dot',
                  id: 'bleed',
                  dps: {
                    flat: 40,
                  },
                  durationSec: 4,
                  damageType: 'physical',
                  onMove: true,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['daimyo'],
  stars: 2,
  rarity: 'rare',
});
