import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'chunin',
  name: 'Chūnin',
  faction: 'empire',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 210,
    accentHue: null,
    tone: 1.7,
    gild: false,
    color: '#c0392b',
    height: 1.02,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#ffffff',
      debris: 'shadow',
    },
    figure: {
      build: { head: 0.47, legs: 2.2, torso: 1.3, arms: 1.15, bulk: 0.9, hips: 0.85, hunch: 0.15 },
      parts: { torso: 'Rogue' },
      head: {
        shape: 'long',
        skin: '#a87a52',
        nose: 'hook',
        brow: 0.5,
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#0e0c0a',
        mask: 'menpo',
        maskColor: '#161414',
        headwear: 'bandana',
        headwearColor: '#1e2236',
      },
      garb: [
        { piece: 'scarf', color: '#6a1a16' },
        { piece: 'bracers', color: '#2a2a2e' },
        { piece: 'bandolier', color: '#2a1e18' },
      ],
    },
  },
  stats: {
    maxHp: 1500, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 100, // per basic attack
    attackSpeed: 1.25, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'shuriken',
      name: 'Shuriken',
      everyAttacks: 5,
      description: 'Every {everyAttacks}th attack: a shuriken at a random enemy, [dmg:{0.0} damage].',
      headline: 'Bonus throws',
      steps: [
        {
          target: {
            kind: 'random',
            team: 'enemies',
            count: 1,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'quickening',
      name: 'Quickening',
      role: 'Speeds up while he stays on one foe.',
      description:
        'Each attack in a row on one enemy: [buff:+{stats.flat.rampAttackSpeed}% attack speed], up to [buff:{stats.flat.rampCap}%].',
      headline: 'Faster each hit',
      stats: {
        flat: {
          rampAttackSpeed: 12,
          rampCap: 60,
        },
      },
    },
  },
  upgrade: ['jonin'],
  stars: 2,
  rarity: 'common',
});
