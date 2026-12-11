import { defineCharacter } from '../define';

/** Mountain King at two stars: a taller crown, and a chasm that slams shut (spec 0112) */
export default defineCharacter({
  id: 'high_king',
  name: 'High King',
  faction: 'dwarves',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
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
    hue: 38,
    accentHue: null,
    tone: 0.9,
    gild: false,
    color: '#d09a50',
    height: 0.9,
    projectile: 'orb',
    feel: { weight: 2, impact: '#ffcf8a', debris: 'ember' },
    figure: {
      build: { head: 0.57, legs: 1.35, torso: 1.15, arms: 1.1, bulk: 1.38, hips: 1.3, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#dcaa78',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'mane',
        hairColor: '#e0d8cc',
        beard: 'braided',
        headwear: 'crown',
        headwearColor: '#ffd87a',
      },
      garb: [
        { piece: 'pauldrons', color: '#c9853e' },
        { piece: 'mantle', color: '#8e2420' },
        { piece: 'tassets', color: '#8a5324' },
      ],
    },
  },
  stats: {
    maxHp: 2540, // health
    armor: 34, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 140, // per basic attack
    attackSpeed: 0.68, // attacks per second
    range: 2, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'split_the_earth_high',
      name: 'Split the Earth',
      description:
        'A chasm for [time:{0.0}s], uncrossable: [magic:{0.0.effects.0} magic damage] and [stun:{0.0.effects.1}s stun]. It slams shut: [magic:{0.0.close.0}] to enemies beside it.',
      headline: 'The chasm slams shut',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'chasm',
              durationSec: 4,
              effects: [
                { type: 'damage', damageType: 'magic', amount: { flat: 400 } },
                { type: 'stun', durationSec: 1.25 },
              ],
              close: [{ type: 'damage', damageType: 'magic', amount: { flat: 220 } }],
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
        'Every [buff:{0.everyN}th skill] your team casts: [magic:{0.0.0} magic damage] to all enemies, and [frost:{0.0.1.buff.stats.pct.attackSpeed}% speed] for [time:{0.0.1}s].',
      headline: 'Team skills bring quakes',
      triggers: [
        {
          trigger: 'onTeamCast',
          everyN: 4,
          steps: [
            {
              target: { kind: 'all', team: 'enemies' },
              effects: [
                { type: 'damage', damageType: 'magic', amount: { flat: 105 } },
                {
                  type: 'buff',
                  buff: {
                    id: 'aftershock',
                    durationSec: 2,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: -30, moveSpeed: -30 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['worldbreaker'],
  stars: 2,
  rarity: 'legendary',
});
