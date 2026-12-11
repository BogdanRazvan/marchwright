import { defineCharacter } from '../define';

/** A brass blunderbuss and a face black with powder (spec 0112) */
export default defineCharacter({
  id: 'thunderer',
  name: 'Thunderer',
  faction: 'dwarves',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Crossbow'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    hue: 28,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c9853e',
    height: 0.8,
    projectile: 'ball',
    feel: { weight: 1.2, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1.05, arms: 1, bulk: 1.15, hips: 1.15, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#a8785a',
        nose: 'broad',
        brow: 0.4,
        hair: 'long',
        hairColor: '#3a2618',
        beard: 'long',
        headwear: 'widebrim',
        headwearColor: '#4a3020',
      },
      garb: [
        { piece: 'bandolier', color: '#6a4a30' },
        { piece: 'belt', color: '#c9853e' },
      ],
    },
  },
  stats: {
    maxHp: 640, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 67, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'both_barrels',
      name: 'Both Barrels',
      description:
        'Blasts his target and those beside it: [dmg:{0.0}], pushed {0.1} cell back or [stun:stunned {0.1.stunIfBlocked}s].',
      headline: 'Blasts a group back',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 130 } },
            },
            { type: 'knockback', cells: 1, stunIfBlocked: 0.8 },
          ],
        },
      ],
    },
    passive: {
      id: 'kickback',
      name: 'Kickback',
      role: 'Shoves back whatever comes close.',
      description: 'Every {0.everyN}th shot pushes the target back {0.0.0} cell.',
      headline: 'Shots push back',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 4,
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'knockback', cells: 1 }] }],
        },
      ],
    },
  },
  upgrade: ['boomgunner'],
  stars: 1,
  rarity: 'common',
});
