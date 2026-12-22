import { defineCharacter } from '../define';

/** The Sultanate's skirmisher (spec 0114): the first blow on him finds only a sand image. */
export default defineCharacter({
  id: 'dune_runner',
  name: 'Dune Runner',
  faction: 'sultanate',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // A sand veil over the face, a turquoise sash, two curved knives.
    body: 'Rogue_Hooded',
    props: ['Knife', 'Knife_Offhand'],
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
    hue: 38,
    accentHue: 180,
    tone: 0.8,
    gild: false,
    color: '#e0bd7a',
    height: 0.98,
    projectile: null,
    feel: { weight: 0.7, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.2, torso: 1.1, arms: 1.15, bulk: 0.8, hips: 0.78, hunch: 0.1 },
      head: {
        shape: 'gaunt',
        skin: '#c08a5c',
        nose: 'hook',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#28221e',
        mask: 'veil',
        maskColor: '#e0bd7a',
      },
      garb: [
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'bracers', color: '#74582e' },
        { piece: 'belt', color: '#5e4422' },
      ],
    },
  },
  stats: {
    maxHp: 651, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 12, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 63, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dune_dash',
      name: 'Dune Dash',
      description:
        'Dashes to the enemy with the least health and strikes it for [dmg:{0.1}], plus [dmg:{0.2.stacks} bleed stacks] of {0.2} damage a second for [time:{0.2.durationSec}s].',
      steps: [
        {
          target: { kind: 'lowest', team: 'enemies', by: 'hp' },
          effects: [
            { type: 'dash' },
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 160 } },
            },
            { type: 'ailment', element: 'bleed', dps: { flat: 10 }, stacks: 2 },
          ],
        },
      ],
    },
    passive: {
      id: 'mirage',
      name: 'Mirage',
      role: 'Hard to pin down: the first blow finds only sand.',
      description:
        'A [shield:sand image] takes the first basic attack on him each fight, so it does no damage.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 1, refill: true }] }],
        },
      ],
    },
  },
  upgrade: ['dune_stalker'],
  stars: 1,
  rarity: 'common',
});
