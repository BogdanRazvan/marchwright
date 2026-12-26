import { defineCharacter, hiddenSkills } from '../define';
import { bleed, hit } from '../../elements';

/** An act 1 boss (spec 0153): a ronin who is never where you aim. */
export default defineCharacter({
  id: 'masterless_blade',
  name: 'The Masterless Blade',
  faction: 'empire',
  styles: ['dps', 'disabler'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Sword'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 210,
    accentHue: 10,
    tone: 0.6,
    gild: false,
    color: '#5a7a94',
    height: 1.8,
    projectile: null,
    feel: { weight: 1.6, impact: '#ffffff', debris: 'shadow' },
    figure: {
      build: { head: 0.45, legs: 2.35, torso: 1.35, arms: 1.25, bulk: 1.0, hips: 0.85, hunch: 0.15 },
      head: {
        shape: 'gaunt',
        skin: '#c9a184',
        nose: 'long',
        brow: 0.7,
        jaw: 'pointed',
        eyes: 'patch',
        hair: 'wild',
        hairColor: '#1a1816',
        beard: 'stubble',
        scar: true,
        headwear: 'widebrim',
        headwearColor: '#8a7448',
      },
      garb: [
        { piece: 'skirt', color: '#26303a' },
        { piece: 'sash', color: '#7a1a16' },
        { piece: 'scarf', color: '#3a4a58' },
      ],
    },
  },
  stats: {
    maxHp: 10100, // health
    armor: 41, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 140, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('masterless_blade') },
  bossSkills: [
    {
      id: 'blink_cut',
      name: 'Blink Cut',
      description:
        'Leaps to his target, then to {1.0} more enemies in a row, striking each for [dmg:{0.1} damage].',
      everySec: 7,
      steps: [
        { target: { kind: 'currentTarget' }, effects: [{ type: 'leap' }, hit('physical', 140)] },
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'chainLeap',
              count: 2,
              everySec: 0.4,
              steps: [{ target: { kind: 'currentTarget' }, effects: [hit('physical', 140)] }],
            },
          ],
        },
      ],
    },
    {
      id: 'smoke_step',
      name: 'Smoke Step',
      description:
        "Leaps to the farthest enemy and vanishes for [time:{1.0}s] or until he attacks: enemies can't target him.",
      everySec: 8,
      steps: [
        { target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'leap' }] },
        { target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 1.5 }] },
      ],
    },
    {
      id: 'first_draw',
      name: 'First Draw',
      description:
        'Marks the ground under the enemy with the most stars. After [time:{0.0}s], whoever stands on it takes [dmg:{0.0.effects.0} damage].',
      everySec: 6,
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies' },
          effects: [{ type: 'strike', radius: 0, delaySec: 1.2, effects: [hit('physical', 420)] }],
        },
      ],
    },
    {
      id: 'still_water',
      name: 'Still Water',
      description: '[shield:Blocks the next {0.0} basic attacks] on him.',
      everySec: 7,
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 3, refill: true }] }],
    },
    {
      id: 'caltrops',
      name: 'Caltrops',
      description:
        'Drops {0.0} traps by his target for [time:{0.0.durationSec}s]. An enemy that steps on one is [stun:rooted for {0.0.step.0}s] and takes [bleed:{0.0.step.1.perSec}] for [time:{0.0.step.1.durationSec}s].',
      everySec: 6,
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'rune',
              count: 3,
              durationSec: 10,
              step: [{ type: 'root', durationSec: 1 }, bleed(20, 2)],
              burst: [],
            },
          ],
        },
      ],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
