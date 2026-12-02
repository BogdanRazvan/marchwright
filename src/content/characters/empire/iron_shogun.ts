import { defineCharacter } from '../define';

/** Act 2's boss (spec 0014): a lord in iron with a great blade. */
export default defineCharacter({
  id: 'iron_shogun',
  name: 'The Iron Shogun',
  faction: 'empire',
  styles: ['tank', 'dps'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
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
    hue: 356,
    accentHue: 45,
    tone: 0.7,
    gild: true,
    color: '#c0392b',
    height: 1.95,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#ffd27a',
      debris: 'ember',
    },
    figure: {
      build: { head: 0.44, legs: 2.2, torso: 1.4, arms: 1.25, bulk: 1.45, hips: 1.3, hunch: 0.05 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#8f8a84',
        eyes: 'glow',
        eyeColor: '#ff3a1a',
        mask: 'oni',
        maskColor: '#3a0a08',
        headwear: 'kabuto',
        headwearColor: '#1a1a1c',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#1a1a1c' },
        { piece: 'tassets', color: '#2a0a08' },
        { piece: 'greaves', color: '#1a1a1c' },
        { piece: 'banner', color: '#6a1a16' },
        { piece: 'chains', color: '#3a3a3e' },
      ],
    },
  },
  stats: {
    maxHp: 9500, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 135, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 100, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'shogun_sweep',
      name: "Shogun's Sweep",
      description: 'Enemies within {0.target.radius}: [dmg:{0.0} damage], [stun:taunted {0.1}s].',
      headline: 'Great sweep',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 320, ap: true } },
            { type: 'taunt', durationSec: 3 },
          ],
        },
      ],
    },
    passive: {
      id: 'iron_will',
      name: 'Iron Will',
      role: 'Turns aside the first blow from each foe and grows deadlier as he bleeds.',
      description:
        'Blocks the [shield:first attack] from each enemy; [dmg:up to +{stats.flat.damageWhenHurt}% damage] as he loses health.',
      headline: 'Blocks, then rages',
      stats: { flat: { blockFirstAttacks: 1, damageWhenHurt: 60 } },
    },
  },
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
