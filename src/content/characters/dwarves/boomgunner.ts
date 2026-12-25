import { defineCharacter } from '../define';

/** Thunderer at two stars: kicks back every third shot (spec 0112) */
export default defineCharacter({
  id: 'boomgunner',
  name: 'Boomgunner',
  faction: 'dwarves',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Crossbow', 'Rogue_Cape'],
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
    hue: 34,
    accentHue: null,
    tone: 0.85,
    gild: false,
    color: '#c9853e',
    height: 0.84,
    projectile: 'ball',
    feel: { weight: 1.4, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.35, torso: 1.1, arms: 1, bulk: 1.25, hips: 1.2, hunch: 0 },
      head: {
        shape: 'broad',
        skin: '#a8785a',
        nose: 'broad',
        brow: 0.7,
        hair: 'braid',
        hairColor: '#c8a060',
        beard: 'mustache',
        headwear: 'skullcap',
        headwearColor: '#8d887c',
      },
      garb: [
        { piece: 'bandolier', color: '#6a4a30' },
        { piece: 'pauldrons', color: '#8d887c' },
      ],
    },
  },
  stats: {
    maxHp: 1330, // health
    armor: 24, // reduces physical damage (basic attacks, bleed)
    magicResist: 12, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 172, // per basic attack
    attackSpeed: 0.74, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'both_barrels_boom',
      name: 'Both Barrels',
      description:
        'Blasts his target and enemies next to it for [dmg:{0.0}] and pushes them back {0.1} cell. Any that cannot move are [stun:stunned for {0.1.stunIfBlocked}s].',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 130 } },
            },
            { type: 'knockback', cells: 1, stunIfBlocked: 1 },
          ],
        },
      ],
    },
    passive: {
      id: 'kickback',
      name: 'Kickback',
      role: 'Shoves back whatever comes close.',
      description:
        'Every {0.everyN}rd shot that hits pushes the target back {0.0.0} cell, along with every enemy lined up behind it.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            { target: { kind: 'eventTarget' }, effects: [{ type: 'knockback', cells: 1, domino: true }] },
          ],
        },
      ],
    },
  },
  upgrade: ['thunderlord'],
  stars: 2,
  rarity: 'common',
});
