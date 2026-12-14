import { defineCharacter } from '../define';

/** A Kaleidoscope's shard (spec 0123): a small glass copy that bursts when it breaks. */
export default defineCharacter({
  id: 'glass_shard',
  name: 'Glass Shard',
  faction: 'mirror',
  styles: ['dps'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 280,
    accentHue: null,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 0.75,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e0c8ff',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.64,
        legs: 1.45,
        torso: 1.0,
        arms: 0.85,
        bulk: 0.75,
        hips: 0.8,
        hunch: 0.0,
      },
      head: {
        shape: 'dome',
        skin: '#d8e8f8',
        nose: 'none',
        brow: 0.0,
        jaw: 'none',
        eyes: 'hollow',
        hair: 'bald',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#e0c8ff',
        },
      ],
    },
  },
  stats: {
    maxHp: 300,
    armor: 16,
    magicResist: 24,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 34,
    attackSpeed: 0.8,
    range: 2,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'shard_idle',
      name: 'Glass Shard',
      headline: 'Bursts',
      description: 'Casts nothing.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'brittle',
      name: 'Brittle',
      role: 'Glass breaks sharp.',
      headline: 'Bursts when broken',
      description: 'When it breaks, every enemy next to it takes [magic:{0.0.0}].',
      triggers: [
        {
          trigger: 'onDeath',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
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
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
