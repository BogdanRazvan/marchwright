import { defineCharacter } from '../define';
import { hit } from '../../elements';

/** Eastern Dynasty, the Onmyōji line (spec 0029): the elder sorcerer, a five-point seal on his back. */
export default defineCharacter({
  id: 'grand_onmyoji',
  name: 'Grand Onmyōji',
  faction: 'empire',
  class: 'mystic',
  styles: ['dps', 'summoner'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  targeting: 'farthestInReach',
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook_open', 'Mage_Cape'],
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
    hue: 240,
    accentHue: 45,
    tone: 0.5,
    gild: true,
    color: '#c0392b',
    height: 1.1,
    projectile: 'ofuda',
    feel: { weight: 0.9, impact: '#ffd28a', debris: 'ember' },
    figure: {
      build: { head: 0.5, legs: 1.85, torso: 1.2, arms: 1, bulk: 0.9, hips: 1, hunch: 0.2 },
      head: {
        shape: 'long',
        skin: '#d0a47e',
        nose: 'long',
        brow: 0.8,
        eyes: 'glow',
        eyeColor: '#ffb84a',
        ears: 'big',
        hair: 'long',
        hairColor: '#ece6da',
        beard: 'long',
        headwear: 'eboshi',
        headwearColor: '#c9a24a',
      },
      garb: [
        { piece: 'robe', color: '#161414' },
        { piece: 'shoulderCape', color: '#c9a24a' },
        { piece: 'beads', color: '#b8322a' },
      ],
    },
  },
  stats: {
    maxHp: 3400, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 280, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'five_point_seal',
      name: 'Five-Point Seal',
      description:
        'Enemies within {0.target.radius} of his target: [magic:{0.0} magic damage], [stun:stun {0.1}s].',
      headline: 'Star seal',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [hit('magic', 420), { type: 'stun', durationSec: 1.5 }],
        },
      ],
    },
    passive: {
      id: 'shikigami',
      name: 'Shikigami',
      role: 'A paper fox spirit fights at his side.',
      description: 'At the start, folds {0.0.0} paper fox to fight beside him.',
      headline: 'Fox companion',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'shikigami_fox', count: 1 }] },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
