import { defineCharacter, hiddenSkills } from '../define';
import { fire, hit, spreadingFire } from '../../elements';

export default defineCharacter({
  id: 'ashen_marshal',
  name: 'The Ashen Marshal',
  faction: 'templars',
  styles: ['tank'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 40,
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
    hue: null,
    accentHue: 61,
    tone: 0.82,
    gild: true,
    color: '#d8c98f',
    height: 1.86,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#ffe08a',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.44, legs: 2.2, torso: 1.35, arms: 1.2, bulk: 1.4, hips: 1.2, hunch: 0.05 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'skull',
        skin: '#a89c94',
        eyes: 'hollow',
        eyeColor: '#ff6a2a',
        mask: 'iron',
        maskColor: '#3a3634',
        headwear: 'crown',
        headwearColor: '#6a6460',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#3a3634' },
        { piece: 'tabard', color: '#3a3230' },
        { piece: 'chains', color: '#4a4644' },
        { piece: 'greaves', color: '#3a3634' },
        { piece: 'mantle', color: '#2a2420' },
      ],
    },
  },
  stats: {
    maxHp: 5139, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 184.8, // degrees per second
    attackDamage: 66, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('ashen_marshal') },
  bossSkills: [
    {
      id: 'cinderfall',
      name: 'Cinderfall',
      description:
        'Engulfs his target and enemies within {0.target.radius} cells of it in flames for [magic:{0.0} magic damage] and [stun:stuns them for {0.1}s].',
      everySec: 6,
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 2, team: 'enemies' },
          effects: [hit('magic', 180), { type: 'stun', durationSec: 1 }],
        },
      ],
    },
    {
      id: 'raise_the_fallen',
      name: 'Raise the Fallen',
      description: 'Raises {0.0} Cinder Husks beside him (max {0.0.max} summons at once).',
      everySec: 9,
      steps: [
        { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'cinder_husk', count: 2, max: 3 }] },
      ],
    },
    {
      id: 'the_pyre',
      name: 'The Pyre',
      description:
        'Marks the ground under {0.target.count} random enemies. After [time:{0.0}s], fire deals [magic:{0.0.effects.0} magic damage] on and next to each mark, plus [burn:{0.0.effects.1.perSec}] for [time:{0.0.effects.1.durationSec}s].',
      everySec: 4,
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 2 },
          effects: [{ type: 'strike', radius: 1, delaySec: 1.2, effects: [hit('magic', 140), fire(20, 2)] }],
        },
      ],
    },
    {
      id: 'martyrs_flame',
      name: "Martyr's Flame",
      description:
        'Gains a [shield:shield of {0.0}] for [time:{0.0.durationSec}s]. If enemies break it, those within {0.0.onBreak.0.target.radius} cells take [burn:{0.0.onBreak.0.effects.0.perSec}] for [time:{0.0.onBreak.0.effects.0.durationSec}s].',
      everySec: 9,
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'shield',
              amount: { pct: { of: 'selfMaxHp', value: 10 } },
              durationSec: 9,
              onBreak: [
                {
                  target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
                  effects: [fire(25, 3)],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'ashen_brand',
      name: 'Ashen Brand',
      description:
        'Brands the enemy with the most stars for [burn:{0.0.perSec}] for [time:{0.0.durationSec}s]. If that enemy dies burning, the burn jumps to its nearest ally.',
      everySec: 7,
      steps: [{ target: { kind: 'mostStars', team: 'enemies' }, effects: [spreadingFire(35, 4)] }],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
