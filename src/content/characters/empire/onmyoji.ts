import { defineCharacter } from '../define';
import { spreadingFire } from '../../elements';

/** Eastern Dynasty, the Onmyōji line (spec 0029): a court sorcerer in a tall eboshi, calling fox fire. */
export default defineCharacter({
  id: 'onmyoji',
  name: 'Onmyōji',
  faction: 'empire',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  targeting: 'farthestInReach',
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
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
    hue: 230,
    accentHue: 0,
    tone: 0.7,
    gild: false,
    color: '#c0392b',
    height: 1.05,
    projectile: 'ofuda',
    feel: { weight: 0.8, impact: '#ff9a50', debris: 'ember' },
    figure: {
      build: { head: 0.53, legs: 1.9, torso: 1.15, arms: 0.95, bulk: 0.85, hips: 0.9, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#dcb490',
        nose: 'small',
        brow: 0.4,
        eyes: 'slits',
        hair: 'long',
        hairColor: '#14100c',
        beard: 'mustache',
        headwear: 'eboshi',
        headwearColor: '#161414',
      },
      garb: [
        { piece: 'robe', color: '#ece6da' },
        { piece: 'mantle', color: '#2a3460' },
        { piece: 'sash', color: '#b8322a' },
      ],
    },
  },
  stats: {
    maxHp: 1438, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 122, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'fox_fire',
      name: 'Fox Fire',
      description:
        'Sends flames at {0.target.count} random enemies. Each gets [burn:{0.0.stacks} fire stacks ({0.0} damage/s each)] for [time:{0.0.durationSec}s] and is [stun:stunned for {0.1}s].',
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 3 },
          effects: [spreadingFire(40, 2), { type: 'stun', durationSec: 0.75 }],
        },
      ],
    },
    passive: {
      id: 'kitsune_flame',
      name: 'Kitsune Flame',
      role: 'His fire jumps from foe to foe as they fall.',
      description:
        'When an enemy burning from Fox Fire dies, its [burn:fire stacks jump] to the nearest enemy. They do not jump a second time.',
    },
  },
  upgrade: ['grand_onmyoji'],
  stars: 2,
  rarity: 'unique',
});
