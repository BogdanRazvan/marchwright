import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0038): the second common line, the berserkers: a glass cannon who throws axes. */
export default defineCharacter({
  id: 'bearsark',
  name: 'Bearsark',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // A bear-hide mantle over a bare chest, a wild red mane and two hand axes.
    body: 'Barbarian',
    props: ['1H_Axe', '1H_Axe_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Throw',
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
    hue: 12,
    accentHue: 205,
    tone: 0.5,
    gild: false,
    color: '#c0503a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#ffb4a0',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.3, arms: 1.2, bulk: 1.05, hips: 0.95, hunch: 0.15 },
      head: {
        shape: 'round',
        skin: '#e8c0a0',
        nose: 'broad',
        brow: 0.75,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'wild',
        hairColor: '#b04a28',
        beard: 'forked',
      },
      garb: [
        { piece: 'mantle', color: '#6e5038' },
        { piece: 'bracers', color: '#4a3a2a' },
        { piece: 'loincloth', color: '#5a4630' },
      ],
    },
  },
  stats: {
    maxHp: 560, // health
    armor: 8, // reduces physical damage (basic attacks, bleed)
    magicResist: 5, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 60, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'hurled_axe',
      name: 'Hurled Axe',
      description: 'Farthest enemy: [dmg:{0.0} damage], [frost:chill {0.1.durationSec}s] ({0.1}/s).',
      headline: 'Chilling throw',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 80, ap: true } }, frost(20, 3)],
        },
      ],
    },
    passive: {
      id: 'berserk',
      name: 'Berserk',
      role: 'Hits harder the closer he is to death.',
      description: '[dmg:Up to +{stats.flat.damageWhenHurt}% damage] as he loses health.',
      headline: 'Stronger when hurt',
      stats: { flat: { damageWhenHurt: 50 } },
    },
  },
  upgrade: ['berserker'],
  stars: 1,
  rarity: 'common',
});
