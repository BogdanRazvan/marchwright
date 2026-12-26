import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a hunched plague bearer with a smoking censer. */
export default defineCharacter({
  id: 'plague_bearer',
  name: 'Plague Bearer',
  faction: 'barrow',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['Flask', 'Skeleton_Minion_Cloak'],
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
    tone: 0.55,
    gild: false,
    color: '#a4b884',
    height: 0.9,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#d8e2c4',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.7,
        torso: 1.1,
        arms: 1.05,
        bulk: 0.9,
        hips: 1.0,
        hunch: 0.4,
      },
      head: 'own',
      garb: [
        {
          piece: 'vials',
          color: '#6fae3c',
        },
        {
          piece: 'satchel',
          color: '#3a3428',
        },
        {
          piece: 'apron',
          color: '#4a4438',
        },
      ],
    },
  },
  stats: {
    maxHp: 595, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 51, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'plague_flask',
      name: 'Plague Flask',
      description:
        'Hits his target for [magic:{0.0} magic damage] and [poison:{0.1.perSec}] for [time:{0.1.durationSec}s]. Then all its poison spreads to enemies next to it.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 120 } },
            { type: 'ailment', element: 'poison', dps: { flat: 15 }, stacks: 2, burst: 1 },
          ],
        },
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', includeCenter: false },
          effects: [{ type: 'passPile', element: 'poison' }],
        },
      ],
    },
    passive: {
      id: 'corpse_burst',
      name: 'Corpse Burst',
      role: 'Every corpse he poisons poisons the next.',
      description:
        'His attacks add [poison:{0.0.0.perSec}] ({0.0.0.stacks} stack, up to {0.0.0.cap}) for [time:{0.0.0.durationSec}s]. When an enemy he poisoned dies, its stacks pass to enemies next to it.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 15 }, burst: 1 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['pestilent'],
  stars: 1,
  rarity: 'unique',
});
