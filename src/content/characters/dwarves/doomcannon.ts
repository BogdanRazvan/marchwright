import { defineCharacter } from '../define';

/** Master Bombardier at three stars: a mortar for a helmet, a wider blast and two shells at a time (spec 0112) */
export default defineCharacter({
  id: 'doomcannon',
  name: 'Doomcannon',
  faction: 'dwarves',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Crossbow', 'Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    hue: 8,
    accentHue: null,
    tone: 0.8,
    gild: true,
    color: '#d0703a',
    height: 0.92,
    projectile: 'ball',
    feel: { weight: 1.6, impact: '#ffb060', debris: 'ember' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1.1, arms: 1.05, bulk: 1.4, hips: 1.2, hunch: 0.05 },
      head: {
        shape: 'broad',
        skin: '#dcaa78',
        nose: 'hook',
        brow: 0.8,
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        hair: 'long',
        hairColor: '#8a3a10',
        beard: 'long',
        headwear: 'greathelm',
        headwearColor: '#3e3a38',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#c9853e' },
        { piece: 'pipes', color: '#8a5324' },
        { piece: 'rivets', color: '#c9853e' },
      ],
    },
  },
  stats: {
    maxHp: 3286, // health
    armor: 28, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 578, // per basic attack
    attackSpeed: 0.55, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'overload_doom',
      name: 'Overload',
      description:
        'Shells the biggest crowd: after [time:{0.0.delaySec}s], a 5×5 takes [dmg:{0.0.effects.0}] and flies {0.0.effects.1} cells out. {1.0} duds stay [time:{1.0.durationSec}s]; a step on one sets off all: [dmg:{1.0.step.0.amount.pct.value}%] each.',
      steps: [
        {
          target: { kind: 'area', center: 'densest', radius: 0, team: 'enemies' },
          effects: [
            {
              type: 'strike',
              radius: 2,
              delaySec: 1,
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 240 } },
                },
                { type: 'knockback', cells: 2, outward: true },
              ],
            },
          ],
        },
        {
          target: { kind: 'area', center: 'densest', radius: 0, team: 'enemies' },
          effects: [
            {
              type: 'rune',
              count: 3,
              durationSec: 4,
              chain: true,
              step: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 90 } },
                },
              ],
              burst: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 90 } },
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'big_bertha',
      name: 'Big Bertha',
      role: "Fires along with the dwarves' cannon.",
      description:
        'When your cannon fires, he shells its target and a random enemy: [dmg:{0.0.0.effects.0}] in a 3×3 each. With no cannon, he shells two at random every [time:{1.intervalSec}s].',
      triggers: [
        {
          trigger: 'onCannonFire',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    },
                  ],
                },
              ],
            },
            {
              target: { kind: 'random', team: 'enemies', count: 1 },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 6,
          withoutCannon: true,
          steps: [
            {
              target: { kind: 'random', team: 'enemies', count: 1 },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    },
                  ],
                },
              ],
            },
            {
              target: { kind: 'random', team: 'enemies', count: 1 },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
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
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
