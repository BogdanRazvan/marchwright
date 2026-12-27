import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): the plague lord, gilded, the rot pouring from his censer. */
export default defineCharacter({
  id: 'plague_lord',
  name: 'Plague Lord',
  faction: 'barrow',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['Flask', 'Tome', 'Skeleton_Minion_Cloak', 'Grave_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: 'Spellcast_Shoot',
      attack3: '1H_Ranged_Shoot',
      cast: 'Spellcast_Long',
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
    hue: 80,
    accentHue: 110,
    tone: 0.5,
    gild: true,
    color: '#b8cc98',
    height: 1.02,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#d8e2c4',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.85,
        torso: 1.2,
        arms: 1.1,
        bulk: 1.0,
        hips: 1.05,
        hunch: 0.3,
      },
      head: 'own',
      garb: [
        {
          piece: 'vials',
          color: '#8ad050',
        },
        {
          piece: 'bandolier',
          color: '#5a4a2e',
        },
        {
          piece: 'apron',
          color: '#2e3a26',
        },
        {
          piece: 'collar',
          color: '#8a7a50',
        },
      ],
    },
  },
  stats: {
    maxHp: 2800, // health
    armor: 24, // reduces physical damage (basic attacks, bleed)
    magicResist: 36, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 220, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'plague_flask_plague_lord',
      name: 'Plague Flask',
      description:
        'Hits his target for [magic:{0.0} magic damage] and [poison:{0.1.perSec}] for [time:{0.1.durationSec}s]. Then all its poison spreads to enemies within {1.target.radius} cells of it.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 380 } },
            { type: 'ailment', element: 'poison', dps: { flat: 32 }, stacks: 2, burst: 1, coughs: true },
          ],
        },
        {
          target: { kind: 'area', center: 'currentTarget', radius: 2, team: 'enemies', includeCenter: false },
          effects: [{ type: 'passPile', element: 'poison' }],
        },
      ],
    },
    passive: {
      id: 'corpse_burst',
      name: 'Corpse Burst',
      role: 'Every corpse he poisons poisons the next.',
      description:
        'His attacks add [poison:{0.0.0.perSec}] for [time:{0.0.0.durationSec}s], up to {0.0.0.cap} stacks. A cast or death passes it on, and the dead leave a [time:{1.0.0}s] cloud: [poison:{1.0.0.effects.0.perSec}].',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                { type: 'ailment', element: 'poison', dps: { flat: 32 }, stacks: 2, burst: 1, coughs: true },
              ],
            },
          ],
        },
        {
          trigger: 'onEnemyDeath',
          targetHas: 'poison',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'zone',
                  whereFell: true,
                  radius: 1,
                  pulses: 3,
                  everySec: 1,
                  effects: [{ type: 'ailment', element: 'poison', dps: { flat: 32 } }],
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
  stars: 3,
  rarity: 'unique',
});
