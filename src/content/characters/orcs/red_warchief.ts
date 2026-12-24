import { defineCharacter, hiddenSkills } from '../define';
import { bleed } from '../../elements';
import { rage } from '../../traits';

/** An act 3 boss (spec 0153): the longer he lives, the angrier the horde. */
export default defineCharacter({
  id: 'red_warchief',
  name: 'The Red Warchief',
  faction: 'orcs',
  styles: ['dps', 'support'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', '1H_Axe_Offhand', 'Barbarian_Cape'],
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
    hue: 5,
    accentHue: 30,
    tone: 0.6,
    gild: false,
    color: '#a8322a',
    height: 2.0,
    projectile: null,
    feel: { weight: 1.6, impact: '#c8302a', debris: 'ember' },
    figure: {
      build: { head: 0.44, legs: 2.1, torso: 1.5, arms: 1.35, bulk: 1.45, hips: 1.2, hunch: 0.3 },
      head: {
        shape: 'broad',
        skin: '#8a4a34',
        nose: 'snout',
        brow: 1,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ffb02a',
        ears: 'pointed',
        hair: 'mohawk',
        hairColor: '#c8281e',
        beard: 'braided',
        scar: true,
        mask: 'bone',
        maskColor: '#d8d0bc',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#4a2a1a' },
        { piece: 'loincloth', color: '#7a1a12' },
        { piece: 'bandolier', color: '#d8d0bc' },
        { piece: 'bracers', color: '#3a3a3e' },
      ],
    },
  },
  stats: {
    maxHp: 13000, // health
    armor: 52, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 225, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('red_warchief') },
  bossSkills: [
    {
      id: 'red_war_cry',
      name: 'War Cry',
      description:
        'Gives himself and every ally {0.0.buff.stacks} stacks of [buff:bloodlust], each worth +{0.0.buff.stats.pct.attackDamage}% attack damage and +{0.0.buff.stats.pct.attackSpeed}% attack speed.',
      everySec: 6,
      steps: [{ target: { kind: 'all', team: 'allies' }, effects: [rage(12, undefined, 3)] }],
    },
    {
      id: 'skullsplitter',
      name: 'Skullsplitter',
      description:
        'Splits his target for [dmg:{0.0} damage], or [dmg:{0.0.lowHpAmount}] if it is under half health.',
      everySec: 5,
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 540 }, lowHpBonusPct: 50 }],
        },
      ],
    },
    {
      id: 'stampede',
      name: 'Stampede',
      description: 'Charges the farthest enemy and pushes enemies next to him back {1.0.cells} cells.',
      everySec: 7,
      steps: [
        { target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'dash' }] },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'knockback', cells: 2 }],
        },
      ],
    },
    {
      id: 'red_meat_hook',
      name: 'Meat Hook',
      description:
        'Hooks the farthest enemy, drags it next to him and makes it take [bleed:{0.1.perSec}] for [time:{0.1.durationSec}s].',
      everySec: 7,
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [{ type: 'pull', cells: 99, over: true }, bleed(70, 3)],
        },
      ],
    },
    {
      id: 'blood_feast',
      name: 'Blood Feast',
      description:
        'For [time:{0.0}s], his basic attacks [heal:heal him for {0.0.buff.triggers.0.steps.0.effects.0.amount.pct.value}% of the damage they deal].',
      everySec: 9,
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'blood_feast',
                durationSec: 4,
                triggers: [
                  {
                    trigger: 'onAttackHit',
                    steps: [
                      {
                        target: { kind: 'self' },
                        effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 40 } } }],
                      },
                    ],
                  },
                ],
                stacking: 'refresh',
              },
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
