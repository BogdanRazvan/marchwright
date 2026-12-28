import { defineCharacter } from '../define';

/** The Prince at three stars (spec 0127): the game ends when he falls, and everyone on the board knows it. */
export default defineCharacter({
  id: 'the_king',
  name: 'The King',
  faction: 'chess',
  class: 'vanguard',
  styles: ['support'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Staff', 'Badge_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 35,
    accentHue: 30,
    tone: 0.7,
    gild: true,
    color: '#4a4038',
    height: 1.01,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.88,
        torso: 1.14,
        arms: 1.02,
        bulk: 1.1,
        hips: 1.08,
        hunch: 0,
      },
      head: {
        shape: 'broad',
        skin: '#dcc0a0',
        nose: 'long',
        brow: 0.5,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#e0dcd4',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#c9a24a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#26211c',
        },
        {
          piece: 'collar',
          color: '#c9a24a',
        },
        {
          piece: 'mantle',
          color: '#26211c',
        },
        {
          piece: 'chains',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 5800,
    armor: 56,
    magicResist: 50,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 175,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 90,
    startingMana: 50,
  },
  abilities: {
    cast: {
      id: 'royal_decree_the_king',
      name: 'Royal Decree',
      description:
        'All allies gain a [shield:shield of {0.0.amount.pct.value}% of max HP] and [buff:+{0.1.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.1.buff.durationSec}s]. His champion, the other ally with the most stars, gets full mana.',
      steps: [
        {
          target: { kind: 'all', team: 'allies' },
          effects: [
            { type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 12 } }, durationSec: 5 },
            {
              type: 'buff',
              buff: {
                id: 'decree',
                durationSec: 5,
                stacking: 'refresh',
                stats: { pct: { attackSpeed: 20 } },
              },
            },
          ],
        },
        {
          target: { kind: 'mostStars', team: 'allies', excludeSelf: true },
          effects: [
            { type: 'gainMana', amount: { flat: 1000 } },
            { type: 'buff', buff: { id: 'champion', durationSec: 5, stacking: 'refresh' } },
          ],
        },
      ],
    },
    passive: {
      id: 'royal_presence',
      name: 'Royal Presence',
      role: 'He never strikes a blow. He never has to.',
      description:
        'Never attacks; gains {stats.flat.manaRegen} mana/s. Allies within {0.0.target.radius} cells: [buff:+{0.0.0.buff.stats.pct.attackDamage}% attack damage]. The first enemy to hit him up close is [stun:stunned {1.0.0.durationSec}s]; those allies attack it.',
      piece: { kind: 'king', noAttack: true, keepWithin: 2 },
      stats: { flat: { manaRegen: 9 } },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 2, team: 'allies' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'royal_presence',
                    durationSec: 1.2,
                    stacking: 'refresh',
                    stats: { pct: { attackDamage: 20 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          fromMelee: true,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'stun', durationSec: 2 },
                { type: 'rally', radius: 2 },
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
