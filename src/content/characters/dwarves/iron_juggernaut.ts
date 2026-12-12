import { defineCharacter } from '../define';

/** Steam Knight at three stars: spiked, and rebuilt in the middle of a fight (spec 0112) */
export default defineCharacter({
  id: 'iron_juggernaut',
  name: 'Iron Juggernaut',
  faction: 'dwarves',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Round_Shield', 'Knight_Cape', '1H_Sword'],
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
    hue: 38,
    accentHue: null,
    tone: 0.95,
    gild: true,
    color: '#c9853e',
    height: 1.14,
    projectile: null,
    feel: { weight: 2.2, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.54, legs: 1.6, torso: 1.2, arms: 1.1, bulk: 1.45, hips: 1.3, hunch: 0.1 },
      head: {
        shape: 'bot',
        skin: '#6c7684',
        eyes: 'glow',
        eyeColor: '#ff6a1f',
        headwear: 'crown',
        headwearColor: '#c9853e',
      },
      garb: [
        { piece: 'rivets', color: '#c9853e' },
        { piece: 'pipes', color: '#8a5324' },
        { piece: 'spikedPauldrons', color: '#6c7684' },
      ],
    },
  },
  stats: {
    maxHp: 3870, // health
    armor: 64, // reduces physical damage (basic attacks, bleed)
    magicResist: 36, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 307, // per basic attack
    attackSpeed: 0.62, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 40, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'piston_punch_3',
      name: 'Piston Punch',
      description:
        'Punches his target [dmg:{0.0}] up to {0.1} cells back. If it slams into another enemy, both take [dmg:{0.1.slam.0}] and are [stun:stunned {0.1.slam.1}s].',
      headline: 'Punches a target away',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 170 } },
            },
            {
              type: 'knockback',
              cells: 3,
              slam: [
                { type: 'damage', damageType: 'physical', amount: { flat: 280 } },
                { type: 'stun', durationSec: 1 },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'eject',
      name: 'Eject',
      role: 'Has to be beaten twice.',
      description:
        'When his machine breaks he leaps out, [stun:stuns] enemies beside him and fights on. After [time:{eject.rebuild.sec}s] he rebuilds it once, at {eject.rebuild.hpPct}% health.',
      headline: 'Fights on when broken',
      eject: {
        unit: 'steam_pilot_iron',
        steps: [
          {
            target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
            effects: [{ type: 'stun', durationSec: 1 }],
          },
        ],
        rebuild: { sec: 6, hpPct: 30 },
      },
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'unique',
  lineEnds: true,
});
