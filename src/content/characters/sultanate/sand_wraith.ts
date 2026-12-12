import { defineCharacter } from '../define';

/** The Dune Runner's third star (spec 0114): whoever strikes his image is drawn to him. */
export default defineCharacter({
  id: 'sand_wraith',
  name: 'Sand Wraith',
  faction: 'sultanate',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // All in white and gold, a turquoise veil, two gilded knives.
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
    hue: 34,
    accentHue: 184,
    tone: 0.8,
    gild: true,
    color: '#e0bd7a',
    height: 1.02,
    projectile: null,
    feel: { weight: 0.7, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.3, torso: 1.15, arms: 1.2, bulk: 0.85, hips: 0.8, hunch: 0.08 },
      head: {
        shape: 'gaunt',
        skin: '#c08a5c',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#8ee6e0',
        hair: 'long',
        hairColor: '#f4f0e8',
        mask: 'veil',
        maskColor: '#2fb2b0',
      },
      garb: [
        { piece: 'sash', color: '#e0b050' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'scarf', color: '#f2ead6' },
        { piece: 'mantle', color: '#f2ead6' },
      ],
    },
  },
  stats: {
    maxHp: 3480, // health
    armor: 32, // reduces physical damage (basic attacks, bleed)
    magicResist: 24, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 271, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dune_dash_sand_wraith',
      name: 'Dune Dash',
      description:
        'Dashes to the enemy with the least health and strikes: [dmg:{0.1}], and {0.2.stacks} [dmg:bleed stacks of {0.2}/s].',
      headline: 'Dash to the weakest',
      steps: [
        {
          target: { kind: 'lowest', team: 'enemies', by: 'hp' },
          effects: [
            { type: 'dash' },
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 180 } },
            },
            { type: 'ailment', element: 'bleed', dps: { flat: 20 }, stacks: 2 },
          ],
        },
      ],
    },
    passive: {
      id: 'mirage',
      name: 'Mirage',
      role: 'Hard to pin down: the first blow finds only sand.',
      description:
        'An attack on him hits a [shield:sand image]: one at the start, a new one every [time:{1.intervalSec}s]. The attacker is [stun:taunted {2.0.0}s].',
      headline: 'Images that taunt',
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
        {
          trigger: 'onBlock',
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'taunt', durationSec: 2 }] }],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
