import { defineCharacter } from '../define';
import { fire, frost, poison } from '../../elements';

/** Eastern Dynasty, the Dao line (spec 0028): an old master of the Dao, staff in hand. */
export default defineCharacter({
  id: 'dao_master',
  name: 'Dao Master',
  faction: 'empire',
  class: 'mystic',
  styles: ['support', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape', 'Spellbook'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: '2H_Melee_Attack_Stab',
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
    hue: 165,
    accentHue: 45,
    tone: 0.6,
    gild: true,
    color: '#c0392b',
    height: 1.1,
    projectile: 'orb',
    feel: { weight: 0.9, impact: '#c8f0d8', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 1.9, torso: 1.15, arms: 0.95, bulk: 0.85, hips: 0.95, hunch: 0.3 },
      head: {
        shape: 'gaunt',
        skin: '#c89a74',
        nose: 'hook',
        brow: 0.9,
        eyes: 'hollow',
        ears: 'big',
        hair: 'long',
        hairColor: '#ece6da',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#c9a24a',
      },
      garb: [
        { piece: 'robe', color: '#1e4e40' },
        { piece: 'mantle', color: '#c9a24a' },
        { piece: 'beads', color: '#2a1a10' },
      ],
    },
  },
  stats: {
    maxHp: 6543, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 768, // degrees per second (very fast)
    attackDamage: 404, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'curse_of_thorns',
      name: 'Curse of Thorns',
      description:
        'Curses his target for [time:{0.0}s]. [weak:{0.0.buff.stats.flat.missChance%} of its attacks miss], and each miss [stun:roots it for {0.0.buff.triggers.0.steps.0.effects.0}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'dao_curse',
                durationSec: 6,
                stacking: 'refresh',
                stats: { flat: { missChance: 0.6 } },
                triggers: [
                  {
                    trigger: 'onMiss',
                    steps: [{ target: { kind: 'self' }, effects: [{ type: 'root', durationSec: 1.5 }] }],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'five_phases',
      name: 'Five Phases',
      role: 'Every foe starts the fight poisoned, frozen or burning.',
      description:
        'When combat begins, all enemies get the same ailment, picked at random: [poison:{0.0.0.perSec}] for [time:{0.0.0.durationSec}s], [frost:{0.0.1.perSec}] for [time:{0.0.1.durationSec}s] or [burn:{0.0.2.perSec}] for [time:{0.0.2.durationSec}s].',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'all', team: 'enemies' },
              pickOne: true,
              effects: [poison(55), frost(35), fire(70)],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Eastern Dynasty lines stop at 3 stars. */
  lineEnds: true,
  /** Pure damage: attacks no armor or resist reduces (spec 0054). */
  attackDamageType: 'true',
  stars: 3,
  rarity: 'legendary',
});
