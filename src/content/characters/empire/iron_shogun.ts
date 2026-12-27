import { defineCharacter, hiddenSkills } from '../define';
import { hit } from '../../elements';

/** Act 2's boss (spec 0014): a lord in iron with a great blade. */
export default defineCharacter({
  id: 'iron_shogun',
  name: 'The Iron Shogun',
  faction: 'empire',
  styles: ['tank', 'dps'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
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
    hue: 356,
    accentHue: 45,
    tone: 0.7,
    gild: true,
    color: '#c0392b',
    height: 1.95,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#ffd27a',
      debris: 'ember',
    },
    figure: {
      build: { head: 0.44, legs: 2.2, torso: 1.4, arms: 1.25, bulk: 1.45, hips: 1.3, hunch: 0.05 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#8f8a84',
        eyes: 'glow',
        eyeColor: '#ff3a1a',
        mask: 'oni',
        maskColor: '#3a0a08',
        headwear: 'kabuto',
        headwearColor: '#1a1a1c',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#1a1a1c' },
        { piece: 'tassets', color: '#2a0a08' },
        { piece: 'greaves', color: '#1a1a1c' },
        { piece: 'banner', color: '#6a1a16' },
        { piece: 'chains', color: '#3a3a3e' },
      ],
    },
  },
  stats: {
    maxHp: 12800, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 230, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('iron_shogun') },
  bossSkills: [
    {
      id: 'the_duel',
      name: 'The Duel',
      description:
        'Drags the enemy with the most stars next to him. For [time:{0.1}s] the two can only attack each other.',
      everySec: 10,
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies', duellable: true },
          effects: [
            { type: 'pull', cells: 99, over: true },
            { type: 'duel', durationSec: 4 },
          ],
        },
      ],
    },
    {
      id: 'iron_storm',
      name: 'Iron Storm',
      description: 'Strikes enemies next to him for [dmg:{0.0} damage] and pushes them back {0.1} cell.',
      everySec: 4,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [hit('physical', 290), { type: 'knockback', cells: 1 }],
        },
      ],
    },
    {
      id: 'shogun_sweep',
      name: "Shogun's Sweep",
      description: 'Strikes enemies next to him for [dmg:{0.0} damage] and [stun:taunts them for {0.1}s].',
      everySec: 7,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [hit('physical', 450), { type: 'taunt', durationSec: 2 }],
        },
      ],
    },
    {
      id: 'banner_guard',
      name: 'Banner Guard',
      description:
        'He and all his allies attack [buff:{0.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.0}s].',
      everySec: 8,
      steps: [
        {
          target: { kind: 'all', team: 'allies' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'banner_guard',
                durationSec: 4,
                stats: { pct: { attackSpeed: 30 } },
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'mirror_stance',
      name: 'Mirror Stance',
      description: 'Sends the next [shield:enemy skill] that would hurt him back at its caster.',
      everySec: 9,
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'mirror', charges: 1, refill: true }] }],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
