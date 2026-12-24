import { defineCharacter, hiddenSkills } from '../define';
import { hit } from '../../elements';

/** An act 2 boss (spec 0153): a broken paladin who still leads his men well. */
export default defineCharacter({
  id: 'fallen_grandmaster',
  name: 'The Fallen Grandmaster',
  faction: 'templars',
  styles: ['tank', 'support'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Badge_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: null,
    accentHue: null,
    tone: 0.6,
    gild: true,
    color: '#b8a878',
    height: 1.9,
    projectile: null,
    feel: { weight: 1.6, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.46, legs: 2.15, torso: 1.4, arms: 1.15, bulk: 1.4, hips: 1.15, hunch: 0.1 },
      parts: { torso: 'Knight', arms: 'Knight', legs: 'Knight' },
      head: {
        shape: 'long',
        skin: '#b8a08c',
        nose: 'hook',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'hollow',
        hair: 'long',
        hairColor: '#8a8680',
        beard: 'forked',
        scar: true,
        headwear: 'halo',
        headwearColor: '#8a6a2a',
      },
      garb: [
        { piece: 'tabard', color: '#5a5248' },
        { piece: 'pauldrons', color: '#8a7a50' },
        { piece: 'chains', color: '#4a4a4e' },
        { piece: 'greaves', color: '#6a6a6e' },
      ],
    },
  },
  stats: {
    maxHp: 9800, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 42, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 140, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('fallen_grandmaster') },
  bossSkills: [
    {
      id: 'grandmaster_judgement',
      name: 'Judgement',
      description:
        'Marks the most crowded enemies. After [time:{0.0}s], light deals [magic:{0.0.effects.0} magic damage] on and next to the mark.',
      everySec: 6,
      steps: [
        {
          target: {
            kind: 'area',
            center: 'densest',
            radius: 0,
            team: 'enemies',
            includeCenter: true,
            max: 1,
          },
          effects: [{ type: 'strike', radius: 1, delaySec: 1.2, effects: [hit('magic', 380)] }],
        },
      ],
    },
    {
      id: 'grandmaster_bulwark',
      name: 'Bulwark',
      description:
        'He and all his allies get a [shield:shield of {0.0.amount.pct.value}% of their max health] for [time:{0.0.durationSec}s].',
      everySec: 9,
      steps: [
        {
          target: { kind: 'all', team: 'allies' },
          effects: [{ type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 12 } }, durationSec: 5 }],
        },
      ],
    },
    {
      id: 'grandmaster_line',
      name: 'Hold the Line',
      description: 'Trades places with his most hurt ally and [stun:taunts enemies next to him for {1.0}s].',
      everySec: 7,
      steps: [
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', hurtOnly: true },
          effects: [{ type: 'swap' }],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 2 }],
        },
      ],
    },
    {
      id: 'censure',
      name: 'Censure',
      description:
        'Drains {0.0.amount} mana from the enemy with the most mana and [stun:silences it for {0.1.durationSec}s].',
      everySec: 6,
      steps: [
        {
          target: { kind: 'mostMana', team: 'enemies' },
          effects: [
            { type: 'drainMana', amount: 40 },
            { type: 'silence', durationSec: 2 },
          ],
        },
      ],
    },
    {
      id: 'last_rites',
      name: 'Last Rites',
      description:
        'He and allies within {0.target.radius} cells [heal:heal {0.0.hps.pct.value}% of their max health per second] for [time:{0.0.durationSec}s].',
      everySec: 9,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
          effects: [
            { type: 'hot', id: 'last_rites', hps: { pct: { of: 'targetMaxHp', value: 3 } }, durationSec: 4 },
          ],
        },
      ],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
