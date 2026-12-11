import { defineCharacter } from '../define';

/** Goggles, a singed beard and a belt of bombs (spec 0112) */
export default defineCharacter({
  id: 'sapper',
  name: 'Sapper',
  faction: 'dwarves',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife'],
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
    hue: 28,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c9853e',
    height: 0.78,
    projectile: null,
    feel: { weight: 1, impact: '#ff9a4a', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1, arms: 0.95, bulk: 1.05, hips: 1.05, hunch: 0.1 },
      head: {
        shape: 'round',
        skin: '#cf9a78',
        nose: 'hook',
        eyes: 'lens',
        eyeColor: '#ffd08a',
        hair: 'wild',
        hairColor: '#8a5e3c',
        beard: 'goatee',
      },
      garb: [
        { piece: 'bandolier', color: '#4a2e1e' },
        { piece: 'satchel', color: '#6a4a30' },
      ],
    },
  },
  stats: {
    maxHp: 700, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 60, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'short_fuse',
      name: 'Short Fuse',
      description:
        'Sticks a bomb on his target. After [time:{0.0}s], or at once if it dies, it blows up: [dmg:{0.0.effects.0} damage] to enemies within {0.0.radius}.',
      headline: 'Sticks a bomb',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'bomb',
              radius: 1,
              delaySec: 2,
              effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 130 } }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'tunnel',
      name: 'Tunnel',
      role: 'Starts underground and comes up behind their lines.',
      description:
        'Starts underground, out of reach. After [time:{0.0.0}s] he digs up on a random free tile of the enemy side and [stun:stuns] one enemy beside him for [stun:{0.0.0.steps.0.effects.0}s].',
      headline: 'Digs up behind enemies',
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
                  durationSec: 2,
                  steps: [
                    {
                      target: { kind: 'random', team: 'enemies', count: 1, maxDistance: 1 },
                      effects: [{ type: 'stun', durationSec: 1 }],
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
  upgrade: ['blastminer'],
  stars: 1,
  rarity: 'common',
});
