import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'gokenin',
  name: 'Gokenin',
  faction: 'empire',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Spear', 'Knight_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Stab',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '1H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Chop',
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
    maxHp: 1450, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 120, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 2, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'yari_drive',
      name: 'Yari Drive',
      description:
        '[dmg:{0.0} damage], [dmg:bleed {0.1} per cell] for [time:{0.1.durationSec}s], steps back to {0.2} cells; the target lets go of the ally it fought.',
      headline: 'Thrust and withdraw',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 260, ap: true } },
            {
              type: 'dot',
              id: 'bleed',
              dps: { flat: 45 },
              durationSec: 4,
              damageType: 'physical',
              onMove: true,
            },
            { type: 'stepBack', to: 2 },
            { type: 'dropTarget' },
          ],
        },
      ],
    },
    passive: {
      id: 'spear_wall',
      name: 'Spear Wall',
      role: 'Keeps every foe at the end of his yari.',
      description:
        'Strikes from 2 cells away, [dmg:+{stats.flat.reachBonus}% damage] at that range. An enemy that steps beside him is [stun:hurled back {0.0.0} cell] and [stun:rooted {0.0.1}s]; once every {0.cooldownSec}s.',
      headline: 'Holds foes at bay',
      stats: { flat: { reachBonus: 70 } },
      triggers: [
        {
          trigger: 'onEnemyAdjacent',
          cooldownSec: 4,
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'knockback', cells: 1 },
                { type: 'root', durationSec: 1 },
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
