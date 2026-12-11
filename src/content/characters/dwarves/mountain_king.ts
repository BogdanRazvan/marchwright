import { defineCharacter } from '../define';

/** The dwarf king under a gold crown, a great rune hammer that splits the battlefield (spec 0112) */
export default defineCharacter({
  id: 'mountain_king',
  name: 'Mountain King',
  faction: 'dwarves',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe'],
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
    hue: 35,
    accentHue: null,
    tone: 0.9,
    gild: false,
    color: '#b88a50',
    height: 0.86,
    projectile: 'orb',
    feel: { weight: 1.8, impact: '#ffcf8a', debris: 'ember' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1.1, arms: 1.05, bulk: 1.3, hips: 1.25, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#e0b090',
        nose: 'broad',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#c8c0b4',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'pauldrons', color: '#8d887c' },
        { piece: 'belt', color: '#c9853e' },
        { piece: 'tassets', color: '#625e55' },
      ],
    },
  },
  stats: {
    maxHp: 1000, // health
    armor: 26, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 73, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 2, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'split_the_earth',
      name: 'Split the Earth',
      description:
        'Splits the enemy side for [time:{0.0}s]. Enemies on the chasm take [magic:{0.0.effects.0} magic damage] and a [stun:{0.0.effects.1}s stun]. Nobody can cross it.',
      headline: 'Splits the enemy side',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'chasm',
              durationSec: 4,
              effects: [
                { type: 'damage', damageType: 'magic', amount: { flat: 190 } },
                { type: 'stun', durationSec: 1 },
              ],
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
                { type: 'damage', damageType: 'magic', amount: { flat: 56 } },
                {
                  type: 'buff',
                  buff: {
                    id: 'aftershock',
                    durationSec: 2,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: -25, moveSpeed: -25 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['high_king'],
  stars: 1,
  rarity: 'legendary',
});
