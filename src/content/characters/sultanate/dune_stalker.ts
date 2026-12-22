import { defineCharacter } from '../define';

/** The Dune Runner's second star (spec 0114): his sand image comes back. */
export default defineCharacter({
  id: 'dune_stalker',
  name: 'Dune Stalker',
  faction: 'sultanate',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A turquoise veil, a sand cape, two curved knives with gold hilts.
    body: 'Rogue_Hooded',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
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
    hue: 36,
    accentHue: 182,
    tone: 0.8,
    gild: false,
    color: '#e0bd7a',
    height: 1.0,
    projectile: null,
    feel: { weight: 0.7, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.25, torso: 1.12, arms: 1.18, bulk: 0.82, hips: 0.78, hunch: 0.12 },
      head: {
        shape: 'gaunt',
        skin: '#c08a5c',
        nose: 'hook',
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#28221e',
        mask: 'veil',
        maskColor: '#2fb2b0',
      },
      garb: [
        { piece: 'sash', color: '#e0bd7a' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'scarf', color: '#2fb2b0' },
      ],
    },
  },
  stats: {
    maxHp: 1740, // health
    armor: 24, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 132, // per basic attack
    attackSpeed: 0.92, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dune_dash_dune_stalker',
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
              amount: { pct: { of: 'selfAttackDamage', value: 170 } },
            },
            { type: 'ailment', element: 'bleed', dps: { flat: 14 }, stacks: 2 },
          ],
        },
      ],
    },
    passive: {
      id: 'mirage',
      name: 'Mirage',
      role: 'Hard to pin down: the first blow finds only sand.',
      description:
        'A [shield:sand image] takes the next basic attack on him, so it does no damage. He starts with one and gets a new one every [time:{1.intervalSec}s], but never holds two.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 1, refill: true }] }],
        },
        {
          trigger: 'onInterval',
          intervalSec: 8,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 1, refill: true }] }],
        },
      ],
    },
  },
  upgrade: ['sand_wraith'],
  stars: 2,
  rarity: 'common',
});
