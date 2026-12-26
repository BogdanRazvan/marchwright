import { defineCharacter, hiddenSkills } from '../define';
import { frost, hit } from '../../elements';

/** Act 3's boss (spec 0118): a giant jarl of the far north, rime in his beard, a greataxe of black iron. */
export default defineCharacter({
  id: 'frost_jarl',
  name: 'The Frost Jarl',
  faction: 'northmen',
  styles: ['tank', 'dps'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 80,
  unlocked: true,
  looks: {
    // A horned crown of black iron, a white braided beard rimed with frost, a white bear pelt and a greataxe.
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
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
    hue: 200,
    accentHue: 210,
    tone: 0.7,
    gild: true,
    color: '#8fc8e8',
    height: 2.05,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#e6f6ff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.46, legs: 2.15, torso: 1.55, arms: 1.35, bulk: 1.45, hips: 1.35, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#c8b0a0',
        nose: 'broad',
        brow: 1,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#bfe6ff',
        hair: 'long',
        hairColor: '#eef4f8',
        beard: 'braided',
        scar: true,
        headwear: 'horns',
        headwearColor: '#2a2c30',
      },
      garb: [
        { piece: 'mantle', color: '#e8eef2' },
        { piece: 'spikedPauldrons', color: '#2a2c30' },
        { piece: 'chains', color: '#9ad8ff' },
        { piece: 'greaves', color: '#2a2c30' },
        { piece: 'bracers', color: '#4a3424' },
      ],
    },
  },
  stats: {
    maxHp: 11200, // health
    armor: 55, // reduces physical damage (basic attacks, bleed)
    magicResist: 50, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 190, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('frost_jarl') },
  bossSkills: [
    {
      id: 'marching_winter',
      name: 'Marching Winter',
      description:
        'Winter falls on the next row of enemies, front to back: [frost:{0.0.chill.perSec}] for [time:{0.0.chill.durationSec}s], and [stun:stunned for {0.0.also.0}s].',
      everySec: 3,
      steps: [
        {
          target: { kind: 'self' },
          effects: [{ type: 'winterPulse', chill: frost(70), also: [{ type: 'stun', durationSec: 0.6 }] }],
        },
      ],
    },
    {
      id: 'avalanche',
      name: 'Avalanche',
      description:
        'Marks the ground under {0.target.count} random enemies. After [time:{0.0}s], ice deals [magic:{0.0.effects.0} magic damage] on and next to each mark.',
      everySec: 4,
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 3 },
          effects: [{ type: 'strike', radius: 1, delaySec: 1.2, effects: [hit('magic', 400)] }],
        },
      ],
    },
    {
      id: 'winter_cleave',
      name: 'Winter Cleave',
      description:
        'Strikes enemies next to him for [dmg:{0.0} damage] and [frost:{0.1.perSec}] for [time:{0.1.durationSec}s].',
      everySec: 6,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [hit('physical', 650), frost(220)],
        },
      ],
    },
    {
      id: 'rime_hide',
      name: 'Rime Hide',
      description:
        'Gains [buff:+{0.0.buff.stats.pct.armor}% armor and magic resist] for [time:{0.0}s]. Meanwhile, melee attackers take [frost:{0.0.buff.triggers.0.steps.0.effects.0.perSec}] for [time:{0.0.buff.triggers.0.steps.0.effects.0.durationSec}s].',
      everySec: 9,
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'rime_hide',
                durationSec: 5,
                stats: { pct: { armor: 40, magicResist: 40 } },
                triggers: [
                  {
                    trigger: 'onDamaged',
                    damageFrom: 'attack',
                    fromMelee: true,
                    steps: [{ target: { kind: 'eventSource' }, effects: [frost(50)] }],
                  },
                ],
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'hew_the_ice',
      name: 'Hew the Ice',
      description:
        'Hews his target for [dmg:{0.0} damage], [dmg:{0.0.breakChill.bonusPct}% more] if it is [frost:chilled ({ailment.frost.chilledAt}+ frost stacks)], which ends its frost.',
      everySec: 5,
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 470 }, breakChill: { bonusPct: 80 } },
          ],
        },
      ],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
