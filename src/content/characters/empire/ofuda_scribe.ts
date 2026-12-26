import { defineCharacter } from '../define';
import { fire, hit } from '../../elements';

/** Eastern Dynasty, the Onmyōji line (spec 0029): a young temple scribe with a fan of paper talismans. */
export default defineCharacter({
  id: 'ofuda_scribe',
  name: 'Ofuda Scribe',
  faction: 'empire',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  targeting: 'farthestInReach',
  looks: {
    body: 'Mage',
    props: ['Spellbook_open', '1H_Wand'],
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
    hue: 0,
    accentHue: null,
    tone: 0.95,
    gild: false,
    color: '#c0392b',
    height: 0.95,
    projectile: 'ofuda',
    feel: { weight: 0.75, impact: '#ffb070', debris: 'ember' },
    figure: {
      build: { head: 0.58, legs: 1.75, torso: 1.05, arms: 0.9, bulk: 0.78, hips: 0.85, hunch: 0.1 },
      head: {
        shape: 'round',
        skin: '#e8c09a',
        nose: 'small',
        brow: 0.2,
        eyes: 'dots',
        hair: 'short',
        hairColor: '#1c1612',
        headwear: 'bandana',
        headwearColor: '#ece6da',
      },
      garb: [
        { piece: 'robe', color: '#ece6da' },
        { piece: 'sash', color: '#b8322a' },
        { piece: 'satchel', color: '#5a3a24' },
      ],
    },
  },
  stats: {
    maxHp: 739, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 70, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'fire_talisman',
      name: 'Fire Talisman',
      description:
        'Deals [magic:{0.0} magic damage] and [burn:{0.1.perSec}] for [time:{0.1.durationSec}s] to his target. The enemy nearest to it catches the same burn.',
      steps: [
        { target: { kind: 'currentTarget' }, effects: [hit('magic', 120), fire(35)] },
        {
          target: { kind: 'nearestTo', origin: 'currentTarget', team: 'enemies', count: 1 },
          effects: [fire(35)],
        },
      ],
    },
    passive: {
      id: 'paper_seal',
      name: 'Paper Seal',
      role: 'Every few blows, a talisman bursts on his target.',
      description:
        'Aims at the farthest enemy in reach. Every {0.everyN}rd attack also bursts a talisman on his target for [magic:{0.0.0} magic damage].',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [{ target: { kind: 'eventTarget' }, effects: [hit('magic', 55)] }],
        },
      ],
    },
  },
  upgrade: ['onmyoji'],
  stars: 1,
  rarity: 'unique',
});
