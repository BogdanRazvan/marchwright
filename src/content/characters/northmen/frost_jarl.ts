import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Act 3's boss (spec 0118): a giant jarl of the far north, rime in his beard, a greataxe of black iron. */
export default defineCharacter({
  id: 'frost_jarl',
  name: 'The Frost Jarl',
  faction: 'northmen',
  styles: ['tank', 'dps'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 80,
  unlocked: true,
  looks: {
    // A horned crown of black iron, a white braided beard rimed with frost, a white bear pelt and a greataxe.
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 200,
    accentHue: 210,
    tone: 0.7,
    gild: true,
    color: '#8fc8e8',
    height: 2.05,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#e6f6ff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.46, legs: 2.15, torso: 1.55, arms: 1.35, bulk: 1.45, hips: 1.35, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#c8b0a0',
        nose: 'broad',
        brow: 1,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#bfe6ff',
        hair: 'long',
        hairColor: '#eef4f8',
        beard: 'braided',
        scar: true,
        headwear: 'horns',
        headwearColor: '#2a2c30',
      },
      garb: [
        { piece: 'mantle', color: '#e8eef2' },
        { piece: 'spikedPauldrons', color: '#2a2c30' },
        { piece: 'chains', color: '#9ad8ff' },
        { piece: 'greaves', color: '#2a2c30' },
        { piece: 'bracers', color: '#4a3424' },
      ],
    },
  },
  stats: {
    maxHp: 12000, // health
    armor: 55, // reduces physical damage (basic attacks, bleed)
    magicResist: 50, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 170, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 100, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'winter_cleave',
      name: 'Winter Cleave',
      description:
        'Strikes enemies next to him for [dmg:{0.0} damage] and gives them [frost:frost ({0.1} damage/s)] for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 360 } }, frost(120)],
        },
      ],
    },
    passive: {
      id: 'long_winter',
      name: 'The Long Winter',
      role: 'Grows deadlier as he bleeds, and hardens into ice when brought low.',
      description:
        'His attacks deal [dmg:up to {stats.flat.damageWhenHurt}% more damage] as he loses health. Once under {0.hpThreshold%} health, he gains [buff:+{0.0.0.buff.stats.pct.armor}% armor and magic resist].',
      stats: { flat: { damageWhenHurt: 50 } },
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'rime_hide',
                    stats: { pct: { armor: 40, magicResist: 40 } },
                    stacking: 'ignore',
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
  stars: 4,
  rarity: 'legendary',
});
