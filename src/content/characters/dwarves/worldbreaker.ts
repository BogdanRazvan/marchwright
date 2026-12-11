import { defineCharacter } from '../define';

/** Mountain King at three stars: a horned helm, his beard alight, and two chasms that cross (spec 0112) */
export default defineCharacter({
  id: 'worldbreaker',
  name: 'Worldbreaker',
  faction: 'dwarves',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Spin',
      cast: '2H_Melee_Attack_Chop',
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
    hue: 18,
    accentHue: null,
    tone: 0.9,
    gild: true,
    color: '#e0762a',
    height: 0.95,
    projectile: 'orb',
    feel: { weight: 2.2, impact: '#ffcf8a', debris: 'ember' },
    figure: {
      build: { head: 0.56, legs: 1.4, torso: 1.2, arms: 1.15, bulk: 1.45, hips: 1.35, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#b07c52',
        nose: 'broad',
        brow: 1,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        hair: 'wild',
        hairColor: '#ff6a2a',
        beard: 'long',
        headwear: 'horns',
        headwearColor: '#3e3a38',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#3e3a38' },
        { piece: 'plating', color: '#66605c' },
        { piece: 'chains', color: '#c9853e' },
      ],
    },
  },
  stats: {
    maxHp: 4600, // health
    armor: 42, // reduces physical damage (basic attacks, bleed)
    magicResist: 42, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 290, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 2, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'split_the_earth_world',
      name: 'Split the Earth',
      description:
        'Two crossing chasms for [time:{0.0}s], uncrossable: [magic:{0.0.effects.0} magic damage], [stun:{0.0.effects.1}s stun]. They slam shut: [magic:{0.0.close.0}] beside them.',
      headline: 'Two chasms that cross',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'chasm',
              durationSec: 4,
              effects: [
                { type: 'damage', damageType: 'magic', amount: { flat: 580 } },
                { type: 'stun', durationSec: 1.5 },
              ],
              close: [{ type: 'damage', damageType: 'magic', amount: { flat: 320 } }],
              cross: true,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'aftershock',
      name: 'Aftershock',
      role: 'Every skill his team casts brings the next quake closer.',
      description:
        'Every [buff:{0.everyN}rd skill] your team casts: [magic:{0.0.0} magic damage] to all enemies, and [frost:{0.0.1.buff.stats.pct.attackSpeed}% speed] for [time:{0.0.1}s].',
      headline: 'Team skills bring quakes',
      triggers: [
        {
          trigger: 'onTeamCast',
          everyN: 3,
          steps: [
            {
              target: { kind: 'all', team: 'enemies' },
              effects: [
                { type: 'damage', damageType: 'magic', amount: { flat: 155 } },
                {
                  type: 'buff',
                  buff: {
                    id: 'aftershock',
                    durationSec: 2,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: -35, moveSpeed: -35 } },
                  },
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
