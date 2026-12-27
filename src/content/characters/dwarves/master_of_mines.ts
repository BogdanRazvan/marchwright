import { defineCharacter } from '../define';

/** Sapper at three stars: the ground blows up as he does, and bombs go two at a time (spec 0112) */
export default defineCharacter({
  id: 'master_of_mines',
  name: 'Master of Mines',
  faction: 'dwarves',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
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
    hue: 40,
    accentHue: null,
    tone: 1,
    gild: true,
    color: '#c9853e',
    height: 0.86,
    projectile: null,
    feel: { weight: 1.2, impact: '#ff9a4a', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.4, torso: 1.1, arms: 1, bulk: 1.2, hips: 1.15, hunch: 0.05 },
      head: {
        shape: 'broad',
        skin: '#b98a6a',
        nose: 'broad',
        brow: 0.8,
        eyes: 'patch',
        hair: 'mane',
        hairColor: '#3a2618',
        beard: 'braided',
        headwear: 'bandana',
        headwearColor: '#8a5324',
      },
      garb: [
        { piece: 'bandolier', color: '#c9853e' },
        { piece: 'gorget', color: '#8a5324' },
        { piece: 'satchel', color: '#3a2618' },
      ],
    },
  },
  stats: {
    maxHp: 2500, // health
    armor: 38, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 196, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'short_fuse_master',
      name: 'Chain Fuse',
      description:
        'Sticks bombs on his target and one enemy next to it. After [time:{0.0}s], or if the carrier dies, each deals [magic:{0.0.effects.0} damage] to it and enemies next to it.',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', max: 2 },
          effects: [
            {
              type: 'bomb',
              radius: 1,
              delaySec: 2,
              effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 330 } }],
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
        'At the start and after a kill (every [time:{1.cooldownSec}s] at most), digs to the farthest enemy: [magic:{0.0.0.steps.1.effects.0}] around him; it and one more are [stun:stunned] for the dig plus [stun:{0.0.0.steps.0.effects.0}s].',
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
                    {
                      target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
                      effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 200 } }],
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
                    {
                      target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
                      effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 200 } }],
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
  upgrade: [],
  stars: 3,
  rarity: 'common',
  lineEnds: true,
});
