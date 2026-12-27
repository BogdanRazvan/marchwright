import { defineCharacter } from '../define';

/** Sapper at two stars: digs up and stuns two, with a bigger bomb (spec 0112) */
export default defineCharacter({
  id: 'blastminer',
  name: 'Blastminer',
  faction: 'dwarves',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Stab',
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
    accentHue: null,
    tone: 0.85,
    gild: false,
    color: '#c9853e',
    height: 0.82,
    projectile: null,
    feel: { weight: 1.1, impact: '#ff9a4a', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.35, torso: 1.05, arms: 1, bulk: 1.15, hips: 1.1, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#c98e68',
        nose: 'hook',
        eyes: 'lens',
        eyeColor: '#ffd08a',
        hair: 'mohawk',
        hairColor: '#b85a28',
        beard: 'forked',
        headwear: 'coif',
        headwearColor: '#5e4a36',
      },
      garb: [
        { piece: 'bandolier', color: '#4a2e1e' },
        { piece: 'pauldrons', color: '#8a5324' },
      ],
    },
  },
  stats: {
    maxHp: 1400, // health
    armor: 28, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 108, // per basic attack
    attackSpeed: 0.92, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'short_fuse_blast',
      name: 'Blasting Charge',
      description:
        'Sticks a bomb on his target. After [time:{0.0}s], or at once if the target dies, it blows up for [magic:{0.0.effects.0} damage] to it and enemies next to it.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'bomb',
              radius: 1,
              delaySec: 2,
              effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 260 } }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'tunnel',
      name: 'Tunnel',
      role: 'Digs under the fight to the farthest enemy and stuns it.',
      description:
        'When combat begins, digs to the farthest enemy and [stun:stuns] it and one next to it for his dig time plus [stun:{0.0.0.steps.0.effects.0}s]. A kill makes him dig again ([time:{1.cooldownSec}s] cooldown).',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'tunnel',
                  cellsPerSec: 3,
                  steps: [
                    {
                      target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies', max: 2 },
                      effects: [{ type: 'stun', durationSec: 0.5, plusUnderground: true }],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          trigger: 'onKill',
          cooldownSec: 5,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'tunnel',
                  cellsPerSec: 3,
                  steps: [
                    {
                      target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies', max: 2 },
                      effects: [{ type: 'stun', durationSec: 0.5, plusUnderground: true }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['master_of_mines'],
  stars: 2,
  rarity: 'common',
});
