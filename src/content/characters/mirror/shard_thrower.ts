import { defineCharacter } from '../define';

/** The Mirror Order's common archer (spec 0123): glass heads that split on impact. */
export default defineCharacter({
  id: 'shard_thrower',
  name: 'Shard Thrower',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 196,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#cfe4f5',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.95,
        torso: 1.02,
        arms: 0.98,
        bulk: 0.82,
        hips: 0.86,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#e8c8a8',
        nose: 'long',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#c8c0b0',
        headwear: 'hood',
        headwearColor: '#7fa3bd',
      },
      garb: [
        {
          piece: 'quiver',
          color: '#cfe4f5',
        },
        {
          piece: 'bracers',
          color: '#a8b4bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 620,
    armor: 12,
    magicResist: 12,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 63,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'shatter',
      name: 'Shatter',
      headline: 'Glass bursts',
      description:
        'A glass bolt bursts on his target: [dmg:{0.0}], and [dmg:{1.0}] to each enemy next to it.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 180,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: false,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 70,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'splinters',
      name: 'Splinters',
      role: 'Every shot shatters.',
      headline: 'Shots split',
      description: 'Each hit splinters: [dmg:{0.0.0}] to one more enemy next to the target.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'eventTarget',
                radius: 1,
                team: 'enemies',
                includeCenter: false,
                max: 1,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 30,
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
  upgrade: ['glass_archer'],
  stars: 1,
  rarity: 'common',
});
