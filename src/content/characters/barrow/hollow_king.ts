import { defineCharacter, hiddenSkills } from '../define';
import { hit } from '../../elements';

/** An act 1 boss (spec 0153): a crowned skeleton who drags the living to him. */
export default defineCharacter({
  id: 'hollow_king',
  name: 'The Hollow King',
  faction: 'barrow',
  styles: ['summoner', 'tank'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Skeleton_Warrior_Cloak'],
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
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 95,
    accentHue: 45,
    tone: 0.4,
    gild: true,
    color: '#9fb58a',
    height: 1.9,
    projectile: null,
    feel: { weight: 1.6, impact: '#d8e2c4', debris: 'shadow' },
    figure: {
      build: { head: 0.5, legs: 2.2, torso: 1.45, arms: 1.35, bulk: 1.1, hips: 0.9, hunch: 0.2 },
      head: {
        shape: 'skull',
        skin: '#cfc7ae',
        eyes: 'glow',
        eyeColor: '#7dff9a',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#b8923a',
      },
      garb: [
        { piece: 'robe', color: '#2a3324' },
        { piece: 'chains', color: '#7a6a3a' },
        { piece: 'mantle', color: '#3a4030' },
      ],
    },
  },
  stats: {
    maxHp: 6654, // health
    armor: 38, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 76, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('hollow_king') },
  bossSkills: [
    {
      id: 'grave_call',
      name: 'Grave Call',
      description: 'Raises {0.0} Risen Minions beside him (max {0.0.max} summons at once).',
      everySec: 8,
      steps: [
        { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'risen_minion', count: 2, max: 4 }] },
      ],
    },
    {
      id: 'death_grip',
      name: 'Death Grip',
      description: 'Drags the farthest enemy next to him and [stun:roots it for {0.1}s].',
      everySec: 7,
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [
            { type: 'pull', cells: 99, over: true },
            { type: 'root', durationSec: 1.5 },
          ],
        },
      ],
    },
    {
      id: 'kings_offering',
      name: 'Offering',
      description:
        "Kills his weakest summon, or an ally under {0.0.belowPct}% health. He or his most hurt ally gets a [shield:shield of {0.0.shield.pct}% of its victim's max HP] for [time:{0.0.shield.durationSec}s].",
      everySec: 8,
      steps: [
        {
          target: { kind: 'self' },
          effects: [{ type: 'offering', belowPct: 40, shield: { pct: 100, durationSec: 8 } }],
        },
      ],
    },
    {
      id: 'rot_mist',
      name: 'Rot Mist',
      description:
        'Enemies within {0.target.radius} cells take [poison:{0.0.perSec}] for [time:{0.0.durationSec}s]. If one dies poisoned, its poison spreads to allies next to it.',
      everySec: 6,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [{ type: 'ailment', element: 'poison', dps: { flat: 15 }, stacks: 3, burst: 1 }],
        },
      ],
    },
    {
      id: 'dread_wail',
      name: 'Dread Wail',
      description:
        'Deals [magic:{0.0} magic damage] to enemies within {0.target.radius} cells and [stun:silences them for {0.1.durationSec}s].',
      everySec: 7,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [hit('magic', 100), { type: 'silence', durationSec: 2 }],
        },
      ],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
